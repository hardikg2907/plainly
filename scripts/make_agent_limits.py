"""Makes public/takehome/agent-limits.zip from the folder public/takehome/agent-limits.

    python3 scripts/make_agent_limits.py
"""
import pathlib
import zipfile

ROOT = pathlib.Path(__file__).resolve().parent.parent
PACK = ROOT / "public/takehome/agent-limits"
ZIP = ROOT / "public/takehome/agent-limits.zip"


def main():
    files = sorted(p for p in PACK.rglob("*") if p.is_file() and "__pycache__" not in p.parts)
    # A fixed time, so that the same files give the same zip.
    with zipfile.ZipFile(ZIP, "w") as out:
        for path in files:
            info = zipfile.ZipInfo(f"agent-limits/{path.relative_to(PACK).as_posix()}", date_time=(2026, 12, 31, 0, 0, 0))
            info.compress_type, info.external_attr = zipfile.ZIP_DEFLATED, 0o644 << 16
            out.writestr(info, path.read_bytes())
    print(f"{len(files)} files, {ZIP.stat().st_size} bytes in {ZIP.name}")


if __name__ == "__main__":
    main()
