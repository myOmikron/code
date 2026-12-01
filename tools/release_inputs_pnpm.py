"""
pnpm inputs of a Release Unit: the runtime dependency closure of its frontends.

Importers of a Unit are the `frontends:` list of its `docker/<name>.yaml`,
else `frontend/<name>` if it exists, plus every Dockerfile directory with a
`package.json`. Workspace importers they link (`link:../../components`,
`link:../../components-atlantis`)
count as well. Importer directories are path inputs; the third-party
packages reached from their `dependencies` (and `optionalDependencies`),
never `devDependencies`, are package inputs.

`pnpm-lock.yaml` (lockfile v9) is converted to JSON by `yq`, either flavour:
mikefarah's Go yq (`yq -o json`, the CI image) or kislyuk's Python jq
wrapper (`yq .`, Debian's `yq` package).
"""

from __future__ import annotations

import json
import shutil
import subprocess
from functools import cache
from posixpath import join, normpath

from release_units import Inputs, Package, Snapshot, Unit

LOCKFILE = "pnpm-lock.yaml"
RUNTIME_KEYS = ("dependencies", "optionalDependencies")


class YqError(Exception):
    """`yq` is missing or failed to convert the lockfile."""


@cache
def _yq_command() -> tuple[str, ...]:
    """The yq invocation that prints its YAML stdin as JSON, for the installed flavour."""
    yq = shutil.which("yq")
    if yq is None:
        raise YqError("yq not found on PATH (needed to read pnpm-lock.yaml)")
    version = subprocess.run([yq, "--version"], capture_output=True, text=True)
    if "mikefarah" in version.stdout + version.stderr:
        return (yq, "-o", "json", ".", "-")
    return (yq, ".")


_LOCKFILES: dict[tuple[str, str], dict] = {}


def _read_lockfile(snapshot: Snapshot) -> dict:
    """The snapshot's `pnpm-lock.yaml` as a dict, empty if it has none; cached per commit."""
    key = (str(snapshot.repo), snapshot.commit)
    if key not in _LOCKFILES:
        text = snapshot.read(LOCKFILE)
        lock = {}
        if text is not None:
            proc = subprocess.run(_yq_command(), input=text, capture_output=True, text=True)
            if proc.returncode != 0:
                raise YqError(f"yq failed on {LOCKFILE} at {snapshot.commit}: {proc.stderr.strip()}")
            lock = _merge_documents(proc.stdout)
        _LOCKFILES[key] = lock
    return _LOCKFILES[key]


def _merge_documents(output: str) -> dict:
    """yq's JSON output of the lockfile's YAML documents, merged into one.

    pnpm 11+ writes its own environment (`packageManagerDependencies`) as a
    first document before the workspace's; both flavours of yq print one JSON
    value per document. Their `importers` and `snapshots` are merged, the
    environment's `.` importer is no Release Unit's.
    """
    decoder = json.JSONDecoder()
    lock: dict = {}
    pos = 0
    while (pos := _skip_space(output, pos)) < len(output):
        doc, pos = decoder.raw_decode(output, pos)
        for name, value in (doc or {}).items():
            if isinstance(value, dict) and isinstance(lock.get(name), dict):
                lock[name] = {**lock[name], **value}
            else:
                lock[name] = value
    return lock


def _skip_space(text: str, pos: int) -> int:
    """The index of the first non-whitespace character at or after `pos`."""
    while pos < len(text) and text[pos].isspace():
        pos += 1
    return pos


def importers_of(snapshot: Snapshot, unit: Unit) -> list[str]:
    """The Unit's own pnpm importer directories, without linked ones."""
    dirs = list(unit.frontends)
    if not dirs and snapshot.is_dir(f"frontend/{unit.name}"):
        dirs.append(f"frontend/{unit.name}")
    dirs += [d for d in unit.dockerfile_dirs if snapshot.exists(f"{d}/package.json")]
    return list(dict.fromkeys(d.rstrip("/") for d in dirs))


def _snapshot_key(snapshots: dict, name: str, version: str) -> str:
    """The `snapshots:` key of a dependency.

    Usually `name@version(peers)`; for an alias (`npm:other@1.0.0`) the
    version already is the target's key.
    """
    key = f"{name}@{version}"
    return key if key in snapshots or version not in snapshots else version


def _split_key(key: str) -> tuple[str, str]:
    """`name@version(peers)` -> (name, version); scoped names start with `@`."""
    name, _, version = key.split("(", 1)[0].rpartition("@")
    return name, version


def pnpm_closure(snapshot: Snapshot, unit: Unit) -> Inputs:
    """Importer dirs as path inputs plus the packages of their runtime closure."""
    roots = importers_of(snapshot, unit)
    if not roots:
        return Inputs()
    lock = _read_lockfile(snapshot)
    importers = lock.get("importers") or {}
    snapshots = lock.get("snapshots") or {}

    # Importers, following `link:` to other workspace importers.
    paths: set[str] = set()
    pending_importers = list(roots)
    keys: list[str] = []
    while pending_importers:
        importer = pending_importers.pop()
        if importer in paths:
            continue
        paths.add(importer)
        entry = importers.get(importer) or {}
        for kind in RUNTIME_KEYS:
            for name, dep in (entry.get(kind) or {}).items():
                version = str(dep.get("version", "")) if isinstance(dep, dict) else str(dep)
                if version.startswith("link:"):
                    pending_importers.append(normpath(join(importer, version.removeprefix("link:"))))
                else:
                    keys.append(_snapshot_key(snapshots, name, version))

    # Third-party packages, transitively.
    seen: set[str] = set()
    packages: set[Package] = set()
    while keys:
        key = keys.pop()
        if key in seen:
            continue
        seen.add(key)
        packages.add(Package("pnpm", *_split_key(key)))
        for kind in RUNTIME_KEYS:
            for name, version in ((snapshots.get(key) or {}).get(kind) or {}).items():
                keys.append(_snapshot_key(snapshots, name, str(version)))

    return Inputs(paths=paths, packages=packages)
