// The rules of the small Live or Die scene, with no drawing in it: LiveOrDie.jsx draws whatever is in here.
// They follow the game's manual: two corpses on one rope, fire that shoots by itself, wolves, ghosts that
// pass through rocks, a dragon, and drops. Numbers are tuned for a round of a minute or two.
// x runs left to right, z towards the viewer. One unit is about two thirds of a player.
const MAX_HP = 50;
const HELPER_AFTER = 4; // seconds without input before a player walks on their own
const DRAGON_LEN = 8.6;

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const rand = (a, b) => a + Math.random() * (b - a);
const pick = (list) => list[Math.floor(Math.random() * list.length)];

const LEVEL_UPS = [
  ['Rapid Fire', (g) => (g.fireEvery *= 0.82)],
  ['Evasion', (g) => (g.speed *= 1.1)],
  ['Uninhibited: longer rope', (g) => (g.rope += 0.6)],
  ['Scorch', (g) => (g.fireDamage += 1)],
  ['Regeneration', (g) => g.players.forEach((p) => (p.hp = Math.min(MAX_HP, p.hp + MAX_HP / 2)))],
];

/** What a mystery drop can do to whoever picks it up, for a few seconds. */
const MYSTERIES = [
  ['Full health', (p) => (p.hp = MAX_HP)],
  ['Half health', (p) => (p.hp = Math.max(1, p.hp / 2))],
  ['Swift feet', (p) => (p.pace = 1.6)],
  ['Heavy feet', (p) => (p.pace = 0.55)],
  ['Goliath', (p) => ((p.grow = 1.7), (p.pace = 0.7))],
  ['Mouse', (p) => ((p.grow = 0.55), (p.pace = 1.5))],
  ['Drunk: steering is scrambled', (p) => (p.drunk = pick([1, 2, 3]))],
];

export const ROCKS = [
  { x: -2.9, z: -1.5, r: 0.62 },
  { x: 3.4, z: 0.5, r: 0.7 },
  { x: -0.4, z: 2.3, r: 0.45 },
];

