"""
End-to-end tests for `tools/release-tracker.py`.

The one seam is the CLI's `--json` output: each test runs the tool as a
subprocess against pinned commits of this repo's own history and asserts on
the per-Unit entries. Needs the full git history and tags.
"""

from __future__ import annotations

import json
import os
import shutil
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

REPO = Path(__file__).resolve().parents[2]
TOOL = REPO / "tools" / "release-tracker.py"

RUST_UNITS = {"bnv-manager-v2", "home-automation", "mail-gateway", "mtg", "semmelei"}


def run_tool(
    *args: str, path: str | None = None, env: dict[str, str] | None = None, cwd: Path = REPO,
) -> subprocess.CompletedProcess[str]:
    """Run release-tracker with the given args from `cwd` (the repo root), optionally with another PATH or more env vars."""
    env = {**os.environ, "PYTHONDONTWRITEBYTECODE": "1", **(env or {})}
    if path is not None:
        env["PATH"] = path
    return subprocess.run(
        [sys.executable, "-B", str(TOOL), *args],
        cwd=cwd,
        capture_output=True,
        text=True,
        env=env,
    )


def track(*args: str, env: dict[str, str] | None = None, cwd: Path = REPO) -> dict[str, dict]:
    """Run release-tracker with `--json` and the given args; entries keyed by Unit name."""
    proc = run_tool("--json", *args, env=env, cwd=cwd)
    if proc.returncode != 0:
        raise AssertionError(f"release-tracker exited {proc.returncode}:\n{proc.stderr}")
    return {entry["name"]: entry for entry in json.loads(proc.stdout)}


def track_commit(sha: str, **kwargs) -> dict[str, dict]:
    """What the single commit `sha` affected: its parent as base, itself as head."""
    return track("--base", f"{sha}~", "--head", sha, **kwargs)


def affected(units: dict[str, dict]) -> set[str]:
    """Names of the Units whose status is `affected`."""
    return {name for name, u in units.items() if u["status"] == "affected"}


def reason_paths(unit: dict) -> set[str]:
    """The paths named by a Unit's path reasons."""
    return {r["path"] for r in unit["reasons"] if r["kind"] == "path"}


def packages(unit: dict, ecosystem: str) -> set[tuple[str, str | None, str | None]]:
    """(name, old, new) of a Unit's package reasons in one ecosystem."""
    return {
        (r["name"], r["old"], r["new"]) for r in unit["reasons"]
        if r["kind"] == "package" and r["ecosystem"] == ecosystem
    }


def worktrees() -> str:
    """`git worktree list` output for this repo."""
    return subprocess.run(
        ["git", "worktree", "list", "--porcelain"], cwd=REPO, capture_output=True, text=True, check=True,
    ).stdout


class DockerfileInputs(unittest.TestCase):
    """Every Dockerfile directory of a Unit's images is a path input."""

    def test_dockerfile_change_affects_only_the_owning_unit(self):
        # 6b30af55e: node digest bump in frontend/home-automation/Dockerfile only.
        units = track_commit("6b30af55ed2a4472b491777677fbddc15d5266b6")
        self.assertEqual(affected(units), {"home-automation"})
        self.assertEqual(units["home-automation"]["reasons"], [{
            "kind": "path", "path": "frontend/home-automation/Dockerfile", "category": "input",
            "commits": [{
                "sha": "6b30af55ed2a4472b491777677fbddc15d5266b6",
                "subject": "Update Node.js to 873f586 (#615)",
            }],
        }])

    def test_base_image_bump_affects_each_unit_by_its_own_dockerfile(self):
        # 5e28e18f5: dhi.io/alpine-base digest in every Rust service's Dockerfile.
        units = track_commit("5e28e18f503299f61c119c17bd857e7649f23df5")
        self.assertEqual(affected(units), RUST_UNITS)
        for name in RUST_UNITS:
            with self.subTest(unit=name):
                self.assertEqual(reason_paths(units[name]), {f"services/{name}/Dockerfile"})

    def test_image_without_rust_or_pnpm_is_tracked_by_its_dockerfile_dir(self):
        # c91140bfe: python digest bump in services/mtg-graph/Dockerfile, the
        # `graph` image of Unit mtg; uv.lock and its sources are path inputs too.
        units = track_commit("c91140bfe7")
        self.assertEqual(affected(units), {"mtg"})
        self.assertEqual(reason_paths(units["mtg"]), {"services/mtg-graph/Dockerfile"})


class ManifestInputs(unittest.TestCase):
    """A Unit's own `docker/<name>.yaml` is a path input of that Unit only."""

    def test_release_manifest_change_affects_its_unit(self):
        # 33e638016: adds mtg-graph, incl. its `graph` image in docker/mtg.yaml.
        units = track_commit("33e6380164")
        self.assertIn("docker/mtg.yaml", reason_paths(units["mtg"]))
        self.assertIn("services/mtg-graph/Dockerfile", reason_paths(units["mtg"]))
        for name, unit in units.items():
            if name != "mtg":
                with self.subTest(unit=name):
                    self.assertNotIn("docker/mtg.yaml", reason_paths(unit))


