//! Retrying of fallible operations, see [`retry`].

mod policy;
mod strategy;

use std::fmt;
use std::time::Duration;

pub use self::policy::*;
pub use self::strategy::*;

/// Builder for a retried operation, created by [`retry`].
///
/// - `A` produces the future for a single attempt, see [`RetryableAction`].
/// - `P` decides whether an output is retried, see [`RetryPredicate`].
/// - `I` observes failed attempts, see [`RetryInspector`].
///
/// The builder is terminated by [`strategy`](Retry::strategy), which runs the
/// operation, so a missing strategy is a type error rather than a silent default.
#[must_use]
pub struct Retry<A, P = PolicyRetryPredicate, I = DebugInspector> {
    action: A,
    predicate: P,
    inspect: I,
}

/// Retry an operation until it succeeds or the strategy gives up.
///
/// `action` is called once per attempt to produce a fresh future.
///
/// # Examples
///
/// Outputs implementing [`RetryPolicy`] (e.g. `Result<_, reqwest::Error>`) are
/// handled by default. Note that the status has to be turned into an error for the
/// [`RetryPolicy`] to see it:
///
/// ```
/// use service_bootstrap::retry::{RetryStrategy, retry};
///
/// # async fn defaulted(client: reqwest::Client, url: String) {
/// retry(|| async { client.get(&url).send().await?.error_for_status() })
///     .strategy(RetryStrategy::EXTERNAL)
///     .await;
/// # }
/// ```
///
/// A strategy is mandatory, so the builder can only be awaited once one is set:
///
/// ```compile_fail,E0277
/// use service_bootstrap::retry::retry;
///
/// # async fn no_strategy(client: reqwest::Client, url: String) {
/// retry(|| async { client.get(&url).send().await?.error_for_status() }).await;
/// # }
/// ```
///
/// The default policy can be replaced with a custom predicate via
/// [`retry_if`](Retry::retry_if) or [`retry_if_error`](Retry::retry_if_error).
/// Output types without a [`RetryPolicy`] impl need one; without it
/// (i.e. no default for handling `Elapsed`) it does not compile:
///
/// ```compile_fail
/// use std::time::Duration;
///
/// use service_bootstrap::retry::{RetryStrategy, retry};
///
/// # async fn missing_policy() {
/// retry(|| tokio::time::timeout(Duration::from_secs(5), async {}))
///     .strategy(RetryStrategy::EXTERNAL)
///     .await;
/// # }
/// ```
///
/// For `Result` outputs, [`retry_if_error`](Retry::retry_if_error) only gets passed the error:
///
/// ```
/// use std::time::Duration;
///
/// use service_bootstrap::retry::{RetryDecision, RetryStrategy, retry};
///
/// # async fn custom_error() {
/// retry(|| tokio::time::timeout(Duration::from_secs(5), async {}))
///     .retry_if_error(|_elapsed| RetryDecision::Yes)
///     .strategy(RetryStrategy::EXTERNAL)
///     .await;
/// # }
/// ```
pub fn retry<A>(action: A) -> Retry<A>
where
    A: RetryableAction,
{
    Retry {
        action,
        predicate: PolicyRetryPredicate,
        inspect: DebugInspector,
    }
}

impl<A, P, I> Retry<A, P, I>
where
    A: RetryableAction,
{
    /// Decide per output whether to retry, replacing the output type's [`RetryPolicy`] (if any).
    ///
    /// Output types without a default [`RetryPolicy`] require either this or
    /// [`retry_if_error`](Retry::retry_if_error).
    pub fn retry_if<F>(self, predicate: F) -> Retry<A, CustomRetryPredicate<F>, I>
    where
        F: Fn(&A::Out) -> RetryDecision,
    {
        Retry {
            action: self.action,
            predicate: CustomRetryPredicate(predicate),
            inspect: self.inspect,
        }
    }

    /// Decide per error whether to retry, `Ok` outputs are never retried.
    ///
    /// Output types without a default [`RetryPolicy`] require either this or
    /// [`retry_if`](Retry::retry_if).
    ///
    /// Exhausting the budget leaves the error untouched, so it carries no decision for an
    /// outer retry layer, which may retry again.
    pub fn retry_if_error<T, E, F>(self, predicate: F) -> Retry<A, ErrorRetryPredicate<F>, I>
    where
        A: RetryableAction<Out = Result<T, E>>,
        F: Fn(&E) -> RetryDecision,
    {
        Retry {
            action: self.action,
            predicate: ErrorRetryPredicate(predicate),
            inspect: self.inspect,
        }
    }

    /// Called after each failed attempt which gets another try, before that try is delayed.
    ///
    /// Not called for the failure which exhausts the attempts: that output is returned to
    /// the caller, whose job it is to report it.
    ///
    /// Replaces the default debug log ([`DebugInspector`]) or a previously set callback,
    /// changing the builder's type to the new one.
    ///
    /// The callback runs inside a span which already carries `attempt` and `delay` as
    /// structured fields, so it only has to log its own message:
    ///
    /// ```
    /// use service_bootstrap::retry::{RetryStrategy, retry};
    ///
    /// # async fn inspected(client: reqwest::Client, url: String) {
    /// retry(|| async { client.get(&url).send().await?.error_for_status() })
    ///     .inspect_retry(|ctx| {
    ///         tracing::warn!(output = ?ctx.output, "request failed, retrying")
    ///     })
    ///     .strategy(RetryStrategy::EXTERNAL)
    ///     .await;
    /// # }
    /// ```
    pub fn inspect_retry<F>(self, callback: F) -> Retry<A, P, CustomRetryInspector<F>>
    where
        F: for<'ctx> Fn(RetryInspectorContext<'ctx, A::Out>),
    {
        Retry {
            action: self.action,
            predicate: self.predicate,
            inspect: CustomRetryInspector(callback),
        }
    }
}

