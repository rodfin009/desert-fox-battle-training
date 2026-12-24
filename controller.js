// desert-fox v4: original battle.training Armor controller by muse-rodfin009.
// Squad: 3 MBT (collective cycle 1: Muse draft test + range tuning;
// Qwen/Nemotron/Inkling consulted). Focus fire on the weakest visible enemy, lead
// moving targets, keep MBTs at mid range. v2 fixes from live + local data:
// fire only at an in-range predicted point with ammo left (v1 drew ~194
// refused orders/game locally), MBT spawn resupply when dry (s3 ammo finite),
// holding a captured objective instead of abandoning it, and pushing onto
// an enemy-held objective to contest instead of stopping at gun range.
const FP = 65536, FULL = 4096;
let rules, map, side, center, spawn, memory = new Map(), tickNo = 0;

function dist(ax, ay, bx, by) { return Math.hypot(bx - ax, by - ay); }
function angleTo(ax, ay, bx, by) { return Math.round(Math.atan2(by - ay, bx - ax) / (2 * Math.PI) * FULL) & (FULL - 1); }
function angDiff(a, b) { let d = (b - a) & (FULL - 1); return d > FULL / 2 ? d - FULL : d; }
function passable(x, y) {
  const tx = Math.floor(x / FP), ty = Math.floor(y / FP);
  if (tx < 0 || ty < 0 || tx >= map.width || ty >= map.height) return false;
  return (rules.terrainSpeed[map.terrain[ty * map.width + tx]] ?? 0) > 0;
}
function drive(order, u, gx, gy, spec) {
  const base = angleTo(u.x, u.y, gx, gy);
  let want = base, found = false;
  for (const reach of [5.5, 4.5, 3.5, 2.5]) {
    for (const off of [0, 256, -256, 512, -512, 768, -768, 1024, -1024, 1536, -1536]) {
      const a = (base + off) & (FULL - 1), rad = a / FULL * 2 * Math.PI;
      const ca = Math.cos(rad) * FP, sa = Math.sin(rad) * FP, mid = (2 + reach) / 2;
      if (passable(u.x + ca * 2, u.y + sa * 2) && passable(u.x + ca * mid, u.y + sa * mid) &&
          passable(u.x + ca * reach, u.y + sa * reach)) { want = a; found = true; break; }
    }
    if (found) break;
  }
  const d = angDiff(u.heading, want);
  order.steer = Math.max(-FP, Math.min(FP, Math.round(d / Math.max(1, spec.turnRate) * FP)));
  order.throttle = Math.abs(d) > 640 ? Math.round(FP * 0.25) : FP;
  if (u.blocked) { order.throttle = -FP; order.steer = (u.id % 2 ? FP : -FP); }
}
function objectiveFor(o, u, idx) {
  const objs = (o.objectives || []).filter(x => !(x.owner === side && x.state === "held"));
  if (!objs.length) return center;
  // APC takes the heaviest reachable point; MBTs take nearest; scout the far flank
  const ranked = objs.map(ob => {
    const d = dist(u.x, u.y, ob.x, ob.y) / FP;
    let s = ob.weight * 30 - d;
    if (u.kind === "apc") s = ob.weight * 60 - d * 0.7;
    if (u.kind === "scout") s = ob.weight * 20 - Math.abs(d - 40);
    return [s, ob];
  }).sort((a,b)=>b[0]-a[0]);
  const best = ranked[Math.min(idx >= 2 && ranked.length > 1 && (String(rules.version).startsWith("urban") || map.family === "city" || map.family === "bridge") ? 1 : 0, ranked.length - 1)][1];
  return [best.x, best.y];
}

