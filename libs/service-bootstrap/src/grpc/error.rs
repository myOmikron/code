//! Maps transport errors onto gRPC statuses.

use tracing::debug;

/// Logs the error and maps it to a `Status`, naming the `api` in the message.
///
/// Only a request that never left becomes `Unavailable`, so a caller retrying that code
/// can't duplicate it. A timeout becomes `DeadlineExceeded`, since the api might have
/// processed the request before we gave up waiting. Everything else becomes `Unknown`.
pub fn map_reqwest_error(error: &reqwest::Error, api: &str) -> tonic::Status {
    debug!(error.display = %error, error.debug = ?error, api, "Could not reach the api");
    if error.is_connect() {
        tonic::Status::unavailable(format!("{api} unreachable"))
    } else if error.is_timeout() {
        tonic::Status::deadline_exceeded(format!("{api} did not answer in time"))
    } else {
        tonic::Status::unknown(format!("{api} request failed"))
    }
}
