# DefaultApi

All URIs are relative to *http://localhost*

| Method | HTTP request | Description |
|------------- | ------------- | -------------|
| [**finishOidcLogin**](DefaultApi.md#finishoidclogin) | **GET** /api/frontend/v1/auth/oidc/callback | Finish an OIDC login: the provider sends the browser back here |
| [**getOpenidProvider**](DefaultApi.md#getopenidprovider) | **GET** /api/frontend/v1/auth/oidc/provider | The OpenID provider the household logs in through |
| [**getSwitches**](DefaultApi.md#getswitches) | **GET** /api/frontend/v1/switches | The rooms with Switches and what the app can press on them |
| [**logout**](DefaultApi.md#logout) | **GET** /api/frontend/v1/auth/logout | Log out of the current session |
| [**me**](DefaultApi.md#me) | **GET** /api/frontend/v1/auth/me | Get the currently logged-in account |
| [**pressAllOff**](DefaultApi.md#pressalloff) | **POST** /api/frontend/v1/switches/all-off | Press &#x60;off&#x60; on every Switch |
| [**pressSwitch**](DefaultApi.md#pressswitchoperation) | **POST** /api/frontend/v1/switches/{switch} | Press a button on a Switch |
| [**startOidcLogin**](DefaultApi.md#startoidclogin) | **POST** /api/frontend/v1/auth/oidc/start | Start an OIDC login |



## finishOidcLogin

> finishOidcLogin(code, error, state)

Finish an OIDC login: the provider sends the browser back here

Finish an OIDC login: the provider sends the browser back here  A known External identity is logged in, an unknown one gets its account first; both land on the app. A refused login goes back to the login page with &#x60;oidc_error&#x60; naming why.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { FinishOidcLoginRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // string (optional)
    code: ...,
    // string (optional)
    error: ...,
    // string (optional)
    state: ...,
  } satisfies FinishOidcLoginRequest;

  try {
    const data = await api.finishOidcLogin(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **code** | `string` |  | [Optional] [Defaults to `undefined`] |
| **error** | `string` |  | [Optional] [Defaults to `undefined`] |
| **state** | `string` |  | [Optional] [Defaults to `undefined`] |

### Return type

`void` (Empty response body)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **303** |  |  -  |
| **307** |  |  -  |
| **308** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## getOpenidProvider

> GetOpenIdProviderResponse getOpenidProvider()

The OpenID provider the household logs in through

The OpenID provider the household logs in through

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { GetOpenidProviderRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  try {
    const data = await api.getOpenidProvider();
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters

This endpoint does not need any parameter.

### Return type

[**GetOpenIdProviderResponse**](GetOpenIdProviderResponse.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## getSwitches

> GetSwitchesResponse getSwitches()

The rooms with Switches and what the app can press on them

The rooms with Switches and what the app can press on them

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { GetSwitchesRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  try {
    const data = await api.getSwitches();
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters

This endpoint does not need any parameter.

### Return type

[**GetSwitchesResponse**](GetSwitchesResponse.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## logout

> logout()

Log out of the current session

Log out of the current session

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { LogoutRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  try {
    const data = await api.logout();
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters

This endpoint does not need any parameter.

### Return type

`void` (Empty response body)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## me

> MeResponse me()

Get the currently logged-in account

Get the currently logged-in account

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { MeRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  try {
    const data = await api.me();
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters

This endpoint does not need any parameter.

### Return type

[**MeResponse**](MeResponse.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## pressAllOff

> PressResponse pressAllOff()

Press &#x60;off&#x60; on every Switch

Press &#x60;off&#x60; on every Switch  The hallway goes back to motion control, as its &#x60;off&#x60; does.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { PressAllOffRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  try {
    const data = await api.pressAllOff();
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters

This endpoint does not need any parameter.

### Return type

[**PressResponse**](PressResponse.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## pressSwitch

> PressResponse pressSwitch(_switch, PressSwitchRequest)

Press a button on a Switch

Press a button on a Switch  An Action the Switch does not offer is a bad request. &#x60;failed&#x60; names the Switch when Node-RED did not take the press.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { PressSwitchOperationRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  const body = {
    // SwitchId
    _switch: ...,
    // PressSwitchRequest
    PressSwitchRequest: ...,
  } satisfies PressSwitchOperationRequest;

  try {
    const data = await api.pressSwitch(body);
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters


| Name | Type | Description  | Notes |
|------------- | ------------- | ------------- | -------------|
| **_switch** | [](.md) |  | [Defaults to `undefined`] [Enum: wz, kueche, kueche_ab, flur, sz] |
| **PressSwitchRequest** | [PressSwitchRequest](PressSwitchRequest.md) |  | |

### Return type

[**PressResponse**](PressResponse.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: `application/json`
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)


## startOidcLogin

> StartOidcLogin200Response startOidcLogin()

Start an OIDC login

Start an OIDC login  Answers the provider\&#39;s authorization url to send the browser to. The session survives browser restarts: the app lives on the household\&#39;s own devices.

### Example

```ts
import {
  Configuration,
  DefaultApi,
} from '';
import type { StartOidcLoginRequest } from '';

async function example() {
  console.log("🚀 Testing  SDK...");
  const api = new DefaultApi();

  try {
    const data = await api.startOidcLogin();
    console.log(data);
  } catch (error) {
    console.error(error);
  }
}

// Run the test
example().catch(console.error);
```

### Parameters

This endpoint does not need any parameter.

### Return type

[**StartOidcLogin200Response**](StartOidcLogin200Response.md)

### Authorization

No authorization required

### HTTP request headers

- **Content-Type**: Not defined
- **Accept**: `application/json`


### HTTP response details
| Status code | Description | Response headers |
|-------------|-------------|------------------|
| **200** |  |  -  |
| **400** |  |  -  |
| **500** |  |  -  |
| **401** |  |  -  |

[[Back to top]](#) [[Back to API list]](../README.md#api-endpoints) [[Back to Model list]](../README.md#models) [[Back to README]](../README.md)

