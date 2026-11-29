//! Handlers of OIDC login
//!
//! The browser leaves for the provider with the url [`start_oidc_login`]
//! answers and comes back to [`finish_oidc_login`], which redirects it to the
//! app or, naming the reason of a refusal, to the login page. The provider
//! admits everyone it vouches for: the first login creates the account.

use galvyn::core::Module;
use galvyn::core::re_exports::axum::extract::Query;
use galvyn::core::session::Session;
use galvyn::core::stuff::api_error::ApiError;
use galvyn::core::stuff::api_error::ApiResult;
use galvyn::core::stuff::api_error::FormErrors;
use galvyn::core::stuff::api_json::ApiJson;
use galvyn::get;
use galvyn::post;
use galvyn::rorm::Database;
use galvyn::rorm::fields::types::MaxStr;
use galvyn_identity::BeginOidcLoginError;
use galvyn_identity::BindError;
use galvyn_identity::BoundExternalIdentity;
use galvyn_identity::FinishOidcLoginError;
use galvyn_identity::IdentityModule;
use galvyn_identity::OidcCallback;
use galvyn_identity::OidcLoginOutcome;
use galvyn_identity::PendingExternalIdentity;
use tracing::info;

use crate::config::OPENID_PROVIDER_ID;
use crate::http::handler_frontend::auth::LOGGED_IN_PAGE;
use crate::http::handler_frontend::auth::schema::GetOpenIdProviderResponse;
use crate::http::handler_frontend::auth::schema::MeResponse;
use crate::http::handler_frontend::auth::schema::OidcCallbackQuery;
use crate::http::handler_frontend::auth::schema::OidcCallbackRedirect;
use crate::http::handler_frontend::auth::schema::OidcLoginFailure;
use crate::http::handler_frontend::auth::schema::StartOidcLoginErrors;
use crate::http::handler_frontend::auth::schema::StartOidcLoginResponse;
use crate::models::Account;

/// The OpenID provider the household logs in through
#[get("/oidc/provider")]
pub async fn get_openid_provider() -> ApiResult<ApiJson<GetOpenIdProviderResponse>> {
    let provider = IdentityModule::global()
        .openid_provider(OPENID_PROVIDER_ID)
        .ok_or(ApiError::server_error("No OpenID provider configured"))?;
    Ok(ApiJson(GetOpenIdProviderResponse {
        display_name: provider.display_name().to_string(),
    }))
}

/// Start an OIDC login
///
/// Answers the provider's authorization url to send the browser to. The
/// session survives browser restarts: the app lives on the household's own
/// devices.
#[post("/oidc/start")]
pub async fn start_oidc_login(
    session: Session,
) -> ApiResult<ApiJson<StartOidcLoginResponse>, StartOidcLoginErrors> {
    let mut errors = FormErrors::<StartOidcLoginErrors>::new();
    let started = IdentityModule::global()
        .begin_oidc_login(&session, OPENID_PROVIDER_ID, true)
        .await;
    match started {
        Ok(url) => Ok(ApiJson(StartOidcLoginResponse {
            url: url.to_string(),
        })),
        Err(BeginOidcLoginError::UnknownProvider) => {
            Err(ApiError::server_error("No OpenID provider configured"))
        }
        Err(BeginOidcLoginError::ProviderUnavailable) => {
            errors.provider_unavailable = true;
            errors.fail()
        }
        Err(BeginOidcLoginError::Internal(error)) => Err(error.into()),
    }
}

/// Finish an OIDC login: the provider sends the browser back here
///
/// A known External identity is logged in, an unknown one gets its account
/// first; both land on the app. A refused login goes back to the login page
/// with `oidc_error` naming why.
#[get("/oidc/callback")]
pub async fn finish_oidc_login(
    session: Session,
    Query(query): Query<OidcCallbackQuery>,
) -> ApiResult<OidcCallbackRedirect> {
    let identity_module = IdentityModule::global();
    let finished = identity_module
        .finish_oidc_login(
            &session,
            OidcCallback {
                state: query.state.to_string(),
                code: query.code.map(|code| code.to_string()),
                error: query.error.map(|error| error.to_string()),
            },
        )
        .await;

    let failure = match finished {
        Ok(OidcLoginOutcome::Known(known)) => {
            identity_module.log_in_bound(&session, known).await?;
            return Ok(OidcCallbackRedirect::to(LOGGED_IN_PAGE));
        }
        Ok(OidcLoginOutcome::Pending(pending)) => match create_account(&session, pending).await? {
            Some(bound) => {
                identity_module.log_in_bound(&session, bound).await?;
                return Ok(OidcCallbackRedirect::to(LOGGED_IN_PAGE));
            }
            None => OidcLoginFailure::Expired,
        },
        Err(FinishOidcLoginError::Denied { error }) => {
            info!(error, "OIDC login denied by the provider");
            OidcLoginFailure::Cancelled
        }
        Err(FinishOidcLoginError::NoLoginInProgress | FinishOidcLoginError::StateMismatch) => {
            OidcLoginFailure::Expired
        }
        Err(FinishOidcLoginError::ProviderUnavailable) => OidcLoginFailure::ProviderUnavailable,
        Err(
            FinishOidcLoginError::MissingCode
            | FinishOidcLoginError::UnknownProvider
            | FinishOidcLoginError::TokenExchangeFailed
            | FinishOidcLoginError::InvalidIdToken
            | FinishOidcLoginError::NotAdmitted,
        ) => OidcLoginFailure::Failed,
        Err(FinishOidcLoginError::Internal(error)) => return Err(error.into()),
    };
    Ok(OidcCallbackRedirect::refused(failure))
}

/// Create the account of the session's pending External identity
///
/// `None` if the pending login ran out or a second request bound it meanwhile.
async fn create_account(
    session: &Session,
    pending: PendingExternalIdentity,
) -> ApiResult<Option<BoundExternalIdentity>> {
    let email = pending.email.and_then(|email| MaxStr::new(email).ok());

    let mut tx = Database::global().start_transaction().await?;
    let bound = match IdentityModule::global()
        .bind_pending_external_identity(session, &mut tx)
        .await
    {
        Ok(bound) => bound,
        Err(BindError::NothingPending | BindError::AlreadyBound) => {
            tx.rollback().await?;
            return Ok(None);
        }
        Err(BindError::Internal(error)) => {
            tx.rollback().await?;
            return Err(error.into());
        }
    };
    Account::insert(&mut tx, bound.identity(), email).await?;
    tx.commit().await?;

    info!(provider = %pending.provider, "Created account on first OIDC login");
    Ok(Some(bound))
}

/// Log out of the current session
#[get("/logout")]
pub async fn logout(session: Session) -> ApiResult<()> {
    IdentityModule::global()
        .logout(&session)
        .await
        .map_err(ApiError::map_server_error("Failed to delete session"))?;
    Ok(())
}

/// Get the currently logged-in account
#[get("/me")]
pub async fn me(account: Account) -> ApiResult<ApiJson<MeResponse>> {
    Ok(ApiJson(MeResponse {
        uuid: account.uuid,
        email: account.email.map(|email| email.to_string()),
    }))
}
