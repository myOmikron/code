//! Retry decisions, predicates, and the default [`RetryPolicy`] impls.

use std::time::Duration;

/// Whether an attempt should be retried.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash)]
#[must_use]
pub enum RetryDecision {
    /// Retry, after the delay dictated by the [`RetryStrategy`](crate::retry::RetryStrategy).
    Yes,
    /// Retry, but not before the given delay has passed.
    ///
    /// This delay is a lower bound, not the actual wait: it is added on top of
    /// [`Backoff`](crate::retry::Backoff)'s delay, which [`Jitter`](crate::retry::Jitter)
    /// can shrink all the way down to zero. A floor above the backoff's largest delay ends
    /// the retry instead, so a server-sent floor can't stall a deadline-bound strategy.
    After(Duration),
    /// Don't retry, return the output as-is.
    No,
}

impl RetryDecision {
    /// Whether the attempt should be repeated.
    ///
    /// If `false`, the attempt's output is final and returned to the caller as-is - either
    /// a success or an error that isn't worth retrying.
    pub fn should_retry(self) -> bool {
        matches!(self, Self::Yes | Self::After(_))
    }

    /// The minimum delay requested before the next attempt, if any.
    ///
    /// This is a lower bound rather than the actual wait: added on top of the jittered
    /// [`Backoff`](crate::retry::Backoff), so retries keep growing and stay spread out
    /// across callers.
    pub fn retry_after(self) -> Option<Duration> {
        match self {
            Self::After(delay) => Some(delay),
            Self::Yes | Self::No => None,
        }
    }

    /// Replace a retryable decision's delay with the server's own, if it sent one.
    ///
    /// [`No`](Self::No) stays `No`: a `Retry-After` on a non-retryable status doesn't
    /// make it worth retrying.
    pub fn with_retry_after(self, retry_after: Option<Duration>) -> Self {
        match retry_after {
            Some(after) if self.should_retry() => Self::After(after),
            _ => self,
        }
    }
}

impl From<bool> for RetryDecision {
    fn from(value: bool) -> Self {
        if value { Self::Yes } else { Self::No }
    }
}

/// Decides whether an attempt's output should be retried.
pub trait RetryPredicate<O> {
    /// Whether the attempt that produced `output` should be retried.
    fn check(&self, output: &O) -> RetryDecision;

    /// Called with the output which exhausted the budget, before it is returned.
    ///
    /// The default policy predicate uses it to tell an outer retry layer that this one
    /// already gave up, unless the server asked for a specific delay, which is kept;
    /// custom predicates can't, so they return the output unchanged.
    fn exhausted(&self, output: O) -> O {
        output
    }
}

/// Use the output type's [`RetryPolicy`].
pub struct PolicyRetryPredicate;

impl<O> RetryPredicate<O> for PolicyRetryPredicate
where
    O: RetryPolicy,
{
    fn check(&self, output: &O) -> RetryDecision {
        output.retry_decision()
    }

    fn exhausted(&self, output: O) -> O {
        // this layer already retried, so an outer one retrying again would only stack, unless
        // the server asked for a specific delay: that request outlives this layer's budget
        match output.retry_decision() {
            RetryDecision::After(_) => output,
            _ => output.with_retry_decision(RetryDecision::No),
        }
    }
}

/// Custom predicate supplied via [`Retry::retry_if`](crate::retry::Retry::retry_if).
pub struct CustomRetryPredicate<F>(pub(super) F);

impl<O, F> RetryPredicate<O> for CustomRetryPredicate<F>
where
    F: Fn(&O) -> RetryDecision,
{
    fn check(&self, output: &O) -> RetryDecision {
        self.0(output)
    }
}

/// Custom predicate over the error supplied via
/// [`Retry::retry_if_error`](crate::retry::Retry::retry_if_error).
pub struct ErrorRetryPredicate<F>(pub(super) F);

