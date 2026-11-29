//! Request span for browser-facing routers

use std::time::Duration;

use galvyn::core::re_exports::axum::body::Body;
use galvyn::core::re_exports::axum::extract::MatchedPath;
use galvyn::core::re_exports::axum::http::Request;
use galvyn::core::re_exports::axum::http::Response;
use tower_http::classify::ServerErrorsAsFailures;
use tower_http::classify::SharedClassifier;
use tower_http::trace::DefaultOnRequest;
use tower_http::trace::DefaultOnResponse;
use tower_http::trace::OnResponse;
use tower_http::trace::TraceLayer;
use tracing::Span;
use tracing::field::Empty;
use tracing::info_span;
use tracing::record_all;

/// The [`TraceLayer`] returned by [`trace_layer`]
pub type RequestTraceLayer = TraceLayer<
    SharedClassifier<ServerErrorsAsFailures>,
    fn(&Request<Body>) -> Span,
    DefaultOnRequest,
    RecordStatus,
>;

/// A [`TraceLayer`] whose request span is named `<method> <route>`, e.g.
/// `GET /api/frontend/v1/collections/{uuid}`
///
/// Apply it outside the session layer: `tower-sessions` opens an INFO span `call` per request,
/// which would otherwise be the root of the trace. galvyn's own `TraceLayer` creates its span at
/// DEBUG and is filtered out by default.
pub fn trace_layer() -> RequestTraceLayer {
    TraceLayer::new_for_http()
        .make_span_with(make_span as fn(&Request<Body>) -> Span)
        .on_response(RecordStatus)
}

/// [`OnResponse`] writing the response's status into the span [`trace_layer`] opened
///
/// A server error marks the span as failed, as the OpenTelemetry HTTP conventions ask for; a
/// client error is the client's fault and leaves it unset.
#[derive(Copy, Clone, Debug)]
pub struct RecordStatus;

impl<B> OnResponse<B> for RecordStatus {
    fn on_response(self, response: &Response<B>, latency: Duration, span: &Span) {
        record_all!(
            span,
            otel.status_code = response.status().is_server_error().then_some("error"),
            http.response.status_code = response.status().as_u16(),
        );
        DefaultOnResponse::default().on_response(response, latency, span);
    }
}

fn make_span(request: &Request<Body>) -> Span {
    let route = request
        .extensions()
        .get::<MatchedPath>()
        .map(MatchedPath::as_str);
    info_span!(
        "request",
        otel.name = span_name(request),
        otel.kind = "server",
        otel.status_code = Empty, // set by `RecordStatus`
        http.response.status_code = Empty, // set by `RecordStatus`
        http.request.method = %request.method(),
        http.route = route,
        url.path = request.uri().path(),
    )
}

/// The span name the OpenTelemetry HTTP conventions ask for: the method, then the route template
/// rather than the path, so requests to the same handler share a name
fn span_name<B>(request: &Request<B>) -> String {
    match request.extensions().get::<MatchedPath>() {
        Some(route) => format!("{} {}", request.method(), route.as_str()),
        None => request.method().to_string(),
    }
}

#[cfg(test)]
mod tests {
    use std::sync::Arc;
    use std::sync::Mutex;

    use galvyn::core::re_exports::axum::Router;
    use galvyn::core::re_exports::axum::http::StatusCode;
    use galvyn::core::re_exports::axum::middleware::Next;
    use galvyn::core::re_exports::axum::middleware::from_fn;
    use galvyn::core::re_exports::axum::response::Response;
    use galvyn::core::re_exports::axum::routing::get;
    use tower::ServiceExt;
    use tracing::Subscriber;
    use tracing::field::Field;
    use tracing::field::Visit;
    use tracing::span::Id;
    use tracing::span::Record;
    use tracing_subscriber::Layer;
    use tracing_subscriber::layer::Context;
    use tracing_subscriber::layer::SubscriberExt;

    use super::*;

    async fn record_name(request: Request<Body>, next: Next) -> Response {
        let name = span_name(&request);
        let mut response = next.run(request).await;
        response
            .headers_mut()
            .insert("span-name", name.parse().unwrap());
        response
    }

    async fn name_for(uri: &str) -> String {
        let router = Router::new()
            .nest(
                "/api",
                Router::new().route("/items/{uuid}", get(|| async {})),
            )
            .layer(from_fn(record_name));
        let response = router
            .oneshot(Request::get(uri).body(Body::empty()).unwrap())
            .await
            .unwrap();
        response.headers()["span-name"].to_str().unwrap().to_owned()
    }

    /// A layer on the outer router sees the full route template of a nested route.
    #[tokio::test]
    async fn names_by_nested_route() {
        assert_eq!(name_for("/api/items/42").await, "GET /api/items/{uuid}");
    }

    /// Without a matching route the path stays out of the name, it is unbounded.
    #[tokio::test]
    async fn unmatched_is_method_only() {
        assert_eq!(name_for("/nope").await, "GET");
    }

    /// Collects every field recorded on a span after its creation
    #[derive(Clone, Default)]
    struct Recorded(Arc<Mutex<Vec<String>>>);

    impl<S: Subscriber> Layer<S> for Recorded {
        fn on_record(&self, _: &Id, values: &Record<'_>, _: Context<'_, S>) {
            struct Fields<'a>(&'a mut Vec<String>);
            impl Visit for Fields<'_> {
                fn record_debug(&mut self, field: &Field, value: &dyn std::fmt::Debug) {
                    self.0.push(format!("{}={value:?}", field.name()));
                }
                fn record_str(&mut self, field: &Field, value: &str) {
                    self.0.push(format!("{}={value}", field.name()));
                }
            }
            values.record(&mut Fields(&mut self.0.lock().unwrap()));
        }
    }

    async fn recorded_for(status: StatusCode) -> Vec<String> {
        let recorded = Recorded::default();
        let _guard =
            tracing::subscriber::set_default(tracing_subscriber::registry().with(recorded.clone()));
        Router::new()
            .route("/", get(move || async move { status }))
            .layer(trace_layer())
            .oneshot(Request::get("/").body(Body::empty()).unwrap())
            .await
            .unwrap();
        recorded.0.lock().unwrap().clone()
    }

    /// A server error marks the span as failed and names the status.
    #[tokio::test]
    async fn server_error_fails_the_span() {
        let recorded = recorded_for(StatusCode::INTERNAL_SERVER_ERROR).await;
        assert!(
            recorded.contains(&"otel.status_code=error".into()),
            "{recorded:?}"
        );
        assert!(
            recorded.contains(&"http.response.status_code=500".into()),
            "{recorded:?}"
        );
    }

    /// A client error is the client's fault, the span only gets the status.
    #[tokio::test]
    async fn client_error_leaves_the_span_ok() {
        let recorded = recorded_for(StatusCode::NOT_FOUND).await;
        assert!(
            !recorded
                .iter()
                .any(|field| field.starts_with("otel.status_code")),
            "{recorded:?}"
        );
        assert!(
            recorded.contains(&"http.response.status_code=404".into()),
            "{recorded:?}"
        );
    }
}
