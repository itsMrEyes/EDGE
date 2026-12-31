# Releasing EDGE

EDGE is a local-first personal workspace. Core records are stored in the
Electron browser profile and the embedded database under `%APPDATA%\\EDGE`.
No account or remote database is required for local workflows.

## Windows x64 installer

The repository now includes Electron/NSIS packaging and a GitHub Actions
release workflow. To build locally on Windows:

```bash
npm run dist:win
```

The installer is emitted as:

```text
release/EDGE-Setup-1.0.0-x64.exe
```

The installer bundles Electron and the standalone Nitro server. It creates
Desktop and Start Menu shortcuts, launches EDGE after installation, and keeps
user data outside the installation directory. Normal uninstall does not
delete `%APPDATA%\\EDGE`.

## GitHub Releases

Push a version tag matching the package version, for example:

```bash
git tag v1.0.0
git push origin v1.0.0
```

The `Windows desktop release` workflow builds the x64 NSIS installer on a
Windows runner and attaches the `.exe` to the GitHub Release.

## Verification status

The v1.0.0 Windows x64 installer has been built and its bundled local server
smoke-tested. It is unsigned, so Windows SmartScreen may warn on first run
(More info -> Run anyway).
