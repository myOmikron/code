//! Collection folders, and the folder a collection lies in

use galvyn::core::re_exports::axum::http::Method;
use galvyn::core::re_exports::axum::http::StatusCode;
use serde_json::Value;
use serde_json::json;

use crate::models::account::Role;
use crate::tests::harness::TestClient;
use crate::tests::harness::TestResponse;
use crate::tests::harness::api;
use crate::tests::harness::create_account;
use crate::tests::harness::run;

/// A logged-in Member without any folders
async fn member() -> TestClient {
    TestClient::logged_in(&create_account(Role::Member).await).await
}

/// The text of a uuid in an answer
fn text(uuid: &Value) -> &str {
    uuid.as_str().expect("a uuid")
}

/// Asks for a folder called `name` in `parent`
async fn try_create(client: &mut TestClient, name: &str, parent: &Value) -> TestResponse {
    client
        .json(
            Method::POST,
            &api("collection-folders"),
            &json!({ "name": name, "parent": parent }),
        )
        .await
}

/// Makes a folder called `name` in `parent`, returning its uuid
async fn create(client: &mut TestClient, name: &str, parent: &Value) -> Value {
    try_create(client, name, parent).await.ok_json()["uuid"].clone()
}

/// Asks to call `folder` something else
async fn rename(client: &mut TestClient, folder: &Value, name: &str) -> TestResponse {
    client
        .json(
            Method::PUT,
            &api(&format!("collection-folders/{}", text(folder))),
            &json!({ "name": name }),
        )
        .await
}

/// Asks to put `folder` into `parent`
async fn put_into(client: &mut TestClient, folder: &Value, parent: &Value) -> TestResponse {
    client
        .json(
            Method::POST,
            &api(&format!("collection-folders/{}/parent", text(folder))),
            &json!({ "parent": parent }),
        )
        .await
}

/// Asks to throw `folder` away
async fn delete(client: &mut TestClient, folder: &Value) -> TestResponse {
    client
        .json(
            Method::DELETE,
            &api(&format!("collection-folders/{}", text(folder))),
            &json!(null),
        )
        .await
}

/// Every folder the account keeps
async fn folders(client: &mut TestClient) -> Vec<Value> {
    client.get(&api("collection-folders")).await.ok_json()["folders"]
        .as_array()
        .expect("folders")
        .clone()
}

/// The listed folder with this uuid
async fn listed(client: &mut TestClient, folder: &Value) -> Value {
    folders(client)
        .await
        .into_iter()
        .find(|entry| entry["uuid"] == *folder)
        .expect("the folder is listed")
}

/// What a request says about a collection, without a folder
fn binder() -> Value {
    json!({
        "name": "Binder",
        "description": "",
        "color": "zinc",
        "icon": "box",
        "visibility": "Private",
    })
}

/// What a request says about a collection that is to lie in `folder`
fn binder_in(folder: &Value) -> Value {
    let mut body = binder();
    body["folder"] = folder.clone();
    body
}

/// Asks for the collection `body` describes
async fn try_collection(client: &mut TestClient, body: &Value) -> TestResponse {
    client.json(Method::POST, &api("collections"), body).await
}

/// Makes the collection `body` describes, returning its uuid
async fn collection(client: &mut TestClient, body: &Value) -> Value {
    try_collection(client, body).await.ok_json()["uuid"].clone()
}

/// Asks to change a collection to what `body` describes
async fn edit(client: &mut TestClient, collection: &Value, body: &Value) -> TestResponse {
    client
        .json(
            Method::PUT,
            &api(&format!("collections/{}", text(collection))),
            body,
        )
        .await
}

/// Asks to file a collection in `folder`
async fn file(client: &mut TestClient, collection: &Value, folder: &Value) -> TestResponse {
    client
        .json(
            Method::POST,
            &api(&format!("collections/{}/folder", text(collection))),
            &json!({ "folder": folder }),
        )
        .await
}

/// The folder a collection is filed in, as its owner is told by itself and in the list
async fn folder_of(client: &mut TestClient, collection: &Value) -> Value {
    let alone = client
        .get(&api(&format!("collections/{}", text(collection))))
        .await
        .ok_json();
    let all = client.get(&api("collections")).await.ok_json();
    let in_list = all
        .as_array()
        .expect("collections")
        .iter()
        .find(|entry| entry["collection"]["uuid"] == *collection)
        .expect("the collection is listed");
    assert_eq!(in_list["collection"]["folder"], alone["folder"]);
    alone["folder"].clone()
}

#[test]
fn an_account_starts_without_collection_folders() {
    run(async {
        let mut client = member().await;
        assert_eq!(folders(&mut client).await, Vec::<Value>::new());
    });
}

