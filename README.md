# Scholē · A little room for attention

[![Tests](https://github.com/omaratta212/schole/actions/workflows/test.yml/badge.svg)](https://github.com/omaratta212/schole/actions/workflows/test.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-green.svg)](LICENSE)

**[Open Scholē — live app](https://schole-focus.lacybluff128.chatgpt.site/)**

Scholē (σχολή) is Ancient Greek for leisure or unhurried time, including time set aside for learning and reflection. This is a focus timer built around a practical rhythm for an AI-assisted workflow: review the agents, protect a reading block while they work, then rest.

![Scholē reading mode: warm amber backdrop, circular countdown and turning book pages](docs/screenshots/reading.jpg)

## Three environments, one rhythm

| Agent review | Rest |
| --- | --- |
| ![Midnight blue agent-review mode](docs/screenshots/agents.jpg) | ![Jade break mode](docs/screenshots/rest.jpg) |
| Decide and delegate. | Step away and let your mind rest. |

The entire background changes with the current phase. Subtle moving illustrations run while the timer is active and freeze when paused. They respect reduced-motion preferences and can be switched off.

- **Gentle**: 10 minutes agents · 25 minutes reading · 5 minutes rest
- **Deep**: 10 minutes agents · 50 minutes reading · 5 minutes rest
- Custom durations, circular countdown, manual or optional automatic transitions
- Light and dark atmospheres, fullscreen on supported browsers, optional completion tone
- Daily completed reading minutes and full rounds
- Deadline-based timer that recovers after a refresh; if a background tab wakes late, the next phase waits rather than counting unattended rounds

## Run locally

There are no runtime dependencies, accounts, or API keys. Serve the static files with any web server.

```bash
git clone https://github.com/omaratta212/schole.git
cd schole
python3 -m http.server 4173 --bind 127.0.0.1 --directory dist
```

Open [http://127.0.0.1:4173](http://127.0.0.1:4173). To run the tests using Node.js:

```bash
node --test tests/*.test.mjs
```

## Architecture

- `dist/index.html` — semantic markup and original vector illustrations
- `dist/style.css` — responsive phase palettes, progress ring and ambient animations
- `dist/engine.mjs` — deterministic timer state, transitions and daily totals
- `dist/app.mjs` — UI, browser-local persistence and optional sound
- `tests/` — timer and UI contract tests

Scholē uses only local browser storage for preferences, timer state, and session history. No server-side journal, analytics, agent access, or personal data is included. Timer completion sounds and auto-start behavior depend on the browser remaining awake; the countdown itself uses timestamps rather than relying on background intervals. It is a timer, not an AI agent integration.

## License

[MIT](LICENSE).
