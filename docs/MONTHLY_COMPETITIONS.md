# Tournaments and multiplayer Special Events

Release 0.53.7 replaces the separate Titan hunts with multiplayer Special Events and changes tournaments to alternating weeks.

## Supabase update

Run the complete [combined competition SQL](../supabase/monthly-competitions.sql) once in Supabase SQL Editor, then update and redeploy `warband`. For the existing one-line function import, **change only the version number at the end** from `0.53.6` to `0.53.7`. Keep Verify JWT off. Do not replace or recopy the whole function.

The combined script updates the tournament schedule, adds shared Special Events and notification receipts, enables random matchmaking, and retires Titan entry points. It is safe to rerun and preserves accounts, ordinary progress, event currency, old competition records and claimed rewards. It requires the previously installed accounts and Championships setup. No scheduler or manual opening switch is required. Server dates use America/Los_Angeles, including daylight saving.

Source files: `tournaments.sql`, `special-events.sql`, `random-matchmaking.sql` and `retire-titans.sql`. Regenerate the combined file with `npm run build:monthly-sql`.

## Tournaments: seven days on, seven days off

The first tournament still starts **February 1, 2027**, with signup opening **January 30**. Battles close February 8; the next tournament starts February 15, with signup February 13. Starts repeat every 14 calendar days. Signup lasts two days and falls in the last two days of the week without battles.

The eleven existing rule sets rotate once per tournament. Register an eligible saved team before the start. Its last registered lineup and stats freeze automatically at the cutoff. Attack with the current active team, which the server checks against the event rule on every entry. The Battle button selects an eligible opponent on the server; players cannot choose their opponent or bypass matching with a supplied ID.

Scoring stays +30 attack win, −10 attack loss and −1 defense loss. Bronze/Silver/Gold/Platinum thresholds, 20 daily attacks, three attacks against the same defense per day, one open match, 150-move battles and 30-minute expiry stay in place. Event cutoff also expires unfinished attacks. Each tournament has fresh points and separate final placement rewards in the existing 1 / 2 / 3 / 4–25 / 26–50 bands. Rewards and history persist after reset.

The API/database field named `month` is retained for compatibility, but now contains the tournament start date. Valid dates are February 1, February 15, March 1, March 15, etc., rather than every first of the month.

## Special Events: shared bosses and damage rankings

The painted event map and its three regions remain. Choosing a region opens a popup with **Battle** and **Rankings**. A collapsed Rewards section sits above damage rankings. All events can be inspected while closed; battles require the authenticated server to report an active event.

The original Pacific calendar windows and currency identities stay in place:

| Event | Monthly dates | Shared boss | Currency |
| --- | --- | --- | --- |
| Crimson Eclipse | 1–8 | Crimson Praetor of the Eclipse | Eclipse Sigils |
| Frostwake Siege | 9–16 | Jarl of the Frostwake | Frostwake Shards |
| Veil of Umbra | 17–24 | Shade Prince of the Veil | Veil Marks |

All players attack the same killable boss. Crimson and Umbra have 5 million shared HP; Frostwake has 6 million. Bosses retain themed names, appearances and distinct Specials. The active attack team is used. Each player gets **20 total attacks per event window**, including expired and abandoned attempts. There is one open event attack per player. Battles last at most 30 board moves and expire after 30 minutes or at the event cutoff. Retreat banks only replay-verified damage already dealt.

The server replays actions, never trusting a submitted damage number. Percentage-based damage uses a 50,000 HP base. HP cannot fall below zero and settled attacks never contribute twice. Defeat closes new entries, while already-open attacks may finish before their deadlines. Final rankings wait for those attempts to settle or expire. Boss survival at the scheduled cutoff still awards placement rewards.

Positive damage earns 1–8 of the event's currency per attack: one per 5,000 damage, minimum one, maximum eight. Earnings are banked on the server until collected from Battle. They survive event closure and remain collectable later. Collection updates the cloud save atomically and cannot pay twice. Existing event balances and Token Exchange offers remain usable. Each collected positive contribution advances existing Special Event quests; historical progress stays intact.

| Place | Gems | Gold | Loot Tickets | Event currency |
| --- | ---: | ---: | ---: | ---: |
| 1 | 1,000 | 10,000 | 25 | 40 |
| 2 | 750 | 7,500 | 20 | 30 |
| 3 | 500 | 5,000 | 15 | 20 |
| 4–50 | 250 | 2,500 | 10 | 10 |

Positive cumulative damage ranks. Ties use earlier final damage contribution, then player ID. Awards persist and are collected once from the region's Rankings popup. Damage never changes weekly Championships or tournament points.

## One-time notifications

On account entry, the game requests unseen tournament and Special Event openings. A tournament can notify during signup or active battles, once for the whole tournament; a new Special Event window notifies once per event/month. Receipts belong to the authenticated account in Supabase, so another device or a fresh login does not repeat an acknowledged notification. Another account has separate receipts.

Notifications wait until other dialogs and battles are out of the way. Players can select Later or go directly to the event. Reopening the tab or keeping it open across a calendar boundary also checks the current openings. No client-only local storage flag decides whether another player has seen an event.

## Titans retired; artwork reused

Championships now has Battle, Rankings and Tournaments. There is no Titans tab or new Titan hunt. The former four boss paintings appear as Ember Colossus, Worldroot Guardian, Glacier Behemoth and Eclipse Sovereign in ordinary campaign encounters 6, 11, 16 and 21 across all difficulties. Existing chapter bosses and campaign rewards stay in place. These are enemies, not new summonable heroes.

Legacy Titan data and combat helpers remain solely for old records/replay compatibility. New server routes do not open Titan hunts, and the SQL upgrade also blocks entry from older deployed clients.

## Checks

`npm test`, `npm run build`, `npm run build:supabase`, the Championships/Tournaments/Special Events browser checks, and their database checks cover calendars, rules, random matching, active teams, ownership, deterministic damage, 20 attacks, event cutoffs, banked currency, one-time rewards, per-account notices and phone layouts. Tests use a local database and mock authenticated transport; they do not deploy or inspect the live Supabase project.
