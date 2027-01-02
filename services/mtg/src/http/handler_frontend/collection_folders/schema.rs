//! Schemas for the folders an account files its collections in

use galvyn::core::re_exports::schemars;
use galvyn::core::re_exports::schemars::JsonSchema;
use galvyn::core::stuff::schema::SchemaDateTime;
use galvyn::rorm::fields::types::MaxStr;
use serde::Deserialize;
use serde::Serialize;

use crate::models::collection::folder::CollectionFolder;
use crate::models::collection::folder::CollectionFolderUuid;

/// A shelf an account files its collections on
#[derive(Debug, Clone, Serialize, Deserialize, JsonSchema)]
pub struct CollectionFolderResponse {
    /// Primary key
    pub uuid: CollectionFolderUuid,
    /// What the folder is called
    pub name: MaxStr<64>,
    /// The folder this one lies in, `null` at the top
    pub parent: Option<CollectionFolderUuid>,
    /// When the folder was made
    pub created_at: SchemaDateTime,
}

/// Every folder an account keeps for its collections
#[derive(Debug, Clone, Serialize, Deserialize, JsonSchema)]
pub struct ListCollectionFoldersResponse {
    /// The folders, alphabetically
    pub folders: Vec<CollectionFolderResponse>,
}

/// Request to make a folder
#[derive(Debug, Clone, Serialize, Deserialize, JsonSchema)]
pub struct CreateCollectionFolderRequest {
    /// What it is called
    pub name: MaxStr<64>,
    /// The folder to make it in, `null` for the top
    pub parent: Option<CollectionFolderUuid>,
}

/// Request to rename a folder
#[derive(Debug, Clone, Serialize, Deserialize, JsonSchema)]
pub struct UpdateCollectionFolderRequest {
    /// What it is called now
    pub name: MaxStr<64>,
}

/// Request to put a folder into another one
#[derive(Debug, Clone, Serialize, Deserialize, JsonSchema)]
pub struct SetCollectionFolderParentRequest {
    /// The folder to put it into, `null` for the top
    pub parent: Option<CollectionFolderUuid>,
}

impl From<CollectionFolder> for CollectionFolderResponse {
    fn from(folder: CollectionFolder) -> Self {
        Self {
            uuid: folder.uuid,
            name: folder.name,
            parent: folder.parent,
            created_at: SchemaDateTime(folder.created_at),
        }
    }
}
