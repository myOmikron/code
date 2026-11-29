//! Global module holding the http client for Node-RED
//!
//! Node-RED drives the lights: it bridges the Switches' MQTT messages to the
//! bulbs. The app presses a Switch the same way through Node-RED's http
//! endpoint, see `services/home-automation/docs/node-red.md`.

use std::time::Duration;

use galvyn::core::InitError;
use galvyn::core::Module;
use galvyn::core::PreInitError;
use serde::Serialize;
use service_bootstrap::http::client::PropagateTrace;
use thiserror::Error;
use tracing::warn;
use url::Url;

use crate::house::SwitchAction;
use crate::house::SwitchId;

/// How long a connection attempt to Node-RED may take
///
/// Node-RED sits in the same network: if it does not accept within this, it
/// is down.
const CONNECT_TIMEOUT: Duration = Duration::from_secs(3);

/// Upper bound on one press, Node-RED answers before the lights have switched
const REQUEST_TIMEOUT: Duration = Duration::from_secs(5);

/// Global module wrapping the pooled http client for Node-RED
pub struct NodeRed {
    base_url: Url,
    client: reqwest::Client,
}

/// Setup for [`NodeRed`]
#[derive(Debug, Default)]
pub struct NodeRedSetup {
    /// Base url of Node-RED's http endpoints, must be set
    pub base_url: Option<Url>,
}

/// Node-RED did not take a press
#[derive(Debug, Error)]
pub enum PressError {
    /// Node-RED cannot be reached or did not answer in time
    #[error("Node-RED is unreachable: {0}")]
    Unreachable(#[source] reqwest::Error),
    /// Node-RED answered, but refused the press
    #[error("Node-RED refused the press with {0}")]
    Refused(reqwest::StatusCode),
}

/// The body of a press
#[derive(Serialize)]
struct PressRequest {
    action: SwitchAction,
}

impl Module for NodeRed {
    type Setup = NodeRedSetup;
    type PreInit = NodeRed;

    async fn pre_init(setup: Self::Setup) -> Result<Self::PreInit, PreInitError> {
        let base_url = setup
            .base_url
            .ok_or("base_url must be set in NodeRedSetup")?;
        Ok(NodeRed::new(base_url)
            .map_err(|e| format!("Failed to build the Node-RED http client: {e}"))?)
    }

    type Dependencies = ();

    async fn init(
        pre_init: Self::PreInit,
        _dependencies: &mut Self::Dependencies,
    ) -> Result<Self, InitError> {
        Ok(pre_init)
    }
}

impl NodeRed {
    /// A client for the Node-RED at `base_url`
    pub fn new(base_url: Url) -> reqwest::Result<Self> {
        let client = reqwest::Client::builder()
            .connect_timeout(CONNECT_TIMEOUT)
            .timeout(REQUEST_TIMEOUT)
            .build()?;
        Ok(Self { base_url, client })
    }

    /// Press `action` on `switch`, as if someone stood at the wall
    pub async fn press(&self, switch: SwitchId, action: SwitchAction) -> Result<(), PressError> {
        let mut url = self.base_url.clone();
        url.path_segments_mut()
            .expect("an http url has path segments")
            .pop_if_empty()
            .push("switches")
            .push(switch.node_red_id());

        let response = self
            .client
            .post(url)
            .json(&PressRequest { action })
            .propagate_trace()
            .send()
            .await
            .map_err(PressError::Unreachable)?;

        let status = response.status();
        if status.is_success() {
            Ok(())
        } else {
            Err(PressError::Refused(status))
        }
    }
}

impl NodeRed {
    /// Press `off` on every Switch at once
    ///
    /// Answers the Switches whose press failed, each logged. The hallway goes
    /// back to motion control rather than dark, as its `off` does.
    pub async fn all_off(&self) -> Vec<SwitchId> {
        let presses = SwitchId::ALL.map(|switch| async move {
            let pressed = self.press(switch, SwitchAction::Off).await;
            (switch, pressed)
        });
        futures::future::join_all(presses)
            .await
            .into_iter()
            .filter_map(|(switch, pressed)| {
                let error = pressed.err()?;
                warn!(?switch, %error, "Switch did not turn off");
                Some(switch)
            })
            .collect()
    }
}

#[cfg(test)]
mod tests {
    use std::net::Ipv4Addr;
    use std::sync::Arc;
    use std::sync::Mutex;

