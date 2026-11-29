# home-automation

The household's home automation. The lights are driven by Node-RED; the app presses the household's Switches through it. Login is the Identity context's (see `libs/galvyn-identity/GLOSSARY.md`).

## Language

**Room**:
A room of the household: Wohnzimmer, Küche, Flur, Schlafzimmer, Bad, Hauswirtschaftsraum. Bad and Hauswirtschaftsraum have no Switches and are there for sensors.
_Avoid_: area, zone

**Switch**:
A wall remote in a Room, known to Node-RED by an id such as `wz`. A Room has a main Switch and may have special ones for a single light, such as the kitchen counter. The app knows the Switches from a fixed catalog in code.
_Avoid_: button (that is one of its Actions), light, device

**Action**:
One button press on a Switch, named as zigbee2mqtt names it: `on`, `off`, `arrow_left_click`, `arrow_right_click`. Node-RED decides what it does; the app offers only the Actions a Switch has a use for.
_Avoid_: command, event

**Effect**:
What an Action does on a particular Switch, so the app can label its button: on, off, a Scene, or in the hallway "stay on" and "automatic".
_Avoid_: label, mode

**Scene**:
A named light setting an arrow Action calls up, e.g. "Moody" or "Pen & Paper".
_Avoid_: preset, profile

**All off**:
`off` pressed on every Switch at once. The hallway goes back to motion control rather than dark.
_Avoid_: panic button, master switch

**Node-RED**:
The household's automation runtime. It bridges the Switches' MQTT messages to the lights and takes the app's presses over http, see `docs/node-red.md`. The app never talks to the lights or MQTT directly.
