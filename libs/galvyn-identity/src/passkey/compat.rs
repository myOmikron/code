//! Passkeys stored by webauthn-rs 0.5 still log in
//!
//! Each fixture holds what webauthn-rs 0.5.5 produced in real ceremonies with a software
//! authenticator: the Passkey as stored in the database, the state of a Login it began, and
//! the authenticator's signed answer to that Login, in the JSON `@simplewebauthn/browser` sends.

use base64::Engine;
use base64::engine::general_purpose::URL_SAFE_NO_PAD;
use serde_json::Value;
use webauthn_rs::Webauthn;
use webauthn_rs::WebauthnBuilder;
use webauthn_rs::prelude::Passkey as WebauthnPasskey;
use webauthn_rs::prelude::PasskeyAuthentication;
use webauthn_rs::prelude::PublicKeyCredential;
use webauthn_rs::prelude::Url;

use super::ceremony::challenge_json;
use super::ceremony::credential_id_string;

/// A synchronised passkey: ES256, `none` attestation, backed up
const SYNCED_ES256: &str = include_str!("compat/synced-es256.json");
/// A security key: ES256, `packed` attestation with a certificate, signature counter in use
const SECURITY_KEY_ES256: &str = include_str!("compat/security-key-es256.json");
/// A platform authenticator signing with RS256, as Windows Hello does
const PLATFORM_RS256: &str = include_str!("compat/platform-rs256.json");

const FIXTURES: [(&str, &str); 3] = [
    ("synced-es256", SYNCED_ES256),
    ("security-key-es256", SECURITY_KEY_ES256),
    ("platform-rs256", PLATFORM_RS256),
];

/// One fixture, parsed
struct Fixture {
    name: &'static str,
    passkey: Value,
    login_state: Value,
    assertion: Value,
}

fn fixtures() -> impl Iterator<Item = Fixture> {
    FIXTURES.into_iter().map(|(name, raw)| {
        let mut fixture: Value = serde_json::from_str(raw).unwrap();
        Fixture {
            name,
            passkey: fixture["passkey"].take(),
            login_state: fixture["login_state"].take(),
            assertion: fixture["assertion"].take(),
        }
    })
}

/// The relying party the fixtures were made for
fn webauthn() -> Webauthn {
    let origin = Url::parse("https://identity.example").unwrap();
    WebauthnBuilder::new("identity.example", &origin)
        .unwrap()
        .rp_name("Example")
        .build()
        .unwrap()
}

fn stored_passkey(fixture: &Fixture) -> WebauthnPasskey {
    serde_json::from_value(fixture.passkey.clone())
        .unwrap_or_else(|error| panic!("{}: unreadable passkey: {error}", fixture.name))
}

fn answer(fixture: &Fixture) -> PublicKeyCredential {
    serde_json::from_value(fixture.assertion.clone())
        .unwrap_or_else(|error| panic!("{}: unreadable assertion: {error}", fixture.name))
}

#[test]
fn a_stored_passkey_reads_back_unchanged() {
    for fixture in fixtures() {
        let passkey = stored_passkey(&fixture);
        assert_eq!(
            serde_json::to_value(&passkey).unwrap(),
            fixture.passkey,
            "{}",
            fixture.name
        );
    }
}

#[test]
fn the_credential_id_matches_the_stored_column() {
    for fixture in fixtures() {
        let passkey = stored_passkey(&fixture);
        let stored = fixture.passkey["cred"]["cred_id"].as_str().unwrap();
        assert_eq!(
            &*credential_id_string(passkey.cred_id()).unwrap(),
            stored,
            "{}",
            fixture.name
        );
    }
}

#[test]
fn a_stored_passkey_logs_in() {
    let webauthn = webauthn();
    for fixture in fixtures() {
        let mut passkey = stored_passkey(&fixture);
        let (challenge, state) = webauthn
            .start_passkey_authentication(std::slice::from_ref(&passkey))
            .unwrap();
        let challenge = challenge_json(challenge).unwrap();
        assert!(challenge["publicKey"]["challenge"].is_string());
        assert_eq!(
            challenge["publicKey"]["allowCredentials"][0]["id"], fixture.passkey["cred"]["cred_id"],
            "{}",
            fixture.name
        );

        let mut state = serde_json::to_value(state).unwrap();
        state["ast"]["challenge"] = fixture.login_state["ast"]["challenge"].clone();
        let state: PasskeyAuthentication = serde_json::from_value(state).unwrap();

        let result = webauthn
            .finish_passkey_authentication(&answer(&fixture), &state)
            .unwrap_or_else(|error| panic!("{}: login refused: {error}", fixture.name));
        assert_eq!(result.cred_id(), passkey.cred_id(), "{}", fixture.name);

        let counter = fixture.passkey["cred"]["counter"].as_u64().unwrap();
        assert_eq!(
            passkey.update_credential(&result),
            Some(true),
            "{}",
            fixture.name
        );
        assert_eq!(
            serde_json::to_value(&passkey).unwrap()["cred"]["counter"],
            counter + 1,
            "{}",
            fixture.name
        );
    }
}

#[test]
fn a_login_begun_before_the_upgrade_finishes() {
    let webauthn = webauthn();
    for fixture in fixtures() {
        let state: PasskeyAuthentication = serde_json::from_value(fixture.login_state.clone())
            .unwrap_or_else(|error| panic!("{}: unreadable login state: {error}", fixture.name));
        let result = webauthn
            .finish_passkey_authentication(&answer(&fixture), &state)
            .unwrap_or_else(|error| panic!("{}: login refused: {error}", fixture.name));
        assert_eq!(
            result.cred_id(),
            stored_passkey(&fixture).cred_id(),
            "{}",
            fixture.name
        );
    }
}

#[test]
fn an_answer_to_another_challenge_is_refused() {
    let webauthn = webauthn();
    for fixture in fixtures() {
        let state: PasskeyAuthentication =
            serde_json::from_value(fixture.login_state.clone()).unwrap();
        let mut assertion = fixture.assertion.clone();
        let mut auth_data = URL_SAFE_NO_PAD
            .decode(assertion["response"]["authenticatorData"].as_str().unwrap())
            .unwrap();
        *auth_data.last_mut().unwrap() ^= 0x01;
        assertion["response"]["authenticatorData"] = URL_SAFE_NO_PAD.encode(auth_data).into();
        let forged: PublicKeyCredential = serde_json::from_value(assertion).unwrap();
        assert!(
            webauthn
                .finish_passkey_authentication(&forged, &state)
                .is_err(),
            "{}",
            fixture.name
        );
    }
}
