use galvyn::rorm::Model;
use galvyn::rorm::Patch;
use galvyn::rorm::fields::types::ForeignModel;
use galvyn::rorm::fields::types::MaxStr;
use galvyn_identity::IdentityModel;
use time::OffsetDateTime;
use uuid::Uuid;

/// An account of a household member
///
/// Authentication is OIDC-only: the account's Identity holds the External
/// identity it was created for on its first login.
#[derive(Model, Debug, Clone)]
#[rorm(rename = "account")]
pub struct AccountModel {
    /// Primary key
    #[rorm(primary_key)]
    pub uuid: Uuid,

    /// The email the OpenID provider stated on the first login, if any
    pub email: Option<MaxStr<255>>,

    /// The point in time the account was created
    #[rorm(auto_create_time)]
    pub created_at: OffsetDateTime,

    /// The Identity this account logs in as
    ///
    /// Deleting the Identity deletes the account.
    #[rorm(unique, on_delete = "Cascade", on_update = "Cascade")]
    pub identity: ForeignModel<IdentityModel>,
}

/// Insert patch for [`AccountModel`]
#[derive(Patch)]
#[rorm(model = "AccountModel")]
pub struct AccountInsertPatch {
    /// Primary key
    pub uuid: Uuid,
    /// The email the OpenID provider stated on the first login, if any
    pub email: Option<MaxStr<255>>,
    /// The Identity this account logs in as
    pub identity: ForeignModel<IdentityModel>,
}
