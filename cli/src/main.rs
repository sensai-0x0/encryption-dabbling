//! Binary entry point for the `shaivra` command-line tool.

use std::process::ExitCode;

use clap::Parser;
use shaivra_cli::{Cli, CliError};

fn main() -> ExitCode {
    match shaivra_cli::run(Cli::parse()) {
        Ok(()) => ExitCode::SUCCESS,
        Err(error) => report(&error),
    }
}

/// Print a failure and convert it into the documented exit code.
fn report(error: &CliError) -> ExitCode {
    eprintln!("shaivra: {error}");
    ExitCode::from(error.exit_code())
}
