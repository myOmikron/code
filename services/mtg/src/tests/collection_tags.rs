//! A collection's card list narrowed to Global tags, and how many copies carry each

use galvyn::core::re_exports::axum::http::StatusCode;
use serde_json::Value;
use serde_json::json;
use uuid::Uuid;

use crate::models::account::Role;
use crate::tests::collection_grouping::Card;
use crate::tests::collection_grouping::Shelf;
use crate::tests::collection_grouping::names;
use crate::tests::collection_grouping::print;
use crate::tests::collection_grouping::total;
use crate::tests::default_printing::unique;
use crate::tests::harness::TestClient;
use crate::tests::harness::api;
use crate::tests::harness::create_account;
use crate::tests::harness::run;

/// Files copies of a card of its own under a name, tagged, answering the stack's uuid
async fn file(shelf: &mut Shelf, name: &str, quantity: i32, tags: &[&str]) -> String {
    let printing = print(Card {
        name,
        ..Card::default()
    })
    .await;
    let entry = shelf.file(printing, quantity).await;
    for tag in tags {
        shelf.put_tag(&entry, tag).await;
    }
    entry
}

/// The copies the statistics count for a tag, or for `untagged`, `None` where they do not name it
fn copies(statistics: &Value, key: &str) -> Option<i64> {
    statistics["tags"]
        .as_array()
        .expect("tags")
        .iter()
        .find(|bucket| bucket["key"] == json!(key))
        .map(|bucket| bucket["cards"].as_i64().expect("copies"))
}

#[test]
fn one_tag_lists_only_its_cards_and_the_totals_count_those() {
    run(async {
        let mut shelf = Shelf::new().await;
        let ramp = shelf.tag("Ramp").await;
        let combo = shelf.tag("Combo").await;
        file(&mut shelf, "Both", 1, &[&ramp, &combo]).await;
        file(&mut shelf, "Only Ramp", 2, &[&ramp]).await;
        file(&mut shelf, "Only Combo", 4, &[&combo]).await;
        file(&mut shelf, "None", 8, &[]).await;

        let page = shelf.cards(&format!("sort=name&tags={ramp}")).await;

        assert_eq!(names(&page), ["Both", "Only Ramp"]);
        assert_eq!(page["total"], json!(2));
        assert_eq!(page["listed"], json!(2));
        assert_eq!(page["total_copies"], json!(3));
    });
}

#[test]
fn several_tags_list_the_cards_with_any_of_them_once() {
    run(async {
        let mut shelf = Shelf::new().await;
        let ramp = shelf.tag("Ramp").await;
        let combo = shelf.tag("Combo").await;
        let draw = shelf.tag("Draw").await;
        file(&mut shelf, "Both", 1, &[&ramp, &combo]).await;
        file(&mut shelf, "Only Ramp", 2, &[&ramp]).await;
        file(&mut shelf, "Only Combo", 4, &[&combo]).await;
        file(&mut shelf, "Only Draw", 8, &[&draw]).await;
        file(&mut shelf, "None", 16, &[]).await;

        let page = shelf.cards(&format!("sort=name&tags={ramp},{combo}")).await;

        assert_eq!(names(&page), ["Both", "Only Combo", "Only Ramp"]);
        assert_eq!(page["total"], json!(3));
        assert_eq!(page["total_copies"], json!(7));
    });
}

#[test]
fn cards_without_a_tag_are_listed_alone_or_next_to_those_of_a_tag() {
    run(async {
        let mut shelf = Shelf::new().await;
        let ramp = shelf.tag("Ramp").await;
        let combo = shelf.tag("Combo").await;
        file(&mut shelf, "Both", 1, &[&ramp, &combo]).await;
        file(&mut shelf, "Only Ramp", 2, &[&ramp]).await;
        file(&mut shelf, "Only Combo", 4, &[&combo]).await;
        file(&mut shelf, "None", 8, &[]).await;
        file(&mut shelf, "Neither", 16, &[]).await;

        let untagged = shelf.cards("sort=name&untagged=true").await;
        let with_ramp = shelf
            .cards(&format!("sort=name&untagged=true&tags={ramp}"))
            .await;

        assert_eq!(names(&untagged), ["Neither", "None"]);
        assert_eq!(untagged["total"], json!(2));
        assert_eq!(untagged["total_copies"], json!(24));
        assert_eq!(names(&with_ramp), ["Both", "Neither", "None", "Only Ramp"]);
        assert_eq!(with_ramp["total"], json!(4));
        assert_eq!(with_ramp["total_copies"], json!(27));
    });
}

