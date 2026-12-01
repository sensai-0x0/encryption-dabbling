//! End-to-end checks for the fail-closed CLI surface.
//!
//! These run the real binary. They never supply a working backend, so they also
//! assert that the scaffold cannot be mistaken for encryption.

use std::path::PathBuf;
use std::process::{Command, Output};

fn shaivra(args: &[&str]) -> Output {
    Command::new(env!("CARGO_BIN_EXE_shaivra"))
        .args(args)
        .output()
        .expect("spawn the shaivra binary")
}

fn text(bytes: &[u8]) -> String {
    String::from_utf8_lossy(bytes).into_owned()
}

fn unique_path(name: &str) -> PathBuf {
    std::env::temp_dir().join(format!("shaivra-e2e-{}-{name}", std::process::id()))
}

#[test]
fn version_prints_package_version() {
    let output = shaivra(&["--version"]);

    assert!(output.status.success());
    assert_eq!(
        text(&output.stdout).trim(),
        format!("shaivra {}", env!("CARGO_PKG_VERSION"))
    );
}

#[test]
fn help_documents_both_commands() {
    let output = shaivra(&["--help"]);
    let stdout = text(&output.stdout);

    assert!(output.status.success());
    assert!(stdout.contains("encrypt"));
    assert!(stdout.contains("decrypt"));
}

#[test]
fn encrypt_fails_closed_without_writing_output() {
    let path = unique_path("encrypt-never.bin");
    let out = path.to_string_lossy().into_owned();

    let output = shaivra(&["encrypt", "--out", &out]);

    assert_eq!(output.status.code(), Some(3));
    assert_eq!(output.stdout, b"");
    assert!(text(&output.stderr).contains("not implemented"));
    assert!(!path.exists(), "a failed run must not create output");
}

#[test]
fn decrypt_fails_closed() {
    let output = shaivra(&["decrypt"]);

    assert_eq!(output.status.code(), Some(3));
    assert_eq!(output.stdout, b"");
    assert!(text(&output.stderr).contains("not implemented"));
}

#[test]
fn encrypt_help_lists_io_flags() {
    let output = shaivra(&["encrypt", "--help"]);
    let stdout = text(&output.stdout);

    assert!(output.status.success());
    for flag in ["--out", "--key-file", "--force"] {
        assert!(stdout.contains(flag), "missing {flag} in help");
    }
}

#[test]
fn unknown_subcommand_is_a_usage_error() {
    let output = shaivra(&["frobnicate"]);

    assert_eq!(output.status.code(), Some(2));
    assert!(text(&output.stderr).contains("unrecognized subcommand"));
}
