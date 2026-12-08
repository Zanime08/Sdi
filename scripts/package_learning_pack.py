#!/usr/bin/env python3
"""Create a versioned, ready-to-upload learning-pack archive from reviewed source files."""
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "product" / "individual-pack"
OUTPUT = ROOT / "build" / "wpf-studio-forge-individual-learning-pack.zip"
REQUIRED = (
    "README.md",
    "01-project-map.md",
    "02-practice-lab.md",
    "03-self-check.md",
    "LICENSE.md",
)


def main() -> None:
    missing = [name for name in REQUIRED if not (SOURCE / name).is_file()]
    if missing:
        raise SystemExit(f"Required pack files are missing: {', '.join(missing)}")
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    with ZipFile(OUTPUT, "w", compression=ZIP_DEFLATED, compresslevel=9) as archive:
        for name in REQUIRED:
            archive.write(SOURCE / name, arcname=f"WPF-Studio-Forge-Learning-Pack/{name}")
    with ZipFile(OUTPUT) as archive:
        bad = archive.testzip()
        if bad is not None:
            raise SystemExit(f"ZIP integrity check failed for {bad}")
    print(f"Created {OUTPUT.relative_to(ROOT)} ({OUTPUT.stat().st_size:,} bytes)")


if __name__ == "__main__":
    main()