    use galvyn::core::re_exports::axum;
    use galvyn::core::re_exports::axum::Json;
    use galvyn::core::re_exports::axum::Router;
    use galvyn::core::re_exports::axum::extract::Path;
    use galvyn::core::re_exports::axum::extract::State;
    use galvyn::core::re_exports::axum::http::StatusCode;
    use galvyn::core::re_exports::axum::routing::post;
    use serde_json::Value;
    use tokio::net::TcpListener;

    use super::*;

    type Presses = Arc<Mutex<Vec<(String, Value)>>>;

    /// A fake Node-RED under `/prefix` that records every press and answers `status`
    async fn fake_node_red(status: StatusCode) -> (Url, Presses) {
        let presses = Presses::default();
        let listener = TcpListener::bind((Ipv4Addr::LOCALHOST, 0))
            .await
            .expect("bind the fake Node-RED");
        let url = Url::parse(&format!(
            "http://{}/prefix/",
            listener.local_addr().expect("local address")
        ))
        .expect("valid url");

        let router = Router::new()
            .route(
                "/prefix/switches/{switch}",
                post(
                    move |State(presses): State<Presses>,
                          Path(switch): Path<String>,
                          Json(body): Json<Value>| async move {
                        presses.lock().expect("not poisoned").push((switch, body));
                        status
                    },
                ),
            )
            .with_state(presses.clone());
        tokio::spawn(async move { axum::serve(listener, router).await });

        (url, presses)
    }

    #[tokio::test]
    async fn press_posts_the_action_to_the_switch() {
        let (url, presses) = fake_node_red(StatusCode::NO_CONTENT).await;
        let node_red = NodeRed::new(url).expect("client");

        node_red
            .press(SwitchId::KitchenCounter, SwitchAction::ArrowLeftClick)
            .await
            .expect("press succeeds");

        let presses = presses.lock().expect("not poisoned");
        assert_eq!(
            *presses,
            [(
                "kueche_ab".to_string(),
                serde_json::json!({ "action": "arrow_left_click" })
            )]
        );
    }

    #[tokio::test]
    async fn refusal_is_an_error() {
        let (url, _) = fake_node_red(StatusCode::NOT_FOUND).await;
        let node_red = NodeRed::new(url).expect("client");

        let error = node_red
            .press(SwitchId::Bedroom, SwitchAction::On)
            .await
            .expect_err("press is refused");
        assert!(
            matches!(error, PressError::Refused(status) if status == reqwest::StatusCode::NOT_FOUND)
        );
    }

    #[tokio::test]
    async fn all_off_presses_off_everywhere() {
        let (url, presses) = fake_node_red(StatusCode::NO_CONTENT).await;
        let node_red = NodeRed::new(url).expect("client");

        assert_eq!(node_red.all_off().await, []);

        let mut switches: Vec<_> = presses
            .lock()
            .expect("not poisoned")
            .iter()
            .map(|(switch, body)| {
                assert_eq!(*body, serde_json::json!({ "action": "off" }));
                switch.clone()
            })
            .collect();
        switches.sort();
        assert_eq!(switches, ["flur", "kueche", "kueche_ab", "sz", "wz"]);
    }

    #[tokio::test]
    async fn all_off_names_the_failed_switches() {
        let (url, _) = fake_node_red(StatusCode::INTERNAL_SERVER_ERROR).await;
        let node_red = NodeRed::new(url).expect("client");

        assert_eq!(node_red.all_off().await, SwitchId::ALL);
    }

    #[tokio::test]
    async fn unreachable_is_an_error() {
        let listener = TcpListener::bind((Ipv4Addr::LOCALHOST, 0))
            .await
            .expect("bind a port");
        let url = Url::parse(&format!(
            "http://{}",
            listener.local_addr().expect("local address")
        ))
        .expect("valid url");
        drop(listener);
        let node_red = NodeRed::new(url).expect("client");

        let error = node_red
            .press(SwitchId::Hallway, SwitchAction::Off)
            .await
            .expect_err("nobody listens");
        assert!(matches!(error, PressError::Unreachable(_)));
    }
}