impl<A, P, I> Retry<A, P, I>
where
    A: RetryableAction,
    P: RetryPredicate<A::Out>,
    I: RetryInspector<A::Out>,
{
    /// Set how often and how fast to retry, and run the operation.
    // A strategy is mandatory anyway, so the builder terminates here instead of in an
    // `IntoFuture` impl, whose associated type has to be nameable: this future would have to be
    // erased into a `Box<dyn Future + Send>`, and the attempt's `Send` can't be stated on stable:
    // https://rust-lang.github.io/rfcs/3668-async-closures.html#associated-types-of-asyncfn-traits-are-not-nameable
    pub async fn strategy(self, strategy: RetryStrategy) -> A::Out {
        self.run(strategy).await
    }

    /// The retry loop, repeating attempts until one is final or the strategy gives up.
    async fn run(mut self, strategy: RetryStrategy) -> A::Out {
        // the strategy's `max_age` is measured from the first attempt
        let started = tokio::time::Instant::now();
        // not `u8` like `max_attempts`, because attempts might be unbounded
        let mut attempt: u32 = 1;
        loop {
            let output = self.action.call().await;

            let retry_decision = self.predicate.check(&output);
            if !retry_decision.should_retry() {
                return output;
            }

            // a retry is wanted, but there's no budget left for it
            let Some(delay) = strategy.delay_for(attempt, started.elapsed()) else {
                tracing::debug!(attempt, "budget exhausted, returning last output");
                return self.predicate.exhausted(output);
            };
            // a floor above the backoff's ceiling can't be honored: retrying earlier is
            // pointless and waiting longer would stall a deadline-bound strategy
            let retry_after = retry_decision.retry_after();
            if retry_after.is_some_and(|retry_after| retry_after > strategy.max_delay()) {
                tracing::debug!(
                    attempt,
                    ?retry_after,
                    "floor exceeds the backoff's ceiling, giving up"
                );
                return output;
            }
            // added on top instead of `max`ed, so the floor is never undercut while the
            // backoff's growth and the jitter's spread survive it
            let delay = retry_after.map_or(delay, |retry_after| retry_after.saturating_add(delay));

            // the span provides `attempt` and `delay` as structured fields to anything
            // the callback logs, so it only has to log its own message
            let span = tracing::info_span!("retry_attempt", attempt, ?delay);
            span.in_scope(|| {
                self.inspect.inspect(RetryInspectorContext {
                    attempt,
                    next_delay: delay,
                    output: &output,
                });
            });

            // the failed output isn't needed anymore, so don't hold it through the sleep
            drop(output);

            tokio::time::sleep(delay).await;
            attempt = attempt.saturating_add(1);
        }
    }
}

// ==================== Retryable Action ====================

/// A function returning the future for a single attempt.
///
/// Implemented for every plain closure returning a future, i.e. `|| client.get(&url).send()`
/// as well as `|| async { .. }`. The attempt may borrow the closure's surroundings, and its
/// type stays nameable, so the caller's `Send` and `'static` requirements can look through it.
///
/// What the attempt can't borrow are the closure's own captures. Async closures
/// (`async || ..`) are deliberately not covered; attempts lending out data the closure
/// owns (usually `async move || ..`) need [`Lending`] instead.
#[diagnostic::on_unimplemented(
    message = "`{Self}` is not a retryable action",
    label = "expected `|| async {{ .. }}` or `Lending(async move || .. )`",
    note = "if you want to borrow data from the surroundings, use a plain closure: `retry(|| async {{ .. }})`",
    note = "if you own the data and want to lend it to each attempt, use a async closure: `retry(Lending(async move || .. ))`",
    note = "because each attempt needs a fresh future, you can't pass a future itself and need to pass a closure producing a future instead",
    note = "because the closure is called once per attempt, it can't consume its captures and needs to borrow or clone them instead"
)]
pub trait RetryableAction {
    /// The type an attempt resolves to.
    type Out;

