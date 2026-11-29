//! All business models of home-automation
//!
//! Each domain module holds the public business types and their database
//! methods; the underlying rorm models live in the modules' private `db`
//! submodules.

pub mod account;

pub use account::Account;
pub use account::AccountUuid;