export function createGame() {
  const g = { mode: 'demo', w: 6.3, d: 2.9 };

  const player = (id, x) => ({
    id, x, z: 0.4, face: id ? 1 : -1, hp: MAX_HP, moving: 0, step: 0, hurt: 0, cast: 0,
    keys: { x: 0, z: 0 }, goal: null, idle: 0, pace: 1, grow: 1, size: 1, drunk: 0, spell: 0,
  });

  function reset(mode) {
    Object.assign(g, {
      mode, t: 0, score: 0, level: 1, exp: 0, need: 4,
      rope: 3.6, speed: 2.5, fireEvery: 0.85, fireDamage: 1, fireIn: 0.6,
      sword: null, burner: null, weapons: 1,
      players: [player(0, -0.9), player(1, 0.9)],
      enemies: [], shots: [], drops: [], puffs: [], dragon: null,
      nextWave: 0.4, nextElite: mode === 'demo' ? 9 : 14, nextDragon: mode === 'demo' ? 20 : 45,
      toast: null,
    });
  }
  reset('demo');

  const say = (text) => (g.toast = { text, until: g.t + 2.6 });
  const near = (x, z, list) => list.reduce((best, e) => {
    const d = Math.hypot(e.x - x, (e.z - z) * 1.2);
    return d < (best?.d ?? Infinity) ? { e, d } : best;
  }, null);

  function spawn(elite) {
    const side = Math.random();
    const at = side < 0.42 ? [-g.w - 1, rand(-g.d, g.d)] : side < 0.84 ? [g.w + 1, rand(-g.d, g.d)] : [rand(-g.w, g.w), -g.d - 1.4];
    const kind = !elite && Math.random() < 0.2 ? 'ghost' : 'wolf';
    const hp = elite ? 7 : kind === 'ghost' ? 1 : 2;
    g.enemies.push({ kind, elite, x: at[0], z: at[1], hp, face: 1, prey: pick([0, 1]), bite: 0, wait: 0, hurt: 0, seed: rand(0, 9), size: elite ? 1.6 : 1 });
  }

  function hurtPlayer(p, damage) {
    if (p.hurt > 0 || g.mode === 'over') return;
    p.hurt = 0.45;
    p.hp -= g.mode === 'demo' ? damage * 0.4 : damage;
    if (p.hp > 0) return;
    p.hp = 0;
    g.fallen = p.id;
    if (g.mode === 'demo') reset('demo');
    else g.mode = 'over';
  }

  function hurtEnemy(e, damage) {
    e.hp -= damage;
    e.hurt = 0.14;
    if (e.hp > 0) return;
    g.enemies.splice(g.enemies.indexOf(e), 1);
    g.puffs.push({ x: e.x, z: e.z, t: 0, size: e.size });
    g.score += e.elite ? 50 : e.kind === 'ghost' ? 20 : 10;
    if (e.elite) g.drops.push({ kind: 'orb', x: e.x, z: e.z, t: 0 });
    else if (Math.random() < 0.12) g.drops.push({ kind: pick(['talisman', 'peach']), x: e.x, z: e.z, t: 0 });
    else g.drops.push({ kind: 'soul', x: e.x, z: e.z, t: rand(0, 1) });
  }

  function hurtDragon(damage) {
    const d = g.dragon;
    d.hp -= damage;
    d.hurt = 0.14;
    if (d.hp > 0) return;
    for (let i = 0; i < 6; i++) {
      const x = d.x - d.dir * i * 1.4;
      g.puffs.push({ x, z: d.z, t: -i * 0.07, size: 1.8 });
      if (Math.abs(x) < g.w) g.drops.push({ kind: i === 2 ? 'orb' : 'soul', x, z: clamp(d.z + rand(-0.6, 0.6), -g.d, g.d), t: 0 });
    }
    g.dragon = null;
    g.nextDragon = g.t + 45;
    g.score += 500;
    say('The dragon falls');
  }

  function take(p, drop) {
    if (drop.kind === 'soul') {
      g.exp++;
      if (g.exp < g.need) return;
      g.exp = 0;
      g.need = Math.round(g.need * 1.5);
      const [name, apply] = LEVEL_UPS[(g.level - 1) % LEVEL_UPS.length];
      g.level++;
      apply(g);
      say(`Level ${g.level} · ${name}`);
    } else if (drop.kind === 'orb') {
      g.weapons++;
      if (!g.sword) {
        g.sword = { wait: 0, swing: 0, angle: 0, hit: new Set() };
        say('New weapon · Peach Wood Sword');
      } else if (!g.burner) {
        g.burner = { wait: 0, on: 0, x: 0, z: 0, ring: 9 };
        say('New weapon · Incense Burner');
      } else {
        g.fireDamage++;
        say('Fireball power up');
      }
    } else {
      calmDown(p);
      const [name, apply] = pick(MYSTERIES);
      apply(p);
      p.spell = 6;
      say(`Mystery · ${name}`);
    }
  }
  const calmDown = (p) => Object.assign(p, { pace: 1, grow: 1, drunk: 0, spell: 0 });

  /** Where a player walks when nobody is steering: line up with a target, grab drops, keep clear of teeth. */
  function helper(p) {
    let vx = 0;
    let vz = 0;
    const mate = g.players[1 - p.id];
    for (const e of g.enemies) {
      const dx = p.x - e.x;
      const dz = p.z - e.z;
      const d = Math.hypot(dx, dz) || 0.1;
      if (d < 1.9) {
        vx += (dx / d) * (1.9 - d) * 2.2;
        vz += (dz / d) * (1.9 - d) * 1.2;
      }
    }
    if (g.dragon && Math.abs(g.dragon.z - p.z) < 1.1) vz += (p.z >= g.dragon.z ? 1 : -1) * (Math.abs(p.z) > g.d - 0.4 ? -2 : 1.6);
    // Each takes the nearest target on their own side first, so they end up back to back.
    const foes = g.enemies.filter((e) => Math.abs(e.x) < g.w + 0.6);
    const mine = near(p.x + (p.x < mate.x ? -1.5 : 1.5), p.z, foes);
    if (mine) {
      const e = mine.e;
      const side = p.x < e.x ? -1 : 1;
      vz += clamp((e.z - p.z) * 1.6, -1, 1);
      vx += clamp(e.x + side * 2.6 - p.x, -1, 1) * 0.7;
      p.face = -side;
    } else if (g.dragon) p.face = g.dragon.x > p.x ? 1 : -1;
    const loot = near(p.x, p.z, g.drops);
    if (loot && loot.d < 4) {
      vx += ((loot.e.x - p.x) / (loot.d || 1)) * 1.3;
      vz += ((loot.e.z - p.z) / (loot.d || 1)) * 1.3;
    }
    vx += -p.x * 0.12 + (Math.abs(p.x - mate.x) < 1 ? (p.x < mate.x ? -0.5 : 0.5) : 0);
    vz += -p.z * 0.1;
    const l = Math.hypot(vx, vz);
    return l < 0.35 ? [0, 0] : [vx / Math.max(1, l), vz / Math.max(1, l)];
  }

  function movePlayer(p, dt) {
    let vx = p.keys.x;
    let vz = p.keys.z;
    if (vx || vz) {
      const l = Math.hypot(vx, vz);
      vx /= l;
      vz /= l;
    } else if (p.goal) {
      vx = p.goal.x - p.x;
      vz = p.goal.z - p.z;
      const l = Math.hypot(vx, vz);
      vx /= Math.max(l, 0.35);
      vz /= Math.max(l, 0.35);
    }
    const steered = g.mode === 'play' && (vx || vz || p.goal);
    p.idle = steered ? 0 : p.idle + dt;
    p.auto = g.mode === 'demo' || p.idle > HELPER_AFTER;
    if (p.auto) [vx, vz] = helper(p);
    else {
      if (p.drunk === 1) [vx, vz] = [-vx, -vz];
      if (p.drunk === 2) [vx, vz] = [vz, vx];
      if (p.drunk === 3) [vx, vz] = [-vz, -vx];
      if (Math.abs(vx) > 0.2) p.face = Math.sign(vx);
    }
    p.moving = Math.hypot(vx, vz);
    p.x += vx * g.speed * p.pace * dt;
    p.z += vz * g.speed * p.pace * dt;
    p.step = p.moving > 0.1 ? p.step + dt * (1.7 + 0.5 * p.pace) : 0;
    p.size += (p.grow - p.size) * Math.min(1, dt * 7);
    p.hurt = Math.max(0, p.hurt - dt);
    p.cast = Math.max(0, p.cast - dt);
    if (p.spell > 0 && (p.spell -= dt) <= 0) calmDown(p);
  }

  function clearRocks(o, r) {
    for (const k of g.rocks()) {
      const dx = o.x - k.x;
      const dz = o.z - k.z;
      const d = Math.hypot(dx, dz) || 0.01;
      if (d < k.r + r) {
        // Slide around, not just out, so nobody gets stuck behind a rock.
        const push = k.r + r - d;
        o.x += (dx / d) * push - (dz / d) * push * 0.6;
        o.z += (dz / d) * push + (dx / d) * push * 0.6;
      }
    }
  }
  /** Rocks that are inside the field (a phone shows a narrower one). */
  g.rocks = () => ROCKS.filter((k) => Math.abs(k.x) < g.w);

  function step(dt) {
    g.t += dt;
    const [a, b] = g.players;
    for (const p of g.players) {
      movePlayer(p, dt);
      if (g.mode === 'over') return;
    }
    // The rope does not stretch: whoever pulls drags their friend along.
    for (let i = 0; i < 3; i++) {
      const dx = b.x - a.x;
      const dz = b.z - a.z;
      const d = Math.hypot(dx, dz) || 0.01;
      const far = Math.max(0, d - g.rope) / 2;
      const close = Math.max(0, 0.7 - d) / 2;
      const k = (far - close) / d;
      a.x += dx * k;
      a.z += dz * k;
      b.x -= dx * k;
      b.z -= dz * k;
      for (const p of g.players) {
        clearRocks(p, 0.3);
        p.x = clamp(p.x, -g.w, g.w);
        p.z = clamp(p.z, -g.d, g.d);
      }
    }
    g.taut = Math.hypot(b.x - a.x, b.z - a.z) / g.rope;
    const mid = { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 };

    // Arrivals. They come faster as time passes.
    if (g.t > g.nextWave) {
      const full = Math.min(16, (g.w > 4 ? 7 : 5) + g.t / 15);
      if (g.enemies.length < full) spawn(false);
      g.nextWave = g.t + Math.max(0.45, 1.3 - g.t * 0.008);
    }
    if (g.t > g.nextElite) {
      spawn(true);
      g.nextElite = g.t + 18;
    }
    if (!g.dragon && g.t > g.nextDragon) {
      const dir = pick([-1, 1]);
      g.dragon = { hp: 26, full: 26, dir, x: -dir * (g.w + 2), z: clamp(mid.z, -g.d + 0.6, g.d - 0.4), t: 0, spit: 1.2, hurt: 0, passes: 0 };
      say('A dragon!');
    }

    // Fire shoots by itself, straight ahead of each player.
    if ((g.fireIn -= dt) <= 0) {
      g.fireIn = g.fireEvery;
      for (const p of g.players) {
        p.cast = 0.18;
        g.shots.push({ x: p.x + p.face * 0.6, z: p.z, y: 0.86 * p.size, dir: p.face, speed: 7.5, left: 8, t: 0 });
      }
    }
    for (const s of [...g.shots]) {
      s.t += dt;
      s.x += s.dir * s.speed * dt;
      s.left -= s.speed * dt;
      let gone = s.left <= 0;
      if (s.foe) {
        for (const p of g.players)
          if (Math.abs(p.x - s.x) < 0.5 && Math.abs(p.z - s.z) < 0.5) {
            hurtPlayer(p, 7);
            gone = true;
          }
        if (g.mode === 'over' || g.t < dt * 1.5) return;
      } else {
        const hit = g.enemies.find((e) => Math.abs(e.x - s.x) < 0.5 * e.size && Math.abs(e.z - s.z) < 0.52 * e.size);
        const d = g.dragon;
        const along = d && (d.x - s.x) * d.dir;
        if (hit) hurtEnemy(hit, g.fireDamage);
        else if (d && along > 0 && along < DRAGON_LEN && Math.abs(d.z - s.z) < 0.75) hurtDragon(g.fireDamage);
        else if (!g.rocks().some((k) => Math.hypot(k.x - s.x, k.z - s.z) < k.r)) {
          if (!gone) continue;
        }
        gone = true;
      }
      if (gone) {
        g.shots.splice(g.shots.indexOf(s), 1);
        g.puffs.push({ x: s.x, z: s.z, y: s.y, t: 0, size: 0.45 });
      }
    }

    for (const e of g.enemies) {
      const p = g.players[e.prey];
      const dx = p.x - e.x;
      const dz = p.z - e.z;
      const d = Math.hypot(dx, dz) || 0.01;
      const pace = (e.kind === 'ghost' ? 1.35 : 0.95) * (e.elite ? 0.8 : 1);
      if (d > 0.75 * e.size) {
        e.x += (dx / d) * pace * dt;
        e.z += (dz / d) * pace * dt;
      }
      if (Math.abs(dx) > 0.1) e.face = Math.sign(dx);
      e.wait -= dt;
      e.bite = Math.max(0, e.bite - dt);
      e.hurt = Math.max(0, e.hurt - dt);
      if (d < 0.95 * e.size && e.wait <= 0) {
        e.wait = 1;
        e.bite = 0.45;
        hurtPlayer(p, e.kind === 'ghost' ? 8 : e.elite ? 6 : 4);
        if (g.mode === 'over' || g.t < dt * 1.5) return;
      }
      // Ghosts pass through rocks; wolves go around them, and keep off each other's tails.
      if (e.kind === 'wolf') {
        clearRocks(e, 0.35);
        for (const o of g.enemies) {
          if (o === e || o.kind === 'ghost') continue;
          const ox = e.x - o.x;
          const oz = e.z - o.z;
          const gap = Math.hypot(ox, oz) || 0.01;
          if (gap < 0.8) {
            e.x += (ox / gap) * (0.8 - gap) * 0.12;
            e.z += (oz / gap) * (0.8 - gap) * 0.12;
          }
        }
      }
    }

    const d = g.dragon;
    if (d) {
      d.t += dt;
      d.x += d.dir * 3 * dt;
      d.hurt = Math.max(0, d.hurt - dt);
      if ((d.spit -= dt) <= 0 && Math.abs(d.x) < g.w - 0.5) {
        d.spit = 1.3;
        d.mouth = 0.5;
        g.shots.push({ foe: true, x: d.x + d.dir * 0.4, z: d.z, y: 0.95, dir: d.dir, speed: 5.4, left: 12, t: 0 });
      }
      d.mouth = Math.max(0, (d.mouth ?? 0) - dt);
      for (const p of g.players) {
        const along = (d.x - p.x) * d.dir;
        if (along > 0 && along < DRAGON_LEN * 0.8 && Math.abs(d.z - p.z) < 0.5) hurtPlayer(p, 6);
        if (g.mode === 'over' || g.t < dt * 1.5) return;
      }
      // Off the edge: turn around and aim at a player again.
      if ((d.x - d.dir * DRAGON_LEN) * d.dir > g.w + 1.5) {
        d.dir *= -1;
        d.x = -d.dir * (g.w + 1.5);
        d.z = clamp(pick(g.players).z, -g.d + 0.6, g.d - 0.4);
        if (++d.passes > 5) {
          g.dragon = null;
          g.nextDragon = g.t + 30;
        }
      }
    }

    // The sword sweeps a circle around the middle of the rope.
    const s = g.sword;
    if (s) {
      if (s.swing > 0) {
        s.swing -= dt;
        s.angle += dt * Math.PI * 2;
        for (const e of [...g.enemies])
          if (!s.hit.has(e) && Math.hypot(e.x - mid.x, e.z - mid.z) < 2.3) {
            s.hit.add(e);
            hurtEnemy(e, 2);
          }
      } else if ((s.wait -= dt) <= 0) Object.assign(s, { swing: 1.2, wait: 3.4, hit: new Set() });
      s.x = mid.x;
      s.z = mid.z;
    }
    // The burner stays where it is put. Each ring of incense burns enemies and heals players.
    const i = g.burner;
    if (i) {
      if (i.on > 0) {
        i.on -= dt;
        i.ring += dt;
        if (i.ring > 2.2) {
          i.ring = 0;
          for (const e of [...g.enemies]) if (Math.hypot(e.x - i.x, e.z - i.z) < 2) hurtEnemy(e, 2);
          for (const p of g.players) if (Math.hypot(p.x - i.x, p.z - i.z) < 2) p.hp = Math.min(MAX_HP, p.hp + 4);
        }
      } else if ((i.wait -= dt) <= 0) Object.assign(i, { on: 9, wait: 4, ring: 1.6, ...mid });
    }

    for (const o of [...g.drops]) {
      o.t += dt;
      const hit = near(o.x, o.z, g.players);
      if (hit.d < 1.5) {
        o.x += (hit.e.x - o.x) * dt * 5;
        o.z += (hit.e.z - o.z) * dt * 5;
      }
      if (hit.d < 0.5) take(hit.e, o);
      if (hit.d < 0.5 || o.t > 14) g.drops.splice(g.drops.indexOf(o), 1);
    }
    for (const q of g.puffs) q.t += dt;
    g.puffs = g.puffs.filter((q) => q.t < 0.5);
    if (g.toast && g.t > g.toast.until) g.toast = null;
  }

  return Object.assign(g, {
    start: () => reset('play'),
    demo: () => reset('demo'),
    pause: () => {
      if (g.mode !== 'play') return;
      g.mode = 'paused';
      for (const p of g.players) Object.assign(p, { keys: { x: 0, z: 0 }, goal: null });
    },
    resume: () => g.mode === 'paused' && (g.mode = 'play'),
    tick: (dt) => (g.mode === 'demo' || g.mode === 'play') && step(dt),
    /** The numbers shown over the scene. */
    hud: () => ({
      mode: g.mode,
      hp: g.players.map((p) => Math.ceil((p.hp / MAX_HP) * 20) * 5),
      auto: g.players.map((p) => !!p.auto),
      score: g.score,
      level: g.level,
      exp: Math.round((g.exp / g.need) * 100),
      weapons: Math.min(3, g.weapons),
      dragon: g.dragon ? Math.ceil((g.dragon.hp / g.dragon.full) * 100) : 0,
      toast: g.toast?.text ?? '',
      fallen: g.fallen,
    }),
  });
}