impl<T, E, F> RetryPredicate<Result<T, E>> for ErrorRetryPredicate<F>
where
    F: Fn(&E) -> RetryDecision,
{
    fn check(&self, output: &Result<T, E>) -> RetryDecision {
        match output {
            // don't retry `Ok`s
            Ok(_) => RetryDecision::No,
            Err(error) => self.0(error),
        }
    }
}

/// Default retry decision of an output type, used when no explicit predicate is set.
///
/// Services typically implement it once for their own error type, so every call site
/// stays a plain `retry(..)`:
///
/// ```
/// use std::time::Duration;
///
/// use service_bootstrap::retry::{RetryDecision, RetryPolicy};
///
/// # enum ApiError {
/// #     RateLimited { retry_after: Option<Duration> },
/// #     Reqwest(reqwest::Error),
/// #     InvalidRequest,
/// # }
/// impl RetryPolicy for ApiError {
///     fn retry_decision(&self) -> RetryDecision {
///         match self {
///             // the server's `Retry-After` becomes a floor on top of the backoff
///             Self::RateLimited { retry_after } => {
///                 RetryDecision::Yes.with_retry_after(*retry_after)
///             }
///             // transport problems delegate to the built-in reqwest policy
///             Self::Reqwest(error) => error.retry_decision(),
///             // everything else means the request itself is wrong
///             _ => RetryDecision::No,
///         }
///     }
/// }
/// ```
#[diagnostic::on_unimplemented(
    message = "`{Self}` has no default retry policy",
    label = "no `RetryPolicy` impl for this output type",
    note = "implement `RetryPolicy` for `{Self}` or use explicit predicate via `.retry_if(..)`"
)]
pub trait RetryPolicy {
    /// Whether the attempt that produced this output should be retried.
    fn retry_decision(&self) -> RetryDecision;

    /// Attach a decision for whoever receives this output next, e.g. an outer retry layer.
    ///
    /// Outputs that can't carry one return themselves unchanged, which is the default.
    fn with_retry_decision(self, decision: RetryDecision) -> Self
    where
        Self: Sized,
    {
        let _ = decision;
        self
    }
}

/// The delay the default [`RetryPolicy`] asks for once a service in our own network rate
/// limits us.
///
/// Internal quotas recover quickly, so this only keeps the retry from coming back within
/// milliseconds when the backoff's delays are that short.
pub const INTERNAL_RATE_LIMITED_RETRY_AFTER: Duration = Duration::from_secs(1);

/// The delay the default [`RetryPolicy`] asks for once an external service rate limits us.
///
/// External rate limits are measured in seconds, so don't come back within milliseconds,
/// even if the backoff's delays are that short. A precise value would come from the
/// response's `Retry-After` header, which [`reqwest::Error`] doesn't carry - call sites
/// still holding the [`reqwest::Response`] can use [`extract_retry_after`] instead.
pub const EXTERNAL_RATE_LIMITED_RETRY_AFTER: Duration = Duration::from_secs(5);

/// The delay a service asks its callers for after its database failed it.
///
/// A failover takes up to about half a minute, and anything longer is an outage no
/// in-process retry can wait out, so an earlier retry only repeats the failure.
pub const DATABASE_RETRY_AFTER: Duration = Duration::from_secs(30);

/// The delay a response's `Retry-After` header asks for, if any.
///
/// Only the delta-seconds form is parsed, the rarely used http-date form is ignored.
pub fn extract_retry_after(response: &reqwest::Response) -> Option<Duration> {
    let header = response.headers().get(reqwest::header::RETRY_AFTER)?;
    let seconds: u64 = header.to_str().ok()?.trim().parse().ok()?;
    Some(Duration::from_secs(seconds))
}