class GlobalInputs(unittest.TestCase):
    """Workspace-wide Rust inputs affect every Unit that builds Rust, and only those.

    CI tooling and lint config never go into an image, so they are no input.
    """

    def test_proto_change_affects_all_rust_units(self):
        # 605eed8e: proto/mail/v1/mail.proto plus mail-gateway, mtg and
        # semmelei sources; home-automation did not exist yet.
        units = track_commit("605eed8e")
        self.assertEqual(affected(units), {"bnv-manager-v2", "mail-gateway", "mtg", "semmelei"})
        for name in affected(units):
            with self.subTest(unit=name):
                self.assertIn({
                    "kind": "path", "path": "proto/mail/v1/mail.proto", "category": "global",
                    "commits": [{
                        "sha": "605eed8e33e886791bef2a312a9105de6b66f5e0",
                        "subject": "mail-gateway: CC recipients and attachments (#88)",
                    }],
                }, units[name]["reasons"])

    def test_cargo_deny_config_is_no_input(self):
        # 1fe0242b2: deny.toml only.
        units = track_commit("1fe0242b2a")
        self.assertEqual(affected(units), set())


class RustClosures(unittest.TestCase):
    """A Rust Unit's inputs are the `cargo tree` closures of its root crates (musl, normal + build edges)."""

    def test_lock_bump_affects_only_units_whose_closure_contains_the_crate(self):
        # f957de5da: Cargo.lock only, zxcvbn 3.1.1 -> 3.1.2, which only
        # bnv-manager-v2 depends on. Also checks that the temporary worktrees
        # of both refs are removed.
        with tempfile.TemporaryDirectory(prefix="release-tracker-test-") as tmp:
            units = track_commit("f957de5da7", env={"TMPDIR": tmp})
            self.assertEqual(os.listdir(tmp), [])
            self.assertNotIn(tmp, worktrees())
        self.assertEqual(affected(units), {"bnv-manager-v2"})
        self.assertEqual(packages(units["bnv-manager-v2"], "cargo"), {
            ("fancy-regex", "0.18.0", "0.20.2"),
            ("itertools", None, "0.15.0"),
            ("zxcvbn", "3.1.1", "3.1.2"),
        })
        self.assertEqual(reason_paths(units["bnv-manager-v2"]), set())

    def test_lock_bump_of_a_shared_crate_affects_every_rust_unit(self):
        # 0b92d7fb3: Cargo.lock only, clap 4.6.9 -> 4.6.10, which every
        # service's cli uses.
        units = track_commit("0b92d7fb32f4e52c24ba1aff88dc28f72a65533c")
        self.assertEqual(affected(units), RUST_UNITS)
        for name in RUST_UNITS:
            with self.subTest(unit=name):
                self.assertEqual(packages(units[name], "cargo"), {
                    ("clap", "4.6.9", "4.6.10"),
                    ("clap_builder", "4.6.7", "4.6.10"),
                })

    def test_workspace_crate_change_affects_units_depending_on_it(self):
        # 2dd22f8e: libs/galvyn-identity plus mtg sources. semmelei depends
        # on galvyn-identity too, bnv-manager-v2 and mail-gateway don't.
        units = track_commit("2dd22f8e")
        self.assertEqual(affected(units), {"mtg", "semmelei"})
        self.assertEqual(reason_paths(units["semmelei"]), {
            "libs/galvyn-identity/src/lib.rs",
            "libs/galvyn-identity/src/management.rs",
            "libs/galvyn-identity/src/models.rs",
        })
        self.assertEqual(packages(units["semmelei"], "cargo"), set())


class TemporaryWorktrees(unittest.TestCase):
    """Closures of other refs are computed in temporary worktrees, which never stay behind.

    The success path is checked by the zxcvbn test in RustClosures.
    """

    def test_missing_cargo_is_a_tool_error_and_leaves_no_worktree(self):
        tmp = tempfile.TemporaryDirectory(prefix="release-tracker-test-")
        self.addCleanup(tmp.cleanup)
        bin_dir = Path(tmp.name) / "bin"
        bin_dir.mkdir()
        # yq (and jq, which kislyuk's yq wraps) stay, so only cargo is missing.
        for tool in ("git", "yq", "jq"):
            if found := shutil.which(tool):
                (bin_dir / tool).symlink_to(found)
        work = Path(tmp.name) / "work"
        work.mkdir()
        proc = run_tool(
            "--json", "--base", "f957de5da7~", "--head", "f957de5da7",
            path=str(bin_dir),
            env={"TMPDIR": str(work)},
        )
        self.assertEqual(proc.returncode, 2)
        self.assertIn("cargo", proc.stderr)
        self.assertEqual(os.listdir(work), [])
        self.assertNotIn(str(work), worktrees())

    def test_same_commit_as_base_and_head_leaves_no_worktree(self):
        # Two refs naming one commit: nothing differs, and both refs'
        # worktrees are removed.
        with tempfile.TemporaryDirectory(prefix="release-tracker-test-") as tmp:
            units = track(
                "--base", "f957de5da7b93e9d337ce31c67790b51c917e6f1",
                "--head", "f957de5da7",
                env={"TMPDIR": tmp},
            )
            self.assertEqual(os.listdir(tmp), [])
            self.assertNotIn(tmp, worktrees())
        self.assertEqual(affected(units), set())


