//! Database models backing [`super`]

use galvyn::rorm::Model;
use galvyn::rorm::fields::types::ForeignModel;
use galvyn::rorm::fields::types::MaxStr;
use uuid::Uuid;

/// One functional tag of the Scryfall Tagger project
#[derive(Model, Debug)]
#[rorm(rename = "oracle_tag")]
pub struct OracleTagModel {
    /// Scryfall's id of the tag
    #[rorm(primary_key)]
    pub id: Uuid,

    /// What `otag:` in a Scryfall search takes
    pub slug: MaxStr<128>,

    /// The tag's name, in English
    pub label: MaxStr<128>,

    /// What the tag means, in English, where Tagger says
    pub description: Option<MaxStr<2048>>,

    /// How many cards carry the tag or one below it
    pub cards: i32,
}

/// One tag on one card
#[derive(Model, Debug)]
#[rorm(rename = "oracle_tagging")]
pub struct OracleTaggingModel {
    /// Primary key
    #[rorm(primary_key)]
    pub uuid: Uuid,

    /// The card, shared by all its printings
    #[rorm(index)]
    pub oracle_id: Uuid,

    /// The tag
    #[rorm(index, on_update = "Cascade", on_delete = "Cascade")]
    pub tag: ForeignModel<OracleTagModel>,
}
