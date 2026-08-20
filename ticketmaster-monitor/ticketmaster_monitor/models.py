"""Typed configuration data structures used throughout the application."""

from dataclasses import dataclass, field
from typing import List, Optional


@dataclass
class EventConfig:
    url: str
    event_id: str


@dataclass
class CriteriaConfig:
    max_price: float
    min_tickets: int = 1
    max_tickets: int = 1
    preferred_sections: List[str] = field(default_factory=list)
    preferred_rows: List[str] = field(default_factory=list)


@dataclass
class PollingConfig:
    interval_seconds: int = 60
    jitter_seconds: int = 5


@dataclass
class NotificationConfig:
    cooldown_seconds: int = 300


@dataclass
class LoggingConfig:
    level: str = "INFO"
    file: str = "logs/monitor.log"


@dataclass
class AppConfig:
    event: EventConfig
    criteria: CriteriaConfig
    polling: PollingConfig
    notifications: NotificationConfig
    logging: LoggingConfig
