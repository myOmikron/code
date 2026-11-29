//! Accounts of household members, each logging in as one [`Identity`]

use galvyn::core::re_exports::schemars;
use galvyn::core::re_exports::schemars::JsonSchema;
use galvyn::rorm;
use galvyn::rorm::db::Executor;
use galvyn::rorm::fields::types::ForeignModelByField;
use galvyn::rorm::fields::types::MaxStr;
#[cfg(doc)]
use galvyn_identity::Identity;
use galvyn_identity::IdentityUuid;
use serde::Deserialize;
use serde::Serialize;
use time::OffsetDateTime;
use tracing::instrument;
use uuid::Uuid;

use crate::models::account::db::AccountInsertPatch;
use crate::models::account::db::AccountModel;

pub(in crate::models) mod db;
mod extractor;

/// An account of a household member
///
/// Authentication is OIDC-only: the account is created on the first login
/// through the OpenID provider, its [`Identity`] holds that External identity.
#[derive(Debug, Clone)]
pub struct Account {
    /// Primary key
    pub uuid: AccountUuid,

    /// The email the OpenID provider stated on the first login, if any
    pub email: Option<MaxStr<255>>,

    /// The point in time the account was created
    pub created_at: OffsetDateTime,

    /// The Identity this account logs in as
    pub identity: IdentityUuid,
}

/// Wrapper for the primary key of the [`Account`] model.
/// To have better distinguishable types.
#[derive(Debug, Clone, Copy, Serialize, Deserialize, JsonSchema, Hash, Eq, PartialEq)]
pub struct AccountUuid(Uuid);

impl AccountUuid {
    /// Get the underlying UUID type
    pub fn into_inner(self) -> Uuid {
        self.0
    }
}

impl Account {
    /// Fetch the account logging in as `identity`
    #[instrument(name = "Account::get_by_identity", skip(exe))]
    pub async fn get_by_identity(
        exe: impl Executor<'_>,
        identity: IdentityUuid,
    ) -> Result<Option<Account>, rorm::Error> {
        let account = rorm::query(exe, AccountModel)
            .condition(AccountModel.identity.equals(identity.into_inner()))
            .optional()
            .await?;
        Ok(account.map(Account::from))
    }

    /// Insert the account logging in as the fresh `identity`
    #[instrument(name = "Account::insert", skip(exe))]
    pub async fn insert(
        exe: impl Executor<'_>,
        identity: IdentityUuid,
        email: Option<MaxStr<255>>,
    ) -> Result<AccountUuid, rorm::Error> {
        let uuid = rorm::insert(exe, AccountModel)
            .return_primary_key()
            .single(&AccountInsertPatch {
                uuid: Uuid::now_v7(),
                email,
                identity: ForeignModelByField(identity.into_inner()),
            })
            .await?;
        Ok(AccountUuid(uuid))
    }
}

impl From<AccountModel> for Account {
    fn from(value: AccountModel) -> Self {
        Self {
            uuid: AccountUuid(value.uuid),
            email: value.email,
            created_at: value.created_at,
            identity: IdentityUuid::new_from_field(value.identity),
        }
    }
}
