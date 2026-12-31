//! What a card does, as the Scryfall Tagger project tags it
//!
//! Written wholesale by `sync-catalog` and read one card at a time, to offer a
//! search for other cards that do the same.

use galvyn::rorm;
use galvyn::rorm::db::Executor;
use galvyn::rorm::db::sql::value::Value;
use galvyn::rorm::db::transaction::Transaction;
use galvyn::rorm::fields::types::ForeignModelByField;
use galvyn::rorm::fields::types::MaxStr;
use tracing::instrument;
use uuid::Uuid;

use crate::models::oracle_tag::db::OracleTagModel;
use crate::models::oracle_tag::db::OracleTaggingModel;
use crate::models::row::decode;

pub(in crate::models) mod db;

/// How many rows go into one `INSERT`
const INSERT_CHUNK: usize = 4096;

/// An Oracle tag as a card's details offer it
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct OracleTag {
    /// What `otag:` in a Scryfall search takes
    pub slug: String,
    /// The tag's name, in English
    pub label: String,
    /// What the tag means, in English, where Tagger says
    pub description: Option<String>,
}

/// An Oracle tag with the cards it sits on, as the sync writes it
#[derive(Debug, Clone)]
pub struct TaggedCards {
    /// Scryfall's id of the tag
    pub id: Uuid,
    /// What `otag:` in a Scryfall search takes
    pub slug: MaxStr<128>,
    /// The tag's name, in English
    pub label: MaxStr<128>,
    /// What the tag means, in English, where Tagger says
    pub description: Option<MaxStr<2048>>,
    /// How many cards carry the tag or one below it
    pub cards: i32,
    /// The oracle ids of the cards that carry the tag itself
    pub oracle_ids: Vec<Uuid>,
}

impl OracleTag {
    /// Replaces every Oracle tag with the given ones
    ///
    /// Returns how many taggings were written.
    #[instrument(name = "OracleTag::replace_all", skip(tx, tags), fields(count = tags.len()))]
    pub async fn replace_all(
        tx: &mut Transaction,
        tags: &[TaggedCards],
    ) -> Result<usize, rorm::Error> {
        rorm::delete(&mut *tx, OracleTaggingModel).all().await?;
        rorm::delete(&mut *tx, OracleTagModel).all().await?;

        let rows: Vec<OracleTagModel> = tags
            .iter()
            .map(|tag| OracleTagModel {
                id: tag.id,
                slug: tag.slug.clone(),
                label: tag.label.clone(),
                description: tag.description.clone(),
                cards: tag.cards,
            })
            .collect();
        for chunk in rows.chunks(INSERT_CHUNK) {
            rorm::insert(&mut *tx, OracleTagModel)
                .return_nothing()
                .bulk(chunk)
                .await?;
        }

        let taggings: Vec<OracleTaggingModel> = tags
            .iter()
            .flat_map(|tag| {
                tag.oracle_ids.iter().map(|oracle_id| OracleTaggingModel {
                    uuid: Uuid::new_v4(),
                    oracle_id: *oracle_id,
                    tag: ForeignModelByField(tag.id),
                })
            })
            .collect();
        for chunk in taggings.chunks(INSERT_CHUNK) {
            rorm::insert(&mut *tx, OracleTaggingModel)
                .return_nothing()
                .bulk(chunk)
                .await?;
        }
        Ok(taggings.len())
    }

    /// The Oracle tags of the card a printing shows, the rarest first
    ///
    /// Empty for a printing the catalog does not know and for a card nobody
    /// has tagged.
    #[instrument(name = "OracleTag::of_printing", skip(tx))]
    pub async fn of_printing(
        tx: &mut Transaction,
        printing: Uuid,
    ) -> Result<Vec<OracleTag>, rorm::Error> {
        let rows = (&mut *tx)
            .fetch_all(
                "SELECT t.slug, t.label, t.description \
                 FROM printing p \
                 JOIN oracle_tagging c ON c.oracle_id = p.oracle_id \
                 JOIN oracle_tag t ON t.id = c.tag \
                 WHERE p.id = $1 \
                 ORDER BY t.cards ASC, t.slug ASC"
                    .to_string(),
                vec![Value::Uuid(printing)],
            )
            .await?;

        rows.into_iter()
            .map(|row| {
                Ok(OracleTag {
                    slug: row.get("slug").map_err(decode)?,
                    label: row.get("label").map_err(decode)?,
                    description: row.get("description").map_err(decode)?,
                })
            })
            .collect()
    }
}
