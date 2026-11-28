//! The Default printing order setting of an Account

use galvyn::core::re_exports::axum::http::Method;
use serde_json::Value;
use serde_json::json;

use crate::models::account::Role;
use crate::tests::harness::TestClient;
use crate::tests::harness::api;
use crate::tests::harness::create_account;
use crate::tests::harness::run;

/// The Default printing order `client`'s Account reads
async fn order_of(client: &mut TestClient) -> Value {
    let setting = client
        .get(&api("accounts/me/default-printing-order"))
        .await
        .ok_json();
    setting["order"].clone()
}

/// Sets `client`'s Default printing order to Newest first
async fn choose_newest_first(client: &mut TestClient) {
    client
        .json(
            Method::PUT,
            &api("accounts/me/default-printing-order"),
            &json!({ "order": "NewestFirst" }),
        )
        .await
        .ok_json();
}

#[test]
fn a_new_account_reads_cheapest_first_and_keeps_what_it_sets() {
    run(async {
        let mut client = TestClient::logged_in(&create_account(Role::Member).await).await;
        assert_eq!(order_of(&mut client).await, "CheapestFirst");

        choose_newest_first(&mut client).await;

        assert_eq!(order_of(&mut client).await, "NewestFirst");
    });
}

#[test]
fn choosing_an_order_leaves_other_accounts_alone() {
    run(async {
        let mut client = TestClient::logged_in(&create_account(Role::Member).await).await;
        let mut other = TestClient::logged_in(&create_account(Role::Member).await).await;

        choose_newest_first(&mut client).await;

        assert_eq!(order_of(&mut other).await, "CheapestFirst");
    });
}