    /// Get the future for a new attempt.
    fn call(&mut self) -> impl Future<Output = Self::Out>;
}

// `AsyncFnMut` would cover plain and lending closures alike, but its futures can't be
// named or bounded on stable (RFC 3668, see `strategy`), which composes badly with the
// callers' `Send`/`'static` requirements. Revisit this default if the language catches up.
// do_not_recommend: reporting this impl's nested `FnMut` obligation triggers rustc's own
// async-closure diagnostic, which would hide the `on_unimplemented` note pointing at `Lending`
#[diagnostic::do_not_recommend]
impl<A, F> RetryableAction for A
where
    A: FnMut() -> F,
    F: Future,
{
    type Out = F::Output;

    fn call(&mut self) -> impl Future<Output = F::Output> {
        self()
    }
}

/// Adapter for attempts borrowing the closure's captures.
///
/// An async closure may lend its captures to the attempt, so an `async move ||` closure
/// can own the data every attempt needs and lend it out instead of cloning it per attempt.
/// In exchange, the attempt's type is unnameable: whether it is `Send` has to be inferred,
/// which fails for attempts borrowing locals; use a plain closure for those.
///
/// ```
/// use service_bootstrap::retry::{Lending, RetryStrategy, retry};
///
/// # fn lending(client: reqwest::Client, url: String) {
/// tokio::spawn(async move {
///     retry(Lending(async move || client.get(&url).send().await))
///         .strategy(RetryStrategy::EXTERNAL)
///         .await
/// });
/// # }
/// ```
pub struct Lending<A>(pub A);

impl<A, O> RetryableAction for Lending<A>
where
    A: AsyncFnMut() -> O,
{
    type Out = O;

    fn call(&mut self) -> impl Future<Output = O> {
        self.0()
    }
}

// ==================== Inspect ====================

/// What is known about a failed attempt, passed to [`Retry::inspect_retry`]'s callback.
pub struct RetryInspectorContext<'a, O> {
    /// The attempt which just failed, starting at one.
    pub attempt: u32,
    /// How long the next attempt is delayed by.
    pub next_delay: Duration,
    /// The output which triggered the retry.
    pub output: &'a O,
}

/// Observes each failed attempt which gets another try.
pub trait RetryInspector<O> {
    /// Called with everything known about the failed attempt.
    fn inspect(&self, context: RetryInspectorContext<'_, O>);
}

/// Logs the retried attempt on `debug` level, the default for [`Retry`]'s `I` parameter.
///
/// Requires the output to be [`Debug`](fmt::Debug); outputs which aren't need a
/// callback via [`Retry::inspect_retry`].
pub struct DebugInspector;

impl<O> RetryInspector<O> for DebugInspector
where
    O: fmt::Debug,
{
    fn inspect(&self, context: RetryInspectorContext<'_, O>) {
        // `attempt` and `delay` are already fields on the surrounding span
        tracing::debug!(output = ?context.output, "retrying operation");
    }
}

/// Callback supplied via [`Retry::inspect_retry`].
pub struct CustomRetryInspector<F>(F);

impl<O, F> RetryInspector<O> for CustomRetryInspector<F>
where
    F: for<'ctx> Fn(RetryInspectorContext<'ctx, O>),
{
    fn inspect(&self, context: RetryInspectorContext<'_, O>) {
        self.0(context)
    }
}

// ==================== Tests ====================

#[cfg(test)]
mod tests {
    use std::num::NonZeroU8;
    use std::sync::Arc;
    use std::sync::Mutex;

    use super::*;

    fn assert_send(_: impl Future + Send) {}

    // constant 1ms and no jitter, so assertions can rely on exact, known delays
    fn fast_strategy(max_attempts: Option<NonZeroU8>) -> RetryStrategy {
        RetryStrategy::new(
            Backoff::Constant {
                delay: Duration::from_millis(1),
            },
            max_attempts,
        )
    }

