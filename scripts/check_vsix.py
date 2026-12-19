"""Check that the installation VSIX matches the rebuilt package."""

import json
import sys
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
BUNDLE = ROOT / "install" / "rv32-development.vsix"
SOURCES = (
    "extension.js",
    "src/core.js",
    "src/build.js",
    "src/debug.js",
    "package.json",
    "templates/c/rv32.toml",
    "templates/c/.clang-format",
    "templates/rust/Cargo.toml",
    "templates/rust/src/main.rs",
    "templates/rust/.devcontainer/devcontainer.json",
)


def read_files(path: Path) -> dict[str, bytes]:
    """Read every file of a VSIX archive.

    Parameters
    ----------
    path : Path
        The VSIX archive.

    Returns
    -------
    dict[str, bytes]
        The content of each file, by name inside the archive.
    """
    with zipfile.ZipFile(path) as archive:
        return {
            name: archive.read(name)
            for name in archive.namelist()
            if not name.endswith("/")
        }


def main() -> int:
    """Compare the bundled VSIX with the rebuilt package.

    Returns
    -------
    int
        Zero when the bundle matches, one otherwise.
    """
    package = json.loads((ROOT / "package.json").read_text(encoding="utf-8"))
    version = package["version"]
    built = ROOT / "dist" / f"rv32-development-{version}.vsix"
    left = read_files(built)
    if left != read_files(BUNDLE):
        print("Bundled VSIX differs from the package rebuilt from source")
        return 1
    for name in SOURCES:
        if left[f"extension/{name}"] != (ROOT / name).read_bytes():
            print(f"{name} differs from the packaged copy")
            return 1
    print(f"Verified installation VSIX {version} against rebuilt package")
    return 0


if __name__ == "__main__":
    sys.exit(main())
