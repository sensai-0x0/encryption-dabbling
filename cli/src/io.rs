//! Stdin/stdout and file plumbing.
//!
//! Inputs are returned in zeroizing storage because they may be plaintext or
//! key material. Output files are created owner-only and never clobbered
//! without `--force`.

use std::fs::OpenOptions;
use std::io::{self, Read, Write};
use std::path::Path;

use zeroize::Zeroizing;

use crate::error::CliError;

/// Conventional path meaning "use the standard stream".
pub(crate) const STDIO: &str = "-";

/// Whether `path` means stdin/stdout.
pub(crate) fn is_stdio(path: Option<&Path>) -> bool {
    path.is_none_or(|path| path == Path::new(STDIO))
}

/// Read an input file, or stdin when `path` is `None` or `"-"`.
///
/// # Errors
///
/// Returns [`CliError::Read`] or [`CliError::Stdin`] when the bytes cannot be
/// read.
pub(crate) fn read_input(path: Option<&Path>) -> Result<Zeroizing<Vec<u8>>, CliError> {
    match path {
        None => read_stdin(),
        Some(path) if path == Path::new(STDIO) => read_stdin(),
        Some(path) => {
            let bytes = std::fs::read(path).map_err(|source| CliError::Read {
                path: path.to_path_buf(),
                source,
            })?;
            Ok(Zeroizing::new(bytes))
        }
    }
}

fn read_stdin() -> Result<Zeroizing<Vec<u8>>, CliError> {
    let mut buffer = Zeroizing::new(Vec::new());
    io::stdin()
        .lock()
        .read_to_end(&mut buffer)
        .map_err(CliError::Stdin)?;
    Ok(buffer)
}

/// Write an output file, or stdout when `path` is `None` or `"-"`.
///
/// New files are created with mode `0600` on Unix. Existing files are left
/// untouched unless `force` is true.
///
/// # Errors
///
/// Returns [`CliError::OutputExists`] when the path exists and `force` is false,
/// and [`CliError::Write`] or [`CliError::Stdout`] when the bytes cannot be
/// written.
pub(crate) fn write_output(path: Option<&Path>, bytes: &[u8], force: bool) -> Result<(), CliError> {
    match path {
        None => write_stdout(bytes),
        Some(path) if path == Path::new(STDIO) => write_stdout(bytes),
        Some(path) => write_file(path, bytes, force),
    }
}

fn write_stdout(bytes: &[u8]) -> Result<(), CliError> {
    let mut stdout = io::stdout().lock();
    stdout.write_all(bytes).map_err(CliError::Stdout)?;
    stdout.flush().map_err(CliError::Stdout)
}

fn write_file(path: &Path, bytes: &[u8], force: bool) -> Result<(), CliError> {
    let mut options = OpenOptions::new();
    options.write(true);
    if force {
        options.create(true).truncate(true);
    } else {
        options.create_new(true);
    }
    #[cfg(unix)]
    {
        use std::os::unix::fs::OpenOptionsExt;
        options.mode(0o600);
    }

    let mut file = options
        .open(path)
        .map_err(|source| open_error(path, source, force))?;
    file.write_all(bytes)
        .map_err(|source| write_error(path, source))?;
    file.flush().map_err(|source| write_error(path, source))
}

fn open_error(path: &Path, source: io::Error, force: bool) -> CliError {
    if !force && source.kind() == io::ErrorKind::AlreadyExists {
        CliError::OutputExists {
            path: path.to_path_buf(),
        }
    } else {
        write_error(path, source)
    }
}

fn write_error(path: &Path, source: io::Error) -> CliError {
    CliError::Write {
        path: path.to_path_buf(),
        source,
    }
}

#[cfg(test)]
mod tests {
    use std::fs;
    use std::path::PathBuf;
    use std::sync::atomic::{AtomicU64, Ordering};

    use super::*;

    fn temp_path(name: &str) -> PathBuf {
        static COUNTER: AtomicU64 = AtomicU64::new(0);
        let id = COUNTER.fetch_add(1, Ordering::Relaxed);
        std::env::temp_dir().join(format!("shaivra-io-{}-{id}-{name}", std::process::id()))
    }

    #[test]
    fn write_output_refuses_to_clobber_without_force() {
        let path = temp_path("clobber.bin");
        fs::write(&path, b"keep me").expect("write fixture");

        let error = write_output(Some(&path), b"replacement", false).expect_err("must refuse");

        assert!(matches!(error, CliError::OutputExists { .. }));
        assert_eq!(fs::read(&path).expect("read fixture"), b"keep me");
        fs::remove_file(&path).expect("cleanup");
    }

    #[test]
    fn write_output_overwrites_with_force() {
        let path = temp_path("force.bin");
        fs::write(&path, b"old").expect("write fixture");

        write_output(Some(&path), b"new", true).expect("force overwrite");

        assert_eq!(fs::read(&path).expect("read output"), b"new");
        fs::remove_file(&path).expect("cleanup");
    }

    #[cfg(unix)]
    #[test]
    fn write_output_creates_owner_only_files() {
        use std::os::unix::fs::PermissionsExt;

        let path = temp_path("mode.bin");
        write_output(Some(&path), b"ciphertext", false).expect("write output");

        let mode = fs::metadata(&path)
            .expect("stat output")
            .permissions()
            .mode()
            & 0o777;
        assert_eq!(mode, 0o600);
        fs::remove_file(&path).expect("cleanup");
    }
}
