//! Failures the CLI can report and the exit codes they map to.

use std::io;
use std::path::PathBuf;

use crate::cipher::BackendError;

const EXIT_FAILURE: u8 = 1;
const EXIT_USAGE: u8 = 2;
const EXIT_UNAVAILABLE: u8 = 3;

/// A failure the CLI can report and map to an exit code.
#[derive(Debug, thiserror::Error)]
pub enum CliError {
    /// A cipher command was requested before the backend exists.
    #[error(
        "encrypt or decrypt is unavailable: the shaivra/quad-ratchet backend is not implemented yet (see goal.md)"
    )]
    BackendUnavailable,

    /// The input and the key file were both pointed at stdin.
    #[error("cannot read both the input and --key-file from stdin")]
    ConflictingStdin,

    /// The output path already exists and `--force` was not passed.
    #[error("refusing to overwrite {path} (pass --force)")]
    OutputExists {
        /// Path that would have been replaced.
        path: PathBuf,
    },

    /// An input file could not be read.
    #[error("cannot read {path}: {source}")]
    Read {
        /// Path that could not be read.
        path: PathBuf,
        /// Underlying I/O failure.
        #[source]
        source: io::Error,
    },

    /// An output file could not be written.
    #[error("cannot write {path}: {source}")]
    Write {
        /// Path that could not be written.
        path: PathBuf,
        /// Underlying I/O failure.
        #[source]
        source: io::Error,
    },

    /// Stdin could not be read.
    #[error("cannot read stdin: {0}")]
    Stdin(#[source] io::Error),

    /// Stdout could not be written.
    #[error("cannot write stdout: {0}")]
    Stdout(#[source] io::Error),

    /// The cipher backend rejected the operation.
    #[error(transparent)]
    Backend(#[from] BackendError),
}

impl CliError {
    /// Exit code the binary should return for this failure.
    #[must_use]
    pub fn exit_code(&self) -> u8 {
        match self {
            Self::BackendUnavailable | Self::Backend(_) => EXIT_UNAVAILABLE,
            Self::ConflictingStdin => EXIT_USAGE,
            Self::OutputExists { .. }
            | Self::Read { .. }
            | Self::Write { .. }
            | Self::Stdin(_)
            | Self::Stdout(_) => EXIT_FAILURE,
        }
    }
}
