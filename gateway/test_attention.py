"""Unit tests for the pure Orca -> owner_attention mapping."""

from __future__ import annotations

import os
import sys
import unittest

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from attention import build_feed, checks_from_gh_rollup, normalize_orca_checks  # noqa: E402

NOW = 1_796_727_900_000  # 2026-12-08T11:05:00Z-ish
HOUR = 3_600_000


def needs_you(number: int = 310) -> dict:
    return {
        "number": number,
        "status": "needs_you",
        "title": "Choose the rollout scope",
        "description": "SECRET-FULL-DESCRIPTION must never leave the gateway",
        "doneMeans": "SECRET-DONE-MEANS must never leave the gateway",
        "updatedAt": NOW - 2 * HOUR,
        "question": {
            "eventId": "e1",
            "text": "SECRET-FULL-ASK-BODY must never leave the gateway",
            "gist": "The rollout is blocked until you pick a scope.",
            "decisions": [
                {
                    "question": "Which scope?",
                    "replies": [
                        {"label": "Read-only v1", "recommended": True},
                        {"label": "Include writes", "recommended": False},
                    ],
                }
            ],
        },
        "links": [],
    }


class BuildFeedTest(unittest.TestCase):
    def test_needs_you_becomes_read_only_decision(self) -> None:
        feed = build_feed(
            bot_name="Engineering",
            items=[needs_you()],
            works=[],
            worktrees=[],
            pr_status={},
            now_ms=NOW,
        )
        self.assertEqual(feed["mode"], "live")
        self.assertEqual(feed["counts"]["decide"], 1)
        item = feed["items"][0]
        self.assertEqual(item["section"], "decide")
        self.assertEqual(item["domain"], "engineering")
        self.assertEqual(item["title"], "Choose the rollout scope")
        self.assertEqual(item["actions"][0]["kind"], "read")
        self.assertNotIn("write", [a["kind"] for a in item["actions"]])
        self.assertIn("Which scope?", item["detail"])
        self.assertIn("Read-only v1（推荐）", item["detail"])
        blob = repr(feed)
        for secret in ("SECRET-FULL-DESCRIPTION", "SECRET-DONE-MEANS", "SECRET-FULL-ASK-BODY"):
            self.assertNotIn(secret, blob)

    def test_protected_never_gets_an_execute_action(self) -> None:
        item = needs_you(1)
        item["title"] = "Renew the domain before expiry"
        item["links"] = [{"kind": "url", "ref": "https://registrar.example/renew"}]
        feed = build_feed(
            bot_name="Engineering",
            items=[item],
            works=[],
            worktrees=[],
            pr_status={},
            now_ms=NOW,
        )
        protected = [i for i in feed["items"] if i["section"] == "protected"]
        self.assertEqual(len(protected), 1)
        actions = protected[0]["actions"]
        self.assertEqual([a["kind"] for a in actions], ["protected"])
        self.assertNotIn("write", [a["kind"] for a in actions])
        self.assertEqual(actions[0]["official_url"], "https://registrar.example/renew")

    def test_waiting_items_and_failed_or_stale_workers_are_stuck(self) -> None:
        waiting = {
            "number": 291,
            "status": "waiting",
            "title": "Install on the phone",
            "updatedAt": NOW - 3 * HOUR,
            "wait": {"text": "Waiting for the 01:10 device window", "at": NOW - 3 * HOUR},
        }
        works = [
            {"id": "w1", "dispatchId": "ctx_failed", "title": "Deploy inbox", "state": "failed", "startedAt": NOW - 19 * HOUR},
            {"id": "w2", "dispatchId": "ctx_stale", "title": "Long task", "state": "working", "startedAt": NOW - 54 * HOUR},
            {"id": "w3", "dispatchId": "ctx_fresh", "title": "Fresh task", "state": "working", "startedAt": NOW - 1 * HOUR},
        ]
        feed = build_feed(
            bot_name="Engineering",
            items=[waiting],
            works=works,
            worktrees=[],
            pr_status={},
            now_ms=NOW,
        )
        stuck = [i for i in feed["items"] if i["section"] == "stuck"]
        self.assertEqual(len(stuck), 3)
        titles = " ".join(i["title"] for i in stuck)
        self.assertIn("Install on the phone", titles)
        self.assertIn("Worker 失败", titles)
        self.assertIn("Worker 运行超过 6 小时", titles)
        self.assertNotIn("Fresh task", titles)

    def test_pr_ci_state_drives_section(self) -> None:
        prs = {
            "org/repo#1": {
                "number": 1,
                "ownerRepo": "org/repo",
                "title": "Red CI",
                "state": "OPEN",
                "url": "https://github.com/org/repo/pull/1",
                "checks": "failure",
                "review": "等待评审",
            },
            "org/repo#2": {
                "number": 2,
                "ownerRepo": "org/repo",
                "title": "Still running",
                "state": "OPEN",
                "url": "https://github.com/org/repo/pull/2",
                "checks": "pending",
                "review": "无评审结论",
            },
            "org/repo#3": {
                "number": 3,
                "ownerRepo": "org/repo",
                "title": "Merged",
                "state": "MERGED",
                "checks": "success",
            },
        }
        feed = build_feed(
            bot_name="Engineering", items=[], works=[], worktrees=[], pr_status=prs, now_ms=NOW
        )
        by_title = {i["title"]: i for i in feed["items"]}
        self.assertEqual(by_title["PR #1：Red CI"]["section"], "stuck")
        self.assertEqual(by_title["PR #2：Still running"]["section"], "today")
        self.assertNotIn("PR #3：Merged", by_title)
        self.assertEqual(by_title["PR #1：Red CI"]["actions"][0]["href"], "https://github.com/org/repo/pull/1")

    def test_checks_normalization(self) -> None:
        self.assertEqual(normalize_orca_checks("neutral"), "none")
        self.assertEqual(normalize_orca_checks("failure"), "failure")
        self.assertEqual(checks_from_gh_rollup([]), "none")
        self.assertEqual(
            checks_from_gh_rollup([{"conclusion": "SUCCESS"}, {"conclusion": "SKIPPED"}]), "success"
        )
        self.assertEqual(checks_from_gh_rollup([{"conclusion": "FAILURE"}]), "failure")
        self.assertEqual(
            checks_from_gh_rollup([{"state": "IN_PROGRESS"}, {"conclusion": "SUCCESS"}]), "pending"
        )


if __name__ == "__main__":
    unittest.main()
