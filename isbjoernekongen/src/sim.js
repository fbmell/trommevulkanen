/* Isbjørnekongen – spilmotor (ingen tegning her, så den kan prøvespilles automatisk) */
const SIM = globalThis.SIM = (() => {
  // Tallene her er designerens egne
  const LVL = [null,
    { me: 30,  hp: 120,  dmg: 10,  cd: 2, every: 9, max: 4, pack: 1, size: .86, speed: 56 },
    { me: 60,  hp: 240, dmg: 20,  cd: 2, every: 7.5, max: 10, pack: 2, size: .96, speed: 58 },
    { me: 120, hp: 480, dmg: 40,  cd: 4, every: 7, max: 14, pack: 2, size: 1.06, speed: 60 },
    { me: 240, hp: 960, dmg: 80,  cd: 4, every: 6.5, max: 16, pack: 3, size: 1.16, speed: 62 },
    { me: 480, hp: 1920, dmg: 160, cd: 8, every: 6.5, max: 18, pack: 3, size: 1.26, speed: 64 },
    { me: 960, hp: 1920, dmg: 160, cd: 8, every: 10, max: 16, pack: 2, size: 1.26, speed: 64 }];
  const KING = { hp: 12000, dmg: 320, cd: 5, size: 2.5, speed: 48, cannon: .1 };
  const C = {
    SPEAR: [0, 40, 80, 160, 320, 640], SPEAR_PRICE: 100, SPEAR_UP: [0, 0, 300, 600, 900, 1200], AXE_PRICE: 10, AXE_MAX: 10, WOOD_PER_TREE: 4, WOOD_PRICE: 100, MEAT_PRICE: 45, MEAT_PER_BEAR: 7,
    CANNON_PRICE: 1230, CANNON: { hp: 230, dmg: 70, cd: 3 }, CANNON2: { hp: 310, dmg: 140, cd: 4 }, CANNON_UP: 6, CANNON_FIX: 2, CANNON_RANGE: 330,
    PER_LEVEL: 2, WALL_PRICE: 300, WALL_HP: [0, 200, 500, 1200], WALL_UP: [0, 6, 10], WOOD_CAP: 20, MEN_MAX: 12, MAN_HP: 50, PIERCE: 1, OVEN: [450, 150], BREAK: 9,
    WR: 300, PR: 222, PADS: 12, SEGS: 16, LAND: 1200, BURN: 35, FUEL_MAX: 8, FOOD_TIME: 170, WARM_TIME: 50, GROW: 80
  };
  const SHOP = { x: -118, y: -92, r: 46 }, OVEN = { x: 0, y: 0, r: 46 };
  const TAU = Math.PI * 2;
  const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const pad = i => { const a = (i + .5) / C.PADS * TAU - Math.PI / 2; return { x: Math.cos(a) * C.PR, y: Math.sin(a) * C.PR * .96 }; };
  const PADS = Array.from({ length: C.PADS }, (_, i) => pad(i));
  const segOf = (x, y) => ((Math.floor((Math.atan2(y, x) + Math.PI / 2) / TAU * C.SEGS) % C.SEGS) + C.SEGS) % C.SEGS;
  const skinPrice = n => 200 * n;               // skind nr. n
  const spearPrice = S => C.SPEAR_PRICE * (S.spearBuys + 1);
  const spearDmg = S => C.SPEAR[S.spearLv];                     // mændene får samme slags spyd som dig
  const chopTime = S => 8 / (1 + .35 * S.axes);
  const ovenMax = l => C.OVEN[0] + C.OVEN[1] * l;

  function makeTrees() {
    const T = []; let tries = 0;
    while (T.length < 185 && tries++ < 9000) {
      const a = rnd(TAU), r = 455 + Math.pow(Math.random(), .8) * (C.LAND - 455 - 75);
      const x = Math.cos(a) * r, y = Math.sin(a) * r;
      if (T.every(t => Math.hypot(t.x - x, t.y - y) > 58)) T.push({ x: Math.round(x), y: Math.round(y), v: T.length % 4, s: +rnd(.88, 1.16).toFixed(2), up: 1, g: 0 });
    }
    return T;
  }
  function create() {
    return {
      v: 2, t: 0, level: 1, built: 0, money: 0, wood: 0, raw: 0, cooked: 3, axes: 0, spear: false, spearLv: 0, spearBuys: 0, skins: 0,
      hp: 30, food: 100, warm: 100, x: 40, y: 118, face: 1, moving: false, goal: null, acool: 0, thrust: 0, chop: 0, chopping: null, hurt: 0,
      oven: { hp: ovenMax(1), fuel: 5, queue: 0, cookT: 0, ready: 0, hurt: 0 },
      wall: { lv: 0, seg: Array(C.SEGS).fill(0) }, cannons: [], men: [], bears: [], drops: [], shots: [], trees: makeTrees(),
      spawnT: 170, kingT: -1, king: 0, kills: 0, chopped: 0, over: null, ev: [], id: 1, warnT: 0
    };
  }
  const maxHp = S => LVL[S.level].me, manHp = () => C.MAN_HP;
  const ev = (S, n, o = {}) => { S.ev.push({ ...o, n2: o.n, n }); };

  /* ---------- fysik ---------- */
  const atShop = () => ({ x: SHOP.x + 4, y: SHOP.y + 62, stop: 9 });                                          // foran døren til butikken
  const atOven = () => ({ x: 12, y: 80, stop: 10 });                                                        // foran ilden
  const atTree = (S, t) => ({ x: t.x + (S.x < t.x ? -30 : 30), y: t.y + 9, stop: 5, tree: 1 });   // stå foran træet, så man kan se sig selv
  function solids(S) { return [OVEN, SHOP, ...S.cannons.map(c => ({ x: PADS[c.pad].x, y: PADS[c.pad].y, r: 24, c }))]; }
  function moveTo(S, e, tx, ty, speed, dt, sol, skip, trees = true) {
    let dx = tx - e.x, dy = ty - e.y; const d = Math.hypot(dx, dy); if (d < .5) return 0;
    dx /= d; dy /= d;
    for (const o of sol) {                                   // gå udenom store ting
      if (o === skip) continue;
      const ox = o.x - e.x, oy = o.y - e.y, along = ox * dx + oy * dy, od = Math.hypot(ox, oy), R = o.r + e.r + 4;
      if (along > 0 && along < d && od < R + 34) {
        const side = ox * dy - oy * dx;                      // hvilken side ligger den på
        if (Math.abs(side) < R) { const s = side >= 0 ? 1 : -1; const nx = -oy / od * s, ny = ox / od * s; const k = 1.5; dx = dx * .35 - nx * -k * 0 + nx * k; dy = dy * .35 + ny * k; const m = Math.hypot(dx, dy); dx /= m; dy /= m; break; }
      }
    }
    const st = Math.min(d, speed * dt); e.x += dx * st; e.y += dy * st;
    for (const o of sol) { if (o === skip) continue; push(e, o, o.r + e.r); }
    if (trees) for (const t of S.trees) if (t.up && Math.abs(t.x - e.x) < 40 && Math.abs(t.y - e.y) < 40) { if (e.king) { if (Math.hypot(t.x - e.x, t.y - e.y) < 62) { t.up = 0; t.g = 0; t.fall = e.face; ev(S, 'crush', { x: t.x, y: t.y, i: S.trees.indexOf(t) }); } } else push(e, t, 10 + e.r * .5); }
    const R = Math.hypot(e.x, e.y), M = C.LAND - 30; if (R > M && !e.sea) { e.x *= M / R; e.y *= M / R; }
    if (Math.abs(dx) > .12) e.face = dx > 0 ? 1 : -1;
    return st;
  }
  function push(e, o, R) { const dx = e.x - o.x, dy = e.y - o.y, d = Math.hypot(dx, dy); if (d < R) { const k = d < .01 ? [1, 0] : [dx / d, dy / d]; const m = R - d; e.x += k[0] * m + -k[1] * m * .35; e.y += k[1] * m + k[0] * m * .35; } }

  /* ---------- bjørne ---------- */
  function spawnBear(S, lv, a) {
    const L = LVL[lv]; a = a ?? rnd(TAU);
    const b = { id: S.id++, lv, x: Math.cos(a) * (C.LAND + 50), y: Math.sin(a) * (C.LAND + 50), hp: L.hp, max: L.hp, dmg: L.dmg, cd: L.cd, r: 22 * L.size, size: L.size, speed: L.speed * rnd(.94, 1.08), face: 1, atk: 0, tgt: null, hurt: 0, sea: 1, step: rnd(6), moving: true };
    S.bears.push(b); return b;
  }
  function spawnKing(S) {
    const a = rnd(.15, .85) * Math.PI + (Math.random() < .5 ? 0 : Math.PI);
    const b = { id: S.id++, king: 1, lv: 6, x: Math.cos(a) * (C.LAND + 40), y: Math.sin(a) * (C.LAND + 40), hp: KING.hp, max: KING.hp, dmg: KING.dmg, cd: KING.cd, r: 50, size: KING.size, speed: KING.speed, face: 1, atk: 0, tgt: null, hurt: 0, sea: 1, step: 0, calls: 0, moving: true };
    S.bears.push(b); S.king = 1; ev(S, 'king', { id: b.id, x: b.x, y: b.y });
    for (let i = 0; i < 2; i++) spawnBear(S, 5, a + (i ? .12 : -.12));
  }
  function hurtBear(S, b, dmg, src) {
    if (b.dead) return; if (b.king && src === 'cannon') dmg = Math.round(dmg * KING.cannon);
    b.hp -= dmg; b.hurt = .18; ev(S, 'hit', { x: b.x, y: b.y - 40 * b.size, dmg, src, big: b.king });
    if (b.king) { const q = b.hp / b.max; const want = q < .25 ? 3 : q < .5 ? 2 : q < .75 ? 1 : 0; if (b.calls < want && b.hp > 0) { b.calls = want; const a = rnd(TAU); for (let i = 0; i < 3; i++) spawnBear(S, 5, a + i * .1); ev(S, 'call', { x: b.x, y: b.y }); } }
    if (b.hp <= 0) {
      b.dead = 1; S.kills++; ev(S, 'dead', { x: b.x, y: b.y, size: b.size, face: b.face, lv: b.lv, king: b.king });
      if (b.king) { S.over = { win: true, why: 'king' }; ev(S, 'win'); return; }
      for (let i = 0; i < C.MEAT_PER_BEAR; i++) { const a = i / 7 * TAU + rnd(.5), r = rnd(14, 40); S.drops.push({ x: b.x + Math.cos(a) * r, y: b.y + Math.sin(a) * r * .7, ox: b.x, oy: b.y, a: 0 }); }
    }
  }
  function hurtMe(S, d, why) { if (S.over) return; S.hp -= d; S.hurt = .3; S.calm = 0; ev(S, 'ouch', { x: S.x, y: S.y - 60, dmg: Math.round(d) }); if (S.hp <= 0) { S.hp = 0; lose(S, why); } }
  function lose(S, why) { if (S.over) return; S.over = { win: false, why }; ev(S, 'lose', { why }); }
  function hurtOven(S, d) { S.oven.hp -= d; S.oven.hurt = .3; if (S.oven.hp <= 0) { S.oven.hp = 0; lose(S, S.oven.fuel <= 0 && d < 5 ? 'kold' : 'ovn'); } }

  function bearStep(S, b, dt, sol) {
    b.hurt = Math.max(0, b.hurt - dt);
    const R = Math.hypot(b.x, b.y); if (b.sea && R < C.LAND - 40) b.sea = 0;
    // vælg mål
    const reach = b.r + (b.king ? 34 : 26); let tgt = null, best = b.king ? 190 : 165;
    if (b.tgt && b.tgt.k === 'me') best = 260;
    const md = Math.hypot(S.x - b.x, S.y - b.y);
    const inside = R < C.WR - 12, meIn = Math.hypot(S.x, S.y) < C.WR;
    const wallUp = S.wall.lv > 0;
    if (md < best && (!wallUp || inside === meIn || S.wall.seg[segOf(b.x, b.y)] <= 0)) { best = md; tgt = { k: 'me', o: S, r: 12 }; }
    for (const m of S.men) { const d = dist(m, b); if (d < Math.min(best, 110)) { best = d; tgt = { k: 'man', o: m, r: 12 }; } }
    if (!tgt) {
      // muren først, så det der står i vejen, så ovnen
      if (wallUp && !inside) { const s = segOf(b.x, b.y); if (S.wall.seg[s] > 0 && R < C.WR + b.r + 12) tgt = { k: 'wall', o: { x: Math.cos(Math.atan2(b.y, b.x)) * C.WR, y: Math.sin(Math.atan2(b.y, b.x)) * C.WR }, s, r: 10 }; }
      if (!tgt) for (const c of S.cannons) { const p = PADS[c.pad], d = Math.hypot(p.x - b.x, p.y - b.y); if (d < 62 + b.r) { tgt = { k: 'cannon', o: p, c, r: 24 }; break; } }
      if (!tgt) tgt = { k: 'oven', o: OVEN, r: OVEN.r };
    }
    const d = Math.hypot(tgt.o.x - b.x, tgt.o.y - b.y); const same = b.tgt && b.tgt.k === tgt.k;
    const inReach = d < reach + tgt.r + (same && b.atk > 0 ? 10 : 0);
    b.moving = false; b.tgt = { k: tgt.k, s: tgt.s };
    if (inReach) {
      if (Math.abs(tgt.o.x - b.x) > 6) b.face = tgt.o.x > b.x ? 1 : -1;
      if (b.atk <= 0) b.atk = b.cd * .5;                       // tager tilløb
      b.atk -= dt;
      if (b.atk <= 0) {
        b.atk = b.cd; b.slam = .35; ev(S, b.king ? 'slam' : 'bite', { x: tgt.o.x, y: tgt.o.y, k: tgt.k });
        if (b.king) {                                           // kongens slag rammer alt tæt på ham
          const RR = 118; if (Math.hypot(S.x - b.x, S.y - b.y) < RR) hurtMe(S, b.dmg, 'konge');
          for (const m of S.men) if (dist(m, b) < RR) hurtMan(S, m, b.dmg);
          if (tgt.k === 'wall') hitWall(S, tgt.s, b.dmg); if (tgt.k === 'oven') hurtOven(S, b.dmg);
          for (const c of S.cannons) { const p = PADS[c.pad]; if (Math.hypot(p.x - b.x, p.y - b.y) < RR) hitCannon(S, c, b.dmg); }
        } else if (tgt.k === 'me') hurtMe(S, b.dmg, 'bjørn');
        else if (tgt.k === 'man') hurtMan(S, tgt.o, b.dmg);
        else if (tgt.k === 'wall') hitWall(S, tgt.s, b.dmg);
        else if (tgt.k === 'cannon') hitCannon(S, tgt.c, b.dmg);
        else hurtOven(S, b.dmg);
      }
    } else {
      b.atk = Math.max(0, b.atk - dt * .5); b.moving = true;
      let tx = tgt.o.x, ty = tgt.o.y;
      if (tgt.k === 'me' && wallUp && inside !== meIn) { tx = 0; ty = 0; }
      const st = moveTo(S, b, tx, ty, b.speed, dt, sol, tgt.k === 'oven' ? OVEN : null); b.step += st * .055 / b.size;
      // muren holder dem ude
      if (wallUp) { const r2 = Math.hypot(b.x, b.y), s = segOf(b.x, b.y), lim = C.WR + b.r + 4; if (S.wall.seg[s] > 0 && !inside && r2 < lim) { b.x *= lim / r2; b.y *= lim / r2; } }
    }
    b.slam = Math.max(0, (b.slam || 0) - dt);
  }
  function hurtMan(S, m, d) { m.hp -= d; m.hurt = .2; if (m.hp <= 0 && !m.dead) { m.dead = 1; ev(S, 'mandead', { x: m.x, y: m.y }); } }
  function hitWall(S, s, d) { S.wall.seg[s] = Math.max(0, S.wall.seg[s] - d); if (S.wall.seg[s] <= 0) { const a = (s + .5) / C.SEGS * TAU - Math.PI / 2; ev(S, 'wallbreak', { x: Math.cos(a) * C.WR, y: Math.sin(a) * C.WR }); } }
  function hitCannon(S, c, d) { c.hp -= d; c.hurt = .2; if (c.hp <= 0 && !c.dead) { c.dead = 1; ev(S, 'cannonbreak', PADS[c.pad]); } }

  /* ---------- et øjeblik i spillet ---------- */
  function step(S, dt) {
    if (S.over) return; S.t += dt;
    const sol = solids(S), L = LVL[S.level]; S.r = 11;
    S.hurt = Math.max(0, S.hurt - dt); S.calm = (S.calm || 0) + dt; S.oven.hurt = Math.max(0, S.oven.hurt - dt); S.acool = Math.max(0, S.acool - dt); S.thrust = Math.max(0, S.thrust - dt * 3.4);

    // --- dig
    S.moving = false; const g = S.goal;
    if (g) {
      if (g.bear) { const b = S.bears.find(b => b.id === g.bear); if (!b) S.goal = null; else { g.x = b.x; g.y = b.y; g.stop = b.r + 44; } }
      if (S.goal) { const d = Math.hypot(g.x - S.x, g.y - S.y); if (d > (g.stop || 3)) { const st = moveTo(S, S, g.x, g.y, 172, dt, sol); S.moving = st > 0; S.walk = (S.walk || 0) + st * .07; g.stuck = (g.stuck || 0) + (Math.hypot(g.x - S.x, g.y - S.y) > d - 172 * dt * .25 ? dt : -dt); if (g.stuck > (g.tree ? .4 : 1.2)) S.goal = null; } else if (!g.bear) { if (!g.hold) S.goal = null; } }
    }
    // stik med spyddet
    let foe = null, fd = 1e9; for (const b of S.bears) { const d = dist(b, S) - b.r; if (d < 56 && d < fd) { fd = d; foe = b; } }
    if (foe && S.spear) { if (!S.moving) S.face = foe.x > S.x ? 1 : -1; if (S.acool <= 0) { S.acool = 1; S.thrust = 1; S.aim = Math.atan2(foe.y - 20 * foe.size - (S.y - 24), foe.x - S.x); const hit = S.bears.filter(b => !b.dead && dist(b, S) - b.r < 56).sort((a, b) => dist(a, S) - a.r - dist(b, S) + b.r).slice(0, C.PIERCE); for (const b of hit) { hurtBear(S, b, spearDmg(S), 'spear'); if (S.over) return; } ev(S, 'stab'); } }
    // fæld træer
    S.chopping = null;
    if (!S.moving && !(foe && S.spear)) {
      let t = null, td = 54; for (const q of S.trees) if (q.up) { const d = dist(q, S); if (d < td) { td = d; t = q; } }
      if (t) {
        if (S.wood + C.WOOD_PER_TREE > C.WOOD_CAP) { if (S.t > S.warnT) { S.warnT = S.t + 3; ev(S, 'full'); } }
        else {
          S.chopping = S.trees.indexOf(t); if (Math.abs(t.x - S.x) > 4) S.face = t.x > S.x ? 1 : -1;
          const before = Math.floor(S.chop * 2.2); S.chop += dt / chopTime(S); S.swing = (S.swing || 0) + dt;
          if (S.swing > .42) { S.swing = 0; t.shake = .25; ev(S, 'chop', { x: t.x, y: t.y }); }
          if (S.chop >= 1) {
            S.chop = 0; t.up = 0; t.g = 0; t.fall = S.face; S.wood += C.WOOD_PER_TREE; S.chopped++; ev(S, 'fell', { x: t.x, y: t.y, i: S.chopping });
            if (S.wood + C.WOOD_PER_TREE <= C.WOOD_CAP) { let n = null, nd = 150; for (const q of S.trees) if (q.up) { const d = dist(q, S); if (d < nd) { nd = d; n = q; } } if (n) S.goal = atTree(S, n); }
          }
        }
      }
    }
    if (S.chopping === null) S.chop = Math.max(0, S.chop - dt * .5);
    for (const t of S.trees) { if (t.shake) t.shake = Math.max(0, t.shake - dt); if (!t.up) { t.g += dt; if (t.g > C.GROW && dist(t, S) > 60) { t.up = 1; t.g = 0; } } }
    // saml kød op
    for (const d of S.drops) { d.a += dt; const q = dist(d, S); if (d.a > .45 && q < 78) { const k = Math.min(1, dt * 9); d.x += (S.x - d.x) * k; d.y += (S.y - d.y) * k; if (dist(d, S) < 20) { d.got = 1; S.raw++; ev(S, 'pick'); } } }
    S.drops = S.drops.filter(d => !d.got && d.a < 120);
    // ovnen
    const O = S.oven, near = Math.hypot(S.x, S.y) < 108;
    if (near && S.raw > 0) { O.queue += S.raw; ev(S, 'roast', { n: S.raw }); S.raw = 0; }
    if (near && O.ready > 0) { S.cooked += O.ready; ev(S, 'cooked', { n: O.ready }); O.ready = 0; }
    const f0 = O.fuel; O.fuel = Math.max(0, O.fuel - dt / C.BURN);
    if (f0 > 1 && O.fuel <= 1) ev(S, 'lowfuel'); if (f0 > 0 && O.fuel <= 0) ev(S, 'nofuel');
    if (O.fuel <= 0) hurtOven(S, ovenMax(S.level) * .012 * dt);
    else if (O.queue > 0) { O.cookT += dt; if (O.cookT > .9) { O.cookT = 0; O.queue--; O.ready++; ev(S, 'sizzle'); } }
    // mad og kulde
    const f1 = S.food; S.food = Math.max(0, S.food - 100 / C.FOOD_TIME * dt); if (f1 > 25 && S.food <= 25) ev(S, 'hungry');
    if (S.food <= 0) { S.hp -= maxHp(S) * .03 * dt; if (S.hp <= 0) { S.hp = 0; lose(S, 'sult'); } }
    const cold = S.skins < S.level - 1;
    if (cold && !(Math.hypot(S.x, S.y) < 190 && O.fuel > 0)) { const w = S.warm; S.warm = Math.max(0, S.warm - 100 / C.WARM_TIME * dt); if (w > 40 && S.warm <= 40) ev(S, 'cold'); }
    else S.warm = Math.min(100, S.warm + 22 * dt);
    if (S.warm <= 0) { S.hp -= maxHp(S) * .05 * dt; if (S.hp <= 0) { S.hp = 0; lose(S, 'frost'); } }
    if (S.food > 40 && S.hp < maxHp(S)) S.hp = Math.min(maxHp(S), S.hp + maxHp(S) * (S.calm > 4 ? .025 : .006) * dt);
    // spydmænd
    S.men.forEach((m, i) => {
      m.r = 11; m.hurt = Math.max(0, (m.hurt || 0) - dt); m.acool = Math.max(0, (m.acool || 0) - dt); m.thrust = Math.max(0, (m.thrust || 0) - dt * 3.4);
      let q = null, qd = 1e9; for (const b of S.bears) { if (b.dead) continue; const fromOven = Math.hypot(b.x, b.y); if (fromOven < (b.king ? 640 : 430)) { const d = dist(b, m) - b.r; if (d < qd) { qd = d; q = b; } } }
      m.moving = false;
      if (q) {
        if (qd > 44) { const st = moveTo(S, m, q.x + Math.cos(i * 2.4) * q.r * .5, q.y + Math.sin(i * 2.4) * q.r * .5, 128, dt, sol); m.walk = (m.walk || 0) + st * .07; m.moving = true; }
        else { m.face = q.x > m.x ? 1 : -1; if (m.acool <= 0) { m.acool = 1; m.thrust = 1; m.aim = Math.atan2(q.y - 20 * q.size - (m.y - 24), q.x - m.x); hurtBear(S, q, spearDmg(S), 'man'); } }
      } else {
        const a = i / Math.max(5, S.men.length) * TAU + .6, hx = Math.cos(a) * 262, hy = Math.sin(a) * 252;
        if (Math.hypot(hx - m.x, hy - m.y) > 10) { const st = moveTo(S, m, hx, hy, 110, dt, sol); m.walk = (m.walk || 0) + st * .07; m.moving = true; }
        m.hp = Math.min(manHp(S), m.hp + manHp(S) * .03 * dt);
      }
    });
    S.men = S.men.filter(m => !m.dead);
    // bjørne
    for (const b of S.bears) if (!b.dead) bearStep(S, b, dt, sol);
    for (let i = 0; i < S.bears.length; i++) for (let j = i + 1; j < S.bears.length; j++) { const a = S.bears[i], b = S.bears[j], d = dist(a, b), R = (a.r + b.r) * .9; if (d < R && d > .01) { const k = (R - d) / d * .5; const wa = a.king ? 0 : 1, wb = b.king ? 0 : 1; a.x -= (b.x - a.x) * k * wa; a.y -= (b.y - a.y) * k * wa; b.x += (b.x - a.x) * k * wb; b.y += (b.y - a.y) * k * wb; } }
    // kanoner
    for (const c of S.cannons) {
      const p = PADS[c.pad], K = c.up ? C.CANNON2 : C.CANNON; c.cool = Math.max(0, c.cool - dt); c.hurt = Math.max(0, (c.hurt || 0) - dt); c.kick = Math.max(0, (c.kick || 0) - dt * 4);
      let q = null, qd = C.CANNON_RANGE; for (const b of S.bears) { if (b.dead) continue; const d = Math.hypot(b.x - p.x, b.y - p.y); if (d < qd && (b.aimed || 0) < b.hp) { qd = d; q = b; } }
      if (q) { c.ang = Math.atan2(q.y - p.y, q.x - p.x); if (c.cool <= 0) { c.cool = K.cd; c.kick = 1; const real = q.king ? K.dmg * KING.cannon : K.dmg; q.aimed = (q.aimed || 0) + real; S.shots.push({ x: p.x + Math.cos(c.ang) * 34, y: p.y - 16 + Math.sin(c.ang) * 26, id: q.id, dmg: K.dmg, real, up: c.up }); ev(S, 'boom', { x: p.x + Math.cos(c.ang) * 36, y: p.y - 18 + Math.sin(c.ang) * 28 }); } }
    }
    S.cannons = S.cannons.filter(c => !c.dead);
    for (const s of S.shots) { const b = S.bears.find(b => b.id === s.id && !b.dead); if (!b) { s.gone = 1; continue; } const ty = b.y - 22 * b.size, d = Math.hypot(b.x - s.x, ty - s.y), m = 620 * dt; if (d <= m + 8) { s.gone = 1; b.aimed = Math.max(0, (b.aimed || 0) - s.real); hurtBear(S, b, s.dmg, 'cannon'); ev(S, 'blast', { x: b.x, y: ty }); if (S.over) return; } else { s.x += (b.x - s.x) / d * m; s.y += (ty - s.y) / d * m; } }
    S.shots = S.shots.filter(s => !s.gone); S.bears = S.bears.filter(b => !b.dead);
    // nye bjørne – der kommer isbjørne hele tiden
    S.spawnT -= dt;
    if (S.spawnT <= 0) { const n = S.bears.filter(b => !b.king).length; if (n < L.max) { const k = 1 + Math.floor(Math.random() * L.pack), a = rnd(TAU); for (let i = 0; i < Math.min(k, L.max - n); i++) spawnBear(S, S.level === 6 ? 5 : S.level, a + (i ? rnd(-.35, .35) : 0)); ev(S, 'growl'); } S.spawnT = L.every * rnd(.8, 1.2); }
    if (S.kingT > 0) { S.kingT -= dt; if (S.kingT <= 0) spawnKing(S); }
  }

  /* ---------- det man kan trykke på ---------- */
  function near(S) {
    const c = []; const dO = Math.hypot(S.x, S.y), dS = Math.hypot(S.x - SHOP.x, S.y - SHOP.y);
    if (dS < 96) c.push([dS - 55, { k: 'shop' }]); if (dO < 104) c.push([dO - 38, { k: 'oven' }]);
    PADS.forEach((p, i) => { const d = Math.hypot(S.x - p.x, S.y - p.y); if (d < 56) c.push([d - 14, { k: 'pad', i, c: S.cannons.find(c => c.pad === i) }]); });
    if (Math.abs(Math.hypot(S.x, S.y) - C.WR) < 40) c.push([Math.abs(dO - C.WR) + 12, { k: 'wall' }]);
    c.sort((a, b) => a[0] - b[0]); return c.length ? c[0][1] : null;
  }
  const wallMiss = S => { const m = C.WALL_HP[S.wall.lv]; return m ? S.wall.seg.reduce((a, h) => a + (m - h), 0) / (m * C.SEGS) : 0; };
  const wallFix = S => Math.min(8, Math.ceil(wallMiss(S) * 10));
  function act(S, a, i) {
    if (S.over) return false; const no = why => { ev(S, 'no', { why }); return false; };
    const pay = n => { if (S.money < n) return no('Du mangler ' + (n - S.money) + ' kr.'); S.money -= n; return true; };
    const wood = n => { if (S.wood < n) return no('Du mangler ' + (n - S.wood) + ' træ'); S.wood -= n; return true; };
    const sell = (k, n, p) => { n = Math.min(n, S[k]); if (!n) return false; S[k] -= n; S.money += n * p; ev(S, 'coin', { n: n * p }); return true; };
    switch (a) {
      case 'wood1': return sell('wood', 1, C.WOOD_PRICE); case 'woodAll': return sell('wood', 99, C.WOOD_PRICE);
      case 'meat1': return sell('cooked', 1, C.MEAT_PRICE); case 'meatAll': return sell('cooked', 999, C.MEAT_PRICE);
      case 'axe': if (S.axes >= C.AXE_MAX) return false; if (!pay(C.AXE_PRICE)) return false; S.axes++; ev(S, 'buy', { t: 'Økse nr. ' + S.axes }); return true;
      case 'spear': if (S.spear && S.men.length >= C.MEN_MAX) return no('Du har ikke plads til flere mænd'); if (!pay(spearPrice(S))) return false; S.spearBuys++;
        if (!S.spear) { S.spear = true; S.spearLv = 1; S.spawnT = Math.min(S.spawnT, 7); ev(S, 'buy', { t: 'Du har et spyd!' }); } else { S.men.push({ id: S.id++, x: SHOP.x + 20, y: SHOP.y + 62, hp: manHp(S), face: 1, look: S.spearBuys }); ev(S, 'buy', { t: 'En mand med spyd!' }); } return true;
      case 'upSpear': { const n = S.spearLv + 1; if (!S.spear || n > 5 || n > S.level) return false; if (!pay(C.SPEAR_UP[n])) return false; S.spearLv = n; ev(S, 'buy', { t: `Nyt spyd: ${C.SPEAR[n]} skade!` }); return true; }
      case 'skin': { const n = S.skins + 1; if (n > 5 || n > S.level) return false; if (!pay(skinPrice(n))) return false; S.skins++; ev(S, 'buy', { t: 'Varmt isbjørneskind!' }); return true; }
      case 'fuel1': if (S.oven.fuel > C.FUEL_MAX - .5) return false; if (!wood(1)) return false; addFuel(S, 1); return true;
      case 'fuelMax': { const n = Math.min(S.wood, Math.ceil(C.FUEL_MAX - S.oven.fuel - .2)); if (n < 1) return S.wood ? false : no('Du har ikke noget træ'); S.wood -= n; addFuel(S, n); return true; }
      case 'eat': if (S.cooked < 1) return no('Du har ikke noget stegt kød'); if (S.food > 92 && S.hp >= maxHp(S)) return no('Du er mæt'); S.cooked--; S.food = Math.min(100, S.food + 30); S.hp = Math.min(maxHp(S), S.hp + maxHp(S) * .3); ev(S, 'eat'); return true;
      case 'cannon': if (S.cannons.some(c => c.pad === i)) return false; if (S.skins < S.level - 1) return no('Du fryser for meget. Køb et skind først'); if (!pay(C.CANNON_PRICE)) return false; S.cannons.push({ pad: i, hp: C.CANNON.hp, up: 0, cool: 0, ang: Math.atan2(PADS[i].y, PADS[i].x) }); S.built++; ev(S, 'build', PADS[i]); if (S.built >= C.PER_LEVEL && S.level < 6) levelUp(S); return true;
      case 'upCannon': { const c = S.cannons.find(c => c.pad === i); if (!c || c.up || !wood(C.CANNON_UP)) return false; c.up = 1; c.hp = C.CANNON2.hp; ev(S, 'build', PADS[i]); return true; }
      case 'fixCannon': { const c = S.cannons.find(c => c.pad === i); if (!c || !wood(C.CANNON_FIX)) return false; c.hp = (c.up ? C.CANNON2 : C.CANNON).hp; ev(S, 'build', PADS[i]); return true; }
      case 'wall': if (S.wall.lv || !pay(C.WALL_PRICE)) return false; S.wall.lv = 1; S.wall.seg.fill(C.WALL_HP[1]); ev(S, 'wallup'); return true;
      case 'upWall': if (!S.wall.lv || S.wall.lv > 2 || !wood(C.WALL_UP[S.wall.lv])) return false; S.wall.lv++; S.wall.seg.fill(C.WALL_HP[S.wall.lv]); ev(S, 'wallup'); return true;
      case 'fixWall': { const n = wallFix(S); if (!n || !wood(n)) return false; S.wall.seg.fill(C.WALL_HP[S.wall.lv]); ev(S, 'wallup'); return true; }
    }
    return false;
  }
  function addFuel(S, n) { S.oven.fuel = Math.min(C.FUEL_MAX, S.oven.fuel + n); S.oven.hp = Math.min(ovenMax(S.level), S.oven.hp + ovenMax(S.level) * .07 * n); ev(S, 'fuel', { n }); }
  function levelUp(S) {
    const q = S.oven.hp / ovenMax(S.level); S.level++; S.built = 0; S.hp = maxHp(S); S.men.forEach(m => m.hp = manHp(S)); S.oven.hp = ovenMax(S.level) * Math.min(1, q + .35); S.warm = 100;
    S.spawnT = Math.max(S.spawnT, C.BREAK); if (S.level === 6) S.kingT = 45; ev(S, 'level', { n: S.level });
  }
  /* ---------- hvad er det næste, man skal? ---------- */
  function hint(S) {
    const nt = () => { let t = null, d = 1e9; for (const q of S.trees) if (q.up) { const k = dist(q, S); if (k < d) { d = k; t = q; } } return t; };
    const freePad = () => { let b = null, d = 1e9; PADS.forEach((p, i) => { if (S.cannons.some(c => c.pad === i)) return; const k = Math.hypot(p.x - S.x, p.y - S.y); if (k < d) { d = k; b = p; } }); return b; };
    const room = S.wood + 4 <= C.WOOD_CAP;
    if (S.oven.fuel < 1) return S.wood ? { t: 'Læg træ i ovnen, før ilden går ud!', p: OVEN, hot: 1 } : { t: 'Ovnen mangler træ! Fæld et træ', p: nt(), hot: 1 };
    if (S.skins < S.level - 1) { const p = skinPrice(S.skins + 1); return S.money >= p ? { t: 'Køb et isbjørneskind, før du fryser!', p: SHOP, hot: 1 } : { t: `Du fryser! Skaf ${p} kr. til et skind`, p: S.wood ? SHOP : S.raw ? OVEN : nt(), hot: S.warm < 50 }; }
    const up = S.spear && S.spearLv < Math.min(5, S.level) ? C.SPEAR_UP[S.spearLv + 1] : 0;
    if (S.food < 30) return S.cooked ? { t: 'Du er sulten. Tryk på Spis!', hot: 1 } : S.raw ? { t: 'Steg kødet i lavaovnen, og spis det', p: OVEN, hot: 1 } : S.oven.ready + S.oven.queue ? { t: 'Hent det stegte kød i ovnen', p: OVEN, hot: 1 } : { t: 'Du er sulten! Dræb en isbjørn og få kød', hot: 1 };
    if (!S.spear) return S.money >= 100 ? { t: 'Køb et spyd i butikken', p: SHOP } : S.wood ? { t: 'Gå til butikken, og sælg dit træ', p: SHOP } : { t: 'Tryk på et træ for at fælde det', p: nt() };
    if (S.axes < 1 && S.money >= 10) return { t: 'Køb en økse, så du fælder hurtigere', p: SHOP };
    if (up && S.money >= up) return { t: 'Køb et bedre spyd i butikken', p: SHOP };
    if (S.king) return { t: 'Slå isbjørnekongen!', p: S.bears.find(b => b.king), hot: 1 };
    if (S.raw) return { t: 'Steg kødet i lavaovnen', p: OVEN };
    if (S.oven.ready) return { t: 'Hent det stegte kød i ovnen', p: OVEN };
    if (S.level === 6) return { t: 'Isbjørnekongen kommer snart. Gør dig klar!' };
    const left = C.PER_LEVEL - S.built, w = S.built ? '1 kanon mere' : left + ' kanoner';
    const next = S.built === C.PER_LEVEL - 1 ? skinPrice(S.level) + (C.SPEAR_UP[S.level + 1] || 0) : 0;
    if (next && S.money >= C.CANNON_PRICE && S.money < C.CANNON_PRICE + next) return { t: `Spar op først. ${S.level < 5 ? 'Skind og spyd' : 'Skind'} til level ${S.level + 1} koster ${next} kr.`, soft: 1 };
    if (S.money >= C.CANNON_PRICE) return { t: 'Byg en kanon på en af pladserne', p: freePad() };
    if (!room) return { t: 'Du kan ikke bære mere træ. Sælg eller byg', p: SHOP };
    return { t: `Byg ${w} for at nå level ${S.level + 1}`, soft: 1 };
  }
  function save(S) { const { ev: _, goal, ...r } = S; return JSON.stringify(r, (k, v) => typeof v === 'number' ? Math.round(v * 100) / 100 : v); }
  function load(s) { const S = JSON.parse(s); if (S.v !== 2) return null; S.ev = []; S.goal = null; S.chopping = null; return S; }
  return { LVL, KING, C, SHOP, OVEN, PADS, TAU, create, step, act, atTree, atShop, atOven, near, hint, save, load, maxHp, manHp, ovenMax, skinPrice, spearPrice, wallFix, chopTime, spawnBear, spawnKing, segOf, dist };
})();
if (typeof module !== 'undefined') module.exports = SIM;