#[test]
fn folders_are_listed_by_name_and_can_be_renamed() {
    run(async {
        let mut client = member().await;
        let first = create(&mut client, "Attic", &Value::Null).await;
        create(&mut client, "Hallway", &Value::Null).await;
        rename(&mut client, &first, "Office").await.ok_json();

        let names: Vec<Value> = folders(&mut client)
            .await
            .into_iter()
            .map(|folder| folder["name"].clone())
            .collect();
        assert_eq!(names, ["Hallway", "Office"]);
    });
}

#[test]
fn a_name_is_as_long_as_that_of_a_deck_folder_at_most() {
    run(async {
        let mut client = member().await;
        let folder = create(&mut client, &"a".repeat(64), &Value::Null).await;
        let long = "a".repeat(65);

        for refused in [
            try_create(&mut client, &long, &Value::Null).await,
            rename(&mut client, &folder, &long).await,
        ] {
            assert_eq!(refused.status, StatusCode::BAD_REQUEST);
        }
        assert_eq!(folders(&mut client).await.len(), 1);
    });
}

#[test]
fn a_folder_is_made_inside_another_and_moved_back_out() {
    run(async {
        let mut client = member().await;
        let outer = create(&mut client, "Outer", &Value::Null).await;
        let inner = create(&mut client, "Inner", &outer).await;
        assert_eq!(listed(&mut client, &outer).await["parent"], Value::Null);
        assert_eq!(listed(&mut client, &inner).await["parent"], outer);

        put_into(&mut client, &inner, &Value::Null).await.ok_json();
        assert_eq!(listed(&mut client, &inner).await["parent"], Value::Null);
    });
}

#[test]
fn a_folder_never_ends_up_inside_itself() {
    run(async {
        let mut client = member().await;
        let top = create(&mut client, "Top", &Value::Null).await;
        let middle = create(&mut client, "Middle", &top).await;
        let bottom = create(&mut client, "Bottom", &middle).await;

        for parent in [&top, &middle, &bottom] {
            let refused = put_into(&mut client, &top, parent).await;
            assert_eq!(refused.status, StatusCode::BAD_REQUEST);
        }
        assert_eq!(listed(&mut client, &top).await["parent"], Value::Null);
    });
}

#[test]
fn a_folder_of_another_account_is_out_of_reach() {
    run(async {
        let mut client = member().await;
        let mut stranger = member().await;
        let own = create(&mut client, "Own", &Value::Null).await;
        let binder = collection(&mut client, &binder_in(&own)).await;
        let foreign = create(&mut stranger, "Foreign", &Value::Null).await;

        for refused in [
            put_into(&mut client, &own, &foreign).await,
            put_into(&mut client, &foreign, &own).await,
            try_create(&mut client, "Inside", &foreign).await,
            rename(&mut client, &foreign, "Mine").await,
            delete(&mut client, &foreign).await,
            file(&mut client, &binder, &foreign).await,
            edit(&mut client, &binder, &binder_in(&foreign)).await,
            try_collection(&mut client, &binder_in(&foreign)).await,
        ] {
            assert_eq!(refused.status, StatusCode::BAD_REQUEST);
        }
        assert_eq!(folder_of(&mut client, &binder).await, own);
        assert_eq!(listed(&mut stranger, &foreign).await["name"], "Foreign");
        assert_eq!(folders(&mut client).await.len(), 1);
    });
}

#[test]
fn a_collection_of_another_account_is_not_filed() {
    run(async {
        let mut client = member().await;
        let mut stranger = member().await;
        let own = create(&mut client, "Own", &Value::Null).await;
        let foreign = collection(&mut stranger, &binder()).await;

        for folder in [&own, &Value::Null] {
            let refused = file(&mut client, &foreign, folder).await;
            assert_eq!(refused.status, StatusCode::BAD_REQUEST);
        }
        assert_eq!(folder_of(&mut stranger, &foreign).await, Value::Null);
    });
}

#[test]
fn deck_folders_and_collection_folders_do_not_mix() {
    run(async {
        let mut client = member().await;
        let own = create(&mut client, "Collections", &Value::Null).await;
        let binder = collection(&mut client, &binder()).await;
        let for_decks = client
            .json(Method::POST, &api("folders"), &json!({ "name": "Decks" }))
            .await
            .ok_json()["uuid"]
            .clone();

        for refused in [
            file(&mut client, &binder, &for_decks).await,
            edit(&mut client, &binder, &binder_in(&for_decks)).await,
            try_collection(&mut client, &binder_in(&for_decks)).await,
            put_into(&mut client, &own, &for_decks).await,
            put_into(&mut client, &for_decks, &own).await,
            try_create(&mut client, "Inside", &for_decks).await,
        ] {
            assert_eq!(refused.status, StatusCode::BAD_REQUEST);
        }
        assert_eq!(folder_of(&mut client, &binder).await, Value::Null);
    });
}

