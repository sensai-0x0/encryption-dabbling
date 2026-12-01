//! Acceptance tests for the mock splash screen.
//!
//! Written before the banner exists (TDD red phase). The splash is the only
//! behaviour the mock CLI offers until the structured command palette lands.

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

#[test]
fn no_arguments_prints_the_splash() {
    let output = shaivra(&[]);

    assert!(output.status.success(), "splash must exit 0");
    assert_eq!(output.stderr, b"", "splash belongs on stdout");

    let stdout = text(&output.stdout);
    assert!(stdout.contains("Metacogna"), "brand must be visible");
    assert!(
        stdout.contains("coming soon"),
        "mock state must be stated plainly"
    );
    assert!(
        stdout.to_lowercase().contains("command palette"),
        "the next step must be signposted"
    );
}

#[test]
fn splash_is_bordered_and_fits_a_terminal() {
    let output = shaivra(&[]);
    let stdout = text(&output.stdout);
    let lines: Vec<&str> = stdout.lines().collect();

    assert!(lines.len() >= 8, "splash should be a block, not one line");

    let top = lines.first().expect("splash has a top border");
    let bottom = lines.last().expect("splash has a bottom border");
    assert!(
        top.starts_with('+') && top.ends_with('+'),
        "top border must be closed"
    );
    assert!(
        bottom.starts_with('+') && bottom.ends_with('+'),
        "bottom border must be closed"
    );

    let width = top.chars().count();
    assert_eq!(bottom.chars().count(), width, "borders must align");
    for line in &lines {
        assert!(
            line.chars().count() <= width,
            "line wider than the border: {line:?}"
        );
    }
    assert!(width <= 80, "splash must fit an 80-column terminal");
}

#[test]
fn splash_is_not_printed_for_scripted_commands() {
    let output = shaivra(&["--version"]);

    assert!(output.status.success());
    assert!(
        !text(&output.stdout).contains("coming soon"),
        "machine-readable commands must stay free of the splash"
    );
}
