# Restore the YuNet face detector

The detector was removed for now because the program rules ban AI inference and the program has not confirmed that a small bundled detector is allowed. The removal is one commit, so one command brings it back.

Tag `with-yunet` marks the last commit on `main` that still has the detector. Check it out instead to see the old state.

```sh
	git revert --no-edit 2f6ee3f1e67bf85886f5836ad494683ff8e551db
```

```sh
	git checkout with-yunet
```

## Files that return

- `src-tauri/faces/`: the crate, the embedded ONNX model `model/face_detection_yunet_2023mar.onnx`, notices and tests
- `src-tauri/src/commands.rs`, `src-tauri/src/lib.rs`: `detect_faces` and its tests
- `src-tauri/serve/src/main.rs`: `/api/detect_faces` and `/api/detect_faces_bytes`
- `src-tauri/Cargo.toml`, `src-tauri/Cargo.lock`: the `faces` member and path dependency
- `src-tauri/tests/fixtures/`: `portrait-upright-ref.jpg`, `synthetic-orient6.jpg`
- `src/lib/bridge.ts`, `src/lib/framer/`, `src/lib/components/`, `src/routes/(enframe)/edit/library-editor.svelte`: the Detect faces button, palette entry and `addPoints`
- `analysis/`: the three detector scripts; `changelog.d/face-focal-points.md`
- `README.md`, `ROADMAP.md`, `CONTRIBUTING.md`: the feature line, licence entry and timing note

## Checks

Run after the revert. All three passed on a scratch branch.

```sh
	cargo test --offline --locked --workspace --release --manifest-path src-tauri/Cargo.toml
```

```sh
	bun run test
```

```sh
	bun run check
```

Rebuild the web assets and the sidecar before running the app:

```sh
	bun run sveltekit:build
```

```sh
	bun run sidecar
```
