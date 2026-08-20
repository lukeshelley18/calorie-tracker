"""Persistent, file-backed store used to avoid sending duplicate SMS alerts
for the same matching offer within a cooldown window."""

import json
import logging
import time
from pathlib import Path
from threading import Lock

logger = logging.getLogger(__name__)


class AlertStore:
    def __init__(self, path: str, cooldown_seconds: int):
        self.path = Path(path)
        self.cooldown_seconds = cooldown_seconds
        self._lock = Lock()
        self.path.parent.mkdir(parents=True, exist_ok=True)
        self._data = self._load()

    def _load(self) -> dict:
        if not self.path.exists():
            return {}
        try:
            with self.path.open("r", encoding="utf-8") as f:
                return json.load(f)
        except (json.JSONDecodeError, OSError) as exc:
            logger.warning("Could not read alert store %s (%s); starting fresh.", self.path, exc)
            return {}

    def _save(self) -> None:
        tmp_path = self.path.with_suffix(self.path.suffix + ".tmp")
        with tmp_path.open("w", encoding="utf-8") as f:
            json.dump(self._data, f, indent=2, sort_keys=True)
        tmp_path.replace(self.path)

    def should_alert(self, fingerprint: str) -> bool:
        with self._lock:
            last_sent = self._data.get(fingerprint)
            if last_sent is None:
                return True
            return (time.time() - last_sent) >= self.cooldown_seconds

    def record_alert(self, fingerprint: str) -> None:
        with self._lock:
            self._data[fingerprint] = time.time()
            self._save()
