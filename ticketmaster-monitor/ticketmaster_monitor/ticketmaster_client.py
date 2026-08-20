"""Client for the official, public Ticketmaster Discovery API.

This project intentionally talks only to Ticketmaster's documented,
API-key-authenticated Discovery API (https://developer.ticketmaster.com/) -
the sanctioned way to programmatically read event data. It never scrapes the
event web page, never touches the seat-selection/checkout flow, and never
attempts to bypass CAPTCHAs, queues, logins, or other anti-bot protections.

Trade-off: the public Discovery API does not expose real-time per-seat
inventory (exact sections, rows, or ticket counts). It does expose onsale
status and price ranges, which is what this client retrieves.
"""

import logging

import requests

from .retry import RetryExhaustedError, retry_with_backoff

logger = logging.getLogger(__name__)

DISCOVERY_API_BASE = "https://app.ticketmaster.com/discovery/v2"
DEFAULT_RETRY_AFTER_SECONDS = 5.0


class TicketmasterAPIError(Exception):
    """Base class for all Ticketmaster API errors."""


class EventNotFoundError(TicketmasterAPIError):
    """The event ID does not exist (or is no longer listed). Not retriable."""


class TransientAPIError(TicketmasterAPIError):
    """A network/rate-limit/server error that is worth retrying."""

    def __init__(self, message: str, retry_after: float = None, status_code: int = None):
        super().__init__(message)
        self.retry_after = retry_after
        self.status_code = status_code


class TicketmasterClient:
    def __init__(self, api_key: str, timeout: float = 15.0, max_attempts: int = 5):
        if not api_key:
            raise ValueError(
                "Ticketmaster API key is required. Set TICKETMASTER_API_KEY in your .env file "
                "(get one at https://developer-acct.ticketmaster.com/)."
            )
        self.api_key = api_key
        self.timeout = timeout
        self.max_attempts = max_attempts
        self.session = requests.Session()

    def get_event(self, event_id: str) -> dict:
        """Fetch event details, retrying transient failures with backoff."""

        def _do_request() -> dict:
            url = f"{DISCOVERY_API_BASE}/events/{event_id}.json"
            try:
                resp = self.session.get(url, params={"apikey": self.api_key}, timeout=self.timeout)
            except requests.RequestException as exc:
                raise TransientAPIError(f"Network error contacting Ticketmaster API: {exc}") from exc

            if resp.status_code == 200:
                return resp.json()

            if resp.status_code == 404:
                raise EventNotFoundError(
                    f"Event '{event_id}' was not found. It may have been removed, or the event ID/URL "
                    "in your config is incorrect."
                )

            if resp.status_code == 401 or resp.status_code == 403:
                raise TicketmasterAPIError(
                    f"Ticketmaster API rejected the request (HTTP {resp.status_code}). "
                    "Check that TICKETMASTER_API_KEY is set correctly."
                )

            if resp.status_code == 429:
                retry_after = resp.headers.get("Retry-After")
                delay = float(retry_after) if retry_after else DEFAULT_RETRY_AFTER_SECONDS
                raise TransientAPIError(
                    "Rate limited by Ticketmaster API", retry_after=delay, status_code=429
                )

            if 500 <= resp.status_code < 600:
                raise TransientAPIError(
                    f"Ticketmaster API server error (HTTP {resp.status_code})",
                    status_code=resp.status_code,
                )

            raise TicketmasterAPIError(
                f"Unexpected response from Ticketmaster API (HTTP {resp.status_code}): "
                f"{resp.text[:200]!r}"
            )

        try:
            return retry_with_backoff(
                _do_request,
                max_attempts=self.max_attempts,
                retriable_exceptions=(TransientAPIError,),
            )
        except RetryExhaustedError as exc:
            raise TransientAPIError(str(exc)) from exc
