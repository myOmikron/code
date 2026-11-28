//! The printing a card named by its name alone resolves to: its Default printing

use galvyn::core::Module;
use galvyn::core::re_exports::axum::http::Method;
use galvyn::rorm::Database;
use serde_json::Value;
use serde_json::json;
use uuid::Uuid;

use crate::models::account::Role;
use crate::models::printing::Printing;
use crate::tests::harness::App;
use crate::tests::harness::TestClient;
use crate::tests::harness::api;
use crate::tests::harness::create_account;
use crate::tests::harness::run;
use crate::utils::catalog_sync::printing_from_json;

/// One printing of a test card, as far as choosing a Default printing reads it
pub(super) struct Print<'a> {
    /// Release date, `YYYY-MM-DD`
    released: &'a str,
    /// Collector number as printed
    number: &'a str,
    /// Whether it is legal in some format
    legal: bool,
    /// Scryfall's finishes
    finishes: &'a [&'a str],
    /// The non-foil EUR price, as Scryfall writes it
    eur: Option<&'a str>,
    /// The foil EUR price, as Scryfall writes it
    eur_foil: Option<&'a str>,
    /// Scryfall's language code
    lang: &'a str,
}

impl Default for Print<'_> {
    fn default() -> Self {
        Self {
            released: "2020-01-01",
            number: "1",
            legal: true,
            finishes: &["nonfoil", "foil"],
            eur: None,
            eur_foil: None,
            lang: "en",
        }
    }
}

impl<'a> Print<'a> {
    /// The default printing at a non-foil EUR price, as Scryfall writes it
    pub(super) fn priced(eur: &'a str) -> Self {
        Self {
            eur: Some(eur),
            ..Self::default()
        }
    }

    /// The default printing at a non-foil and a foil EUR price, as Scryfall writes them
    pub(super) fn priced_foil(eur: &'a str, eur_foil: &'a str) -> Self {
        Self {
            eur: Some(eur),
            eur_foil: Some(eur_foil),
            ..Self::default()
        }
    }
}

impl<'a> Print<'a> {
    /// A printing released on `released` under collector number `number` at a non-foil EUR price
    pub(super) fn dated(released: &'a str, number: &'a str, eur: &'a str) -> Self {
        Self {
            released,
            number,
            eur: Some(eur),
            ..Self::default()
        }
    }
}

/// A card name no other test files a printing under
pub(super) fn unique(name: &str) -> String {
    format!("{name} {}", Uuid::new_v4().simple())
}

/// Files one printing of `name` into the catalog and answers its id
pub(super) async fn file(name: &str, print: Print<'_>) -> Uuid {
    file_of(name, print, Uuid::new_v4()).await
}

/// Files `count` printings of one card named `name` and answers their ids
pub(super) async fn file_printings(name: &str, count: usize) -> Vec<Uuid> {
    let oracle = Uuid::new_v4();
    let mut printings = Vec::with_capacity(count);
    for _ in 0..count {
        printings.push(file_of(name, Print::default(), oracle).await);
    }
    printings
}

/// Files one printing of the card `oracle` and answers its id
pub(super) async fn file_of(name: &str, print: Print<'_>, oracle: Uuid) -> Uuid {
    let id = Uuid::new_v4();
    let legalities = if print.legal {
        json!({ "commander": "legal" })
    } else {
        json!({ "commander": "not_legal" })
    };
    let printing = printing_from_json(
        &json!({
            "id": id,
            "oracle_id": oracle,
            "name": name,
            "set": "tdp",
            "set_name": "Test Default Printing",
            "collector_number": print.number,
            "lang": print.lang,
            "released_at": print.released,
            "legalities": legalities,
            "finishes": print.finishes,
            "prices": { "eur": print.eur, "eur_foil": print.eur_foil },
        })
        .to_string(),
    );
    App::get().await;
    let mut tx = Database::global()
        .start_transaction()
        .await
        .expect("start a transaction");
    Printing::upsert_many(&mut tx, &[printing])
        .await
        .expect("file the card");
    tx.commit().await.expect("commit");
    id
}

