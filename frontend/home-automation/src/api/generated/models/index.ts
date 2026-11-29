/* tslint:disable */
/* eslint-disable */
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
