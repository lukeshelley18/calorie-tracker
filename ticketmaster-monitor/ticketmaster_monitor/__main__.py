"""CLI entry point: python -m ticketmaster_monitor [options]"""

import argparse
import logging
import os
import sys

from dotenv import load_dotenv

from .config import ConfigError, load_config
from .dedupe import AlertStore
from .logging_setup import setup_logging
from .monitor import run_check, run_forever
from .notifier import SmsNotifier
from .ticketmaster_client import TicketmasterClient

logger = logging.getLogger(__name__)


def parse_args(argv=None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        prog="ticketmaster-monitor",
        description="Monitor a Ticketmaster event via the official Discovery API and send an SMS "
        "when tickets matching your criteria go on sale. Does not purchase, reserve, or "
        "automate checkout, and does not bypass CAPTCHAs, queues, logins, or rate limits.",
    )
    parser.add_argument("--config", default="config.yaml", help="Path to YAML config file (default: config.yaml)")
    parser.add_argument("--env-file", default=".env", help="Path to .env file (default: .env)")
    parser.add_argument("--once", action="store_true", help="Run a single check and exit (e.g. for use with cron)")
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="Log what would be sent without sending real SMS messages or requiring Twilio credentials",
    )
    parser.add_argument(
        "--alert-store",
        default="data/seen_alerts.json",
        help="Path to the JSON file tracking already-sent alerts (default: data/seen_alerts.json)",
    )
    return parser.parse_args(argv)


def main(argv=None) -> int:
    args = parse_args(argv)
    load_dotenv(args.env_file)

    try:
        config = load_config(args.config)
    except ConfigError as exc:
        print(f"Configuration error: {exc}", file=sys.stderr)
        return 1

    setup_logging(config.logging.level, config.logging.file)

    api_key = os.environ.get("TICKETMASTER_API_KEY")
    if not api_key:
        logger.error(
            "TICKETMASTER_API_KEY is not set. Add it to %s (see .env.example).", args.env_file
        )
        return 1

    try:
        client = TicketmasterClient(api_key=api_key)
    except ValueError as exc:
        logger.error(str(exc))
        return 1

    alert_store = AlertStore(args.alert_store, config.notifications.cooldown_seconds)

    notifier = None
    if not args.dry_run:
        try:
            notifier = SmsNotifier(
                account_sid=os.environ.get("TWILIO_ACCOUNT_SID"),
                auth_token=os.environ.get("TWILIO_AUTH_TOKEN"),
                from_number=os.environ.get("TWILIO_FROM_NUMBER"),
                to_number=os.environ.get("TWILIO_TO_NUMBER"),
            )
        except ValueError as exc:
            logger.error(str(exc))
            return 1

    try:
        if args.once:
            run_check(client, alert_store, notifier, config, args.dry_run)
        else:
            run_forever(client, alert_store, notifier, config, args.dry_run)
    except KeyboardInterrupt:
        logger.info("Interrupted by user.")

    return 0


if __name__ == "__main__":
    sys.exit(main())
