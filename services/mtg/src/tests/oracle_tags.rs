//! What a card does, asked by one of its printings

use galvyn::core::Module;
use galvyn::rorm::Database;
use galvyn::rorm::fields::types::MaxStr;
use serde_json::json;
use uuid::Uuid;

use crate::models::oracle_tag::OracleTag;
use crate::models::oracle_tag::TaggedCards;
use crate::models::printing::Printing;
use crate::tests::harness::App;
use crate::tests::harness::TestClient;
use crate::tests::harness::api;
use crate::tests::harness::run;
use crate::utils::catalog_sync::printing_from_json;

fn tag(slug: &str, cards: i32, oracle_ids: Vec<Uuid>) -> TaggedCards {
    TaggedCards {
        id: Uuid::new_v4(),
        slug: MaxStr::new(slug.to_string()).expect("short enough"),
        label: MaxStr::new(slug.replace('-', " ")).expect("short enough"),
        description: None,
        cards,
        oracle_ids,
    }
}

#[test]
fn anybody_reads_the_rarest_tag_first_and_a_new_file_replaces_the_old() {
    run(async {
        App::get().await;
        let (printing, card, other) = (Uuid::new_v4(), Uuid::new_v4(), Uuid::new_v4());
        let row = printing_from_json(
            &json!({
                "id": printing,
                "oracle_id": card,
                "name": "Viscera Seer",
                "set": "tst",
                "set_name": "Test",
                "collector_number": &printing.simple().to_string()[..8],
            })
            .to_string(),
        );
        let mut tx = Database::global()
            .start_transaction()
            .await
            .expect("start a transaction");
        Printing::upsert_many(&mut tx, &[row])
            .await
            .expect("file the card");
        for tags in [
            vec![tag("outdated", 1, vec![card])],
            vec![
                tag("activated-ability", 900, vec![card, other]),
                tag("free-sacrifice-outlet", 90, vec![card]),
                tag("ramp", 5, vec![other]),
            ],
        ] {
            OracleTag::replace_all(&mut tx, &tags)
                .await
                .expect("write the tags");
        }
        tx.commit().await.expect("commit");

        let mut client = TestClient::new();
        let body = client
            .get(&api(&format!("printings/{printing}/oracle-tags")))
            .await
            .ok_json();
        assert_eq!(
            body["tags"],
            json!([
                { "slug": "free-sacrifice-outlet", "label": "free sacrifice outlet", "description": null },
                { "slug": "activated-ability", "label": "activated ability", "description": null },
            ])
        );

        let unknown = client
            .get(&api(&format!("printings/{}/oracle-tags", Uuid::new_v4())))
            .await
            .ok_json();
        assert_eq!(unknown["tags"], json!([]));
    });
}