/// Resolves one lookup and answers what it was placed on, `None` when nothing
async fn placed(client: &mut TestClient, lookup: Value) -> Option<Value> {
    let body = client
        .json(
            Method::POST,
            &api("printings/resolve"),
            &json!({ "lookups": [lookup] }),
        )
        .await
        .ok_json();

    body["printings"]
        .as_array()
        .expect("a list")
        .first()
        .cloned()
}

/// The id of a placed printing
fn id_of(printing: &Value) -> Uuid {
    printing["id"]
        .as_str()
        .and_then(|id| id.parse().ok())
        .expect("an id")
}

/// Resolves one lookup and answers the printing it was placed on
async fn resolve(client: &mut TestClient, lookup: Value) -> Option<Uuid> {
    placed(client, lookup).await.as_ref().map(id_of)
}

/// Resolves `name` by its name alone
async fn by_name(client: &mut TestClient, name: &str) -> Option<Uuid> {
    resolve(client, json!({ "name": name })).await
}

/// Resolves `name` by its name alone, answering the printing and whether it is filed as foil
async fn by_name_filed(client: &mut TestClient, name: &str, foil: bool) -> Option<(Uuid, bool)> {
    placed(client, json!({ "name": name, "foil": foil }))
        .await
        .map(|printing| {
            (
                id_of(&printing),
                printing["foil"].as_bool().expect("a foil flag"),
            )
        })
}

/// A client of a fresh member, who keeps the Default printing order Cheapest first
async fn member() -> TestClient {
    let member = create_account(Role::Member).await;
    TestClient::logged_in(&member).await
}

/// A client of a fresh member who chose Newest first
async fn newest_first_member() -> TestClient {
    let mut client = member().await;
    client
        .json(
            Method::PUT,
            &api("accounts/me/default-printing-order"),
            &json!({ "order": "NewestFirst" }),
        )
        .await
        .ok_json();
    client
}

/// A client for each Default printing order
async fn both_orders() -> [TestClient; 2] {
    [member().await, newest_first_member().await]
}

#[test]
fn cheapest_first_picks_the_cheapest_printing_over_a_newer_one() {
    run(async {
        let mut client = member().await;
        let name = unique("Cheapest Over Newest");
        let cheapest = file(
            &name,
            Print {
                released: "1994-01-01",
                number: "1",
                eur: Some("0.20"),
                ..Print::default()
            },
        )
        .await;
        file(
            &name,
            Print {
                released: "2021-06-01",
                number: "2",
                eur: Some("4.00"),
                ..Print::default()
            },
        )
        .await;

        assert_eq!(by_name(&mut client, &name).await, Some(cheapest));
    });
}

#[test]
fn newest_first_picks_the_newest_printing_over_a_cheaper_one() {
    run(async {
        let mut client = newest_first_member().await;
        let name = unique("Newest Over Cheapest");
        file(
            &name,
            Print {
                released: "1994-01-01",
                number: "1",
                eur: Some("0.20"),
                ..Print::default()
            },
        )
        .await;
        let newest = file(
            &name,
            Print {
                released: "2021-06-01",
                number: "2",
                eur: Some("4.00"),
                ..Print::default()
            },
        )
        .await;
        file(
            &name,
            Print {
                released: "2010-01-01",
                number: "3",
                eur: Some("1.00"),
                ..Print::default()
            },
        )
        .await;

        assert_eq!(by_name(&mut client, &name).await, Some(newest));
    });
}

#[test]
fn cheapest_first_picks_the_newest_of_equally_cheap_printings() {
    run(async {
        let mut client = member().await;
        let name = unique("Equally Cheap");
        file(
            &name,
            Print {
                released: "1994-01-01",
                number: "1",
                eur: Some("0.20"),
                ..Print::default()
            },
        )
        .await;
        let newest = file(
            &name,
            Print {
                released: "2021-06-01",
                number: "2",
                eur: Some("0.20"),
                ..Print::default()
            },
        )
        .await;

        assert_eq!(by_name(&mut client, &name).await, Some(newest));
    });
}

