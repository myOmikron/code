//! Tracing of the requests a grpc server handles.

use galvyn::core::re_exports::tracing_opentelemetry::OpenTelemetrySpanExt;
use galvyn::tracing::opentelemetry::headers_to_context;
use http::Request;
use tower_http::trace::DefaultOnFailure;
use tower_http::trace::GrpcMakeClassifier;
use tower_http::trace::MakeSpan;
use tower_http::trace::TraceLayer;
use tracing::Level;
use tracing::Span;
use tracing::info_span;
use tracing::warn;

/// The layer tracing every request a [`GrpcServer`](super::GrpcServer) handles.
///
/// Tests serving a [`GrpcService`](super::GrpcService) without the module apply it as well,
/// so their requests are traced like in production.
pub fn trace_layer() -> TraceLayer<GrpcMakeClassifier, GrpcMakeSpan> {
    TraceLayer::new_for_grpc()
        .make_span_with(GrpcMakeSpan)
        .on_failure(DefaultOnFailure::new().level(Level::DEBUG))
}

/// [`MakeSpan`] implementation creating the span every grpc handler is instrumented with.
#[derive(Copy, Clone, Debug)]
pub struct GrpcMakeSpan;
impl<B> MakeSpan<B> for GrpcMakeSpan {
    fn make_span(&mut self, request: &Request<B>) -> Span {
        let path = request.uri().path();
        let (service, method) = path
            .strip_prefix('/')
            .unwrap_or(path)
            .split_once('/')
            .unwrap_or(("unknown", "unknown"));

        let span = info_span!(
            "grpc-request",
            otel.name = %format_args!("Recv.{service}.{method}"),
            otel.kind = "server",
            http.uri = %request.uri(),
            http.path = request.uri().path(),
            grpc.service = service,
            grpc.method = method,
        );

        if let Err(error) = span.set_parent(headers_to_context(request.headers())) {
            warn!(%error, "Failed to set parent trace");
        }

        span
    }
}
