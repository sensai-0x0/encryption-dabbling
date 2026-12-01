//! Command plumbing shared by encrypt and decrypt.

use std::path::Path;

use crate::cipher::{Backend, Request};
use crate::cli::IoArgs;
use crate::error::CliError;
use crate::io;

/// Encrypt the input with the backend, then write the result.
pub(crate) fn encrypt<B: Backend>(backend: &B, args: &IoArgs) -> Result<(), CliError> {
    run(backend, args, Operation::Encrypt)
}

/// Decrypt the input with the backend, then write the result.
pub(crate) fn decrypt<B: Backend>(backend: &B, args: &IoArgs) -> Result<(), CliError> {
    run(backend, args, Operation::Decrypt)
}

#[derive(Clone, Copy)]
enum Operation {
    Encrypt,
    Decrypt,
}

fn run<B: Backend>(backend: &B, args: &IoArgs, operation: Operation) -> Result<(), CliError> {
    if !backend.is_available() {
        return Err(CliError::BackendUnavailable);
    }
    if args.key_file.as_deref() == Some(Path::new(io::STDIO)) && io::is_stdio(args.input.as_deref())
    {
        return Err(CliError::ConflictingStdin);
    }

    let input = io::read_input(args.input.as_deref())?;
    let key_material = args
        .key_file
        .as_deref()
        .map(|path| io::read_input(Some(path)))
        .transpose()?;

    let input_name = args
        .input
        .as_ref()
        .map_or_else(|| "<stdin>".to_owned(), |path| path.display().to_string());

    let request = Request {
        input_name: &input_name,
        key_material: key_material.as_deref().map(Vec::as_slice),
    };

    let output = match operation {
        Operation::Encrypt => backend.encrypt(&input, &request),
        Operation::Decrypt => backend.decrypt(&input, &request),
    }?;

    io::write_output(args.out.as_deref(), &output, args.force)
}
