//! Sessions for the module's own tests
//!
//! galvyn builds a [`Session`] only inside its session layer, so the tests send
//! a request through the layer and keep the session it hands the handler.

use std::convert::Infallible;

use galvyn::core::re_exports::axum::body::Body;
use galvyn::core::re_exports::axum::http::Request;
use galvyn::core::re_exports::axum::http::Response;
use galvyn::core::re_exports::axum::http::header;
use galvyn::core::session::Session;
use galvyn::core::session::config::SessionConfig;
use galvyn::core::session::service::SessionManagerLayer;
use galvyn::core::session::session::Id;
use tower::Layer;
use tower::ServiceExt;
use tower::service_fn;

/// A fresh browser session
pub(crate) async fn session() -> Session {
    session_in(&SessionManagerLayer::memory(SessionConfig::default()), None).await
}

/// The session `layer` opens for a browser sending `id` as its session cookie
pub(crate) async fn session_in(layer: &SessionManagerLayer, id: Option<Id>) -> Session {
    let mut request = Request::builder();
    if let Some(id) = id {
        let name = SessionConfig::default().name;
        request = request.header(header::COOKIE, format!("{name}={id}"));
    }
    let request = request.body(Body::empty()).expect("a valid request");

    let handler = service_fn(async |request: Request<Body>| {
        let mut response = Response::new(Body::empty());
        response
            .extensions_mut()
            .extend(request.extensions().clone());
        Ok::<_, Infallible>(response)
    });
    let Ok(response) = layer.layer(handler).oneshot(request).await;
    response
        .extensions()
        .get::<Session>()
        .cloned()
        .expect("the layer adds a session")
}