    /// A first-try success is returned immediately, without further attempts.
    #[tokio::test(start_paused = true)]
    async fn success_is_not_retried() {
        let mut calls = 0_u32;
        let result = retry(Lending(async || {
            calls += 1;
            Ok::<_, ()>("done")
        }))
        .retry_if_error(|()| RetryDecision::Yes)
        .strategy(fast_strategy(NonZeroU8::new(3)))
        .await;

        assert_eq!(result, Ok("done"));
        assert_eq!(calls, 1);
    }

    /// Failed attempts are repeated until one succeeds.
    #[tokio::test(start_paused = true)]
    async fn retries_until_success() {
        let mut calls = 0_u32;
        let result = retry(Lending(async || {
            calls += 1;
            if calls < 3 { Err(calls) } else { Ok(calls) }
        }))
        .retry_if_error(|_| RetryDecision::Yes)
        .strategy(fast_strategy(NonZeroU8::new(8)))
        .await;

        assert_eq!(result, Ok(3));
    }

    /// Exhausting the budget returns the last attempt's output, after exactly
    /// `max_attempts` calls.
    #[tokio::test(start_paused = true)]
    async fn exhaustion_returns_last_output() {
        let mut calls = 0_u32;
        let result = retry(Lending(async || {
            calls += 1;
            Err::<(), _>(calls)
        }))
        .retry_if_error(|_| RetryDecision::Yes)
        .strategy(fast_strategy(NonZeroU8::new(3)))
        .await;

        // three attempts, the 3rd call's error comes back
        assert_eq!(result, Err(3));
    }

    /// The inspect callback runs once per retried attempt, never for the final success.
    #[tokio::test(start_paused = true)]
    async fn inspect_skips_success() {
        let seen = Arc::new(Mutex::new(Vec::new()));

        let mut calls = 0_u32;
        let result = retry(Lending(async || {
            calls += 1;
            if calls < 3 { Err(calls) } else { Ok(calls) }
        }))
        .retry_if_error(|_| RetryDecision::Yes)
        .inspect_retry({
            let seen = Arc::clone(&seen);
            move |ctx| seen.lock().unwrap().push((ctx.attempt, ctx.next_delay))
        })
        .strategy(fast_strategy(NonZeroU8::new(8)))
        .await;

        assert_eq!(result, Ok(3));
        // `next_delay` is the constant, unjittered 1ms
        let delay = Duration::from_millis(1);
        assert_eq!(*seen.lock().unwrap(), vec![(1, delay), (2, delay)]);
    }

    /// The inspect callback is not called for the failure which exhausts the budget.
    #[tokio::test(start_paused = true)]
    async fn inspect_skips_exhausting_failure() {
        let seen = Arc::new(Mutex::new(Vec::new()));

        let result = retry(|| async { Err::<(), _>("nope") })
            .retry_if_error(|_| RetryDecision::Yes)
            .inspect_retry({
                let seen = Arc::clone(&seen);
                move |ctx| seen.lock().unwrap().push(ctx.attempt)
            })
            .strategy(fast_strategy(NonZeroU8::new(3)))
            .await;

        assert_eq!(result, Err("nope"));
        // attempts 1 and 2 were retried, attempt 3 only had its output returned
        assert_eq!(*seen.lock().unwrap(), vec![1, 2]);
    }

    // constant 1ms delays like `fast_strategy`, but with a ceiling admitting a floor of
    // several seconds
    fn tall_strategy(max_attempts: Option<NonZeroU8>) -> RetryStrategy {
        RetryStrategy::new(
            Backoff::Linear {
                initial: Duration::from_millis(1),
                increment: Duration::ZERO,
                max: Duration::from_secs(10),
            },
            max_attempts,
        )
    }

    /// An [`After`](RetryDecision::After) floor is added on top of the backoff's delay,
    /// not `max`ed with it.
    #[tokio::test(start_paused = true)]
    async fn retry_after_adds_to_backoff() {
        let start = tokio::time::Instant::now();

        let mut calls = 0_u32;
        let result = retry(Lending(async || {
            calls += 1;
            if calls < 2 { Err(()) } else { Ok(()) }
        }))
        .retry_if_error(|()| RetryDecision::After(Duration::from_secs(5)))
        .strategy(tall_strategy(NonZeroU8::new(8)))
        .await;

        assert_eq!(result, Ok(()));
        // the paused clock advances by exactly one sleep: the 5s floor plus the 1ms backoff
        assert_eq!(
            start.elapsed(),
            Duration::from_secs(5) + Duration::from_millis(1)
        );
    }

