//! The Metacogna splash shown until the structured command palette lands.

use std::io::Write;

use crate::error::CliError;

/// Bordered wordmark for the mock CLI.
///
/// Kept as a compile-time constant so the mock cannot drift from its tests.
/// Every line is the same display width and fits an 80-column terminal.
pub(crate) const SPLASH: &str = concat!(
    "+-------------------------- Metacogna ---------------------------+\n",
    "|                                                                |\n",
    "|     #   # ##### #####  ###   ####  ###   #### #   #  ###       |\n",
    "|     ## ## #       #   #   # #     #   # #     ##  # #   #      |\n",
    "|     # # # ####    #   ##### #     #   # #  ## # # # #####      |\n",
    "|     #   # #       #   #   # #     #   # #   # #  ## #   #      |\n",
    "|     #   # #####   #   #   #  ####  ###   #### #   # #   #      |\n",
    "|                                                                |\n",
    "|                          coming soon                           |\n",
    "|                                                                |\n",
    "|          A structured command palette is on the way.           |\n",
    "|                                                                |\n",
    "+----------------------------------------------------------------+\n",
);

/// Write the splash to stdout.
///
/// # Errors
///
/// Returns [`CliError::Stdout`] when stdout cannot be written.
pub(crate) fn print() -> Result<(), CliError> {
    let mut stdout = std::io::stdout().lock();
    stdout
        .write_all(SPLASH.as_bytes())
        .map_err(CliError::Stdout)?;
    stdout.flush().map_err(CliError::Stdout)
}
