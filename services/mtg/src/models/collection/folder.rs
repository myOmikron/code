//! The shelves an account files its collections on
//!
//! They work like the folders of decks in [`crate::models::deck::folder`], but
//! hold only collections and each other, and there is no archive among them.

use galvyn::core::re_exports::schemars;
use galvyn::core::re_exports::schemars::JsonSchema;
use galvyn::core::re_exports::time::OffsetDateTime;
use galvyn::rorm;
use galvyn::rorm::db::transaction::Transaction;
use galvyn::rorm::fields::types::ForeignModelByField;
use galvyn::rorm::fields::types::MaxStr;
use serde::Deserialize;
use serde::Serialize;
use tracing::instrument;
use uuid::Uuid;

use crate::models::account::AccountUuid;
use crate::models::collection::CollectionAccess;
use crate::models::collection::access;
use crate::models::collection::db::CollectionFolderInsertPatch;
use crate::models::collection::db::CollectionFolderModel;
use crate::models::collection::db::CollectionModel;
use crate::models::folder_tree;
use crate::models::folder_tree::Parents;

/// A shelf an account files its collections on
#[derive(Debug, Clone)]
pub struct CollectionFolder {
    /// Primary key
    pub uuid: CollectionFolderUuid,
    /// The account whose folder this is
    pub owner: AccountUuid,
    /// What the folder is called
    pub name: MaxStr<64>,
    /// The folder this one lies in, `None` at the top
    pub parent: Option<CollectionFolderUuid>,
    /// The point in time the folder was made
    pub created_at: OffsetDateTime,
}

/// Wrapper for the primary key of the [`CollectionFolder`] model.
/// To have better distinguishable types.
#[derive(Debug, Clone, Copy, Serialize, Deserialize, JsonSchema, Hash, Eq, PartialEq)]
pub struct CollectionFolderUuid(Uuid);

impl CollectionFolderUuid {
    /// Get the underlying UUID type
    pub fn into_inner(self) -> Uuid {
        self.0
    }

    /// Create a new `CollectionFolderUuid` from a foreign key of [`CollectionFolderModel`]
    pub(in crate::models) fn new_from_field(
        field: ForeignModelByField<<CollectionFolderModel as rorm::Model>::Primary>,
    ) -> Self {
        Self(field.0)
    }
}

impl CollectionFolder {
    /// Every folder an account keeps for its collections, alphabetically
    #[instrument(name = "CollectionFolder::get_all_for_account", skip(tx))]
    pub async fn get_all_for_account(
        tx: &mut Transaction,
        owner: AccountUuid,
    ) -> Result<Vec<CollectionFolder>, rorm::Error> {
        let folders = rorm::query(&mut *tx, CollectionFolderModel)
            .condition(CollectionFolderModel.owner.equals(owner.into_inner()))
            .order_asc(CollectionFolderModel.name)
            .order_asc(CollectionFolderModel.uuid)
            .all()
            .await?;
        Ok(folders.into_iter().map(CollectionFolder::from).collect())
    }

    /// Make a folder, at the top or inside another one
    ///
    /// Denied when `parent` is not a folder of this account.
    #[instrument(name = "CollectionFolder::create", skip(tx))]
    pub async fn create(
        tx: &mut Transaction,
        owner: AccountUuid,
        name: MaxStr<64>,
        parent: Option<CollectionFolderUuid>,
    ) -> Result<CollectionAccess<CollectionFolder>, rorm::Error> {
        if let Some(parent) = parent
            && !Self::belongs_to(&mut *tx, owner, parent).await?
        {
            return Ok(CollectionAccess::Denied);
        }

        let folder = rorm::insert(&mut *tx, CollectionFolderModel)
            .single(&CollectionFolderInsertPatch {
                uuid: Uuid::now_v7(),
                owner: ForeignModelByField(owner.into_inner()),
                name,
                parent: parent.map(|parent| ForeignModelByField(parent.0)),
            })
            .await?;
        Ok(CollectionAccess::Granted(CollectionFolder::from(folder)))
    }

