//! Handlers for the folders an account files its collections in

use galvyn::core::Module;
use galvyn::core::re_exports::axum::extract::Path;
use galvyn::core::stuff::api_error::ApiError;
use galvyn::core::stuff::api_error::ApiResult;
use galvyn::core::stuff::api_json::ApiJson;
use galvyn::delete;
use galvyn::get;
use galvyn::post;
use galvyn::put;
use galvyn::rorm::Database;

use crate::http::handler_frontend::collection_folders::schema::CollectionFolderResponse;
use crate::http::handler_frontend::collection_folders::schema::CreateCollectionFolderRequest;
use crate::http::handler_frontend::collection_folders::schema::ListCollectionFoldersResponse;
use crate::http::handler_frontend::collection_folders::schema::SetCollectionFolderParentRequest;
use crate::http::handler_frontend::collection_folders::schema::UpdateCollectionFolderRequest;
use crate::models::account::Account;
use crate::models::collection::CollectionAccess;
use crate::models::collection::folder::CollectionFolder;
use crate::models::collection::folder::CollectionFolderUuid;

/// List every folder the account keeps for its collections
#[get("/")]
pub async fn get_all_collection_folders(
    account: Account,
) -> ApiResult<ApiJson<ListCollectionFoldersResponse>> {
    let mut tx = Database::global().start_transaction().await?;

    let folders = CollectionFolder::get_all_for_account(&mut tx, account.uuid)
        .await?
        .into_iter()
        .map(CollectionFolderResponse::from)
        .collect();

    tx.commit().await?;

    Ok(ApiJson(ListCollectionFoldersResponse { folders }))
}

/// Make a folder, at the top or inside another one
#[post("/")]
pub async fn create_collection_folder(
    account: Account,
    ApiJson(CreateCollectionFolderRequest { name, parent }): ApiJson<CreateCollectionFolderRequest>,
) -> ApiResult<ApiJson<CollectionFolderResponse>> {
    let mut tx = Database::global().start_transaction().await?;

    let folder = match CollectionFolder::create(&mut tx, account.uuid, name, parent).await? {
        CollectionAccess::Granted(folder) => folder,
        CollectionAccess::Denied => return Err(ApiError::bad_request("Request was denied")),
    };

    tx.commit().await?;

    Ok(ApiJson(CollectionFolderResponse::from(folder)))
}

/// Rename a folder
#[put("/{folder}")]
pub async fn update_collection_folder(
    account: Account,
    Path(folder_uuid): Path<CollectionFolderUuid>,
    ApiJson(UpdateCollectionFolderRequest { name }): ApiJson<UpdateCollectionFolderRequest>,
) -> ApiResult<ApiJson<()>> {
    let mut tx = Database::global().start_transaction().await?;

    match CollectionFolder::rename(&mut tx, account.uuid, folder_uuid, name).await? {
        CollectionAccess::Granted(()) => {}
        CollectionAccess::Denied => return Err(ApiError::bad_request("Request was denied")),
    }

    tx.commit().await?;

    Ok(ApiJson(()))
}

/// Put a folder, with everything in it, into another one or at the top
///
/// Refused for a folder that would end up inside itself.
#[post("/{folder}/parent")]
pub async fn set_collection_folder_parent(
    account: Account,
    Path(folder_uuid): Path<CollectionFolderUuid>,
    ApiJson(SetCollectionFolderParentRequest { parent }): ApiJson<SetCollectionFolderParentRequest>,
) -> ApiResult<ApiJson<()>> {
    let mut tx = Database::global().start_transaction().await?;

    match CollectionFolder::set_parent(&mut tx, account.uuid, folder_uuid, parent).await? {
        CollectionAccess::Granted(()) => {}
        CollectionAccess::Denied => return Err(ApiError::bad_request("Request was denied")),
    }

    tx.commit().await?;

    Ok(ApiJson(()))
}

/// Throw a folder away
///
/// The folders and collections in it move one level up, into the folder it lay
/// in. From a folder at the top, the collections end up in no folder.
#[delete("/{folder}")]
pub async fn delete_collection_folder(
    account: Account,
    Path(folder_uuid): Path<CollectionFolderUuid>,
) -> ApiResult<ApiJson<()>> {
    let mut tx = Database::global().start_transaction().await?;

    match CollectionFolder::delete(&mut tx, account.uuid, folder_uuid).await? {
        CollectionAccess::Granted(()) => {}
        CollectionAccess::Denied => return Err(ApiError::bad_request("Request was denied")),
    }

    tx.commit().await?;

    Ok(ApiJson(()))
}
