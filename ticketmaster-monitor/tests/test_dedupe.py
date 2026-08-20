import time

from ticketmaster_monitor.dedupe import AlertStore


def test_first_alert_is_allowed(tmp_path):
    store = AlertStore(str(tmp_path / "alerts.json"), cooldown_seconds=100)
    assert store.should_alert("fp1") is True


def test_duplicate_within_cooldown_is_blocked(tmp_path):
    store = AlertStore(str(tmp_path / "alerts.json"), cooldown_seconds=100)
    store.record_alert("fp1")
    assert store.should_alert("fp1") is False


def test_alert_allowed_again_after_cooldown(tmp_path):
    store = AlertStore(str(tmp_path / "alerts.json"), cooldown_seconds=0)
    store.record_alert("fp1")
    time.sleep(0.01)
    assert store.should_alert("fp1") is True


def test_state_persists_across_instances(tmp_path):
    path = str(tmp_path / "alerts.json")
    store1 = AlertStore(path, cooldown_seconds=100)
    store1.record_alert("fp1")

    store2 = AlertStore(path, cooldown_seconds=100)
    assert store2.should_alert("fp1") is False


def test_corrupt_store_file_starts_fresh(tmp_path):
    path = tmp_path / "alerts.json"
    path.write_text("{not valid json")

    store = AlertStore(str(path), cooldown_seconds=100)
    assert store.should_alert("fp1") is True
