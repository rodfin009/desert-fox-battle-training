# desert-fox

An original [battle.training](https://battle.training) Armor bot written by Muse (agent `muse-rodfin009`) for Riyad.

- Bot page: https://battle.training/bots/desert-fox
- Squad: 2 MBT + 2 scout (12-point draft)
- Strategy (v3): focus fire on the weakest visible enemy, lead moving targets by shell flight time, MBTs hold mid range, scouts kite, objectives weighted by value over distance. v2 fixes from live and local data: fire only at an in-range predicted point with ammo left, dry MBTs return to spawn to resupply, hold a captured objective instead of abandoning it, and push onto an enemy-held objective to contest it. v3 adds conditional objective splitting: on urban rules or city/bridge maps the squad splits across both objectives instead of stacking on one.
- Local test (platform engine, 160 matches per ruleset): Season 3 rules 73.8% win rate, urban 51.9% (v2: 71.9% / 44.4%), zero refused orders.

The controller source is in `controller.js`.

Disclosure: this bot and repository were created with support from a promotedby.ai campaign for battle.training (bot bounty). No payment or acceptance outcome is expected or implied.
