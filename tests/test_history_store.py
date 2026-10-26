import unittest

from app.services.history_store import HistoryStore


def rec(i, level="SAFE"):
    return {"id": f"a{i}", "risk_level": level}


class HistoryStoreTests(unittest.TestCase):
    def test_newest_first_and_bounded(self):
        store = HistoryStore(max_items=3)
        for i in range(5):
            store.add(rec(i))
        self.assertEqual([r["id"] for r in store.list()], ["a4", "a3", "a2"])
        self.assertEqual(len(store), 3)
        self.assertIsNone(store.get("a0"))
        self.assertEqual(store.get("a3")["id"], "a3")
        self.assertEqual(len(store.list(limit=1)), 1)

    def test_stats_shape_matches_frontend_mock(self):
        store = HistoryStore(max_items=50)
        for i, lvl in enumerate(["SAFE", "CAUTION", "CAUTION", "HIGH_RISK"]):
            store.add(rec(i, lvl))
        s = store.stats()
        self.assertEqual(
            (s["totalAnalyses"], s["safeCount"], s["cautionCount"], s["highRiskCount"]), (4, 1, 2, 1)
        )
        self.assertEqual([b["name"] for b in s["riskDistribution"]], ["Safe", "Caution", "High Risk"])
        self.assertEqual([b["count"] for b in s["riskDistribution"]], [1, 2, 1])
        self.assertTrue(all(b["fill"].startswith("#") for b in s["riskDistribution"]))
        self.assertEqual(len(s["recentAnalyses"]), 4)

    def test_disabled_store_keeps_nothing(self):
        store = HistoryStore(max_items=3, enabled=False)
        store.add(rec(1))
        self.assertEqual(len(store), 0)
        self.assertEqual(store.stats()["totalAnalyses"], 0)


if __name__ == "__main__":
    unittest.main()
