/* tslint:disable */
/* eslint-disable */

/**
 * What an Action does on a particular Switch, so the app can label its button
 * @export
 */
export const ActionEffect = {
    /**
    * Turns the lights on
    */
    on: 'on',
    /**
    * Turns the lights off
    */
    off: 'off',
    /**
    * Keeps the lights on regardless of motion
    */
    stay_on: 'stay_on',
    /**
    * Hands the lights back to motion control
    */
    automatic: 'automatic',
    /**
    * Scene &quot;Moody&quot;
    */
    scene_moody: 'scene_moody',
    /**
    * Scene &quot;Pen &amp; Paper&quot;
    */
    scene_pen_and_paper: 'scene_pen_and_paper',
} as const;
export type ActionEffect = typeof ActionEffect[keyof typeof ActionEffect];

/**
 * The response that is sent in a case of an error the caller should report to an admin
 * @export
 * @interface ApiErrorResponse
 */
export interface ApiErrorResponse {
    /**
     * ID of the opentelemetry trace this error originated in
     */
    trace_id: string;
}

/**
 * Constant string `"Err"` which is documented by schemars
 * @export
 */
export const ErrorConstant = {
    Err: 'Err',
} as const;
export type ErrorConstant = typeof ErrorConstant[keyof typeof ErrorConstant];

/**
 * The response that is sent in a case of an error the caller should present his user
 * @export
 * @interface FormErrorResponseForStartOidcLoginErrors
 */
export interface FormErrorResponseForStartOidcLoginErrors {
    /**
     * The actual error struct
     */
    error: StartOidcLoginErrors;
    /**
     * A constant `"Err"` used to differentiate this schema from any other "Ok" schema
     */
    result: ErrorConstant;
}


/**
 * The OpenID provider the household logs in through
 * @export
 * @interface GetOpenIdProviderResponse
 */
export interface GetOpenIdProviderResponse {
    /**
     * What the frontend calls the provider, e.g. `Authentik`
     */
    display_name: string;
}
/**
 * The rooms with Switches and what the app can press on them
 * @export
 * @interface GetSwitchesResponse
 */
export interface GetSwitchesResponse {
    /**
     * The rooms that have Switches, in the order the app shows them
     */
    rooms: Array<RoomSwitches>;
}
/**
 * The currently logged-in account
 * @export
 * @interface MeResponse
 */
export interface MeResponse {
    /**
     * The email the OpenID provider stated on the first login, if any
     */
    email?: string | null;
    /**
     * Primary key of the account
     */
    uuid: string;
}

/**
 * Why an OIDC login was refused, as the callback names it to the login page
 * 
 * Sent as the `oidc_error` query parameter of the login page, see [`OidcCallbackRedirect`].
 * @export
 */
export const OidcLoginFailure = {
    /**
    * The person cancelled at the provider
    */
    cancelled: 'cancelled',
    /**
    * The login was not started in this session, or ran out
    */
    expired: 'expired',
    /**
    * The provider cannot be reached right now
    */
    provider_unavailable: 'provider_unavailable',
    /**
    * The provider&#39;s answer did not check out
    */
    failed: 'failed',
} as const;
export type OidcLoginFailure = typeof OidcLoginFailure[keyof typeof OidcLoginFailure];

/**
 * The outcome of a press
 * @export
 * @interface PressResponse
 */
export interface PressResponse {
    /**
     * The Switches Node-RED did not take the press for, empty when all went through
     */
    failed: Array<SwitchId>;
}
/**
 * A press of one Switch
 * @export
 * @interface PressSwitchRequest
 */
export interface PressSwitchRequest {
    /**
     * The button press, one the Switch offers
     */
    action: SwitchAction;
}



/**
 * A room of the household
 * @export
 */
export const Room = {
    /**
    * Wohnzimmer
    */
    living_room: 'living_room',
    /**
    * Küche
    */
    kitchen: 'kitchen',
    /**
    * Flur
    */
    hallway: 'hallway',
    /**
    * Schlafzimmer
    */
    bedroom: 'bedroom',
    /**
    * Bad, for sensors only
    */
    bathroom: 'bathroom',
    /**
    * Hauswirtschaftsraum, for sensors only
    */
    utility_room: 'utility_room',
} as const;
export type Room = typeof Room[keyof typeof Room];

/**
 * One room and its Switches
 * @export
 * @interface RoomSwitches
 */
export interface RoomSwitches {
    /**
     * The room
     */
    room: Room;
    /**
     * Its Switches, the main Switch first
     */
    switches: Array<SwitchSchema>;
}


/**
 * @type StartOidcLogin200Response
 * 
 * @export
 */
export type StartOidcLogin200Response = FormErrorResponseForStartOidcLoginErrors | StartOidcLoginResponse;
/**
 * Why an OIDC login could not be started
 * @export
 * @interface StartOidcLoginErrors
 */
export interface StartOidcLoginErrors {
    /**
     * The provider cannot be reached right now
     */
    provider_unavailable: boolean;
}
/**
 * Response to a started OIDC login
 * @export
 * @interface StartOidcLoginResponse
 */
export interface StartOidcLoginResponse {
    /**
     * The provider's authorization url to send the browser to
     */
    url: string;
}

/**
 * A button press on a Switch, named as zigbee2mqtt names it
 * @export
 */
export const SwitchAction = {
    /**
    * The upper button
    */
    on: 'on',
    /**
    * The lower button
    */
    off: 'off',
    /**
    * The left arrow
    */
    arrow_left_click: 'arrow_left_click',
    /**
    * The right arrow
    */
    arrow_right_click: 'arrow_right_click',
} as const;
export type SwitchAction = typeof SwitchAction[keyof typeof SwitchAction];

/**
 * One Action of a Switch
 * @export
 * @interface SwitchActionSchema
 */
export interface SwitchActionSchema {
    /**
     * The button press to send
     */
    action: SwitchAction;
    /**
     * What it does on this Switch
     */
    effect: ActionEffect;
}



/**
 * A wall Switch, by the id Node-RED knows it under
 * @export
 */
export const SwitchId = {
    /**
    * Main Switch of the living room
    */
    wz: 'wz',
    /**
    * Main Switch of the kitchen
    */
    kueche: 'kueche',
    /**
    * The kitchen&#39;s counter light
    */
    kueche_ab: 'kueche_ab',
    /**
    * Main Switch of the hallway, whose lights follow motion by default
    */
    flur: 'flur',
    /**
    * Main Switch of the bedroom
    */
    sz: 'sz',
} as const;
export type SwitchId = typeof SwitchId[keyof typeof SwitchId];

/**
 * A Switch and the Actions the app offers on it
 * @export
 * @interface SwitchSchema
 */
export interface SwitchSchema {
    /**
     * The Actions in button order
     */
    actions: Array<SwitchActionSchema>;
    /**
     * The Switch
     */
    id: SwitchId;
}


