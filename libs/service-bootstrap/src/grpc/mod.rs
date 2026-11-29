//! Grpc implementation on top of [`tonic`] tailored to our needs
//!
//! See [`client`] or [`server`] for how to get started.

pub use tonic::Code as GrpcStatusCode;
pub use tonic::Request as GrpcRequest;
pub use tonic::Response as GrpcResponse;
pub use tonic::Status as GrpcStatus;

/// The maximum size of a single grpc message, in either direction.
///
/// `tonic`'s default of 4MB is too small for the unstreamed list responses
/// internal services exchange, so [`DispatchConfig`](server::dispatcher::DispatchConfig)
/// uses this instead.
pub const MAX_MESSAGE_SIZE: usize = 64 * 1024 * 1024;

/// Re-exports of "internal" crates
pub mod re_export {
    pub use tonic;
    pub use tonic_prost;
}

pub mod boxed;
pub mod client;
pub mod error;
pub mod server;