#[test]
fn newest_first_picks_the_cheapest_of_equally_new_printings() {
    run(async {
        let mut client = newest_first_member().await;
        let name = unique("Equally New");
        file(
            &name,
            Print {
                number: "1",
                eur: Some("3.50"),
                ..Print::default()
            },
        )
        .await;
        let cheapest = file(
            &name,
            Print {
                number: "2",
                eur: Some("0.20"),
                ..Print::default()
            },
        )
        .await;

        assert_eq!(by_name(&mut client, &name).await, Some(cheapest));
    });
}

#[test]
fn cheapest_first_puts_an_unpriced_printing_behind_a_priced_one() {
    run(async {
        let mut client = member().await;
        let name = unique("Unpriced Last");
        file(
            &name,
            Print {
                released: "2021-06-01",
                number: "1",
                eur: None,
                ..Print::default()
            },
        )
        .await;
        let priced = file(
            &name,
            Print {
                released: "2010-01-01",
                number: "9",
                eur: Some("12.00"),
                ..Print::default()
            },
        )
        .await;

        assert_eq!(by_name(&mut client, &name).await, Some(priced));
    });
}

#[test]
fn newest_first_puts_an_unpriced_printing_behind_an_equally_new_priced_one() {
    run(async {
        let mut client = newest_first_member().await;
        let name = unique("Unpriced Last When New");
        file(
            &name,
            Print {
                number: "1",
                eur: None,
                ..Print::default()
            },
        )
        .await;
        let priced = file(
            &name,
            Print {
                number: "9",
                eur: Some("12.00"),
                ..Print::default()
            },
        )
        .await;

        assert_eq!(by_name(&mut client, &name).await, Some(priced));
    });
}

#[test]
fn at_equal_age_and_price_the_lowest_collector_number_wins() {
    run(async {
        for mut client in both_orders().await {
            let name = unique("Lowest Number");
            for number in ["12", "250"] {
                file(
                    &name,
                    Print {
                        number,
                        eur: Some("1.00"),
                        ..Print::default()
                    },
                )
                .await;
            }
            let lowest = file(
                &name,
                Print {
                    number: "3",
                    eur: Some("1.00"),
                    ..Print::default()
                },
            )
            .await;

            assert_eq!(by_name(&mut client, &name).await, Some(lowest));
        }
    });
}

#[test]
fn a_printing_released_in_the_future_is_never_picked() {
    run(async {
        for mut client in both_orders().await {
            let name = unique("Not Yet Out");
            let released = file(
                &name,
                Print {
                    released: "2020-01-01",
                    number: "1",
                    eur: Some("9.00"),
                    ..Print::default()
                },
            )
            .await;
            file(
                &name,
                Print {
                    released: "2999-01-01",
                    number: "2",
                    eur: Some("0.10"),
                    ..Print::default()
                },
            )
            .await;

            assert_eq!(by_name(&mut client, &name).await, Some(released));
        }
    });
}

#[test]
fn a_card_only_printed_in_the_future_is_not_placed() {
    run(async {
        let mut client = member().await;
        let name = unique("Only Previewed");
        file(
            &name,
            Print {
                released: "2999-01-01",
                ..Print::default()
            },
        )
        .await;

        assert_eq!(by_name(&mut client, &name).await, None);
    });
}

#[test]
fn a_named_set_still_finds_a_printing_released_in_the_future() {
    run(async {
        let mut client = member().await;
        let name = unique("Previewed In Set");
        let future = file(
            &name,
            Print {
                released: "2999-01-01",
                ..Print::default()
            },
        )
        .await;

        let found = resolve(&mut client, json!({ "name": name, "set_code": "tdp" })).await;
        assert_eq!(found, Some(future));
    });
}

