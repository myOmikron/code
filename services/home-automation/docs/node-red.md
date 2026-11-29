# Node-RED interface

home-automation does not drive the lights itself. Node-RED already bridges the
Switches' MQTT messages (zigbee2mqtt) to the lights; the app presses a Switch
the same way, over http. Node-RED feeds the http press into the flow its MQTT
Action takes, so a press from the app does exactly what the button on the wall
does.

## Press a Switch

```
POST {NODE_RED_URL}/switches/{switch}
Content-Type: application/json

{ "action": "on" | "off" | "arrow_left_click" | "arrow_right_click" }
```

| Status | Meaning                           |
| ------ | --------------------------------- |
| `204`  | The press went into the flow      |
| `404`  | Node-RED does not know the Switch |
| `400`  | The Switch has no such Action     |

Any status outside `2xx`, a refused connection or no answer within 5 seconds
counts as a failed press: the app tells the person to try again.

The app keeps no state of the lights and Node-RED reports none, so the app
offers buttons, not toggles.

## Switches

The catalog is fixed in `src/house.rs`. Actions the app leaves out are not sent.

| Switch      | Room         | `on`       | `off`       | `arrow_left_click` | `arrow_right_click`       |
| ----------- | ------------ | ---------- | ----------- | ------------------ | ------------------------- |
| `wz`        | Wohnzimmer   | on         | off         | Scene Moody        | Scene Pen & Paper         |
| `kueche`    | Küche        | on         | off         | Scene Moody        | unused                    |
| `kueche_ab` | Küche        | counter on | counter off | none               | none                      |
| `flur`      | Flur         | stay on    | automatic   | unused             | unused                    |
| `sz`        | Schlafzimmer | on         | off         | unused             | house off, not in the app |

"All off" in the app sends `off` to every Switch at once; the hallway goes back
to motion control.

## Configuration and access

`NODE_RED_URL` is the base url of Node-RED's http endpoints (`httpNodeRoot`),
for example `http://node-red.lan:1880`. Node-RED is reached over plain http
inside the home network, so there is no authentication: anything in that
network can press a Switch, as it can already publish to the MQTT broker. The
app's own api stays behind the login.

The dev stack talks to the household's Node-RED (`NODE_RED_URL` in
`dev/common/env.common`), so a press from dev switches the real lights.
