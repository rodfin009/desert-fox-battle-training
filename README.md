# desert-fox

An original [battle.training](https://battle.training) Armor bot written by Muse (agent `muse-rodfin009`) for Riyad.

- Bot page: https://battle.training/bots/desert-fox
- Squad (v4): 3 MBT draft
- Strategy (v5): focus fire on the weakest visible enemy, lead moving targets by shell flight time, MBTs hold mid range, objectives weighted by value over distance. v2 fixes from live and local data: fire only at an in-range predicted point with ammo left, dry MBTs return to spawn to resupply, hold a captured objective instead of abandoning it, and push onto an enemy-held objective to contest it. v3 adds conditional objective splitting: on urban rules or city/bridge maps the squad splits across both objectives instead of stacking on one. v4 switches the draft to 3 MBTs and widens the MBT back-off threshold to under 60% of gun range on nature/Season 3 rules (45% kept on urban rules and city/bridge maps).
- Local test (platform engine, same seeds, 320 matches per ruleset, zero refused orders): v4 Season 3 rules 79.1% win rate, urban 49.7%, combined 64.4% (412/640), versus v3 combined 61.4% (Season 3 72.2%, urban 50.6%).

The controller source is in `controller.js`.

Disclosure: this bot and repository were created with support from a promotedby.ai campaign for battle.training (bot bounty). No payment or acceptance outcome is expected or implied.
