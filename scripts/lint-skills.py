#!/usr/bin/env python3
"""Lint the skills library: frontmatter keys, slug names, typed outputs, playbook pairs, TODO markers."""
from __future__ import annotations

import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SKILLS = ROOT / "skills"
REQUIRED = ["name", "description", "when_to_use", "inputs", "outputs", "failure_modes"]


def split_front(text: str) -> tuple[dict, str]:
    if not text.startswith("---"):
        return {}, text
    end = text.find("\n---", 3)
    if end == -1:
        return {}, text
    raw = text[3:end]
    body = text[end + 4 :]
    data: dict = {}
    key = None
    for line in raw.splitlines():
        if not line.strip():
            continue
        if re.match(r"^[a-zA-Z_]+:", line):
            key, _, rest = line.partition(":")
            key = key.strip()
            rest = rest.strip()
            data[key] = rest if rest else []
        elif line.lstrip().startswith("- ") and key:
            item = line.lstrip()[2:].strip().strip('"')
            if isinstance(data.get(key), list):
                data[key].append(item)
            else:
                data[key] = [item]
        elif key and isinstance(data.get(key), str):
            data[key] = f"{data[key]} {line.strip()}".strip()
    return data, body


def main() -> int:
    fail_todo = "--fail-todo" in sys.argv
    errors: list[str] = []
    warnings: list[str] = []
    slugs = sorted(p.name for p in SKILLS.iterdir() if p.is_dir())

    for slug in slugs:
        path = SKILLS / slug / "SKILL.md"
        if not path.exists():
            errors.append(f"{slug}: missing SKILL.md")
            continue
        text = path.read_text(encoding="utf-8")
        fm, body = split_front(text)
        for key in REQUIRED:
            if key not in fm:
                errors.append(f"{slug}: frontmatter missing '{key}'")
        name = str(fm.get("name", "")).strip().strip('"')
        if name != slug:
            errors.append(f"{slug}: name '{name}' must equal the folder slug '{slug}'")
        if not isinstance(fm.get("when_to_use"), list) or len(fm.get("when_to_use") or []) < 3:
            errors.append(f"{slug}: when_to_use needs at least 3 entries")
        if not isinstance(fm.get("inputs"), list) or not fm.get("inputs"):
            errors.append(f"{slug}: inputs must be a typed list")
        if not isinstance(fm.get("outputs"), list) or not fm.get("outputs"):
            errors.append(f"{slug}: outputs must be a typed list (with source and checked_date)")
        else:
            joined = " ".join(str(x) for x in fm["outputs"])
            for need in ("source", "checked_date"):
                if need not in joined:
                    errors.append(f"{slug}: outputs missing '{need}' field")
        if "Verify before delivery" not in body:
            errors.append(f"{slug}: body missing 'Verify before delivery' checklist")
        if (ROOT / "playbooks" / f"{slug}.md").exists() is False:
            errors.append(f"{slug}: missing playbooks/{slug}.md")

    ref = ROOT / "reference" / "photo-sizes.json"
    if not ref.exists():
        errors.append("reference/photo-sizes.json missing")
    else:
        data = json.loads(ref.read_text(encoding="utf-8"))
        rows = data.get("countries") or []
        if len(rows) < 20:
            errors.append(f"reference/photo-sizes.json has {len(rows)} countries, need at least 20")
        for row in rows:
            for key in ("country", "width_mm", "height_mm", "source", "checked_date"):
                if key not in row:
                    errors.append(f"photo-sizes: {row.get('country', '?')} missing {key}")

    for doc in ("CONTEXT.md", "BEHAVIOR.md", "LIMITS.md", "SECURITY.md", "DECISIONS.md", "LICENSE"):
        if not (ROOT / doc).exists():
            errors.append(f"missing {doc}")

    # A backticked `TODO: verify` is the required instruction to the agent, not a placeholder.
    bare = re.compile(r"TODO:(?!\s*verify)")
    todo = [
        str(p.relative_to(ROOT))
        for p in SKILLS.rglob("*.md")
        if bare.search(p.read_text(encoding="utf-8"))
    ]
    if fail_todo and todo:
        errors.extend(f"unresolved TODO in {t}" for t in todo)

    for e in errors:
        print(f"ERROR {e}")
    for w in warnings:
        print(f"WARN  {w}")
    print(f"{len(slugs)} skills checked, {len(errors)} errors")
    return 1 if errors else 0


if __name__ == "__main__":
    raise SystemExit(main())
