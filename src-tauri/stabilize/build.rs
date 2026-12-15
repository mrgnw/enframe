fn main() {
	println!("cargo:rerun-if-changed=build.rs");
	locked_versions(&["png", "zune-jpeg"]);
	if std::env::var("CARGO_CFG_TARGET_OS").as_deref() == Ok("macos") {
		// AVIF, HEIC and JPEG XL decode through ImageIO (`src/imageio.rs`), which only macOS has.
		println!("cargo:rustc-link-lib=framework=ImageIO");
		println!("cargo:rustc-link-lib=framework=CoreGraphics");
		println!("cargo:rustc-link-lib=framework=CoreFoundation");
	}
}

/// Exposes each crate's locked version as `PINFRAME_VERSION_<NAME>` for the feature cache key. The workspace
/// lock may hold several versions of a crate; then this crate's own entry names the one it uses.
fn locked_versions(crates: &[&str]) {
	println!("cargo:rerun-if-changed=../Cargo.lock");
	let lock = std::fs::read_to_string("../Cargo.lock").expect("the workspace Cargo.lock");
	let own = lock.find("name = \"stabilize\"\n").expect("stabilize is not in Cargo.lock");
	let own = &lock[own..own + lock[own..].find("\n\n").unwrap_or(lock.len() - own)];
	for name in crates {
		let pinned = format!("\"{name} ");
		let version = match own.find(&pinned) {
			Some(start) => &own[start + pinned.len()..start + own[start..].find("\",").unwrap()],
			None => {
				let entry = format!("name = \"{name}\"\nversion = \"");
				let start =
					lock.find(&entry).unwrap_or_else(|| panic!("{name} is not in Cargo.lock")) + entry.len();
				&lock[start..start + lock[start..].find('"').unwrap()]
			}
		};
		println!("cargo:rustc-env=PINFRAME_VERSION_{}={version}", name.replace('-', "_").to_uppercase());
	}
}
