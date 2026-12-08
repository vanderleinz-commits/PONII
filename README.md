# Ponii

Ponii 2.8.47 is an animated notch companion for Windows x64.

Choose a character, roll the notch into a small status bar, or open the workspace in Full or Compact mode. Settings lets you choose the modules you want.

## Features

- Calendar and clock, tasks with scheduled reminders, and quick notes.
- Spotify playback controls, track artwork, and lyrics when available.
- Optional File Tray, Fast App shortcuts, Mirror & Camera, Focus Timer, and water and meal reminders.
- Windows app notifications and connected-device alerts.
- Animated characters with cursor tracking, greetings, and notification reactions.
- Start with Windows and global shortcuts.

## Run from source

Use Windows x64 with Node.js and pnpm installed.

```powershell
pnpm install --frozen-lockfile
pnpm start
```

The small native helpers in `native/bin` are included. Their C# source is in `native/`.

## Checks and packaging

```powershell
pnpm test
pnpm pack -- C:/Builds/Ponii-Windows
```

The output folder must be new. Open `Ponii.exe` from the complete generated folder.

To rebuild the native helpers, use `build:devices`, `build:icons`, `build:battery`, `build:media`, and `build:notifications`. These scripts use the Windows .NET Framework C# compiler. The media and notification builds also need `WINDOWS_CONTRACTS` set to the `ref/netstandard2.0` folder of Microsoft.Windows.SDK.Contracts 10.0.19041.1.

## Shortcuts

- `Ctrl+Alt+P` shows Ponii.
- `Ctrl+Alt+Backspace` hides Ponii.
- `Ctrl+Alt+K` opens the panel.
- `Ctrl+Alt+N` opens Notes.
- `Ctrl+K` opens Quick Find inside the panel.

## Local data and permissions

Notes, tasks, and preferences are saved in `%APPDATA%/Vanotch`, the historical data directory used by Ponii. Enable camera and notification access through the app and Windows when prompted. File Tray keeps references to the original files.

Windows app startup and notification access depend on Windows settings. The package is currently unsigned, so Windows may display a publisher or reputation warning.
