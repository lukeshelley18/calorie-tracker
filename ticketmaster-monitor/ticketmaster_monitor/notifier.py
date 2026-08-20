"""Sends SMS notifications via Twilio.

Only ever used to notify the user - this module has no knowledge of and no
path to ticket purchase, reservation, or checkout automation.
"""

import logging

from twilio.base.exceptions import TwilioRestException
from twilio.rest import Client

from .retry import RetryExhaustedError, retry_with_backoff

logger = logging.getLogger(__name__)


class NotifierError(Exception):
    """A non-retriable notification failure (e.g. bad credentials/number)."""


class SmsNotifier:
    def __init__(
        self,
        account_sid: str,
        auth_token: str,
        from_number: str,
        to_number: str,
        max_attempts: int = 4,
    ):
        missing = [
            name
            for name, value in (
                ("TWILIO_ACCOUNT_SID", account_sid),
                ("TWILIO_AUTH_TOKEN", auth_token),
                ("TWILIO_FROM_NUMBER", from_number),
                ("TWILIO_TO_NUMBER", to_number),
            )
            if not value
        ]
        if missing:
            raise ValueError(
                "Missing Twilio configuration: " + ", ".join(missing) + ". Set these in your .env file."
            )

        self.client = Client(account_sid, auth_token)
        self.from_number = from_number
        self.to_number = to_number
        self.max_attempts = max_attempts

    def send(self, body: str) -> None:
        def _do_send() -> None:
            try:
                message = self.client.messages.create(body=body, from_=self.from_number, to=self.to_number)
            except TwilioRestException as exc:
                # Twilio uses HTTP-style status codes; 429/5xx are transient
                # and worth retrying, everything else (bad number, auth,
                # unverified trial number, etc.) is a permanent failure.
                if exc.status == 429 or (exc.status and exc.status >= 500):
                    raise
                raise NotifierError(f"Twilio rejected the message (status={exc.status}): {exc}") from exc
            logger.info("SMS sent (sid=%s) to %s", message.sid, self.to_number)

        try:
            retry_with_backoff(
                _do_send,
                max_attempts=self.max_attempts,
                retriable_exceptions=(TwilioRestException,),
            )
        except RetryExhaustedError as exc:
            raise NotifierError(str(exc)) from exc
