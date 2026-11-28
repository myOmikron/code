//! The Default printing order setting of an Account

use galvyn::core::re_exports::axum::http::Method;
use serde_json::json;

use crate::models::account::Role;
use crate::tests::harness::TestClient;
use crate::tests::harness::api;
use crate::tests::harness::create_account;
use crate::tests::harness::run;

#[test]
fn a_new_account_reads_cheapest_first_and_keeps_what_it_sets() {
    run(async {
        let mut client = TestClient::logged_in(&create_account(Role::Member).await).await;

        let setting = client
            .get(&api("accounts/me/default-printing-order"))
            .await
            .ok_json();
        assert_eq!(setting["order"], "CheapestFirst", "{setting}");

        client
            .json(
                Method::PUT,
                &api("accounts/me/default-printing-order"),
                &json!({ "order": "NewestFirst" }),
            )
            .await
            .ok_json();
        let setting = client
            .get(&api("accounts/me/default-printing-order"))
            .await
            .ok_json();
        assert_eq!(setting["order"], "NewestFirst", "{setting}");

        // Another account is not affected
        let mut other = TestClient::logged_in(&create_account(Role::Member).await).await;
        let setting = other
            .get(&api("accounts/me/default-printing-order"))
            .await
            .ok_json();
        assert_eq!(setting["order"], "CheapestFirst", "{setting}");
    });
}
