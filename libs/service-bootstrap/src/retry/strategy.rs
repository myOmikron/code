//! Retry budgets and delay timing: [`RetryStrategy`], [`Backoff`], and [`Jitter`].

use std::num::NonZeroU8;
use std::time::Duration;

use rand::RngExt;

/// How often and how fast to retry.
///
/// The budget counts *attempts*, not retries: `max_attempts` includes the first try,
/// so a strategy with three attempts makes at most three calls, i.e. two retries.
/// An additional wall-clock budget can be set via [`Self::with_max_age`].
#[derive(Debug, Clone, Copy)]
#[must_use]
pub struct RetryStrategy {
    backoff: Backoff,
    max_attempts: Option<NonZeroU8>,
    max_age: Option<Duration>,
    jitter: Jitter,
}

/// One strategy per situation we retry in, named for who waits on the call:
///
/// - [`HANDLER`](Self::HANDLER) for a caller with a deadline, be it a gRPC, HTTP or NATS
///   handler: few, quick retries which fit inside it.
/// - [`EXTERNAL`](Self::EXTERNAL) for a third party API called while a caller waits. Such
///   APIs recover slower and dislike being hammered, so the delays are seconds long and the
///   ceiling admits one rate limit floor, see
///   [`EXTERNAL_RATE_LIMITED_RETRY_AFTER`](crate::retry::EXTERNAL_RATE_LIMITED_RETRY_AFTER).
/// - [`BACKGROUND`](Self::BACKGROUND) for a loop nobody waits on, e.g. a timer or a relaunch.
///   Its first retry is quick, since a network hiccup is over immediately, and it lasts long
///   enough to give a rescheduled pod some time to come back.
/// - [`REDELIVERY`](Self::REDELIVERY) for retries whose waiting is free: NATS messages
///   redelivered to a route after the handler's own retries gave up (the message just waits
///   in its stream), and unbounded background loops restoring something mandatory.
///
/// Outage coverage belongs to redelivery: an in-process strategy only has to outlast a
/// hiccup, anything longer runs into the caller's deadline or the route's timeout.
impl RetryStrategy {
    /// A caller with a deadline can only afford a few retries.
    pub const HANDLER_MAX_ATTEMPTS: NonZeroU8 = NonZeroU8::new(3).unwrap();

    /// 200ms, 400ms, tried [`Self::HANDLER_MAX_ATTEMPTS`] times.
    ///
    /// The 1s ceiling only matters for custom strategies retrying more often, and admits
    /// the floor an internal service asks for when it rate limits us.
    ///
    /// [`Jitter::Equal`], because the short delays shouldn't be randomized down to nothing.
    pub const HANDLER: Self = Self::new(
        Backoff::Exponential {
            initial: Duration::from_millis(200),
            max: Duration::from_secs(1),
        },
        Some(Self::HANDLER_MAX_ATTEMPTS),
    )
    .with_jitter(Jitter::Equal);

    /// 1s, 2s, tried three times, the 5s ceiling admits the external rate limit floor.
    ///
    /// [`Jitter::Equal`], to spread out the load on a struggling external service without
    /// randomizing the hiccup coverage away.
    pub const EXTERNAL: Self = Self::new(
        Backoff::Exponential {
            initial: Duration::from_secs(1),
            max: Duration::from_secs(5),
        },
        Some(NonZeroU8::new(3).unwrap()),
    )
    .with_jitter(Jitter::Equal);

    /// 500ms, 1s, 2s, ..., up to 15s, tried eight times: about 45s, which gives a
    /// rescheduled pod some time to come back.
    ///
    /// [`Jitter::Equal`], because the short delays shouldn't be randomized down to nothing,
    /// which would hammer a service which just came back.
    pub const BACKGROUND: Self = Self::new(
        Backoff::Exponential {
            initial: Duration::from_millis(500),
            max: Duration::from_secs(15),
        },
        Some(NonZeroU8::new(8).unwrap()),
    )
    .with_jitter(Jitter::Equal);

    /// 1min, 2min, 4min, ..., up to 1h, tried twelve times: roughly six hours, enough to
    /// ride out an hours-long outage of the target service.
    ///
    /// [`Jitter::Equal`], so a redelivery is never scheduled right back into the failure
    /// it just hit.
    pub const REDELIVERY: Self = Self::new(
        Backoff::Exponential {
            initial: Duration::from_mins(1),
            max: Duration::from_hours(1),
        },
        Some(NonZeroU8::new(12).unwrap()),
    )
    .with_jitter(Jitter::Equal);

    /// Retry with the given backoff and no [`Jitter`], `max_attempts` counts the first
    /// try as well and [`None`] retries indefinitely.
    ///
    /// # Panics
    ///
    /// If the backoff is invalid, see `Backoff::assert_valid`. Called in a `const`,
    /// this panic happens at compile time.
    pub const fn new(backoff: Backoff, max_attempts: Option<NonZeroU8>) -> Self {
        backoff.assert_valid();

        Self {
            backoff,
            max_attempts,
            max_age: None,
            jitter: Jitter::None,
        }
    }

