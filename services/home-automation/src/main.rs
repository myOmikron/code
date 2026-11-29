//! # home-automation
//!
//! Home automation for the household.
#![warn(missing_docs)]

use std::error::Error;
use std::io;

use clap::Parser;
use galvyn::RouterBuilder;
use galvyn::core::modules::database::DatabaseSetup;
use galvyn::core::re_exports::rorm;
use galvyn::error::GalvynError;
use galvyn::rorm::Database;
use galvyn::rorm::DatabaseConfiguration;
use galvyn::rorm::DatabaseDriver;
use galvyn::rorm::config::DatabaseConfig;
use galvyn_identity::IdentityModule;
use galvyn_identity::IdentitySetup;
use galvyn_identity::OidcSetup;
use service_bootstrap::PUBLIC_HTTP;

use crate::cli::Cli;
use crate::cli::Command;
use crate::config::Config;
use crate::modules::node_red::NodeRed;
use crate::modules::node_red::NodeRedSetup;

pub mod cli;
pub mod config;
pub mod house;
pub mod http;
pub mod models;
pub mod modules;

#[tokio::main]
async fn main() -> Result<(), Box<dyn Error>> {
    let cli = Cli::parse();

    match &cli.command {
        Command::Start => {
            service_bootstrap::run("home-automation", config::load, run).await;
        }
        Command::MakeMigrations {
            migration_directory,
        } => {
            make_migrations(migration_directory)?;
        }
        Command::Openapi { output } => {
            service_bootstrap::openapi::write_openapi(http::routes(), http::FrontendApi, output)
                .await?;
        }
    }

    Ok(())
}

async fn run(
    mut builder: galvyn::ModuleBuilder,
    config: Config,
) -> Result<RouterBuilder, GalvynError> {
    migrate(config.database_driver.clone()).await?;

    let mut builder = init_modules(&mut builder, &config).await?;

    builder.add_listener(PUBLIC_HTTP, http::initialize_routes());
    Ok(builder)
}

/// Registers and initializes all modules of the service
pub async fn init_modules(
    builder: &mut galvyn::ModuleBuilder,
    config: &Config,
) -> Result<RouterBuilder, GalvynError> {
    builder
        .register_module::<Database>(DatabaseSetup::Custom(DatabaseConfiguration::new(
            config.database_driver.clone(),
        )))
        .register_module::<IdentityModule>(identity_setup(config))
        .register_module::<NodeRed>(NodeRedSetup {
            base_url: Some(config.node_red_url.clone()),
        });
    builder.init_modules().await
}

/// Setup of the [`IdentityModule`]
fn identity_setup(config: &Config) -> IdentitySetup {
    IdentitySetup {
        public_origin: Some(config.public_origin.clone()),
        registration_link_path: "/login".to_string(),
        oidc: OidcSetup {
            callback_path: http::handler_frontend::auth::CALLBACK_PATH.to_string(),
            providers: vec![config.openid_provider.clone()],
        },
        ..IdentitySetup::default()
    }
}

async fn migrate(driver: DatabaseDriver) -> Result<(), GalvynError> {
    rorm::cli::migrate::run_migrate_custom(
        DatabaseConfig {
            driver,
            last_migration_table_name: None,
        },
        "/migrations".to_string(),
        None,
    )
    .await
    .map_err(|e| GalvynError::Io(io::Error::other(format!("{e:?}"))))
}

fn make_migrations(migrations_dir: &str) -> Result<(), Box<dyn Error>> {
    use std::io::Write;

    let models = std::env::temp_dir().join(".models.json");
    let models = models.to_string_lossy().into_owned();

    let mut file = std::fs::File::create(&models)?;
    rorm::write_models(&mut file)?;
    file.flush()?;

    rorm::cli::make_migrations::run_make_migrations(
        rorm::cli::make_migrations::MakeMigrationsOptions {
            models_file: models.clone(),
            migration_dir: migrations_dir.to_string(),
            name: None,
            non_interactive: false,
            warnings_disabled: false,
        },
    )?;

    std::fs::remove_file(&models)?;
    Ok(())
}