/// Retries connection errors, as well as the status codes which commonly succeed on a retry.
///
/// A status is only visible here if the attempt turned it into an error, because a
/// [`reqwest::Response`] is [`Ok`] no matter its status:
///
/// ```
/// use service_bootstrap::retry::{RetryStrategy, retry};
///
/// # async fn error_for_status(client: reqwest::Client, url: String) {
/// retry(|| async { client.get(&url).send().await?.error_for_status() })
///     .strategy(RetryStrategy::EXTERNAL)
///     .await;
/// # }
/// ```
///
/// Timeouts are not retried: this policy can't see the request's method, and the server
/// might have processed the timed-out request, so retrying it could duplicate a
/// non-idempotent request. Call sites repeating idempotent requests should opt in:
///
/// ```
/// use service_bootstrap::retry::{RetryDecision, RetryPolicy, RetryStrategy, retry};
///
/// # async fn idempotent(client: reqwest::Client, url: String) {
/// retry(|| async { client.get(&url).send().await?.error_for_status() })
///     .retry_if_error(|error| {
///         // a GET is safe to repeat, even if the server processed it before the timeout
///         if error.is_timeout() {
///             RetryDecision::Yes
///         } else {
///             error.retry_decision()
///         }
///     })
///     .strategy(RetryStrategy::EXTERNAL)
///     .await;
/// # }
/// ```
impl RetryPolicy for reqwest::Error {
    fn retry_decision(&self) -> RetryDecision {
        // a connect error never reached the server, making it always safe to retry
        if self.is_connect() {
            return RetryDecision::Yes;
        }

        // retry if it makes sense for status code
        if let Some(status) = self.status() {
            return status.retry_decision();
        }

        RetryDecision::No
    }
}

/// Retries the status codes which commonly succeed on a retry.
///
/// `429 Too Many Requests` asks for [`EXTERNAL_RATE_LIMITED_RETRY_AFTER`] on top of the
/// backoff, since HTTP calls usually go to external services.
impl RetryPolicy for reqwest::StatusCode {
    fn retry_decision(&self) -> RetryDecision {
        use reqwest::StatusCode;

        match *self {
            // the server told us to slow down, so don't just rely on the backoff
            StatusCode::TOO_MANY_REQUESTS => {
                RetryDecision::After(EXTERNAL_RATE_LIMITED_RETRY_AFTER)
            }
            StatusCode::REQUEST_TIMEOUT
            | StatusCode::TOO_EARLY
            | StatusCode::INTERNAL_SERVER_ERROR
            | StatusCode::BAD_GATEWAY
            | StatusCode::SERVICE_UNAVAILABLE
            | StatusCode::GATEWAY_TIMEOUT => RetryDecision::Yes,
            _ => RetryDecision::No,
        }
    }
}

/// [`Ok`]s are never retried, [`Err`]s use the error type's policy.
impl<T, E> RetryPolicy for Result<T, E>
where
    E: RetryPolicy,
{
    fn retry_decision(&self) -> RetryDecision {
        match self {
            Ok(_) => RetryDecision::No,
            Err(error) => error.retry_decision(),
        }
    }

    fn with_retry_decision(self, decision: RetryDecision) -> Self {
        self.map_err(|error| error.with_retry_decision(decision))
    }
}

/// Retries the codes a callee produces while it is unreachable or overloaded.
///
/// Transport errors are covered as well, because a [`Channel`](crate::grpc::client::Channel)
/// which can't reach its endpoint reports them as [`Code::Unavailable`](tonic::Code::Unavailable).
///
/// `ResourceExhausted` asks for [`INTERNAL_RATE_LIMITED_RETRY_AFTER`] on top of the backoff,
/// since our gRPC calls stay inside our own network.
///
/// `DeadlineExceeded` is not retried: the callee might have finished the call after the
/// deadline, so retrying could duplicate a non-idempotent call. Like the timeouts of the
/// [`reqwest::Error`] policy, idempotent call sites can opt in through
/// [`retry_if_error`](crate::retry::Retry::retry_if_error).
#[cfg(feature = "grpc")]
impl RetryPolicy for tonic::Code {
    fn retry_decision(&self) -> RetryDecision {
        use tonic::Code;

        match self {
            // the callee is restarting or unreachable, so the call never got through
            Code::Unavailable => RetryDecision::Yes,
            // we ran out of quota, so don't come back immediately
            Code::ResourceExhausted => RetryDecision::After(INTERNAL_RATE_LIMITED_RETRY_AFTER),
            // the rest says the request itself has to change, e.g. `InvalidArgument`.
            // `Internal` and `Aborted` are excluded on purpose: they usually mean a bug or a
            // conflict the caller has to resolve, so use `.retry_if_error(..)` for those
            _ => RetryDecision::No,
        }
    }
}