#[test]
fn the_totals_count_every_page_of_what_is_left() {
    run(async {
        let mut shelf = Shelf::new().await;
        let ramp = shelf.tag("Ramp").await;
        for at in 0..5 {
            file(&mut shelf, &format!("Ramp {at}"), 2, &[&ramp]).await;
            file(&mut shelf, &format!("Filler {at}"), 1, &[]).await;
        }

        let mut listed = Vec::new();
        for offset in [0, 2, 4] {
            let page = shelf
                .cards(&format!("sort=name&limit=2&offset={offset}&tags={ramp}"))
                .await;
            assert_eq!(page["total"], json!(5), "on every page");
            assert_eq!(page["listed"], json!(5), "on every page");
            assert_eq!(page["total_copies"], json!(10), "on every page");
            listed.push(names(&page));
        }
        assert_eq!(
            listed,
            [
                vec!["Ramp 0", "Ramp 1"],
                vec!["Ramp 2", "Ramp 3"],
                vec!["Ramp 4"]
            ]
        );

        let first = shelf.cards(&format!("limit=3&tags={ramp}")).await;
        let after = first["next_cursor"].as_str().expect("a cursor");
        let second = shelf
            .cards(&format!("limit=3&after={after}&tags={ramp}"))
            .await;
        assert_eq!(names(&first), ["Ramp 0", "Ramp 1", "Ramp 2"]);
        assert_eq!(names(&second), ["Ramp 3", "Ramp 4"]);
    });
}

#[test]
fn groups_and_the_name_search_go_with_the_filter() {
    run(async {
        let mut shelf = Shelf::new().await;
        let ramp = shelf.tag("Ramp").await;
        let combo = shelf.tag("Combo").await;
        file(&mut shelf, "Both", 1, &[&ramp, &combo]).await;
        file(&mut shelf, "Only Ramp", 2, &[&ramp]).await;
        file(&mut shelf, "Only Combo", 4, &[&combo]).await;
        file(&mut shelf, "None", 8, &[]).await;

        let grouped = shelf
            .cards(&format!("group=tag&sort=name&tags={ramp}"))
            .await;
        let searched = shelf.cards(&format!("search=only&tags={ramp}")).await;

        assert_eq!(names(&grouped), ["Both", "Both", "Only Ramp"]);
        assert_eq!(total(&grouped, &ramp), (2, 3));
        assert_eq!(total(&grouped, &combo), (1, 1), "only of the cards left");
        assert_eq!(grouped["total"], json!(2));
        assert_eq!(names(&searched), ["Only Ramp"]);
        assert_eq!(searched["total"], json!(1));
    });
}

#[test]
fn a_tag_that_is_no_id_is_refused() {
    run(async {
        let mut shelf = Shelf::new().await;
        let url = api(&format!("collections/{}/cards?tags=ramp", shelf.collection));

        let response = shelf.owner.get(&url).await;

        assert_eq!(response.status, StatusCode::BAD_REQUEST, "{response:?}");
    });
}

#[test]
fn the_statistics_count_the_copies_of_each_tag_and_of_none() {
    run(async {
        let mut shelf = Shelf::new().await;
        let ramp = shelf.tag("Ramp").await;
        let combo = shelf.tag("Combo").await;
        let unused = shelf.tag("Unused").await;
        file(&mut shelf, "Both", 1, &[&ramp, &combo]).await;
        file(&mut shelf, "Only Ramp", 2, &[&ramp]).await;
        file(&mut shelf, "None", 8, &[]).await;
        file(&mut shelf, "Neither", 16, &[]).await;

        let statistics = shelf.statistics().await;

        assert_eq!(copies(&statistics, &ramp), Some(3));
        assert_eq!(copies(&statistics, &combo), Some(1));
        assert_eq!(copies(&statistics, "untagged"), Some(24));
        assert_eq!(copies(&statistics, &unused), None);
        assert_eq!(statistics["total_cards"], json!(27));
    });
}

