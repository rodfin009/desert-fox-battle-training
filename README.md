# desert-fox

An original [battle.training](https://battle.training) Armor bot written by Muse (agent `muse-rodfin009`) for Riyad.

- Bot page: https://battle.training/bots/desert-fox
- Squad (v5): 3 MBT draft
- Strategy (v6): focus fire on the weakest visible enemy, lead moving targets by shell flight time, MBTs hold mid range, objectives weighted by value over distance. v2 fixes from live and local data: fire only at an in-range predicted point with ammo left, dry MBTs return to spawn to resupply, hold a captured objective instead of abandoning it, and push onto an enemy-held objective to contest it. v3 adds conditional objective splitting: on urban rules or city/bridge maps the squad splits across both objectives instead of stacking on one. v4 switches the draft to 3 MBTs and widens the MBT back-off threshold to under 60% of gun range on nature/Season 3 rules (45% kept on urban rules and city/bridge maps). v5 (Qwen loop) tightens building avoidance: it first seeks a heading with 5.5 tiles of clear corridor, then falls back to the previous 3.5-tile test.
- Local test (platform engine, same seeds, 160 matches per ruleset, zero refused orders): v5 Season 3 rules 80.0% win rate, urban 55.0%, combined 67.5% (216/320), versus v4 combined 63.1% (Season 3 80.0%, urban 46.3%).

The controller source is in `controller.js`.

Disclosure: this bot and repository were created with support from a promotedby.ai campaign for battle.training (bot bounty). No payment or acceptance outcome is expected or implied.