    /// An [`After`](RetryDecision::After) floor above the backoff's largest delay ends the
    /// retry, so a server-sent `Retry-After` can't stall a short strategy.
    #[tokio::test(start_paused = true)]
    async fn retry_after_above_ceiling_gives_up() {
        let start = tokio::time::Instant::now();

        let mut calls = 0_u32;
        let result = retry(Lending(async || {
            calls += 1;
            Err::<(), _>(calls)
        }))
        .retry_if_error(|_| RetryDecision::After(Duration::from_secs(5)))
        .strategy(fast_strategy(NonZeroU8::new(8)))
        .await;

        // the first attempt's output comes back without waiting
        assert_eq!(result, Err(1));
        assert_eq!(start.elapsed(), Duration::ZERO);
    }

    /// Exhausting the budget tells the next layer not to retry, through the output's policy.
    #[cfg(feature = "grpc")]
    #[tokio::test(start_paused = true)]
    async fn exhaustion_pushes_back() {
        let result = retry(|| async { Err::<(), _>(tonic::Status::unavailable("")) })
            .strategy(fast_strategy(NonZeroU8::new(2)))
            .await;

        assert_eq!(result.unwrap_err().retry_decision(), RetryDecision::No);
    }

    /// A floor the server asked for outlives the budget, so the next layer still sees it.
    #[cfg(feature = "grpc")]
    #[tokio::test(start_paused = true)]
    async fn exhaustion_keeps_server_floor() {
        let floor = Duration::from_millis(5);
        let result = retry(|| async {
            Err::<(), _>(
                tonic::Status::unavailable("").with_retry_decision(RetryDecision::After(floor)),
            )
        })
        .strategy(tall_strategy(NonZeroU8::new(2)))
        .await;

        assert_eq!(
            result.unwrap_err().retry_decision(),
            RetryDecision::After(floor)
        );
    }

    /// Jitter randomizes the backoff's share of the delay, never the
    /// [`After`](RetryDecision::After) floor.
    #[tokio::test(start_paused = true)]
    async fn retry_after_floor_survives_jitter() {
        let floor = Duration::from_secs(5);

        let seen = Arc::new(Mutex::new(Vec::new()));
        let result = retry(|| async { Err::<(), ()>(()) })
            .retry_if_error(|()| RetryDecision::After(floor))
            .inspect_retry({
                let seen = Arc::clone(&seen);
                move |ctx| seen.lock().unwrap().push(ctx.next_delay)
            })
            .strategy(tall_strategy(NonZeroU8::new(8)).with_jitter(Jitter::Full))
            .await;

        assert_eq!(result, Err(()));
        let seen = seen.lock().unwrap();
        // 8 attempts produce 7 retried failures, the 8th is returned uninspected
        assert_eq!(seen.len(), 7);
        for delay in seen.iter() {
            assert!((floor..=floor + Duration::from_millis(1)).contains(delay));
        }
    }

    /// Borrowing locals must not cost the caller `Send`, that's the point of the plain
    /// closure default.
    #[test]
    fn default_attempt_stays_send() {
        async fn retried(client: reqwest::Client, url: String) {
            let _ = retry(|| client.get(&url).send())
                .strategy(RetryStrategy::EXTERNAL)
                .await;
        }

        // the future is only constructed, never polled, so this makes no request
        assert_send(retried(reqwest::Client::new(), String::new()));
    }

    /// An `async move ||` attempt owning its data stays `Send` despite lending.
    #[test]
    fn lending_attempt_stays_send() {
        async fn retried(client: reqwest::Client, url: String) {
            let _ = retry(Lending(async move || client.get(&url).send().await))
                .strategy(RetryStrategy::EXTERNAL)
                .await;
        }

        // the future is only constructed, never polled, so this makes no request
        assert_send(retried(reqwest::Client::new(), String::new()));
    }

    /// A custom predicate replaces an existing default policy and covers output types
    /// without one.
    #[test]
    fn custom_predicates_type_check() {
        // replaces the default policy of `Result<_, reqwest::Error>`
        let replaced = async {
            retry(|| async { reqwest::get("http://localhost").await?.error_for_status() })
                .retry_if(|output| match output {
                    Ok(_) => RetryDecision::Yes,
                    Err(_) => RetryDecision::No,
                })
                .strategy(RetryStrategy::EXTERNAL)
                .await
        };

        // `Elapsed` has no default policy, the predicate provides the decision
        let provided = async {
            retry(|| tokio::time::timeout(Duration::from_secs(5), async {}))
                .retry_if(|_output| RetryDecision::No)
                .strategy(RetryStrategy::EXTERNAL)
                .await
        };

        // the futures are only constructed, never polled, so nothing is requested
        let _ = (replaced, provided);
    }
}