/// The trailer a server uses to steer the client's retries, from the gRPC retry design.
///
/// A negative or unparseable value means don't retry, any other value is the minimum delay
/// in milliseconds.
#[cfg(feature = "grpc")]
pub const GRPC_RETRY_PUSHBACK_MS: &str = "grpc-retry-pushback-ms";

/// A server-sent pushback wins over the [`Code`](tonic::Code) policy.
///
/// The decision travels as the [`GRPC_RETRY_PUSHBACK_MS`] trailer. Statuses forwarded with
/// `?` keep their trailers, so a decision attached by the service which knows best, e.g. a
/// gateway holding an upstream `Retry-After` or a retry which exhausted its budget, reaches
/// every caller up the chain without any of them looking at it.
#[cfg(feature = "grpc")]
impl RetryPolicy for tonic::Status {
    fn retry_decision(&self) -> RetryDecision {
        let pushback = self
            .metadata()
            .get(GRPC_RETRY_PUSHBACK_MS)
            .and_then(|value| value.to_str().ok());
        match pushback.map(|value| value.trim().parse::<u64>()) {
            Some(Ok(millis)) => RetryDecision::After(Duration::from_millis(millis)),
            // negative or garbage: the server asks us not to retry
            Some(Err(_)) => RetryDecision::No,
            None => self.code().retry_decision(),
        }
    }

    fn with_retry_decision(mut self, decision: RetryDecision) -> Self {
        let pushback = match decision {
            RetryDecision::No => "-1".to_string(),
            RetryDecision::After(delay) => delay.as_millis().to_string(),
            RetryDecision::Yes => {
                self.metadata_mut().remove(GRPC_RETRY_PUSHBACK_MS);
                return self;
            }
        };
        self.metadata_mut().insert(
            GRPC_RETRY_PUSHBACK_MS,
            pushback.parse().expect("digits are valid ascii metadata"),
        );
        self
    }
}

#[cfg(test)]
mod tests {
    use std::time::Duration;

    use super::*;

    /// The status code policy retries exactly the transient codes and puts a floor on rate limits.
    #[test]
    fn reqwest_status_code_policy() {
        use reqwest::StatusCode;

        assert_eq!(
            StatusCode::TOO_MANY_REQUESTS.retry_decision(),
            RetryDecision::After(EXTERNAL_RATE_LIMITED_RETRY_AFTER)
        );

        for status in [
            StatusCode::REQUEST_TIMEOUT,
            StatusCode::TOO_EARLY,
            StatusCode::INTERNAL_SERVER_ERROR,
            StatusCode::BAD_GATEWAY,
            StatusCode::SERVICE_UNAVAILABLE,
            StatusCode::GATEWAY_TIMEOUT,
        ] {
            assert_eq!(status.retry_decision(), RetryDecision::Yes, "{status}");
        }

        // successes and caller errors have to be returned, not repeated
        for status in [
            StatusCode::OK,
            StatusCode::BAD_REQUEST,
            StatusCode::NOT_FOUND,
        ] {
            assert_eq!(status.retry_decision(), RetryDecision::No, "{status}");
        }
    }

