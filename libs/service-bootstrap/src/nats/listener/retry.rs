//! Determines should a message be retried and how long to wait before retrying.

use std::time::Duration;

use o2o::o2o;
use time::OffsetDateTime;

use crate::nats::listener::OwnedInfo;
use crate::retry::RetryStrategy;

/// Parts of a message a [`RetryStrategy`] gets access to
#[derive(Debug, o2o)]
#[from_ref(OwnedInfo)]
pub struct RetryContext {
    /// The number of delivery attempts for this message
    pub delivered: i64,

    /// the time that this message was received by the server from its publisher
    pub published: OffsetDateTime,
}

impl RetryContext {
    /// Evaluates a [`RetryStrategy`] for this concrete message.
    ///
    /// The strategy's `max_age` is measured from the message's publish time.
    pub fn evaluate(&self, strategy: &RetryStrategy) -> RetryResult {
        // `delivered` counts attempts starting at one, like the strategy does
        let attempt = u32::try_from(self.delivered).unwrap_or(u32::MAX).max(1);
        let age = OffsetDateTime::now_utc() - self.published;
        // a publish time in the future just means the message is young
        let age = Duration::try_from(age).unwrap_or(Duration::ZERO);

        match strategy.delay_for(attempt, age) {
            Some(delay) => RetryResult::RetryIn(delay),
            None => RetryResult::Dlq,
        }
    }
}

/// Output of evaluating a [`RetryStrategy`] for a message
pub enum RetryResult {
    /// The message should be retried
    RetryIn(Duration),

    /// The message should not be retried
    Dlq,
}
