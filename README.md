# Warband Legends

A standalone match-3 RPG with 265 collectible champions across 16 factions plus The King, a factionless Mythical, a five-champion warband, campaign, dungeons, Arena and special events.

·[Documentation](docs/README.md) · [Game rules](docs/RULES.md)

## Develop locally

Requires **Node.js 22 or newer**. No package dependencies are needed. Player accounts and ranked Championships run on a Supabase Edge Function while the game stays on GitHub Pages; see [setup](docs/SUPABASE_GITHUB_PAGES.md).

```sh
npm start        # open http://localhost:4173
npm test         # combat, roster and save checks
npm run build    # create dist/ for static hosting
npm run check    # tests and production build
```

Serve the game over HTTP; opening `index.html` directly cannot load the roster.

## Where things live

| Folder | Contents |
| --- | --- |
| `src/` | Game logic, interface and styles |
| `assets/` | Bundled artwork and icons |
| `data/` | Champion roster and design data |
| `tests/` | Automated checks |
| `tools/` | Local server, build and asset tools |
| `docs/` | Rules, setup, design notes and historical checkpoints |


See the [documentation index](docs/README.md) for the full feature list, development details. Artwork provenance is recorded in [RIGHTS.md](RIGHTS.md).

Aerie Court adds eighteen bird-people champions with native 1024 × 1536 portraits and the Tailwind Guard faction bonus. See [the faction roster and balance notes](docs/AERIE_COURT.md).

Email/password accounts and cloud saves: [GitHub Pages + Supabase setup](docs/SUPABASE_GITHUB_PAGES.md).

The Championships adds asynchronous PvP with the active attack team, an explicitly selected defense, weekly tiers, milestone quests and prizes. Alternating-week Tournaments and multiplayer Special Events have separate rankings and rewards; see [competition setup](docs/MONTHLY_COMPETITIONS.md). [Play and connect the mode](docs/THE_CHAMPIONSHIPS.md). Player accounts are required.
