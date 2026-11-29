//! The household: its rooms and the Switches in them
//!
//! The catalog is fixed in code, it changes only when a Switch is installed.
//! A [`SwitchId`] is the id Node-RED knows the Switch by, see
//! [`NodeRed`](crate::modules::node_red::NodeRed).

use galvyn::core::re_exports::schemars;
use galvyn::core::re_exports::schemars::JsonSchema;
use serde::Deserialize;
use serde::Serialize;

/// A room of the household
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, JsonSchema)]
#[serde(rename_all = "snake_case")]
pub enum Room {
    /// Wohnzimmer
    LivingRoom,
    /// Küche
    Kitchen,
    /// Flur
    Hallway,
    /// Schlafzimmer
    Bedroom,
    /// Bad, for sensors only
    Bathroom,
    /// Hauswirtschaftsraum, for sensors only
    UtilityRoom,
}

impl Room {
    /// Every room, in the order the app shows them
    pub const ALL: [Room; 6] = [
        Room::LivingRoom,
        Room::Kitchen,
        Room::Hallway,
        Room::Bedroom,
        Room::Bathroom,
        Room::UtilityRoom,
    ];

    /// The room's Switches, its main Switch first
    pub fn switches(self) -> impl Iterator<Item = SwitchId> {
        SwitchId::ALL
            .into_iter()
            .filter(move |switch| switch.room() == self)
    }
}

/// A wall Switch, by the id Node-RED knows it under
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize, JsonSchema)]
pub enum SwitchId {
    /// Main Switch of the living room
    #[serde(rename = "wz")]
    LivingRoom,
    /// Main Switch of the kitchen
    #[serde(rename = "kueche")]
    Kitchen,
    /// The kitchen's counter light
    #[serde(rename = "kueche_ab")]
    KitchenCounter,
    /// Main Switch of the hallway, whose lights follow motion by default
    #[serde(rename = "flur")]
    Hallway,
    /// Main Switch of the bedroom
    #[serde(rename = "sz")]
    Bedroom,
}

impl SwitchId {
    /// Every Switch, grouped by room in [`Room::ALL`]'s order, main Switch first
    pub const ALL: [SwitchId; 5] = [
        SwitchId::LivingRoom,
        SwitchId::Kitchen,
        SwitchId::KitchenCounter,
        SwitchId::Hallway,
        SwitchId::Bedroom,
    ];

    /// The id Node-RED knows the Switch by, as it is serialized
    pub fn node_red_id(self) -> &'static str {
        match self {
            SwitchId::LivingRoom => "wz",
            SwitchId::Kitchen => "kueche",
            SwitchId::KitchenCounter => "kueche_ab",
            SwitchId::Hallway => "flur",
            SwitchId::Bedroom => "sz",
        }
    }

    /// The room the Switch hangs in
    pub fn room(self) -> Room {
        match self {
            SwitchId::LivingRoom => Room::LivingRoom,
            SwitchId::Kitchen | SwitchId::KitchenCounter => Room::Kitchen,
            SwitchId::Hallway => Room::Hallway,
            SwitchId::Bedroom => Room::Bedroom,
        }
    }

    /// The Actions the app offers on the Switch and what each does there
    ///
    /// A button the Switch has but the app leaves out (the bedroom's right
    /// arrow turns the whole house off, a convenience by the bed) is missing.
    pub fn actions(self) -> &'static [(SwitchAction, ActionEffect)] {
        use ActionEffect as E;
        use SwitchAction as A;
        match self {
            SwitchId::LivingRoom => &[
                (A::On, E::On),
                (A::Off, E::Off),
                (A::ArrowLeftClick, E::SceneMoody),
                (A::ArrowRightClick, E::ScenePenAndPaper),
            ],
            SwitchId::Kitchen => &[
                (A::On, E::On),
                (A::Off, E::Off),
                (A::ArrowLeftClick, E::SceneMoody),
            ],
            SwitchId::KitchenCounter | SwitchId::Bedroom => &[(A::On, E::On), (A::Off, E::Off)],
            SwitchId::Hallway => &[(A::On, E::StayOn), (A::Off, E::Automatic)],
        }
    }

    /// Whether the app offers `action` on the Switch
    pub fn offers(self, action: SwitchAction) -> bool {
        self.actions().iter().any(|(offered, _)| *offered == action)
    }
}

/// A button press on a Switch, named as zigbee2mqtt names it
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, JsonSchema)]
#[serde(rename_all = "snake_case")]
pub enum SwitchAction {
    /// The upper button
    On,
    /// The lower button
    Off,
    /// The left arrow
    ArrowLeftClick,
    /// The right arrow
    ArrowRightClick,
}

/// What an Action does on a particular Switch, so the app can label its button
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, JsonSchema)]
#[serde(rename_all = "snake_case")]
pub enum ActionEffect {
    /// Turns the lights on
    On,
    /// Turns the lights off
    Off,
    /// Keeps the lights on regardless of motion
    StayOn,
    /// Hands the lights back to motion control
    Automatic,
    /// Scene "Moody"
    SceneMoody,
    /// Scene "Pen & Paper"
    ScenePenAndPaper,
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn every_switch_is_listed_under_its_room() {
        let listed: Vec<_> = Room::ALL.into_iter().flat_map(Room::switches).collect();
        assert_eq!(listed, SwitchId::ALL);
    }

    #[test]
    fn every_switch_offers_off_for_all_off() {
        for switch in SwitchId::ALL {
            assert!(switch.offers(SwitchAction::Off), "{switch:?}");
        }
    }

    #[test]
    fn bedroom_hides_the_house_wide_off() {
        assert!(!SwitchId::Bedroom.offers(SwitchAction::ArrowRightClick));
    }

    #[test]
    fn rooms_for_sensors_have_no_switches() {
        assert_eq!(Room::Bathroom.switches().count(), 0);
        assert_eq!(Room::UtilityRoom.switches().count(), 0);
    }

    #[test]
    fn serialized_ids_are_the_node_red_ids() {
        for switch in SwitchId::ALL {
            assert_eq!(
                serde_json::to_value(switch).expect("serializes"),
                switch.node_red_id(),
            );
        }
    }
}
