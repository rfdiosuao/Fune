<div align="center">

<a href="README.md">简体中文</a> · <strong>English</strong>

<a href="https://fune.heang.top">
  <img src="public/fune-icon-512.png" alt="Fune logo" width="132" />
</a>

# Fune

**A login-free Minecraft Java server board with live status probes.**

Share an address, verify that the world is online, and start playing together.

[Website](https://fune.heang.top) · [Issues](https://github.com/rfdiosuao/Fune/issues) · [Contributing](CONTRIBUTING.md)

<a href="https://fune.heang.top">
  <img src="public/hero-fune-share.jpg" alt="Fune Minecraft server list and online probe" width="100%" />
</a>

</div>

## Why Fune?

Fune focuses on one job: making a real, reachable Minecraft server easy to discover. Owners publish the address, version, login mode, modpack information, and a short description. Players can see current population, latency, compatibility, and connection details without creating an account. Servers that remain offline for 48 hours are automatically removed.

## Features

- Login-free server submissions protected by a management password
- Minecraft Java Status Ping validation before publication
- Live player count, latency, protocol, SRV resolution, and 24-hour availability
- Native server icons and share pages with Open Graph metadata
- Conservative server-software and ViaVersion compatibility detection
- Optional AI-assisted descriptions and covers with safe local fallbacks
- Rate limits, public-address validation, DNS/SRV checks, and image re-encoding

The probe reads only information intentionally exposed by Minecraft servers. It does not log in as a player or bypass whitelists or authentication.

## Quick Start

Requirements: Node.js 22.13+, Python 3.11+, and npm.

```bash
git clone https://github.com/rfdiosuao/Fune.git
cd Fune
npm ci
npm run dev
```

Run the probe API:

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r server/requirements.txt

export FUNE_DB_PATH="$PWD/.data/fune.db"
export FUNE_COVER_DIR="$PWD/.data/covers"
export FUNE_PUBLIC_ORIGIN="http://127.0.0.1:3000"
python server/fune_api.py
```

The API listens on `127.0.0.1:18794` by default.

## Tests and Build

```bash
npm test
npm run export:static
python -m unittest discover -s server/tests
```

Keep API keys and deployment secrets in untracked environment files. Review [`SECURITY.md`](SECURITY.md) before exposing the service publicly.

## License

[MIT](LICENSE)
