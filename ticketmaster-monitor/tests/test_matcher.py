from ticketmaster_monitor.matcher import find_matches
from ticketmaster_monitor.models import CriteriaConfig


def make_criteria(**overrides):
    defaults = dict(max_price=150.0, min_tickets=1, max_tickets=4, preferred_sections=[], preferred_rows=[])
    defaults.update(overrides)
    return CriteriaConfig(**defaults)


def onsale_event(price_ranges=None, products=None, status="onsale"):
    return {
        "id": "EVT123",
        "name": "Test Artist Live",
        "dates": {"status": {"code": status}},
        "priceRanges": price_ranges if price_ranges is not None else [
            {"type": "standard", "currency": "USD", "min": 50.0, "max": 200.0}
        ],
        "products": products or [],
    }


def test_no_match_when_offsale():
    event = onsale_event(status="offsale")
    matches = find_matches(event, make_criteria(), "https://example.com")
    assert matches == []


def test_match_when_price_within_budget():
    event = onsale_event()
    matches = find_matches(event, make_criteria(max_price=150.0), "https://example.com")
    assert len(matches) == 1
    assert matches[0].price_min == 50.0


def test_no_match_when_price_exceeds_budget():
    event = onsale_event(price_ranges=[{"type": "standard", "currency": "USD", "min": 300.0, "max": 400.0}])
    matches = find_matches(event, make_criteria(max_price=150.0), "https://example.com")
    assert matches == []


def test_no_match_when_no_price_ranges():
    event = onsale_event(price_ranges=[])
    matches = find_matches(event, make_criteria(), "https://example.com")
    assert matches == []


def test_section_preference_filters_out_non_matching_products():
    event = onsale_event(products=[{"name": "General Admission"}])
    matches = find_matches(
        event, make_criteria(preferred_sections=["Floor"]), "https://example.com"
    )
    assert matches == []


def test_section_preference_matches_case_insensitive_substring():
    event = onsale_event(products=[{"name": "Floor Standing"}])
    matches = find_matches(
        event, make_criteria(preferred_sections=["floor"]), "https://example.com"
    )
    assert len(matches) == 1
    assert matches[0].section_hint == "Floor Standing"


def test_fingerprint_is_stable_for_same_offer():
    event = onsale_event()
    m1 = find_matches(event, make_criteria(), "https://example.com")[0]
    m2 = find_matches(event, make_criteria(), "https://example.com")[0]
    assert m1.fingerprint == m2.fingerprint


def test_fingerprint_differs_for_different_price_range():
    event_a = onsale_event(price_ranges=[{"type": "standard", "currency": "USD", "min": 50.0, "max": 200.0}])
    event_b = onsale_event(price_ranges=[{"type": "standard", "currency": "USD", "min": 60.0, "max": 200.0}])
    m1 = find_matches(event_a, make_criteria(), "https://example.com")[0]
    m2 = find_matches(event_b, make_criteria(), "https://example.com")[0]
    assert m1.fingerprint != m2.fingerprint
