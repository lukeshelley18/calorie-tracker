"""Matches Ticketmaster Discovery API event data against user criteria.

Important limitation (see README): the public Discovery API reports onsale
status and price ranges, but does not expose real-time per-seat section,
row, or quantity inventory. Section/row preferences are therefore applied
on a best-effort basis against whatever ticket type / price-level names
("products") the API returns for the event, and ticket-quantity criteria
are informational only - always confirm exact seat availability on the
official event page before purchasing.
"""

import logging
from dataclasses import dataclass
from typing import List, Optional

from .models import CriteriaConfig

logger = logging.getLogger(__name__)


@dataclass
class TicketMatch:
    fingerprint: str
    event_name: str
    status: str
    price_type: str
    price_min: float
    price_max: float
    currency: str
    section_hint: Optional[str]
    row_hint: Optional[str]
    event_url: str


def _status_code(event_data: dict) -> str:
    return ((event_data.get("dates") or {}).get("status") or {}).get("code", "unknown")


def _price_ranges(event_data: dict) -> list:
    return event_data.get("priceRanges") or []


def _product_names(event_data: dict) -> List[str]:
    return [p["name"] for p in (event_data.get("products") or []) if p.get("name")]


def _matches_preferences(candidates: List[str], preferences: List[str]) -> bool:
    """True if no preferences were given, or if any preference is a
    substring of any candidate name (case-insensitive)."""
    if not preferences:
        return True
    lowered = [c.lower() for c in candidates]
    return any(pref.lower() in cand for pref in preferences for cand in lowered)


def find_matches(event_data: dict, criteria: CriteriaConfig, event_url: str) -> List[TicketMatch]:
    status = _status_code(event_data)
    if status != "onsale":
        logger.debug("Event status is '%s' (not onsale); no alert.", status)
        return []

    price_ranges = _price_ranges(event_data)
    if not price_ranges:
        logger.debug("Event is onsale but no price ranges reported yet.")
        return []

    event_name = event_data.get("name", "Unknown event")
    product_names = _product_names(event_data)

    sections_ok = _matches_preferences(product_names, criteria.preferred_sections)
    rows_ok = _matches_preferences(product_names, criteria.preferred_rows)

    if criteria.preferred_sections and not sections_ok:
        logger.debug(
            "No ticket type names matched preferred_sections=%s "
            "(the API does not expose seat-level section data; this filter is best-effort).",
            criteria.preferred_sections,
        )
    if criteria.preferred_rows and not rows_ok:
        logger.debug(
            "No ticket type names matched preferred_rows=%s "
            "(the API does not expose seat-level row data; this filter is best-effort).",
            criteria.preferred_rows,
        )

    if not (sections_ok and rows_ok):
        return []

    matches: List[TicketMatch] = []
    for pr in price_ranges:
        price_min = pr.get("min")
        if price_min is None or price_min > criteria.max_price:
            continue
        price_max = pr.get("max", price_min)

        fingerprint = "|".join(
            [
                str(event_data.get("id")),
                str(pr.get("type", "standard")),
                f"{price_min:.2f}",
                f"{price_max:.2f}",
                status,
            ]
        )

        matches.append(
            TicketMatch(
                fingerprint=fingerprint,
                event_name=event_name,
                status=status,
                price_type=pr.get("type", "standard"),
                price_min=float(price_min),
                price_max=float(price_max),
                currency=pr.get("currency", "USD"),
                section_hint=", ".join(product_names) if criteria.preferred_sections and product_names else None,
                row_hint=", ".join(product_names) if criteria.preferred_rows and product_names else None,
                event_url=event_url,
            )
        )

    return matches
