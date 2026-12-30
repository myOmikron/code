//! Deck folders inside deck folders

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

/// Asks for a folder called `name` in `parent`
async fn try_create(client: &mut TestClient, name: &str, parent: &Value) -> TestResponse {
    client
        .json(
            Method::POST,
            &api("folders"),
            &json!({ "name": name, "parent": parent }),
        )
        .await
}

/// Makes a folder called `name` in `parent`, returning its uuid
async fn create(client: &mut TestClient, name: &str, parent: &Value) -> Value {
    try_create(client, name, parent).await.ok_json()["uuid"].clone()
}

/// Asks to put `folder` into `parent`
async fn put_into(client: &mut TestClient, folder: &Value, parent: &Value) -> TestResponse {
    let folder = folder.as_str().expect("folder uuid");
    client
        .json(
            Method::POST,
            &api(&format!("folders/{folder}/parent")),
            &json!({ "parent": parent }),
        )
        .await
}

/// Throws `folder` away
async fn delete(client: &mut TestClient, folder: &Value) {
    let folder = folder.as_str().expect("folder uuid");
    client
        .json(
            Method::DELETE,
            &api(&format!("folders/{folder}")),
            &json!(null),
        )
        .await
        .ok_json();
}

/// The listed folder with this uuid
async fn listed(client: &mut TestClient, folder: &Value) -> Value {
    client.get(&api("folders")).await.ok_json()["folders"]
        .as_array()
        .expect("folders")
        .iter()
        .find(|entry| entry["uuid"] == *folder)
        .cloned()
        .expect("the folder is listed")
}

/// The uuid of the account's archive
async fn archive(client: &mut TestClient) -> Value {
    client.get(&api("folders")).await.ok_json()["folders"]
        .as_array()
        .expect("folders")
        .iter()
        .find(|entry| entry["kind"] == "Archive")
        .expect("an archive")["uuid"]
        .clone()
}

/// Builds a deck filed in `folder`, returning its uuid
async fn deck_in(client: &mut TestClient, folder: &Value) -> String {
    let deck = client
        .json(
            Method::POST,
            &api("decks"),
            &json!({ "name": "Deck", "format": "commander", "visibility": "Private" }),
        )
        .await
        .ok_json()["uuid"]
        .as_str()
        .expect("deck uuid")
        .to_string();
    client
        .json(
            Method::POST,
            &api(&format!("decks/{deck}/folder")),
            &json!({ "folder": folder }),
        )
        .await
        .ok_json();
    deck
}

/// The folder a deck is filed in
async fn folder_of(client: &mut TestClient, deck: &str) -> Value {
    client.get(&api(&format!("decks/{deck}"))).await.ok_json()["folder"].clone()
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
fn a_request_without_a_parent_makes_a_folder_at_the_top() {
    run(async {
        let mut client = member().await;
        let folder = client
            .json(Method::POST, &api("folders"), &json!({ "name": "Shelf" }))
            .await
            .ok_json();
        assert_eq!(folder["parent"], Value::Null);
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
fn the_archive_neither_nests_nor_holds_folders() {
    run(async {
        let mut client = member().await;
        let folder = create(&mut client, "Folder", &Value::Null).await;
        let archive = archive(&mut client).await;

        for refused in [
            put_into(&mut client, &archive, &folder).await,
            put_into(&mut client, &folder, &archive).await,
            try_create(&mut client, "Inside", &archive).await,
        ] {
            assert_eq!(refused.status, StatusCode::BAD_REQUEST);
        }
    });
}

#[test]
fn a_folder_of_another_account_is_out_of_reach() {
    run(async {
        let mut client = member().await;
        let mut stranger = member().await;
        let own = create(&mut client, "Own", &Value::Null).await;
        let foreign = create(&mut stranger, "Foreign", &Value::Null).await;

        for refused in [
            put_into(&mut client, &own, &foreign).await,
            put_into(&mut client, &foreign, &own).await,
            try_create(&mut client, "Inside", &foreign).await,
        ] {
            assert_eq!(refused.status, StatusCode::BAD_REQUEST);
        }
    });
}

#[test]
fn deleting_a_folder_moves_its_contents_one_level_up() {
    run(async {
        let mut client = member().await;
        let top = create(&mut client, "Top", &Value::Null).await;
        let middle = create(&mut client, "Middle", &top).await;
        let bottom = create(&mut client, "Bottom", &middle).await;
        let deck = deck_in(&mut client, &middle).await;
        let deeper = deck_in(&mut client, &bottom).await;

        delete(&mut client, &middle).await;
        assert_eq!(listed(&mut client, &bottom).await["parent"], top);
        assert_eq!(folder_of(&mut client, &deck).await, top);
        assert_eq!(folder_of(&mut client, &deeper).await, bottom);

        delete(&mut client, &top).await;
        assert_eq!(listed(&mut client, &bottom).await["parent"], Value::Null);
        assert_eq!(folder_of(&mut client, &deck).await, Value::Null);
    });
}
