"""Small, dependency-free retry helper with exponential backoff + jitter.

Kept intentionally simple and explicit (rather than pulling in a generic
retry library) so retry behavior — including honoring a server-provided
Retry-After delay via the exception's `retry_after` attribute — is easy to
follow and test.
"""

import logging
import random
import time
from typing import Callable, Optional, Sequence, Tuple, Type, TypeVar

logger = logging.getLogger(__name__)

T = TypeVar("T")


class RetryExhaustedError(Exception):
    """Raised when all retry attempts have been used up."""


def retry_with_backoff(
    func: Callable[..., T],
    *args,
    max_attempts: int = 5,
    base_delay: float = 1.0,
    max_delay: float = 60.0,
    retriable_exceptions: Sequence[Type[BaseException]] = (Exception,),
    sleep_fn: Callable[[float], None] = time.sleep,
    **kwargs,
) -> T:
    """Call func(*args, **kwargs), retrying on retriable_exceptions.

    Uses exponential backoff with jitter, capped at max_delay. If the raised
    exception exposes a numeric `retry_after` attribute (e.g. from a 429
    response's Retry-After header), that delay is honored instead of the
    computed backoff.
    """
    attempt = 0
    while True:
        attempt += 1
        try:
            return func(*args, **kwargs)
        except tuple(retriable_exceptions) as exc:
            if attempt >= max_attempts:
                raise RetryExhaustedError(
                    f"Failed after {attempt} attempt(s): {exc}"
                ) from exc

            retry_after: Optional[float] = getattr(exc, "retry_after", None)
            if retry_after is not None:
                delay = float(retry_after)
            else:
                delay = min(max_delay, base_delay * (2 ** (attempt - 1)))
                delay += random.uniform(0, delay * 0.1)

            logger.warning(
                "Attempt %d/%d failed (%s). Retrying in %.1fs...",
                attempt,
                max_attempts,
                exc,
                delay,
            )
            sleep_fn(delay)
