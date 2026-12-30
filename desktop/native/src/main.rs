#![windows_subsystem = "windows"]

use std::env;
use std::ffi::OsString;
use std::path::{Path, PathBuf};
use std::process::{Command, ExitCode};

fn core_candidates(directory: &Path) -> [PathBuf; 2] {
    [directory.join("KalenRuntime.exe"), directory.join("KalenCore.exe")]
}

fn launch_arguments(extra: impl IntoIterator<Item = OsString>) -> Vec<OsString> {
    let mut arguments = vec![OsString::from("--no-sandbox")];
    arguments.extend(extra);
    arguments
}

fn run() -> ExitCode {
    let Ok(executable) = env::current_exe() else { return ExitCode::from(1) };
    let Some(directory) = executable.parent() else { return ExitCode::from(1) };
    let Some(core) = core_candidates(directory)
        .into_iter()
        .find(|candidate| candidate.is_file())
    else { return ExitCode::from(1) };
    let mut command = Command::new(core);
    command
        .current_dir(directory)
        .env_remove("ELECTRON_RUN_AS_NODE")
        .args(launch_arguments(env::args_os().skip(1)));
    let Ok(mut child) = command.spawn() else { return ExitCode::from(1) };
    let Ok(status) = child.wait() else { return ExitCode::from(1) };
    ExitCode::from(status.code().unwrap_or(1).clamp(0, 255) as u8)
}

fn main() -> ExitCode {
    run()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn prioriza_el_nucleo_actual_y_conserva_el_alias() {
        let directory = Path::new("C:/Kalen");
        assert_eq!(
            core_candidates(directory),
            [
                PathBuf::from("C:/Kalen/KalenRuntime.exe"),
                PathBuf::from("C:/Kalen/KalenCore.exe"),
            ]
        );
    }

    #[test]
    fn agrega_no_sandbox_y_conserva_los_argumentos() {
        let arguments = launch_arguments([OsString::from("--hidden"), OsString::from("--foo")]);
        assert_eq!(
            arguments,
            [
                OsString::from("--no-sandbox"),
                OsString::from("--hidden"),
                OsString::from("--foo"),
            ]
        );
    }
}