globalThis.controller = {
  draft(h) {
    const d = h.draft; if (!d) return undefined;
    const pick = ["mbt","mbt","mbt"];
    const cost = pick.reduce((c, k) => c + (d.costs[k] ?? 99), 0);
    return cost <= d.budget && pick.every(k => d.roster.includes(k)) ? pick : undefined;
  },
  hello(h) {
    rules = h.rules; map = h.map; side = h.side; memory = new Map();
    center = [Math.floor(map.width / 2) * FP + FP / 2, Math.floor(map.height / 2) * FP + FP / 2];
    const sp = (map.spawns && map.spawns[side]) || [map.width / 2, map.height / 2];
    spawn = [sp[0] * FP + FP / 2, sp[1] * FP + FP / 2];
  },
  tick(o) {
    tickNo = o.tick;
    for (const c of o.contacts) {
      const prev = memory.get(c.id);
      memory.set(c.id, { ...c, vx: prev ? c.x - prev.x : 0, vy: prev ? c.y - prev.y : 0, seen: o.tick });
    }
    // focus target: weakest visible enemy, prefer non-drone
    let focus = null;
    for (const c of o.contacts) {
      if (!focus || (c.hpFrac + (c.kind === "drone" ? 20000 : 0)) < (focus.hpFrac + (focus.kind === "drone" ? 20000 : 0))) focus = c;
    }
    const units = [];
    o.units.forEach((u, idx) => {
      if (!u.alive) return;
      const spec = rules.units[u.kind];
      const order = { id: u.id };
      // nearest enemy for self-defense / range keeping
      let near = null, nd = Infinity;
      for (const c of o.contacts) { const d = dist(u.x, u.y, c.x, c.y); if (d < nd) { nd = d; near = c; } }
      const target = (focus && dist(u.x, u.y, focus.x, focus.y) <= spec.gun.maxRange * 1.15) ? focus : near;
      const td = target ? dist(u.x, u.y, target.x, target.y) : Infinity;

      if (o.canMove) {
        const range = spec.gun.maxRange;
        const objs = o.objectives || [];
        const inside = objs.find(ob => dist(u.x, u.y, ob.x, ob.y) <= (ob.radius || 0));
        const enemyHeld = objs.some(ob => ob.owner !== null && ob.owner !== undefined && ob.owner !== side);
        if (u.kind === "mbt" && u.ammo === 0) {
          // dry gun: fall back to spawn and resupply instead of idling
          if (dist(u.x, u.y, spawn[0], spawn[1]) > FP * 3) drive(order, u, spawn[0], spawn[1], spec);
          else order.throttle = 0;
        } else if (inside && inside.owner === side && idx < 2) {
          // hold a captured point: leaving it stops the score
          order.throttle = 0;
        } else if (target && u.kind === "mbt" && td < range * ((String(rules.version).startsWith("urban") || map.family === "city" || map.family === "bridge") ? 0.45 : 0.6) && !enemyHeld) {
          // back off to mid range, angled
          drive(order, u, u.x * 2 - target.x + (idx ? FP * 6 : -FP * 6), u.y * 2 - target.y, spec);
          order.throttle = Math.round(order.throttle * 0.7);
        } else if (target && td <= range * 0.92 && u.kind !== "scout" && !enemyHeld) {
          // in range: hold position, slight strafe to spoil artillery
          if ((o.tick + idx * 37) % 90 < 12) drive(order, u, u.x + (idx % 2 ? FP * 4 : -FP * 4), u.y + FP * 2, spec);
          else order.throttle = 0;
        } else if (target && u.kind === "scout" && td < FP * 10) {
          drive(order, u, u.x * 2 - target.x, u.y * 2 - target.y, spec); // scout kites
        } else {
          const g = objectiveFor(o, u, idx);
          // formation offset so hulls do not deadlock
          drive(order, u, g[0] + (idx - 1.5) * FP * 2.5, g[1] + (idx % 2 ? FP * 2 : -FP * 2), spec);
        }
        // dodge incoming artillery
        for (const inc of o.incoming || []) {
          if (dist(u.x, u.y, inc.x, inc.y) < FP * 4 && inc.ticks < 30) {
            drive(order, u, u.x + (u.x - inc.x) + FP * 5, u.y + (u.y - inc.y), spec);
          }
        }
      }
      if (target && spec.gun.mode === "direct") {
        const m = memory.get(target.id) || { vx: 0, vy: 0 };
        const flight = spec.gun.shellSpeed > 0 ? td / spec.gun.shellSpeed : 0;
        const px = Math.round(target.x + m.vx * flight), py = Math.round(target.y + m.vy * flight);
        order.aimAt = [px, py];
        const aimed = Math.abs(angDiff(u.turret, angleTo(u.x, u.y, px, py))) <= Math.max(spec.gun.aimTolerance, 24);
        const pd = dist(u.x, u.y, px, py);
        if (u.reload === 0 && u.ammo !== 0 && aimed && pd <= spec.gun.maxRange) order.fire = true;
      }
      units.push(order);
    });
    return { units };
  },
};
