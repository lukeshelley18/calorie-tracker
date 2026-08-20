"""Polling loop orchestration: check -> match -> dedupe -> notify."""

import logging
import random
import signal
import time
from typing import Optional

from .config import AppConfig
from .dedupe import AlertStore
from .matcher import TicketMatch, find_matches
from .models import CriteriaConfig
from .notifier import NotifierError, SmsNotifier
from .retry import RetryExhaustedError
from .ticketmaster_client import EventNotFoundError, TicketmasterClient, TransientAPIError

logger = logging.getLogger(__name__)


class GracefulShutdown:
    """Tracks SIGINT/SIGTERM so the polling loop can exit cleanly between
    check cycles instead of being killed mid-request."""

    def __init__(self):
        self.shutdown_requested = False
        signal.signal(signal.SIGINT, self._handle)
        signal.signal(signal.SIGTERM, self._handle)

    def _handle(self, signum, _frame):
        logger.info("Received shutdown signal (%s); finishing current check and exiting...", signum)
        self.shutdown_requested = True


def format_alert_message(match: TicketMatch, criteria: CriteriaConfig) -> str:
    price_line = f"Price: {match.currency} {match.price_min:.2f}"
    if match.price_max != match.price_min:
        price_line += f" - {match.price_max:.2f}"
    price_line += f" (your max: {criteria.max_price:.2f})"

    lines = [
        f"Ticketmaster alert: {match.event_name}",
        f"Status: {match.status}",
        price_line,
        f"Wanted qty: {criteria.min_tickets}-{criteria.max_tickets} (confirm on site; not exposed by API)",
    ]
    if match.section_hint:
        lines.append(f"Section hint: {match.section_hint}")
    if match.row_hint:
        lines.append(f"Row hint: {match.row_hint}")
    lines.append(match.event_url)
    return "\n".join(lines)


def run_check(
    client: TicketmasterClient,
    alert_store: AlertStore,
    notifier: Optional[SmsNotifier],
    config: AppConfig,
    dry_run: bool,
) -> int:
    """Runs a single check cycle. Returns the number of alerts sent."""
    logger.info("Checking event %s ...", config.event.event_id)
    try:
        event_data = client.get_event(config.event.event_id)
    except EventNotFoundError as exc:
        logger.error("Event lookup failed: %s", exc)
        return 0
    except TransientAPIError as exc:
        logger.error("Could not reach the Ticketmaster API after retries: %s", exc)
        return 0

    matches = find_matches(event_data, config.criteria, config.event.url)
    logger.info("Check complete: %d matching offer(s) found.", len(matches))

    sent = 0
    for match in matches:
        if not alert_store.should_alert(match.fingerprint):
            logger.info("Skipping duplicate alert (cooldown active) for fingerprint=%s", match.fingerprint)
            continue

        message = format_alert_message(match, config.criteria)
        if dry_run or notifier is None:
            logger.info("[DRY RUN] Would send SMS:\n%s", message)
        else:
            try:
                notifier.send(message)
            except NotifierError as exc:
                logger.error("Failed to send SMS notification: %s", exc)
                continue

        alert_store.record_alert(match.fingerprint)
        sent += 1

    return sent


def run_forever(
    client: TicketmasterClient,
    alert_store: AlertStore,
    notifier: Optional[SmsNotifier],
    config: AppConfig,
    dry_run: bool,
) -> None:
    shutdown = GracefulShutdown()
    logger.info(
        "Starting monitor for %s (interval=%ss, jitter=%ss)",
        config.event.url,
        config.polling.interval_seconds,
        config.polling.jitter_seconds,
    )

    while not shutdown.shutdown_requested:
        try:
            run_check(client, alert_store, notifier, config, dry_run)
        except Exception:
            logger.exception("Unexpected error during check cycle; will retry next interval.")

        if shutdown.shutdown_requested:
            break

        jitter = random.uniform(0, config.polling.jitter_seconds) if config.polling.jitter_seconds else 0.0
        sleep_for = config.polling.interval_seconds + jitter
        logger.debug("Sleeping %.1fs until next check.", sleep_for)

        slept = 0.0
        while slept < sleep_for and not shutdown.shutdown_requested:
            step = min(1.0, sleep_for - slept)
            time.sleep(step)
            slept += step

    logger.info("Monitor stopped.")
