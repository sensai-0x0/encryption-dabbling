//! The seam to the Shaivra system.
//!
//! Nothing in this module implements cryptography, and nothing here may pretend
//! to. A real construction replaces [`Pending`] without changing the CLI.

use std::fmt;

use thiserror::Error;

/// Stable identifier for the construction under development.
pub const CIPHER_ID: &str = "shaivra/quad-ratchet";

/// Context handed to a backend alongside the bytes.
///
/// This type deliberately has no [`Clone`] or derived [`Debug`]: it may carry
/// key material. The manual [`Debug`] implementation redacts it.
pub struct Request<'a> {
    /// Name of the input, for associated data and diagnostics.
    pub input_name: &'a str,
    /// Key material read from `--key-file`, when provided.
    pub key_material: Option<&'a [u8]>,
}

impl fmt::Debug for Request<'_> {
    fn fmt(&self, formatter: &mut fmt::Formatter<'_>) -> fmt::Result {
        formatter
            .debug_struct("Request")
            .field("input_name", &self.input_name)
            .field("key_material", &self.key_material.map(|_| "<redacted>"))
            .finish()
    }
}

/// A cipher construction the CLI can drive.
///
/// Implementations must never return placeholder bytes. [`Backend::is_available`]
/// is the fail-closed gate: the CLI refuses to read input or write output while
/// it is false.
pub trait Backend {
    /// Whether a real construction is wired in.
    fn is_available(&self) -> bool;

    /// Encrypt `plaintext`.
    ///
    /// # Errors
    ///
    /// Returns [`BackendError`] when the construction cannot encrypt.
    fn encrypt(&self, plaintext: &[u8], request: &Request<'_>) -> Result<Vec<u8>, BackendError>;

    /// Decrypt `ciphertext`.
    ///
    /// # Errors
    ///
    /// Returns [`BackendError`] when the construction cannot decrypt.
    fn decrypt(&self, ciphertext: &[u8], request: &Request<'_>) -> Result<Vec<u8>, BackendError>;
}

/// Failure reported by a cipher backend.
#[derive(Debug, Error)]
pub enum BackendError {
    /// The construction has not been implemented yet.
    #[error("the shaivra/quad-ratchet backend is not implemented yet (see goal.md)")]
    Unavailable,
}

/// Placeholder backend. It never returns bytes.
///
/// The CLI checks [`Backend::is_available`] before reading input, so scaffold
/// runs cannot block on stdin or leave output files behind.
#[derive(Debug, Default, Clone, Copy)]
pub struct Pending;

impl Backend for Pending {
    fn is_available(&self) -> bool {
        false
    }

    fn encrypt(&self, _plaintext: &[u8], _request: &Request<'_>) -> Result<Vec<u8>, BackendError> {
        Err(BackendError::Unavailable)
    }

    fn decrypt(&self, _ciphertext: &[u8], _request: &Request<'_>) -> Result<Vec<u8>, BackendError> {
        Err(BackendError::Unavailable)
    }
}
