fn main() -> Result<(), Box<dyn std::error::Error>> {
    service_bootstrap_build::Config::new()
        // `prost::Name`, which NATS payloads need for the DLQ's `payload_schema`
        .enable_type_names()
        .compile_protos(
            &["../../proto/mail/v1/mail.proto".to_string()],
            &["../../proto"],
        )?;
    Ok(())
}
