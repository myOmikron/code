//! Handlers of the Switches
//!
//! A press goes to Node-RED as if someone stood at the wall. The app does
//! not know the lights' state, so it offers buttons rather than toggles.

use galvyn::core::Module;
use galvyn::core::re_exports::axum::extract::Path;
use galvyn::core::stuff::api_error::ApiError;
use galvyn::core::stuff::api_error::ApiResult;
use galvyn::core::stuff::api_json::ApiJson;
use galvyn::get;
use galvyn::post;
use tracing::warn;

use crate::house::Room;
use crate::http::handler_frontend::switches::schema::GetSwitchesResponse;
use crate::http::handler_frontend::switches::schema::PressResponse;
use crate::http::handler_frontend::switches::schema::PressSwitchRequest;
use crate::http::handler_frontend::switches::schema::RoomSwitches;
use crate::http::handler_frontend::switches::schema::SwitchActionSchema;
use crate::http::handler_frontend::switches::schema::SwitchPath;
use crate::http::handler_frontend::switches::schema::SwitchSchema;
use crate::modules::node_red::NodeRed;

/// The rooms with Switches and what the app can press on them
#[get("/")]
pub async fn get_switches() -> ApiJson<GetSwitchesResponse> {
    let rooms = Room::ALL
        .into_iter()
        .map(|room| RoomSwitches {
            room,
            switches: room
                .switches()
                .map(|id| SwitchSchema {
                    id,
                    actions: id
                        .actions()
                        .iter()
                        .map(|&(action, effect)| SwitchActionSchema { action, effect })
                        .collect(),
                })
                .collect(),
        })
        .filter(|room| !room.switches.is_empty())
        .collect();
    ApiJson(GetSwitchesResponse { rooms })
}

/// Press a button on a Switch
///
/// An Action the Switch does not offer is a bad request. `failed` names the
/// Switch when Node-RED did not take the press.
#[post("/{switch}")]
pub async fn press_switch(
    Path(SwitchPath { switch }): Path<SwitchPath>,
    ApiJson(request): ApiJson<PressSwitchRequest>,
) -> ApiResult<ApiJson<PressResponse>> {
    if !switch.offers(request.action) {
        return Err(ApiError::bad_request(
            "The switch does not offer this action",
        ));
    }

    let failed = match NodeRed::global().press(switch, request.action).await {
        Ok(()) => Vec::new(),
        Err(error) => {
            warn!(?switch, action = ?request.action, %error, "Press did not go through");
            vec![switch]
        }
    };
    Ok(ApiJson(PressResponse { failed }))
}

/// Press `off` on every Switch
///
/// The hallway goes back to motion control, as its `off` does.
#[post("/all-off")]
pub async fn press_all_off() -> ApiJson<PressResponse> {
    ApiJson(PressResponse {
        failed: NodeRed::global().all_off().await,
    })
}
