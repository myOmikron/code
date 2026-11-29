//! The configuration of `home-automation`

use galvyn::rorm::DatabaseDriver;
use galvyn_identity::ClientSecret;
use galvyn_identity::OpenIdProviderSetup;
use service_bootstrap::config::ConfigError;
use service_bootstrap::config::EnvLoader;
use url::Url;

/// The configuration of home-automation
#[derive(Clone, Debug)]
pub struct Config {
    /// Public origin the app is served from
    ///
    /// Joined with the OIDC callback path, it is the redirect uri registered
    /// with the OpenID provider.
    pub public_origin: Url,

    /// Database connection parameters
    pub database_driver: DatabaseDriver,

    /// The OpenID provider the household logs in through
    pub openid_provider: OpenIdProviderSetup,

    /// Base url of Node-RED's http endpoints, which press the Switches
    pub node_red_url: Url,
}

/// The id the OpenID provider is configured under
pub const OPENID_PROVIDER_ID: &str = "sso";

/// Load and validate all env vars. Reports all errors at once.
pub fn load() -> Result<Config, ConfigError> {
    let mut env = EnvLoader::new();

    let public_origin = env.require_parse::<Url>("PUBLIC_ORIGIN");

    let postgres_host = env.require("POSTGRES_HOST");
    let postgres_db = env.require("POSTGRES_DB");
    let postgres_port = env.optional_parse::<u16>("POSTGRES_PORT", "5432");
    let postgres_user = env.optional("POSTGRES_USER", "postgres");
    let postgres_password = env.require("POSTGRES_PASSWORD");

    let oidc_issuer = env.require("OIDC_ISSUER");
    let oidc_client_id = env.require("OIDC_CLIENT_ID");
    let oidc_client_secret = env.require("OIDC_CLIENT_SECRET");
    let oidc_display_name = env.optional("OIDC_DISPLAY_NAME", "SSO");

    let node_red_url = env.require_parse::<Url>("NODE_RED_URL");

    env.finish()?;

    Ok(Config {
        public_origin: public_origin.unwrap(),
        database_driver: DatabaseDriver::Postgres {
            name: postgres_db.unwrap(),
            host: postgres_host.unwrap(),
            port: postgres_port.unwrap(),
            user: postgres_user,
            password: postgres_password.unwrap(),
        },
        openid_provider: OpenIdProviderSetup {
            id: OPENID_PROVIDER_ID.to_string(),
            display_name: oidc_display_name,
            issuer: oidc_issuer.unwrap(),
            client_id: oidc_client_id.unwrap(),
            client_secret: ClientSecret::Shared(oidc_client_secret.unwrap()),
            admits_on_first_login: true,
        },
        node_red_url: node_red_url.unwrap(),
    })
}