    /// Put a folder, with everything in it, into another one or at the top
    ///
    /// Denied for a folder that would end up inside itself.
    #[instrument(name = "CollectionFolder::set_parent", skip(tx))]
    pub async fn set_parent(
        tx: &mut Transaction,
        owner: AccountUuid,
        uuid: CollectionFolderUuid,
        parent: Option<CollectionFolderUuid>,
    ) -> Result<CollectionAccess, rorm::Error> {
        folder_tree::lock(&mut *tx, owner).await?;
        let parents = parents(&mut *tx, owner).await?;

        if !parents.contains_key(&uuid.0) {
            return Ok(CollectionAccess::Denied);
        }
        if let Some(parent) = parent
            && (!parents.contains_key(&parent.0)
                || folder_tree::lies_within(&parents, parent.0, uuid.0))
        {
            return Ok(CollectionAccess::Denied);
        }

        let affected = rorm::update(&mut *tx, CollectionFolderModel)
            .set(
                CollectionFolderModel.parent,
                parent.map(|parent| ForeignModelByField(parent.0)),
            )
            .condition(CollectionFolderModel.uuid.equals(uuid.0))
            .await?;
        Ok(access(affected, ()))
    }

    /// Rename a folder
    #[instrument(name = "CollectionFolder::rename", skip(tx))]
    pub async fn rename(
        tx: &mut Transaction,
        owner: AccountUuid,
        uuid: CollectionFolderUuid,
        name: MaxStr<64>,
    ) -> Result<CollectionAccess, rorm::Error> {
        let affected = rorm::update(&mut *tx, CollectionFolderModel)
            .set(CollectionFolderModel.name, name)
            .condition(rorm::and![
                CollectionFolderModel.uuid.equals(uuid.0),
                CollectionFolderModel.owner.equals(owner.into_inner()),
            ])
            .await?;
        Ok(access(affected, ()))
    }

    /// Throw a folder away, its contents moving one level up
    ///
    /// The folders and collections in it land in the folder it lay in; from a
    /// folder at the top, the collections end up in no folder.
    #[instrument(name = "CollectionFolder::delete", skip(tx))]
    pub async fn delete(
        tx: &mut Transaction,
        owner: AccountUuid,
        uuid: CollectionFolderUuid,
    ) -> Result<CollectionAccess, rorm::Error> {
        folder_tree::lock(&mut *tx, owner).await?;
        let parents = parents(&mut *tx, owner).await?;
        let Some(parent) = parents.get(&uuid.0).copied() else {
            return Ok(CollectionAccess::Denied);
        };

        rorm::update(&mut *tx, CollectionFolderModel)
            .set(
                CollectionFolderModel.parent,
                parent.map(ForeignModelByField),
            )
            .condition(CollectionFolderModel.parent.equals(Some(uuid.0)))
            .await?;
        rorm::update(&mut *tx, CollectionModel)
            .set(CollectionModel.folder, parent.map(ForeignModelByField))
            .condition(CollectionModel.folder.equals(Some(uuid.0)))
            .await?;
        let affected = rorm::delete(&mut *tx, CollectionFolderModel)
            .condition(CollectionFolderModel.uuid.equals(uuid.0))
            .await?;
        Ok(access(affected, ()))
    }

    /// Whether a folder is this account's to put something into
    ///
    /// Locks the account's folders, so the folder is still there when the
    /// transaction files something in it.
    #[instrument(name = "CollectionFolder::belongs_to", skip(tx))]
    pub async fn belongs_to(
        tx: &mut Transaction,
        owner: AccountUuid,
        uuid: CollectionFolderUuid,
    ) -> Result<bool, rorm::Error> {
        folder_tree::lock(&mut *tx, owner).await?;
        let found = rorm::query(&mut *tx, CollectionFolderModel.uuid)
            .condition(rorm::and![
                CollectionFolderModel.uuid.equals(uuid.0),
                CollectionFolderModel.owner.equals(owner.into_inner()),
            ])
            .optional()
            .await?;
        Ok(found.is_some())
    }
}

impl From<CollectionFolderModel> for CollectionFolder {
    fn from(value: CollectionFolderModel) -> Self {
        Self {
            uuid: CollectionFolderUuid(value.uuid),
            owner: AccountUuid::new_from_field(value.owner),
            name: value.name,
            parent: value.parent.map(CollectionFolderUuid::new_from_field),
            created_at: value.created_at,
        }
    }
}

/// Every folder of the account, with the folder it lies in
async fn parents(tx: &mut Transaction, owner: AccountUuid) -> Result<Parents, rorm::Error> {
    let folders = rorm::query(
        &mut *tx,
        (CollectionFolderModel.uuid, CollectionFolderModel.parent),
    )
    .condition(CollectionFolderModel.owner.equals(owner.into_inner()))
    .all()
    .await?;
    Ok(folders
        .into_iter()
        .map(|(uuid, parent)| (uuid, parent.map(|parent| parent.0)))
        .collect())
}