class PnpmClosures(unittest.TestCase):
    """A `pnpm-lock.yaml` change affects the Units whose runtime `dependencies` closure changed."""

    def test_runtime_dependency_bump_affects_the_frontend_units_using_it(self):
        # ab3c33aea: @tanstack/react-query 5.108.2 -> 5.108.4, lockfile only;
        # only frontend/mtg depends on it.
        units = track_commit("ab3c33aea0b912bb7ed96a61f8dbe4aa0d8ddc2a")
        self.assertEqual(affected(units), {"mtg"})
        commit = {
            "sha": "ab3c33aea0b912bb7ed96a61f8dbe4aa0d8ddc2a",
            "subject": "Update dependency @tanstack/react-query to v5.108.4 (#617)",
        }
        self.assertEqual(units["mtg"]["reasons"], [
            {"kind": "package", "ecosystem": "pnpm", "name": name,
             "old": "5.108.2", "new": "5.108.4", "commits": [commit]}
            for name in ("@tanstack/query-core", "@tanstack/react-query")
        ])

    def test_catalog_bump_affects_every_frontend_unit_using_it(self):
        # 4464e076d: recharts 3.11.0 -> 3.11.1 (the lockfile resolves 3.11.1,
        # whatever the title says) for frontend/mtg and frontend/semmelei.
        units = track_commit("4464e076dbc4150f09f57b74d08831670f0d388a")
        self.assertEqual(affected(units), {"mtg", "semmelei"})
        for name in affected(units):
            with self.subTest(unit=name):
                self.assertEqual(packages(units[name], "pnpm"), {("recharts", "3.11.0", "3.11.1")})

    def test_dev_dependency_only_bump_affects_nothing(self):
        # b92217631: vite 8.4.0, a devDependency of every frontend; lockfile
        # and the catalog in pnpm-workspace.yaml, no runtime closure changes.
        units = track_commit("b92217631c28f1c29e535612a24ec09ff4da5cd5")
        self.assertEqual(affected(units), set())
        self.assertEqual(set(units), RUST_UNITS)

    def test_components_change_affects_the_units_linking_it(self):
        # 140a6f71b: components/ source only, linked by frontend/mtg and
        # frontend/semmelei.
        units = track_commit("140a6f71ba")
        self.assertEqual(affected(units), {"mtg", "semmelei"})
        self.assertEqual(reason_paths(units["mtg"]), {"components/lib/components/base/tab-menu.tsx"})

    def test_components_atlantis_change_affects_home_automation(self):
        # cf52f4f82: components-atlantis/ only, linked by frontend/home-automation.
        units = track_commit("cf52f4f820")
        self.assertEqual(affected(units), {"home-automation"})
        self.assertIn("components-atlantis/lib/slider.tsx", reason_paths(units["home-automation"]))

    def test_frontend_without_release_unit_is_ignored(self):
        # bbe556bd: frontend/example only, a pnpm importer without a docker/*.yaml.
        units = track_commit("bbe556bd")
        self.assertEqual(affected(units), set())
        self.assertNotIn("example", units)


class CommitAttribution(unittest.TestCase):
    """Each reason names the commits in `base..head` that caused it, best effort.

    The package and path cases are asserted by the closure and Dockerfile tests.
    """

    def test_reason_without_causing_commit_is_still_reported(self):
        # The zxcvbn bump compared backwards (head is f957de5da's parent): the
        # downgrade is a real difference, but no commit in base..head made it.
        units = track("--base", "f957de5da7", "--head", "f957de5da7~")
        self.assertEqual(units["bnv-manager-v2"]["reasons"], [
            {"kind": "package", "ecosystem": "cargo", "name": "fancy-regex",
             "old": "0.20.2", "new": "0.18.0", "commits": []},
            {"kind": "package", "ecosystem": "cargo", "name": "itertools",
             "old": "0.15.0", "new": None, "commits": []},
            {"kind": "package", "ecosystem": "cargo", "name": "zxcvbn",
             "old": "3.1.2", "new": "3.1.1", "commits": []},
        ])

    def test_commits_flag_lists_the_commits_behind_each_reason_in_the_table(self):
        # 2dd22f8e: semmelei's three galvyn-identity reasons, see RustClosures.
        proc = run_tool("--commits", "--base", "2dd22f8e~", "--head", "2dd22f8e")
        self.assertEqual(proc.returncode, 0, proc.stderr)
        commit = "    2dd22f8eb galvyn-identity: an Identity reports its login method"
        self.assertIn(
            f"\n  libs/galvyn-identity/src/lib.rs\n{commit}\n"
            f"  libs/galvyn-identity/src/management.rs\n{commit}\n"
            f"  libs/galvyn-identity/src/models.rs\n{commit}",
            proc.stdout,
        )


