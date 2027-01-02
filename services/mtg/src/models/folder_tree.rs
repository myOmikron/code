//! What the folders of every kind have in common: they nest, and never in themselves
//!
//! Decks and collections have folders of their own, see
//! `docs/adr/0010-every-kind-has-folders-of-its-own.md`.

use std::collections::HashMap;

use galvyn::rorm;
use galvyn::rorm::db::Executor;
use galvyn::rorm::db::sql::value::Value;
use galvyn::rorm::db::transaction::Transaction;
use uuid::Uuid;

use crate::models::account::AccountUuid;

/// Locks an account's row, so changes to its folder trees happen one after the other
const LOCK_OWNER: &str = "SELECT 1 FROM account WHERE uuid = $1 FOR UPDATE";

/// Every folder that can hold others, with the folder it lies in, `None` at the top
pub(in crate::models) type Parents = HashMap<Uuid, Option<Uuid>>;

/// Lock the owner's row until the transaction ends
///
/// Two moves checked side by side could each be fine and together form a loop.
pub(in crate::models) async fn lock(
    tx: &mut Transaction,
    owner: AccountUuid,
) -> Result<(), rorm::Error> {
    (&mut *tx)
        .fetch_all(
            LOCK_OWNER.to_string(),
            vec![Value::Uuid(owner.into_inner())],
        )
        .await?;
    Ok(())
}

/// Whether `folder` is `ancestor` or lies in it, at any depth
pub(in crate::models) fn lies_within(parents: &Parents, folder: Uuid, ancestor: Uuid) -> bool {
    let mut current = Some(folder);
    while let Some(uuid) = current {
        if uuid == ancestor {
            return true;
        }
        current = parents.get(&uuid).copied().flatten();
    }
    false
}