    /// Retry once per step, waiting the step's duration, without [`Jitter`].
    ///
    /// The attempt budget follows from the steps: `steps.len()` retries, i.e.
    /// `steps.len() + 1` attempts.
    ///
    /// # Panics
    ///
    /// If there are more than 254 steps or the backoff is invalid, see
    /// `Backoff::assert_valid`. Called in a `const`, this panic happens at compile time.
    pub const fn stepped(steps: &'static [Duration]) -> Self {
        assert!(
            steps.len() < u8::MAX as usize,
            "too many steps for the attempt budget"
        );
        Self::new(
            Backoff::Steps { steps },
            NonZeroU8::new(steps.len() as u8 + 1),
        )
    }

    /// Drop the attempt budget and keep retrying with this strategy's backoff forever.
    ///
    /// For background loops which restore something mandatory (an access token, a
    /// subprocess) and have no caller to report failure to.
    pub const fn unbounded(self) -> Self {
        Self {
            max_attempts: None,
            ..self
        }
    }

    /// Randomize the backoff's delays, see [`Jitter`].
    pub const fn with_jitter(self, jitter: Jitter) -> Self {
        Self { jitter, ..self }
    }

    /// Give up once the operation has been failing for `max_age`, on top of `max_attempts`.
    pub const fn with_max_age(self, max_age: Duration) -> Self {
        Self {
            max_age: Some(max_age),
            ..self
        }
    }

    /// The jittered delay before the retry following failed attempt number `attempt`
    /// (starting at one), or [`None`] once the attempt or age budget is exhausted.
    ///
    /// `age` is how long the operation has been failing, checked against
    /// [`with_max_age`](Self::with_max_age)'s budget (if any).
    ///
    /// This is the timing [`retry`](crate::retry::retry)'s own loop runs on, measuring
    /// `age` from its first attempt; callers driving their retries externally (e.g.
    /// rescheduling a NATS message) can use it to share a strategy's semantics.
    #[must_use]
    pub fn delay_for(&self, attempt: u32, age: Duration) -> Option<Duration> {
        if self
            .max_attempts
            .is_some_and(|max| attempt >= u32::from(max.get()))
        {
            return None;
        }
        if self.max_age.is_some_and(|max_age| age > max_age) {
            return None;
        }

        // the backoff's delays are indexed by the retries taken before them
        let delay = self.backoff.delay(attempt.saturating_sub(1));
        Some(self.jitter.apply(delay))
    }

    /// The largest single delay the backoff can produce, before jitter.
    ///
    /// [`retry`](crate::retry::retry) gives up on a
    /// [`RetryDecision::After`](crate::retry::RetryDecision::After) floor above it, so a
    /// server's `Retry-After` can't stall a deadline-bound strategy beyond its own delays.
    #[must_use]
    pub fn max_delay(&self) -> Duration {
        self.backoff.max_delay()
    }
}

/// How the delay between attempts is computed.
#[derive(Debug, Clone, Copy)]
pub enum Backoff {
    /// Wait the same `delay` before every retry.
    Constant {
        /// The delay before every retry.
        delay: Duration,
    },
    /// Grow the delay by `increment` after every attempt: `initial + increment * retry`.
    Linear {
        /// The delay before the first retry.
        initial: Duration,
        /// Added to the delay for every further attempt.
        increment: Duration,
        /// Upper bound for a single delay, [`Duration::MAX`] to not bound it.
        max: Duration,
    },
    /// Double the delay after every attempt: `initial * 2 ^ retry`.
    Exponential {
        /// The delay before the first retry.
        initial: Duration,
        /// Upper bound for a single delay, [`Duration::MAX`] to not bound it.
        max: Duration,
    },
    /// Wait the explicitly given delays one after another.
    Steps {
        /// The delay before each retry, the last one repeating for further retries.
        steps: &'static [Duration],
    },
}

impl Backoff {
    /// Panics if the backoff's delays are inconsistent, at compile time in a `const`:
    ///
    /// ```compile_fail
    /// use std::time::Duration;
    ///
    /// use service_bootstrap::retry::{Backoff, RetryStrategy};
    ///
    /// // `initial` exceeds `max`
    /// const INVALID: RetryStrategy = RetryStrategy::new(
    ///     Backoff::Exponential {
    ///         initial: Duration::from_secs(60),
    ///         max: Duration::from_secs(1),
    ///     },
    ///     None,
    /// );
    /// ```
    const fn assert_valid(self) {
        match self {
            Backoff::Constant { delay } => {
                assert!(!delay.is_zero(), "a zero delay would retry in a hot loop");
            }
            Backoff::Linear {
                initial,
                increment,
                max,
            } => {
                assert!(
                    initial.as_nanos() <= max.as_nanos(),
                    "initial delay exceeds max delay"
                );
                assert!(
                    !initial.is_zero() || !increment.is_zero(),
                    "an all-zero backoff would retry in a hot loop"
                );
            }
            Backoff::Exponential { initial, max } => {
                assert!(
                    initial.as_nanos() <= max.as_nanos(),
                    "initial delay exceeds max delay"
                );
                // doubling zero stays zero, so the delay would never grow
                assert!(
                    !initial.is_zero(),
                    "a zero initial delay would retry in a hot loop"
                );
            }
            Backoff::Steps { steps } => {
                assert!(
                    !steps.is_empty(),
                    "a step table without delays has no delays"
                );
                // earlier steps run once each, only the repeated last one can hot-loop
                assert!(
                    !steps[steps.len() - 1].is_zero(),
                    "a zero final step would retry in a hot loop"
                );
            }
        }
    }