#[test]
fn a_legal_foil_only_printing_beats_a_token_without_foil() {
    run(async {
        let mut client = member().await;
        let name = unique("Token Never Picked");
        file(
            &name,
            Print {
                released: "2015-01-01",
                number: "1",
                legal: false,
                eur: Some("0.05"),
                ..Print::default()
            },
        )
        .await;
        let foil = file(
            &name,
            Print {
                released: "2024-01-01",
                number: "2",
                finishes: &["foil"],
                eur_foil: Some("3.00"),
                ..Print::default()
            },
        )
        .await;

        assert_eq!(by_name(&mut client, &name).await, Some(foil));
    });
}

#[test]
fn a_foil_only_printing_loses_to_a_non_foil_one() {
    run(async {
        let mut client = member().await;
        let name = unique("Foil Skipped");
        let nonfoil = file(
            &name,
            Print {
                released: "2018-01-01",
                number: "1",
                eur: Some("5.00"),
                ..Print::default()
            },
        )
        .await;
        file(
            &name,
            Print {
                released: "2024-01-01",
                number: "2",
                finishes: &["foil"],
                eur_foil: Some("0.10"),
                ..Print::default()
            },
        )
        .await;
        file(
            &name,
            Print {
                released: "2023-01-01",
                number: "3",
                finishes: &["etched"],
                ..Print::default()
            },
        )
        .await;

        assert_eq!(by_name(&mut client, &name).await, Some(nonfoil));
    });
}

#[test]
fn cheapest_first_picks_a_foil_only_card_by_its_foil_price_and_files_it_as_foil() {
    run(async {
        let mut client = member().await;
        let name = unique("Only Foil Cheapest");
        let cheapest = file(
            &name,
            Print {
                released: "2012-01-01",
                number: "1",
                finishes: &["foil"],
                eur_foil: Some("0.50"),
                ..Print::default()
            },
        )
        .await;
        file(
            &name,
            Print {
                released: "2022-01-01",
                number: "2",
                finishes: &["foil"],
                eur_foil: Some("6.00"),
                ..Print::default()
            },
        )
        .await;
        file(
            &name,
            Print {
                released: "2023-01-01",
                number: "3",
                finishes: &["foil"],
                ..Print::default()
            },
        )
        .await;

        assert_eq!(
            by_name_filed(&mut client, &name, false).await,
            Some((cheapest, true))
        );
    });
}

#[test]
fn newest_first_picks_a_foil_only_cards_newest_printing() {
    run(async {
        let mut client = newest_first_member().await;
        let name = unique("Only Foil Newest");
        file(
            &name,
            Print {
                released: "2012-01-01",
                number: "1",
                finishes: &["foil"],
                eur_foil: Some("0.50"),
                ..Print::default()
            },
        )
        .await;
        let newest = file(
            &name,
            Print {
                released: "2022-01-01",
                number: "2",
                finishes: &["foil"],
                eur_foil: Some("6.00"),
                ..Print::default()
            },
        )
        .await;

        assert_eq!(by_name(&mut client, &name).await, Some(newest));
    });
}

#[test]
fn cheapest_first_picks_a_foil_row_by_the_foil_price_among_printings_in_foil() {
    run(async {
        let mut client = member().await;
        let name = unique("Foil Row Cheapest");
        let plain = file(
            &name,
            Print {
                number: "1",
                finishes: &["nonfoil"],
                eur: Some("0.05"),
                ..Print::default()
            },
        )
        .await;
        file(
            &name,
            Print {
                number: "2",
                eur: Some("0.10"),
                eur_foil: Some("5.00"),
                ..Print::default()
            },
        )
        .await;
        let cheapest_foil = file(
            &name,
            Print {
                number: "3",
                eur: Some("1.00"),
                eur_foil: Some("2.00"),
                ..Print::default()
            },
        )
        .await;

        assert_eq!(
            by_name_filed(&mut client, &name, true).await,
            Some((cheapest_foil, true))
        );
        assert_eq!(
            by_name_filed(&mut client, &name, false).await,
            Some((plain, false))
        );
    });
}

