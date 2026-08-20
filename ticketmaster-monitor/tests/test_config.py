import pytest

from ticketmaster_monitor.config import ConfigError, extract_event_id, load_config

VALID_YAML = """
event:
  url: "https://www.ticketmaster.com/some-artist/event/0E00123456789ABC"
criteria:
  max_price: 150.0
  min_tickets: 1
  max_tickets: 4
  preferred_sections: ["Floor"]
  preferred_rows: []
polling:
  interval_seconds: 30
  jitter_seconds: 5
notifications:
  cooldown_seconds: 120
logging:
  level: "DEBUG"
  file: "logs/test.log"
"""


def test_extract_event_id_from_url():
    url = "https://www.ticketmaster.com/some-artist/event/0E00123456789ABC"
    assert extract_event_id(url) == "0E00123456789ABC"


def test_extract_event_id_raises_when_not_found():
    with pytest.raises(ConfigError):
        extract_event_id("https://www.ticketmaster.com/some-artist/no-id-here")


def test_load_valid_config(tmp_path):
    config_path = tmp_path / "config.yaml"
    config_path.write_text(VALID_YAML)

    config = load_config(str(config_path))

    assert config.event.event_id == "0E00123456789ABC"
    assert config.criteria.max_price == 150.0
    assert config.criteria.min_tickets == 1
    assert config.criteria.max_tickets == 4
    assert config.criteria.preferred_sections == ["Floor"]
    assert config.polling.interval_seconds == 30
    assert config.notifications.cooldown_seconds == 120
    assert config.logging.level == "DEBUG"


def test_missing_file_raises():
    with pytest.raises(ConfigError):
        load_config("/nonexistent/path/config.yaml")


def test_missing_max_price_raises(tmp_path):
    bad_yaml = """
event:
  url: "https://www.ticketmaster.com/some-artist/event/0E00123456789ABC"
criteria: {}
"""
    config_path = tmp_path / "config.yaml"
    config_path.write_text(bad_yaml)

    with pytest.raises(ConfigError):
        load_config(str(config_path))


def test_max_tickets_less_than_min_raises(tmp_path):
    bad_yaml = """
event:
  url: "https://www.ticketmaster.com/some-artist/event/0E00123456789ABC"
criteria:
  max_price: 100
  min_tickets: 4
  max_tickets: 2
"""
    config_path = tmp_path / "config.yaml"
    config_path.write_text(bad_yaml)

    with pytest.raises(ConfigError):
        load_config(str(config_path))


def test_interval_below_minimum_raises(tmp_path):
    bad_yaml = """
event:
  url: "https://www.ticketmaster.com/some-artist/event/0E00123456789ABC"
criteria:
  max_price: 100
polling:
  interval_seconds: 5
"""
    config_path = tmp_path / "config.yaml"
    config_path.write_text(bad_yaml)

    with pytest.raises(ConfigError):
        load_config(str(config_path))


def test_explicit_event_id_overrides_url_parsing(tmp_path):
    yaml_text = """
event:
  url: "https://www.ticketmaster.com/some-artist/event/0E00123456789ABC"
  event_id: "OVERRIDDEN"
criteria:
  max_price: 100
"""
    config_path = tmp_path / "config.yaml"
    config_path.write_text(yaml_text)

    config = load_config(str(config_path))
    assert config.event.event_id == "OVERRIDDEN"
