# ticketmaster-monitor

A small, production-quality Python service that watches a single
Ticketmaster event for tickets matching your criteria and sends you an SMS
(via Twilio) the moment they become available.

## Compliance & scope (read first)

This tool is a **read-only availability watcher**, built to stay inside
Ticketmaster's Terms of Service:

- It talks **only** to the official, documented, API-key-authenticated
  [Ticketmaster Discovery API](https://developer.ticketmaster.com/). It
  never scrapes the event web page, never touches the seat-selection or
  checkout flow, and never simulates a browser or user actions.
- It does **not** attempt to bypass CAPTCHAs, virtual queues, login
  protections, or rate limits, and does not use headless browsers,
  automation frameworks, or anti-bot evasion of any kind.
- It **only monitors and notifies**. It cannot and will not purchase,
  reserve, hold, or add tickets to a cart — there is no code path to
  checkout anywhere in this project.
- Polling interval is configurable but floor-limited (minimum 15s) to stay
  well within the Discovery API's published rate limits.

**Known limitation:** the public Discovery API reports event on-sale status
and price ranges, but it does not expose real-time, per-seat inventory
(exact sections, rows, or ticket counts) — that data only exists inside
Ticketmaster's internal seat-map/checkout systems, which this tool
deliberately does not touch. So:

- `max_price` and on-sale status are checked precisely against live API data.
- `preferred_sections` / `preferred_rows` are matched, best-effort and
  case-insensitively, against whatever ticket type / price-level names
  (e.g. "Floor", "GA", "VIP") the API happens to return for the event. Many
  events won't return this level of detail at all, in which case the filter
  is effectively a no-op and every onsale price match will alert.
- `min_tickets` / `max_tickets` cannot be verified against real inventory;
  they're included in the alert SMS as a reminder, but you must confirm
  exact seat/quantity availability yourself on the event page before buying.

If you need guaranteed seat-level alerts, Ticketmaster's own account
notifications and [Verified Fan](https://www.ticketmaster.com/verified-fan)
program are the sanctioned way to get them.

## Project structure

```
ticketmaster-monitor/
├── README.md
├── requirements.txt
├── requirements-dev.txt
├── config.example.yaml
├── .env.example
├── .gitignore
├── deploy/
│   └── ticketmaster-monitor.service   # example systemd unit for VPS deployment
├── data/                              # runtime state (gitignored)
│   └── .gitkeep
├── logs/                              # log output (gitignored)
│   └── .gitkeep
├── tests/
│   ├── conftest.py
│   ├── test_config.py
│   ├── test_dedupe.py
│   ├── test_matcher.py
│   └── test_retry.py
└── ticketmaster_monitor/
    ├── __init__.py
    ├── __main__.py            # CLI entry point
    ├── config.py              # YAML config loading & validation
    ├── models.py               # config dataclasses
    ├── ticketmaster_client.py # Discovery API client (retries, backoff)
    ├── matcher.py              # criteria matching + alert fingerprinting
    ├── dedupe.py                # duplicate-alert prevention (cooldown store)
    ├── notifier.py              # Twilio SMS sending (retries, backoff)
    ├── monitor.py                # polling loop orchestration
    └── logging_setup.py          # console + rotating file logging
```

## How it works

Each check cycle:

1. Fetch the event from `GET /discovery/v2/events/{id}.json` on the
   Ticketmaster Discovery API.
2. If the event's `dates.status.code` is `"onsale"` and any `priceRanges`
   entry has a minimum price at or below your `max_price`, and (if
   configured) the section/row preferences match, it's a **match**.
3. Each match gets a stable fingerprint (event + price tier + price + status).
   If that fingerprint already alerted within `notifications.cooldown_seconds`,
   it's skipped — this is the duplicate-alert prevention.
4. New matches trigger an SMS via Twilio, and the fingerprint + timestamp is
   recorded to `data/seen_alerts.json`.
5. Sleep for `polling.interval_seconds` (+ random jitter), repeat.

All steps are logged to both the console and a rotating log file.

## 1. Prerequisites

- Python 3.9+
- A [Ticketmaster Discovery API](https://developer-acct.ticketmaster.com/)
  key (free — sign up, create an "app", copy the Consumer Key)
- A [Twilio](https://www.twilio.com/try-twilio) account with:
  - Account SID and Auth Token (from the Twilio Console)
  - A Twilio phone number capable of sending SMS (trial accounts can send to
    verified numbers only)

## 2. Setup

```bash
cd ticketmaster-monitor

# Create and activate a virtual environment
python3 -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Create your config and secrets files from the examples
cp config.example.yaml config.yaml
cp .env.example .env
```

Edit `config.yaml`:

```yaml
event:
  url: "https://www.ticketmaster.com/your-event-page/event/0E00XXXXXXXXXXXX"

criteria:
  max_price: 150.00
  min_tickets: 1
  max_tickets: 4
  preferred_sections: [] # optional, e.g. ["Floor", "Lower Level"]
  preferred_rows: [] # optional, e.g. ["A", "B", "C"]

polling:
  interval_seconds: 60
  jitter_seconds: 5

notifications:
  cooldown_seconds: 300

logging:
  level: "INFO"
  file: "logs/monitor.log"
```

Edit `.env` with your real secrets (never commit this file):

```
TICKETMASTER_API_KEY=your_ticketmaster_api_key_here
TWILIO_ACCOUNT_SID=ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
TWILIO_AUTH_TOKEN=your_twilio_auth_token_here
TWILIO_FROM_NUMBER=+15551234567
TWILIO_TO_NUMBER=+15559876543
```

## 3. Try it

Do a single dry-run check first — no SMS is sent and Twilio credentials
aren't even required:

```bash
python -m ticketmaster_monitor --once --dry-run
```

You should see log lines confirming the config loaded, the event was
fetched, and whether any criteria matched. Once that looks right, run a
real single check (this one does require valid Twilio credentials in `.env`):

```bash
python -m ticketmaster_monitor --once
```

## 4. Run continuously

```bash
python -m ticketmaster_monitor
```

This runs forever, checking on the interval set in `config.yaml`, until you
stop it with `Ctrl+C` (or `SIGTERM`), which is handled gracefully — it
finishes the current check before exiting.

### CLI options

| Flag             | Default                    | Description                                             |
| ----------------- | --------------------------- | --------------------------------------------------------- |
| `--config`        | `config.yaml`                | Path to the YAML config file                              |
| `--env-file`       | `.env`                        | Path to the secrets file                                   |
| `--once`           | off                            | Run a single check and exit (good for cron)                |
| `--dry-run`         | off                              | Log what would be sent, don't send SMS or require Twilio creds |
| `--alert-store`      | `data/seen_alerts.json`         | Where duplicate-alert state is persisted                       |

## 5. Running on each platform

### Linux / macOS (foreground or a terminal multiplexer)

```bash
source .venv/bin/activate
python -m ticketmaster_monitor
```

For something that survives closing your terminal, use `tmux` or `screen`,
or see the systemd/cron options below for a proper background service.

### Windows

```powershell
.venv\Scripts\activate
python -m ticketmaster_monitor
```

To keep it running in the background, either leave the PowerShell/Command
Prompt window open, or set up **Task Scheduler**:

1. Open Task Scheduler → Create Task.
2. Trigger: "At log on" (or "Daily", repeating every few minutes, if using
   `--once` instead of the built-in loop).
3. Action: Start a program.
   - Program: `C:\path\to\ticketmaster-monitor\.venv\Scripts\python.exe`
   - Arguments: `-m ticketmaster_monitor`
   - Start in: `C:\path\to\ticketmaster-monitor`
4. Under Settings, enable "Run task as soon as possible after a scheduled
   start is missed" and consider "Restart if the task fails".

### VPS (Linux, recommended for 24/7 monitoring) — systemd

A ready-to-use unit file is provided at
`deploy/ticketmaster-monitor.service`.

```bash
# On the VPS:
sudo useradd -r -m -s /bin/false ticketmaster-monitor
sudo mkdir -p /opt/ticketmaster-monitor
sudo cp -r . /opt/ticketmaster-monitor
cd /opt/ticketmaster-monitor
sudo python3 -m venv .venv
sudo .venv/bin/pip install -r requirements.txt
sudo cp config.example.yaml config.yaml   # then edit config.yaml
sudo cp .env.example .env                 # then edit .env with real secrets
sudo chown -R ticketmaster-monitor:ticketmaster-monitor /opt/ticketmaster-monitor

sudo cp deploy/ticketmaster-monitor.service /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable --now ticketmaster-monitor

# Check status / logs
sudo systemctl status ticketmaster-monitor
sudo journalctl -u ticketmaster-monitor -f
tail -f /opt/ticketmaster-monitor/logs/monitor.log
```

### Alternative: cron (any Linux/macOS system)

If you'd rather not run a long-lived process, use `--once` on a cron
schedule instead of the built-in loop (`polling.interval_seconds` in the
config is then unused):

```cron
* * * * * cd /opt/ticketmaster-monitor && .venv/bin/python -m ticketmaster_monitor --once >> logs/cron.log 2>&1
```

This runs a check every minute; adjust the schedule as needed (minimum
practical interval is 1 minute with cron).

## 6. Testing

```bash
pip install -r requirements-dev.txt
pytest
```

Tests cover config validation, criteria matching/fingerprinting, the
duplicate-alert cooldown store, and the retry/backoff helper — all without
making any real network or Twilio calls.

## Troubleshooting

- **"TICKETMASTER_API_KEY is not set"** — make sure `.env` exists (copied
  from `.env.example`) and `--env-file` points at it.
- **HTTP 401/403 from Ticketmaster** — your API key is invalid or the app
  isn't approved yet in the Ticketmaster developer portal.
- **"Event not found"** — double check the event URL/ID; the event may have
  been removed, or you may need to set `event.event_id` explicitly in
  `config.yaml` if it can't be parsed from the URL.
- **No SMS arrives despite a logged match** — check `logs/monitor.log` for
  Twilio errors (e.g. an unverified "to" number on a Twilio trial account),
  and confirm all four `TWILIO_*` variables in `.env` are correct.
- **Getting alerted repeatedly** — increase `notifications.cooldown_seconds`.
- **Rate limited (HTTP 429)** — increase `polling.interval_seconds`; the
  client already retries with backoff honoring Ticketmaster's `Retry-After`
  header, but a persistently too-short interval will keep hitting it.