#[test]
fn newest_first_picks_a_foil_row_by_the_newest_printing_in_foil() {
    run(async {
        let mut client = newest_first_member().await;
        let name = unique("Foil Row Newest");
        file(
            &name,
            Print {
                released: "2024-01-01",
                number: "1",
                finishes: &["nonfoil"],
                eur: Some("0.05"),
                ..Print::default()
            },
        )
        .await;
        file(
            &name,
            Print {
                released: "2010-01-01",
                number: "2",
                eur_foil: Some("0.50"),
                ..Print::default()
            },
        )
        .await;
        file(
            &name,
            Print {
                released: "2021-01-01",
                number: "3",
                eur_foil: Some("5.00"),
                ..Print::default()
            },
        )
        .await;
        let newest_cheapest_foil = file(
            &name,
            Print {
                released: "2021-01-01",
                number: "4",
                eur_foil: Some("2.00"),
                ..Print::default()
            },
        )
        .await;

        assert_eq!(
            by_name_filed(&mut client, &name, true).await,
            Some((newest_cheapest_foil, true))
        );
    });
}

#[test]
fn a_foil_row_of_a_card_never_printed_in_foil_gets_its_default_printing_not_as_foil() {
    run(async {
        let mut client = member().await;
        let name = unique("Never Foil");
        let plain = file(
            &name,
            Print {
                finishes: &["nonfoil"],
                eur: Some("0.30"),
                ..Print::default()
            },
        )
        .await;

        assert_eq!(
            by_name_filed(&mut client, &name, true).await,
            Some((plain, false))
        );
    });
}

#[test]
fn a_newer_printing_legal_nowhere_loses_to_a_legal_one() {
    run(async {
        let mut client = newest_first_member().await;
        let name = unique("Legal Wins");
        let legal = file(
            &name,
            Print {
                released: "2015-01-01",
                number: "1",
                ..Print::default()
            },
        )
        .await;
        file(
            &name,
            Print {
                released: "2024-01-01",
                number: "2",
                legal: false,
                ..Print::default()
            },
        )
        .await;

        assert_eq!(by_name(&mut client, &name).await, Some(legal));
    });
}

#[test]
fn the_language_asked_for_beats_a_cheaper_and_newer_english_printing() {
    run(async {
        for mut client in both_orders().await {
            let name = unique("German First");
            let german = file(
                &name,
                Print {
                    released: "2015-01-01",
                    number: "1",
                    lang: "de",
                    eur: Some("8.00"),
                    ..Print::default()
                },
            )
            .await;
            file(
                &name,
                Print {
                    released: "2024-01-01",
                    number: "2",
                    eur: Some("0.10"),
                    ..Print::default()
                },
            )
            .await;

            let found = resolve(&mut client, json!({ "name": name, "lang": "de" })).await;
            assert_eq!(found, Some(german));
        }
    });
}

#[test]
fn a_named_set_and_collector_number_still_win() {
    run(async {
        let mut client = member().await;
        let name = unique("Coordinate Wins");
        let number = Uuid::new_v4().simple().to_string()[..8].to_string();
        let expensive = file(
            &name,
            Print {
                released: "1994-01-01",
                number: &number,
                eur: Some("40.00"),
                ..Print::default()
            },
        )
        .await;
        file(
            &name,
            Print {
                released: "2021-06-01",
                number: "8",
                eur: Some("0.10"),
                ..Print::default()
            },
        )
        .await;

        let found = placed(
            &mut client,
            json!({ "name": name, "set_code": "tdp", "collector_number": number, "foil": true }),
        )
        .await
        .expect("placed");
        assert_eq!(id_of(&found), expensive, "{found}");
        assert_eq!(found["foil"], json!(true), "{found}");
    });
}

#[test]
fn a_printing_id_still_wins() {
    run(async {
        let mut client = member().await;
        let name = unique("Id Wins");
        let future = file(
            &name,
            Print {
                released: "2999-01-01",
                number: "1",
                finishes: &["foil"],
                legal: false,
                ..Print::default()
            },
        )
        .await;
        file(
            &name,
            Print {
                released: "2021-06-01",
                number: "2",
                eur: Some("0.10"),
                ..Print::default()
            },
        )
        .await;

        let found = resolve(&mut client, json!({ "id": future, "name": name })).await;
        assert_eq!(found, Some(future));
    });
}
