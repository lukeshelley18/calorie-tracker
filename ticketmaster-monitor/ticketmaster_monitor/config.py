"""Loading and validating the YAML configuration file."""

import re
from pathlib import Path
from typing import Any, Dict

import yaml

from .models import (
    AppConfig,
    CriteriaConfig,
    EventConfig,
    LoggingConfig,
    NotificationConfig,
    PollingConfig,
)

# Matches the event ID segment in URLs such as:
#   https://www.ticketmaster.com/some-artist-some-city/event/0E00123456789ABC
EVENT_ID_RE = re.compile(r"/event/([A-Za-z0-9]+)")

MIN_POLL_INTERVAL_SECONDS = 15


class ConfigError(Exception):
    """Raised for any problem with the configuration file's contents."""


def extract_event_id(url: str) -> str:
    match = EVENT_ID_RE.search(url)
    if not match:
        raise ConfigError(
            f"Could not extract an event ID from URL: {url!r}. "
            "Set 'event.event_id' explicitly in the config file."
        )
    return match.group(1)


def _require(section: Dict[str, Any], key: str, section_name: str) -> Any:
    if key not in section or section[key] in (None, ""):
        raise ConfigError(f"config.{section_name}.{key} is required")
    return section[key]


def load_config(path: str) -> AppConfig:
    config_path = Path(path)
    if not config_path.exists():
        raise ConfigError(
            f"Config file not found: {path}. Copy config.example.yaml to config.yaml "
            "and edit it, or pass --config to point at your file."
        )

    with config_path.open("r", encoding="utf-8") as f:
        try:
            raw = yaml.safe_load(f) or {}
        except yaml.YAMLError as exc:
            raise ConfigError(f"Invalid YAML in {path}: {exc}") from exc

    if not isinstance(raw, dict):
        raise ConfigError(f"Top level of {path} must be a mapping/object")

    event_raw = raw.get("event")
    criteria_raw = raw.get("criteria")
    if not isinstance(event_raw, dict):
        raise ConfigError("Missing required config section: 'event'")
    if not isinstance(criteria_raw, dict):
        raise ConfigError("Missing required config section: 'criteria'")

    url = _require(event_raw, "url", "event")
    event_id = event_raw.get("event_id") or extract_event_id(url)
    event = EventConfig(url=url, event_id=str(event_id))

    max_price_raw = _require(criteria_raw, "max_price", "criteria")
    try:
        max_price = float(max_price_raw)
    except (TypeError, ValueError) as exc:
        raise ConfigError("config.criteria.max_price must be a number") from exc
    if max_price <= 0:
        raise ConfigError("config.criteria.max_price must be a positive number")

    try:
        min_tickets = int(criteria_raw.get("min_tickets", 1))
        max_tickets = int(criteria_raw.get("max_tickets", min_tickets))
    except (TypeError, ValueError) as exc:
        raise ConfigError("config.criteria.min_tickets/max_tickets must be integers") from exc
    if min_tickets < 1 or max_tickets < min_tickets:
        raise ConfigError(
            "config.criteria.min_tickets/max_tickets must satisfy 1 <= min_tickets <= max_tickets"
        )

    preferred_sections = [str(s).strip() for s in (criteria_raw.get("preferred_sections") or [])]
    preferred_rows = [str(r).strip() for r in (criteria_raw.get("preferred_rows") or [])]

    criteria = CriteriaConfig(
        max_price=max_price,
        min_tickets=min_tickets,
        max_tickets=max_tickets,
        preferred_sections=preferred_sections,
        preferred_rows=preferred_rows,
    )

    polling_raw = raw.get("polling") or {}
    try:
        interval_seconds = int(polling_raw.get("interval_seconds", 60))
        jitter_seconds = int(polling_raw.get("jitter_seconds", 5))
    except (TypeError, ValueError) as exc:
        raise ConfigError("config.polling values must be integers") from exc
    if interval_seconds < MIN_POLL_INTERVAL_SECONDS:
        raise ConfigError(
            f"config.polling.interval_seconds must be >= {MIN_POLL_INTERVAL_SECONDS} "
            "to respect Ticketmaster API rate limits"
        )
    if jitter_seconds < 0:
        raise ConfigError("config.polling.jitter_seconds must be >= 0")
    polling = PollingConfig(interval_seconds=interval_seconds, jitter_seconds=jitter_seconds)

    notif_raw = raw.get("notifications") or {}
    try:
        cooldown_seconds = int(notif_raw.get("cooldown_seconds", 300))
    except (TypeError, ValueError) as exc:
        raise ConfigError("config.notifications.cooldown_seconds must be an integer") from exc
    if cooldown_seconds < 0:
        raise ConfigError("config.notifications.cooldown_seconds must be >= 0")
    notifications = NotificationConfig(cooldown_seconds=cooldown_seconds)

    log_raw = raw.get("logging") or {}
    level = str(log_raw.get("level", "INFO")).upper()
    if level not in {"DEBUG", "INFO", "WARNING", "ERROR", "CRITICAL"}:
        raise ConfigError(f"config.logging.level must be a valid logging level, got {level!r}")
    logging_cfg = LoggingConfig(level=level, file=str(log_raw.get("file", "logs/monitor.log")))

    return AppConfig(
        event=event,
        criteria=criteria,
        polling=polling,
        notifications=notifications,
        logging=logging_cfg,
    )
