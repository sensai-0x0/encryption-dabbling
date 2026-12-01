//! Command-line grammar.

use std::path::PathBuf;

use clap::{Args, Parser, Subcommand};

/// Encrypt and decrypt with the Shaivra system (under development).
#[derive(Debug, Parser)]
#[command(
    name = "shaivra",
    version,
    about = "Encrypt and decrypt with the Shaivra system (under development)",
    after_help = "Exit codes: 0 success, 1 failure, 2 usage error, 3 backend unavailable"
)]
pub struct Cli {
    /// Command to run. Omit to see the splash.
    #[command(subcommand)]
    pub command: Option<Command>,
}

/// Available commands.
#[derive(Debug, Subcommand)]
pub enum Command {
    /// Encrypt a file or stdin.
    Encrypt(IoArgs),
    /// Decrypt a file or stdin produced by `shaivra encrypt`.
    Decrypt(IoArgs),
}

/// Input and output options shared by both commands.
#[derive(Debug, Args)]
pub struct IoArgs {
    /// Input file. Omit or pass `-` to read stdin.
    #[arg(value_name = "INPUT")]
    pub input: Option<PathBuf>,

    /// Output file. Omit or pass `-` to write stdout.
    #[arg(short, long, value_name = "PATH")]
    pub out: Option<PathBuf>,

    /// Read key material from PATH instead of the default key source.
    #[arg(short = 'k', long, value_name = "PATH")]
    pub key_file: Option<PathBuf>,

    /// Overwrite an existing output file.
    #[arg(short, long)]
    pub force: bool,
}