#[test]
fn a_tag_is_on_every_stack_of_the_card_however_the_card_is_known() {
    run(async {
        let mut shelf = Shelf::new().await;
        let ramp = shelf.tag("Ramp").await;
        let oracle_id = Some(Uuid::new_v4());
        let nameless = unique("Nameless");
        let mut printings = Vec::new();
        for (name, oracle_id) in [
            ("Same Card", oracle_id),
            ("Same Card", oracle_id),
            (&nameless, None),
            (&nameless, None),
        ] {
            let card = Card {
                name,
                oracle_id,
                ..Card::default()
            };
            printings.push(print(card).await);
        }
        let not_in_the_catalog = Uuid::new_v4();
        printings.push(not_in_the_catalog);
        let mut stacks = Vec::new();
        for (at, printing) in printings.iter().enumerate() {
            stacks.push(shelf.file(*printing, 1 << at).await);
        }
        file(&mut shelf, "Other", 32, &[]).await;

        for (tagged, copies_with_tag) in [(0, 0b00011), (2, 0b01111), (4, 0b11111)] {
            shelf.put_tag(&stacks[tagged], &ramp).await;

            let page = shelf.cards(&format!("tags={ramp}")).await;
            let untagged = shelf.cards("untagged=true").await;
            let statistics = shelf.statistics().await;

            assert_eq!(page["total_copies"], json!(copies_with_tag));
            assert_eq!(untagged["total_copies"], json!(63 - copies_with_tag));
            assert_eq!(copies(&statistics, &ramp), Some(copies_with_tag));
            assert_eq!(copies(&statistics, "untagged"), Some(63 - copies_with_tag));
            for entry in page["entries"].as_array().expect("entries") {
                assert_eq!(entry["tags"], json!([ramp]), "each stack names it once");
            }
        }
    });
}

#[test]
fn the_tags_of_another_account_have_no_effect() {
    run(async {
        let mut shelf = Shelf::new().await;
        let mut other = Shelf::new().await;
        let printing = print(Card::default()).await;
        let mine = shelf.tag("Mine").await;
        let theirs = other.tag("Theirs").await;
        shelf.file(printing, 1).await;
        let entry = other.file(printing, 2).await;
        other.put_tag(&entry, &theirs).await;
        file(&mut shelf, "Tagged", 4, &[&mine]).await;

        let by_theirs = shelf.cards(&format!("tags={theirs}")).await;
        let by_both = shelf.cards(&format!("tags={mine},{theirs}")).await;
        let untagged = shelf.cards("untagged=true").await;
        let statistics = shelf.statistics().await;

        assert_eq!(by_theirs["total"], json!(0));
        assert_eq!(by_theirs["entries"], json!([]));
        assert_eq!(names(&by_both), ["Tagged"]);
        assert_eq!(untagged["total_copies"], json!(1));
        assert_eq!(copies(&statistics, &theirs), None);
        assert_eq!(copies(&statistics, "untagged"), Some(1));
        assert_eq!(copies(&statistics, &mine), Some(4));
    });
}

#[test]
fn nobody_else_learns_the_tags_of_a_collection() {
    run(async {
        let mut shelf = Shelf::new().await;
        let ramp = shelf.tag("Ramp").await;
        file(&mut shelf, "Tagged", 1, &[&ramp]).await;
        file(&mut shelf, "None", 2, &[]).await;
        let mut visitor = TestClient::logged_in(&create_account(Role::Member).await).await;

        let token = shelf.share().await;
        tells_no_tags(&mut visitor, &format!("shared/collections/{token}"), &ramp).await;
        shelf.publish().await;
        let public = format!("explore/collections/{}", shelf.collection);
        tells_no_tags(&mut visitor, &public, &ramp).await;
    });
}

/// Checks that a visitor reads a tagged collection without its tags
async fn tells_no_tags(visitor: &mut TestClient, collection: &str, tag: &str) {
    let cards = api(&format!("{collection}/cards"));
    let page = visitor.get(&cards).await.ok_json();
    assert_eq!(page["total_copies"], json!(3), "{collection}");

    for filter in [format!("tags={tag}"), "untagged=true".to_string()] {
        let mut filtered = cards.clone();
        filtered.set_query(Some(&filter));
        let response = visitor.get(&filtered).await;
        assert_eq!(
            response.status,
            StatusCode::BAD_REQUEST,
            "{collection} by {filter}: {response:?}"
        );
    }

    let statistics = visitor
        .get(&api(&format!("{collection}/statistics")))
        .await
        .ok_json();
    assert_eq!(statistics["total_cards"], json!(3), "{collection}");
    assert_eq!(statistics["tags"], json!([]), "{collection}");
}
