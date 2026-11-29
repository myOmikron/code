//! Request/response schemas of the switch handlers

use galvyn::core::re_exports::schemars;
use galvyn::core::re_exports::schemars::JsonSchema;
use serde::Deserialize;
use serde::Serialize;

use crate::house::ActionEffect;
use crate::house::Room;
use crate::house::SwitchAction;
use crate::house::SwitchId;

/// The rooms with Switches and what the app can press on them
#[derive(Serialize, JsonSchema)]
pub struct GetSwitchesResponse {
    /// The rooms that have Switches, in the order the app shows them
    pub rooms: Vec<RoomSwitches>,
}

/// One room and its Switches
#[derive(Serialize, JsonSchema)]
pub struct RoomSwitches {
    /// The room
    pub room: Room,
    /// Its Switches, the main Switch first
    pub switches: Vec<SwitchSchema>,
}

/// A Switch and the Actions the app offers on it
#[derive(Serialize, JsonSchema)]
pub struct SwitchSchema {
    /// The Switch
    pub id: SwitchId,
    /// The Actions in button order
    pub actions: Vec<SwitchActionSchema>,
}

/// One Action of a Switch
#[derive(Serialize, JsonSchema)]
pub struct SwitchActionSchema {
    /// The button press to send
    pub action: SwitchAction,
    /// What it does on this Switch
    pub effect: ActionEffect,
}

/// The Switch a press goes to
#[derive(Deserialize, JsonSchema)]
pub struct SwitchPath {
    /// The Switch
    pub switch: SwitchId,
}

/// A press of one Switch
#[derive(Deserialize, JsonSchema)]
pub struct PressSwitchRequest {
    /// The button press, one the Switch offers
    pub action: SwitchAction,
}

/// The outcome of a press
#[derive(Serialize, JsonSchema)]
pub struct PressResponse {
    /// The Switches Node-RED did not take the press for, empty when all went through
    pub failed: Vec<SwitchId>,
}
