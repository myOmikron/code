//! Reading Scryfall's `oracle_tags` bulk file
//!
//! One JSON object per line, each a tag with its place in the taxonomy and the
//! cards it sits on. A card carries its most specific tags only: a search for
//! `sacrifice-outlet` finds the cards of the tags below it.

use std::collections::HashMap;
use std::collections::HashSet;

use anyhow::ensure;
use galvyn::rorm::fields::types::MaxStr;
use serde::Deserialize;
use tracing::warn;
use uuid::Uuid;

use crate::models::oracle_tag::TaggedCards;

/// How the slugs of design cycles start, which say nothing about what a card does
const CYCLE_PREFIX: &str = "cycle-";

/// The part of a Scryfall tag object that is kept
#[derive(Deserialize)]
struct ScryfallTag {
    id: Uuid,
    slug: String,
    label: String,
    description: Option<String>,
    #[serde(default)]
    child_ids: Vec<Uuid>,
    #[serde(default)]
    taggings: Vec<Tagging>,
}

/// One card a tag sits on
#[derive(Deserialize)]
struct Tagging {
    oracle_id: Uuid,
}

/// Reads the tags that help to find other cards out of the unpacked bulk file
///
/// Leaves out design cycles and tags that only a single card carries. Fails
/// where nothing is left, so that a broken file never empties the table.
pub fn parse(file: &[u8]) -> anyhow::Result<Vec<TaggedCards>> {
    let mut tags: HashMap<Uuid, ScryfallTag> = HashMap::new();
    let mut skipped = 0_usize;
    for line in file.split(|byte| *byte == b'\n') {
        if line.trim_ascii().is_empty() {
            continue;
        }
        match serde_json::from_slice::<ScryfallTag>(line) {
            Ok(tag) => {
                tags.insert(tag.id, tag);
            }
            Err(error) => {
                skipped += 1;
                if skipped <= 5 {
                    warn!(%error, "Skipping an Oracle tag that could not be read");
                }
            }
        }
    }

    let kept: Vec<TaggedCards> = tags
        .values()
        .filter(|tag| !tag.slug.starts_with(CYCLE_PREFIX))
        .filter_map(|tag| {
            let cards = count_cards(&tags, tag);
            if cards < 2 {
                return None;
            }
            Some(TaggedCards {
                id: tag.id,
                slug: MaxStr::new(tag.slug.clone()).ok()?,
                label: MaxStr::new(tag.label.clone()).ok()?,
                description: tag
                    .description
                    .clone()
                    .filter(|text| !text.is_empty())
                    .and_then(|text| MaxStr::new(text).ok()),
                cards: i32::try_from(cards).unwrap_or(i32::MAX),
                oracle_ids: tag
                    .taggings
                    .iter()
                    .map(|tagging| tagging.oracle_id)
                    .collect::<HashSet<_>>()
                    .into_iter()
                    .collect(),
            })
        })
        .collect();
    ensure!(!kept.is_empty(), "the file holds no usable Oracle tag");
    Ok(kept)
}

/// Counts the cards that carry a tag or one below it
fn count_cards(tags: &HashMap<Uuid, ScryfallTag>, tag: &ScryfallTag) -> usize {
    let mut cards = HashSet::new();
    let mut seen = HashSet::from([tag.id]);
    let mut open = vec![tag];
    while let Some(tag) = open.pop() {
        cards.extend(tag.taggings.iter().map(|tagging| tagging.oracle_id));
        open.extend(
            tag.child_ids
                .iter()
                .filter(|id| seen.insert(**id))
                .filter_map(|id| tags.get(id)),
        );
    }
    cards.len()
}

#[cfg(test)]
mod tests {
    use serde_json::json;
    use uuid::Uuid;

    use super::parse;

    fn line(id: u128, slug: &str, children: &[u128], cards: &[u128]) -> String {
        json!({
            "id": Uuid::from_u128(id),
            "slug": slug,
            "label": slug,
            "description": "",
            "child_ids": children.iter().map(|id| Uuid::from_u128(*id)).collect::<Vec<_>>(),
            "taggings": cards
                .iter()
                .map(|id| json!({ "oracle_id": Uuid::from_u128(*id), "weight": "median" }))
                .collect::<Vec<_>>(),
        })
        .to_string()
    }

    #[test]
    fn counts_the_cards_of_the_tags_below_once() {
        let file = [
            line(1, "removal", &[2, 3], &[]),
            line(2, "removal-destroy", &[], &[10, 11]),
            line(3, "removal-exile", &[1], &[11, 12]),
        ]
        .join("\n");

        let tags = parse(file.as_bytes()).expect("a readable file");
        let removal = tags
            .iter()
            .find(|tag| &*tag.slug == "removal")
            .expect("kept");
        assert_eq!(removal.cards, 3);
        assert!(removal.oracle_ids.is_empty());
        assert_eq!(removal.description, None);
    }

    #[test]
    fn leaves_out_cycles_single_cards_and_broken_lines() {
        let file = [
            line(1, "cycle-inv-master", &[], &[10, 11]),
            line(2, "tutor-giant", &[], &[10]),
            String::from("{\"id\": 5}"),
            line(3, "ramp", &[], &[10, 11]),
        ]
        .join("\n");

        let tags = parse(file.as_bytes()).expect("a readable file");
        assert_eq!(tags.len(), 1);
        assert_eq!(&*tags[0].slug, "ramp");
    }

    #[test]
    fn refuses_a_file_without_tags() {
        assert!(parse(b"").is_err());
        assert!(parse(b"{\"object\": \"error\"}\n").is_err());
    }
}