#[test]
fn a_new_collection_lies_in_the_chosen_folder_or_in_none() {
    run(async {
        let mut client = member().await;
        let folder = create(&mut client, "Shelf", &Value::Null).await;

        let filed = try_collection(&mut client, &binder_in(&folder))
            .await
            .ok_json();
        assert_eq!(filed["folder"], folder);
        assert_eq!(folder_of(&mut client, &filed["uuid"]).await, folder);

        let unfiled = try_collection(&mut client, &binder()).await.ok_json();
        assert_eq!(unfiled["folder"], Value::Null);
        assert_eq!(folder_of(&mut client, &unfiled["uuid"]).await, Value::Null);
    });
}

#[test]
fn a_collection_is_filed_and_taken_out_again() {
    run(async {
        let mut client = member().await;
        let folder = create(&mut client, "Shelf", &Value::Null).await;
        let other = create(&mut client, "Other", &Value::Null).await;
        let binder = collection(&mut client, &binder()).await;

        for target in [&folder, &other, &Value::Null] {
            file(&mut client, &binder, target).await.ok_json();
            assert_eq!(folder_of(&mut client, &binder).await, *target);
        }
    });
}

#[test]
fn an_edit_moves_a_collection_only_when_it_names_a_folder() {
    run(async {
        let mut client = member().await;
        let folder = create(&mut client, "Shelf", &Value::Null).await;
        let uuid = collection(&mut client, &binder()).await;

        edit(&mut client, &uuid, &binder_in(&folder))
            .await
            .ok_json();
        assert_eq!(folder_of(&mut client, &uuid).await, folder);

        let mut renamed = binder();
        renamed["name"] = json!("Trades");
        edit(&mut client, &uuid, &renamed).await.ok_json();
        let seen = client
            .get(&api(&format!("collections/{}", text(&uuid))))
            .await
            .ok_json();
        assert_eq!(seen["name"], "Trades");
        assert_eq!(seen["folder"], folder);

        edit(&mut client, &uuid, &binder_in(&Value::Null))
            .await
            .ok_json();
        assert_eq!(folder_of(&mut client, &uuid).await, Value::Null);
    });
}

#[test]
fn deleting_a_folder_moves_its_contents_one_level_up() {
    run(async {
        let mut client = member().await;
        let top = create(&mut client, "Top", &Value::Null).await;
        let middle = create(&mut client, "Middle", &top).await;
        let bottom = create(&mut client, "Bottom", &middle).await;
        let binder = collection(&mut client, &binder_in(&middle)).await;
        let deeper = collection(&mut client, &binder_in(&bottom)).await;

        delete(&mut client, &middle).await.ok_json();
        assert_eq!(listed(&mut client, &bottom).await["parent"], top);
        assert_eq!(folder_of(&mut client, &binder).await, top);
        assert_eq!(folder_of(&mut client, &deeper).await, bottom);

        delete(&mut client, &top).await.ok_json();
        assert_eq!(listed(&mut client, &bottom).await["parent"], Value::Null);
        assert_eq!(folder_of(&mut client, &binder).await, Value::Null);
    });
}

#[test]
fn nobody_but_the_owner_sees_where_a_collection_lies() {
    run(async {
        let owner = create_account(Role::Member).await;
        let mut client = TestClient::logged_in(&owner).await;
        let folder = create(&mut client, "Secret shelf", &Value::Null).await;
        let collection = collection(&mut client, &binder_in(&folder)).await;
        let own_view = api(&format!("collections/{}", text(&collection)));
        let mut stranger = member().await;
        let mut admin = TestClient::logged_in(&create_account(Role::Admin).await).await;
        let mut anonymous = TestClient::new();

        client
            .json(
                Method::POST,
                &own_view,
                &json!({ "visibility": "Unlisted" }),
            )
            .await
            .ok_json();
        let token = client.get(&own_view).await.ok_json()["share_token"].clone();
        let by_link = anonymous
            .get(&api(&format!(
                "shared/collections/{}",
                token.as_str().expect("a share token")
            )))
            .await;

        client
            .json(Method::POST, &own_view, &json!({ "visibility": "Public" }))
            .await
            .ok_json();
        let to_stranger = stranger.get(&own_view).await;
        assert_eq!(to_stranger.ok_json()["folder"], Value::Null);

        for foreign in [
            by_link,
            to_stranger,
            admin.get(&own_view).await,
            anonymous
                .get(&api(&format!("explore/collections/{}", text(&collection))))
                .await,
            anonymous
                .get(&api(&format!("explore/profiles/{}", owner.username)))
                .await,
        ] {
            let body = foreign.ok_json().to_string();
            assert!(body.contains("Binder"), "{body}");
            assert!(!body.contains(text(&folder)), "{body}");
            assert!(!body.contains("Secret shelf"), "{body}");
        }
        assert_eq!(folder_of(&mut client, &collection).await, folder);

        assert_eq!(folders(&mut stranger).await, Vec::<Value>::new());
        assert_eq!(folders(&mut admin).await, Vec::<Value>::new());
    });
}
