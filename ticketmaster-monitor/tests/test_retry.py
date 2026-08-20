import pytest

from ticketmaster_monitor.retry import RetryExhaustedError, retry_with_backoff


class FlakyError(Exception):
    pass


class PermanentError(Exception):
    pass


def test_retries_then_succeeds():
    calls = {"n": 0}
    sleeps = []

    def flaky():
        calls["n"] += 1
        if calls["n"] < 3:
            raise FlakyError("not yet")
        return "ok"

    result = retry_with_backoff(
        flaky,
        max_attempts=5,
        base_delay=0.01,
        retriable_exceptions=(FlakyError,),
        sleep_fn=sleeps.append,
    )

    assert result == "ok"
    assert calls["n"] == 3
    assert len(sleeps) == 2


def test_exhausts_after_max_attempts():
    def always_fails():
        raise FlakyError("nope")

    with pytest.raises(RetryExhaustedError):
        retry_with_backoff(
            always_fails,
            max_attempts=3,
            base_delay=0.01,
            retriable_exceptions=(FlakyError,),
            sleep_fn=lambda _delay: None,
        )


def test_non_retriable_exception_propagates_immediately():
    def raises_permanent():
        raise PermanentError("boom")

    with pytest.raises(PermanentError):
        retry_with_backoff(
            raises_permanent,
            max_attempts=5,
            base_delay=0.01,
            retriable_exceptions=(FlakyError,),
            sleep_fn=lambda _delay: None,
        )


def test_respects_retry_after_attribute():
    class RateLimited(Exception):
        def __init__(self):
            super().__init__("rate limited")
            self.retry_after = 42.0

    calls = {"n": 0}
    sleeps = []

    def flaky():
        calls["n"] += 1
        if calls["n"] < 2:
            raise RateLimited()
        return "ok"

    retry_with_backoff(
        flaky,
        max_attempts=3,
        base_delay=0.01,
        retriable_exceptions=(RateLimited,),
        sleep_fn=sleeps.append,
    )

    assert sleeps == [42.0]
