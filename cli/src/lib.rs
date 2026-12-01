//! Command-line front end for the Shaivra system under development.
//!
//! With no arguments the mock CLI prints a bordered Metacogna splash and exits
//! successfully; the structured command palette is not built yet. With a
//! command it fails closed: [`cipher::Pending`] never returns bytes, so scaffold
//! output can never be mistaken for ciphertext. Wire a real [`cipher::Backend`]
//! into [`run_with`] when the construction lands.
//!
//! The construction itself is described in `goal.md` and `analysis/YOLO.md`.
//! Nothing in this crate implements cryptography, and nothing here may pretend
//! to.

mod banner;
pub mod cipher;
pub mod cli;
mod command;
pub mod error;
mod io;

use cipher::Backend;
use cli::Command;

pub use cli::Cli;
pub use error::CliError;

/// Run the CLI with the placeholder backend.
///
/// No command prints the Metacogna splash. Encrypt and decrypt both fail while
/// no construction is wired in.
///
/// # Errors
///
/// Returns [`CliError::BackendUnavailable`] for either cipher command, or
/// [`CliError::Stdout`] when the splash cannot be written. The backend is
/// checked before input is read, so cipher commands never block on stdin.
pub fn run(cli: Cli) -> Result<(), CliError> {
    run_with(&cipher::Pending, cli)
}

/// Run a parsed command against a cipher backend.
///
/// This is the seam the real construction plugs into. Tests use it with a fake
/// backend to exercise argument, I/O and error plumbing.
///
/// # Errors
///
/// Propagates backend, input and output failures as [`CliError`].
pub fn run_with<B: Backend>(backend: &B, cli: Cli) -> Result<(), CliError> {
    let Some(command) = cli.command else {
        return banner::print();
    };

    match command {
        Command::Encrypt(args) => command::encrypt(backend, &args),
        Command::Decrypt(args) => command::decrypt(backend, &args),
    }
}

#[cfg(test)]
mod tests {
    use std::fs;
    use std::path::PathBuf;
    use std::sync::atomic::{AtomicU64, Ordering};

    use super::*;
    use crate::cipher::{BackendError, Request};
    use crate::cli::IoArgs;

    /// Test-only fake. Reverses bytes; this is not encryption and must never
    /// leave this module.
    struct ReversingBackend;

    impl Backend for ReversingBackend {
        fn is_available(&self) -> bool {
            true
        }

        fn encrypt(
            &self,
            plaintext: &[u8],
            _request: &Request<'_>,
        ) -> Result<Vec<u8>, BackendError> {
            Ok(plaintext.iter().rev().copied().collect())
        }

        fn decrypt(
            &self,
            ciphertext: &[u8],
            _request: &Request<'_>,
        ) -> Result<Vec<u8>, BackendError> {
            Ok(ciphertext.iter().rev().copied().collect())
        }
    }

    fn temp_path(name: &str) -> PathBuf {
        static COUNTER: AtomicU64 = AtomicU64::new(0);
        let id = COUNTER.fetch_add(1, Ordering::Relaxed);
        std::env::temp_dir().join(format!("shaivra-lib-{}-{id}-{name}", std::process::id()))
    }

    fn args(input: Option<PathBuf>, output: Option<PathBuf>) -> IoArgs {
        IoArgs {
            input,
            out: output,
            key_file: None,
            force: false,
        }
    }

    #[test]
    fn encrypt_and_decrypt_round_trip_through_the_backend() {
        let plain = temp_path("plain.bin");
        let encrypted = temp_path("cipher.bin");
        let decrypted = temp_path("roundtrip.bin");
        fs::write(&plain, b"shaivra").expect("write fixture");

        let encrypt = Cli {
            command: Some(Command::Encrypt(args(
                Some(plain.clone()),
                Some(encrypted.clone()),
            ))),
        };
        run_with(&ReversingBackend, encrypt).expect("encrypt");
        assert_ne!(fs::read(&encrypted).expect("read ciphertext"), b"shaivra");

        let decrypt = Cli {
            command: Some(Command::Decrypt(args(
                Some(encrypted.clone()),
                Some(decrypted.clone()),
            ))),
        };
        run_with(&ReversingBackend, decrypt).expect("decrypt");
        assert_eq!(fs::read(&decrypted).expect("read plaintext"), b"shaivra");

        for path in [plain, encrypted, decrypted] {
            fs::remove_file(path).expect("cleanup");
        }
    }

    #[test]
    fn pending_backend_fails_before_touching_input_or_output() {
        let output = temp_path("never.bin");
        let cli = Cli {
            command: Some(Command::Encrypt(args(None, Some(output.clone())))),
        };

        let error = run(cli).expect_err("placeholder backend must fail");

        assert!(matches!(error, CliError::BackendUnavailable));
        assert_eq!(error.exit_code(), 3);
        assert!(!output.exists(), "a failed run must not create output");
    }
}
