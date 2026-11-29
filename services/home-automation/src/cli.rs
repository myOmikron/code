//! CLI for home-automation

use std::path::PathBuf;

use clap::Parser;
use clap::Subcommand;

/// The subcommands of home-automation
#[derive(Subcommand)]
pub enum Command {
    /// Start the service
    Start,
    /// Create migration files
    MakeMigrations {
        /// Directory to write the migrations to
        migration_directory: String,
    },
    /// Write the frontend's openapi document to a file and exit
    ///
    /// Needs no database and no config, see
    /// `service_bootstrap::openapi::write_openapi`. `just gen-api` builds the
    /// frontend's api client from it.
    Openapi {
        /// Where to write the document
        output: PathBuf,
    },
}

/// Home automation for the household
#[derive(Parser)]
pub struct Cli {
    /// The command to execute
    #[clap(subcommand)]
    pub command: Command,
}