    /// A pushback trailer round-trips and takes precedence over the code's decision.
    #[cfg(feature = "grpc")]
    #[test]
    fn tonic_pushback_overrides_code() {
        use tonic::Status;

        let floor = Duration::from_secs(7);
        let pushed = Status::unavailable("").with_retry_decision(RetryDecision::After(floor));
        assert_eq!(pushed.retry_decision(), RetryDecision::After(floor));

        let stopped = Status::unavailable("").with_retry_decision(RetryDecision::No);
        assert_eq!(stopped.retry_decision(), RetryDecision::No);

        // any negative or unparseable value means don't retry
        let mut garbage = Status::unavailable("");
        garbage
            .metadata_mut()
            .insert(GRPC_RETRY_PUSHBACK_MS, "soon".parse().unwrap());
        assert_eq!(garbage.retry_decision(), RetryDecision::No);

        // `Yes` clears the trailer, so the code decides again
        let cleared = stopped.with_retry_decision(RetryDecision::Yes);
        assert_eq!(cleared.retry_decision(), RetryDecision::Yes);
    }

    /// The gRPC policy retries an unreachable callee, puts a floor under exhausted quota,
    /// and deliberately leaves `Internal` and `Aborted` to the caller.
    #[cfg(feature = "grpc")]
    #[test]
    fn tonic_status_policy() {
        use tonic::Status;

        assert_eq!(Status::unavailable("").retry_decision(), RetryDecision::Yes);
        assert_eq!(
            Status::resource_exhausted("").retry_decision(),
            RetryDecision::After(INTERNAL_RATE_LIMITED_RETRY_AFTER)
        );

        for status in [
            Status::internal(""),
            Status::aborted(""),
            Status::invalid_argument(""),
            Status::not_found(""),
            Status::deadline_exceeded(""),
        ] {
            assert_eq!(
                status.retry_decision(),
                RetryDecision::No,
                "{}",
                status.code()
            );
        }
    }

    /// `Ok` outputs are final, only `Err`s consult the error type's policy.
    #[test]
    fn ok_is_never_retried() {
        let ok: Result<(), reqwest::StatusCode> = Ok(());
        assert_eq!(ok.retry_decision(), RetryDecision::No);

        let err: Result<(), _> = Err(reqwest::StatusCode::INTERNAL_SERVER_ERROR);
        assert_eq!(err.retry_decision(), RetryDecision::Yes);
    }

    /// A server-sent `Retry-After` replaces a retryable decision's delay, but doesn't
    /// make a non-retryable one retryable.
    #[test]
    fn with_retry_after_preserves_no() {
        let server = Duration::from_secs(7);
        let own = Duration::from_secs(1);

        assert_eq!(
            RetryDecision::Yes.with_retry_after(Some(server)),
            RetryDecision::After(server)
        );
        assert_eq!(
            RetryDecision::After(own).with_retry_after(Some(server)),
            RetryDecision::After(server)
        );
        assert_eq!(
            RetryDecision::No.with_retry_after(Some(server)),
            RetryDecision::No
        );

        // without a header every decision stays as-is
        for decision in [
            RetryDecision::Yes,
            RetryDecision::After(own),
            RetryDecision::No,
        ] {
            assert_eq!(decision.with_retry_after(None), decision);
        }
    }

    /// Only the delta-seconds form of a `Retry-After` header is parsed.
    #[test]
    fn extract_retry_after_parses_delta_seconds() {
        fn respond_with(retry_after: &str) -> reqwest::Response {
            http::Response::builder()
                .header(reqwest::header::RETRY_AFTER, retry_after)
                .body("")
                .unwrap()
                .into()
        }

        let seven = Some(Duration::from_secs(7));
        assert_eq!(extract_retry_after(&respond_with("7")), seven);
        assert_eq!(extract_retry_after(&respond_with(" 7 ")), seven);

        // the http-date form is ignored, as is garbage
        assert_eq!(
            extract_retry_after(&respond_with("Wed, 21 Oct 2015 07:28:00 GMT")),
            None
        );
        assert_eq!(extract_retry_after(&respond_with("soon")), None);

        let headerless: reqwest::Response = http::Response::builder().body("").unwrap().into();
        assert_eq!(extract_retry_after(&headerless), None);
    }
}
