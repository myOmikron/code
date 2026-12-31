//! The session key of the logged-in Identity
//!
//! Key names and value formats are what sessions already in the store hold:
//! renaming a key or changing its value logs everyone out.

use galvyn::core::session::Session;
use galvyn::core::session::session::Error;

use super::models::IdentityUuid;

/// Session key holding the uuid of the logged-in Identity
///
/// Named after the account it used to hold. Every account that existed before
/// identities did shares its uuid with its identity, so sessions from back
/// then still name the right person.
const LOGGED_IN: &str = "current_account";

/// The logged-in Identity, if any
pub(crate) async fn logged_in(session: &Session) -> Result<Option<IdentityUuid>, Error> {
    session.get(LOGGED_IN).await
}

/// Mark the session as logged in as `identity`
///
/// The session gets a fresh id, keeping its data: an id planted in the browser
/// before the login (session fixation) never names a logged-in session.
pub(crate) async fn set_logged_in(session: &Session, identity: IdentityUuid) -> Result<(), Error> {
    session.cycle_id().await?;
    session.insert(LOGGED_IN, identity).await
}

/// Forget the session's login, e.g. because its Identity is gone
pub(crate) async fn forget_logged_in(session: &Session) -> Result<(), Error> {
    session.remove_value(LOGGED_IN).await?;
    session.save().await
}

#[cfg(test)]
mod tests {
    use galvyn::core::session::config::SessionConfig;
    use galvyn::core::session::service::SessionManagerLayer;
    use uuid::Uuid;

    use super::*;
    use crate::test_session::session_in;

    #[tokio::test]
    async fn logging_in_gives_the_session_a_fresh_id() {
        let layer = SessionManagerLayer::memory(SessionConfig::default());
        let before = session_in(&layer, None).await;
        before.insert("ceremony", 1).await.unwrap();
        before.save().await.unwrap();
        let fixed = before.id().expect("a saved session has an id");

        let session = session_in(&layer, Some(fixed)).await;
        let identity = IdentityUuid::new(Uuid::from_u128(1));
        set_logged_in(&session, identity).await.unwrap();
        session.save().await.unwrap();

        let fresh = session.id().expect("a saved session has an id");
        assert_ne!(fresh, fixed);
        let planted = session_in(&layer, Some(fixed)).await;
        assert_eq!(planted.get::<i32>("ceremony").await.unwrap(), None);
        let reloaded = session_in(&layer, Some(fresh)).await;
        assert_eq!(logged_in(&reloaded).await.unwrap(), Some(identity));
        assert_eq!(reloaded.get::<i32>("ceremony").await.unwrap(), Some(1));
    }
}