class ToolErrors(unittest.TestCase):
    """Only tool errors give a non-zero exit code; affected Units don't."""

    def test_unreadable_ref_fails(self):
        proc = run_tool("--json", "--base", "no-such-ref-1753", "--head", "HEAD")
        self.assertEqual(proc.returncode, 2)
        self.assertIn("no-such-ref-1753", proc.stderr)

    def test_missing_yq_fails(self):
        with tempfile.TemporaryDirectory() as bin_dir:
            os.symlink(shutil.which("git"), Path(bin_dir) / "git")
            proc = run_tool("--json", "--base", "ab3c33aea0~", "--head", "ab3c33aea0", path=bin_dir)
        self.assertEqual(proc.returncode, 2)
        self.assertIn("yq", proc.stderr)


class ContentNotHistory(unittest.TestCase):
    """Refs are compared by content, so changes reverted in between cancel out."""

    def test_reverted_change_marks_nothing(self):
        # 660369bfc reverts 53c2bd93; compare the original's parent with the
        # revert. Eleven other commits lie in between and touch two of the
        # files again, so only the fully reverted ones are asserted on.
        units = track("--base", "53c2bd93~", "--head", "660369bfc3")
        self.assertEqual(affected(units), {"mtg"})
        self.assertFalse(reason_paths(units["mtg"]) & {
            "frontend/mtg/src/components/deck-fill-dialog.tsx",
            "frontend/mtg/src/components/deck-replace-dialog.tsx",
            "frontend/mtg/src/utils/deck-advisor.ts",
        })


class DefaultMode(unittest.TestCase):
    """Without `--base`, every Unit is compared against its own latest stable tag."""

    def test_latest_stable_tag_per_unit_as_of_a_pinned_head(self):
        # As of 1264e61bf, the commit of mtg/v0.74.0. mtg/v0.75.0 was created
        # later and is not in its history, so it is ignored; home-automation
        # did not exist yet.
        units = track("--head", "1264e61bf6cf69c9fe9dfb6dbf6778d67628ec51")
        self.assertEqual({n: u["latest_tag"] for n, u in units.items()}, {
            "bnv-manager-v2": "bnv-manager-v2/v1.0.1",
            "mail-gateway": "mail-gateway/v0.3.1",
            "mtg": "mtg/v0.74.0",
            "semmelei": "semmelei/v1.2.1",
        })
        self.assertEqual(units["mtg"]["status"], "up-to-date")
        self.assertEqual(units["mtg"]["reasons"], [])
        self.assertEqual(units["mail-gateway"]["status"], "affected")

    def test_unit_without_stable_tag_is_never_released(self):
        # As of ab3c33aea, home-automation has no release tag.
        units = track("--head", "ab3c33aea0b912bb7ed96a61f8dbe4aa0d8ddc2a")
        self.assertEqual(units["home-automation"]["latest_tag"], None)
        self.assertEqual(units["home-automation"]["status"], "never-released")
        self.assertEqual(units["home-automation"]["reasons"], [])

    def test_every_stable_tag_counts_against_the_checked_out_head(self):
        # Without `--head`, a tag newer than HEAD and not in its history
        # still counts (a branch release). Checked out at 1264e61bf, mtg's
        # latest tag is at least mtg/v0.75.0, not v0.74.0 as with a pinned `--head`.
        tmp = tempfile.TemporaryDirectory(prefix="release-tracker-test-")
        self.addCleanup(tmp.cleanup)
        checkout = Path(tmp.name) / "tree"
        subprocess.run(
            ["git", "worktree", "add", "--detach", "--quiet", str(checkout), "1264e61bf"],
            cwd=REPO, check=True,
        )
        self.addCleanup(subprocess.run, ["git", "worktree", "remove", "--force", str(checkout)], cwd=REPO)
        units = track(cwd=checkout)
        tag = units["mtg"]["latest_tag"]
        version = tuple(int(n) for n in tag.removeprefix("mtg/v").split("."))
        self.assertGreaterEqual(version, (0, 75, 0))


if __name__ == "__main__":
    unittest.main()
