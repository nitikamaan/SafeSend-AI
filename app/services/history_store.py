"""In-memory, bounded analysis history.

The frontend's History page and Dashboard need ``/history``, ``/analyses/{id}``
and ``/stats``. The project has no database requirement, so this keeps the most
recent analyses in memory. Consequences (documented in the README): history is
lost on restart and is per-process (run a single worker, or add a database if
you need persistence or multiple workers).

Stored records contain the submitted message text, because the frontend
displays it. Disable with ``HISTORY_ENABLED=false`` if that is unacceptable.
"""

from __future__ import annotations

import threading
from collections import deque
from typing import Any

# Colours match the frontend's mock service so the dashboard chart looks identical.
_FILLS = {"Safe": "#10b981", "Caution": "#f59e0b", "High Risk": "#f43f5e"}


class HistoryStore:
    def __init__(self, max_items: int, enabled: bool = True) -> None:
        self._enabled = enabled
        self._items: deque[dict[str, Any]] = deque(maxlen=max_items)  # newest first
        self._lock = threading.Lock()

    @property
    def enabled(self) -> bool:
        return self._enabled

    @property
    def max_items(self) -> int:
        return self._items.maxlen or 0

    def __len__(self) -> int:
        with self._lock:
            return len(self._items)

    def add(self, record: dict[str, Any]) -> None:
        if not self._enabled:
            return
        with self._lock:
            self._items.appendleft(record)

    def list(self, limit: int | None = None) -> list[dict[str, Any]]:
        with self._lock:
            items = list(self._items)
        return items if limit is None else items[:limit]

    def get(self, analysis_id: str) -> dict[str, Any] | None:
        with self._lock:
            for item in self._items:
                if item["id"] == analysis_id:
                    return item
        return None

    def clear(self) -> None:
        with self._lock:
            self._items.clear()

    def stats(self) -> dict[str, Any]:
        """Dashboard statistics over the retained window (same shape as the frontend mock)."""
        items = self.list()
        count = {"SAFE": 0, "CAUTION": 0, "HIGH_RISK": 0}
        for item in items:
            count[item["risk_level"]] = count.get(item["risk_level"], 0) + 1
        return {
            "totalAnalyses": len(items),
            "highRiskCount": count["HIGH_RISK"],
            "cautionCount": count["CAUTION"],
            "safeCount": count["SAFE"],
            "riskDistribution": [
                {"name": "Safe", "count": count["SAFE"], "fill": _FILLS["Safe"]},
                {"name": "Caution", "count": count["CAUTION"], "fill": _FILLS["Caution"]},
                {"name": "High Risk", "count": count["HIGH_RISK"], "fill": _FILLS["High Risk"]},
            ],
            "recentAnalyses": items[:5],
        }
