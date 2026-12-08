## Windows releases

- Update the canonical installation at `C:/Users/Pongo/Documents/My Project/Ponii`. Keep the Desktop and Start Menu shortcuts and the Windows login entry pointing to its `Ponii.exe`.
- Before reporting a release complete, verify the installed version and launch the canonical executable with `--startup`. Confirm the running process uses that path and check for competing legacy startup entries.
- After verification, remove superseded Ponii or Your Space installations, release packages, and update archives as the user requested. Check each target explicitly and preserve the current release, source, and `%APPDATA%/Vanotch` user data. Report any cleanup blocked by the environment.