    /// The delay to wait before retry number `retry` (starting at zero), bounded by the
    /// backoff's `max`.
    #[must_use]
    pub fn delay(self, retry: u32) -> Duration {
        match self {
            Backoff::Constant { delay } => delay,
            Backoff::Linear {
                initial,
                increment,
                max,
            } => initial
                .saturating_add(increment.saturating_mul(retry))
                .min(max),
            Backoff::Exponential { initial, max } => {
                let factor = 1u32.checked_shl(retry).unwrap_or(u32::MAX);
                initial.saturating_mul(factor).min(max)
            }
            Backoff::Steps { steps } => {
                steps.get(retry as usize).copied().unwrap_or_else(|| {
                    // repeat the last step for retries beyond the table
                    steps.last().copied().unwrap_or(Duration::ZERO)
                })
            }
        }
    }

    /// The largest delay this backoff can produce, before jitter.
    #[must_use]
    pub fn max_delay(self) -> Duration {
        match self {
            Backoff::Constant { delay } => delay,
            Backoff::Linear { max, .. } | Backoff::Exponential { max, .. } => max,
            Backoff::Steps { steps } => steps
                .iter()
                .copied()
                .max()
                .expect("assert_valid rejects empty step tables"),
        }
    }
}

/// Randomization of the [`Backoff`]'s delays, so callers failing at the same time don't
/// retry in lockstep and keep overloading the service they're waiting for.
#[derive(Debug, Clone, Copy)]
pub enum Jitter {
    /// Use the [`Backoff`]'s delay unchanged.
    None,
    /// Pick uniformly from `0..=delay`.
    Full,
    /// Pick uniformly from `delay / 2..=delay`, so the delay never collapses to zero.
    Equal,
}

impl Jitter {
    /// Randomize a single delay of a [`Backoff`].
    ///
    /// The result never exceeds `delay`, i.e. it stays within the backoff's upper bound.
    #[must_use]
    pub fn apply(self, delay: Duration) -> Duration {
        let factor = match self {
            // don't consume randomness if there's nothing to randomize
            Jitter::None => return delay,
            Jitter::Full => rand::rng().random_range(0.0..=1.0),
            Jitter::Equal => rand::rng().random_range(0.5..=1.0),
        };

        // `factor` is at most one, but a delay near `Duration::MAX` can still round out of
        // range through the float round-trip, so fall back to the unjittered delay
        Duration::try_from_secs_f64(delay.as_secs_f64() * factor).unwrap_or(delay)
    }
}

#[cfg(test)]
mod tests {
    use std::time::Duration;

    use super::*;

    /// The delay follows the backoff's formula and never exceeds its `max`.
    #[test]
    fn backoff_delay_is_bounded() {
        let constant = Backoff::Constant {
            delay: Duration::from_secs(3),
        };
        assert_eq!(constant.delay(0), Duration::from_secs(3));
        assert_eq!(constant.delay(9), Duration::from_secs(3));

        let linear = Backoff::Linear {
            initial: Duration::from_secs(1),
            increment: Duration::from_secs(2),
            max: Duration::from_secs(6),
        };
        assert_eq!(linear.delay(0), Duration::from_secs(1));
        assert_eq!(linear.delay(1), Duration::from_secs(3));
        assert_eq!(linear.delay(2), Duration::from_secs(5));
        assert_eq!(linear.delay(3), Duration::from_secs(6)); // bounded by `max`

        let exponential = Backoff::Exponential {
            initial: Duration::from_secs(1),
            max: Duration::from_secs(4),
        };
        assert_eq!(exponential.delay(0), Duration::from_secs(1));
        assert_eq!(exponential.delay(1), Duration::from_secs(2));
        assert_eq!(exponential.delay(2), Duration::from_secs(4));

        // no matter how large `retry` gets
        assert_eq!(linear.delay(u32::MAX), Duration::from_secs(6));
        assert_eq!(exponential.delay(u32::MAX), Duration::from_secs(4));
    }

    /// A jittered delay stays within its variant's documented range.
    #[test]
    fn jitter_stays_in_range() {
        let delay = Duration::from_secs(4);

        assert_eq!(Jitter::None.apply(delay), delay);
        for _ in 0..1000 {
            assert!((Duration::ZERO..=delay).contains(&Jitter::Full.apply(delay)));
            assert!((delay / 2..=delay).contains(&Jitter::Equal.apply(delay)));
        }
    }
}
