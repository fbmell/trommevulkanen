(() => {
// Dygtig prøvespiller: løber baglæns, mens den stikker, reparerer og forbedrer. o.kite=0 giver en, der bare står og slås.
const SIM = typeof window !== 'undefined' ? window.SIM : require('../src/sim.js'); const { C, PADS, SHOP, OVEN } = SIM;
function run(o = {}) {
  const S = o.S || SIM.create(), dt = 1 / 30, kite = o.kite ?? 1, react = o.react || .45, menMax = o.men ?? 4; let think = 0, tries = 0; const stamp = {}; let last = 1, kingStart = 0, menLost = 0, canLost = 0, cp = null, peak = 0;
  const near1 = (A, f = () => 1) => { let b = null, d = 1e9; for (const q of A) if (f(q)) { const k = SIM.dist(q, S); if (k < d) { d = k; b = q; } } return b; };
  while (!S.over && S.t < (o.cap || 2400)) {
    (o.step || SIM.step)(S, dt); for (const e of S.ev) { if (e.n === 'king') kingStart = S.t; if (e.n === 'mandead') menLost++; if (e.n === 'cannonbreak') canLost++; } S.ev.length = 0; peak = Math.max(peak, S.bears.length);
    if (S.level !== last) { stamp[S.level] = Math.round(S.t); last = S.level; }
    think -= dt; if (think > 0) continue; think = react * (.7 + Math.random() * .6);
    const mh = SIM.maxHp(S), n = SIM.near(S), go = (p, stop) => S.goal = { x: p.x, y: p.y, stop }, chop = () => { const t = near1(S.trees, t => t.up); if (t) S.goal = SIM.atTree(S, t); };
    if ((S.hp < mh * .7 || S.food < 40) && S.cooked) SIM.act(S, 'eat');
    const needSkin = S.skins < S.level - 1, sp = SIM.skinPrice(S.skins + 1), OH = S.oven.hp / SIM.ovenMax(S.level), fix = SIM.wallFix(S);
    if (n && n.k === 'oven' && (S.oven.fuel < 5 || OH < .7) && S.wood) SIM.act(S, S.oven.fuel < 5 ? 'fuelMax' : 'fuel1');
    if (n && n.k === 'wall') { if (!S.wall.lv && S.money >= 300) SIM.act(S, 'wall'); else if (S.wall.lv < 3 && S.wall.lv && S.wood >= C.WALL_UP[S.wall.lv]) SIM.act(S, 'upWall'); else if (fix > 1 && S.wood >= fix) SIM.act(S, 'fixWall'); }
    if (n && n.k === 'pad' && n.c && !n.c.up && S.wood >= 6) SIM.act(S, 'upCannon', n.i); else if (n && n.k === 'pad' && n.c && n.c.hp < 120 && S.wood >= 2) SIM.act(S, 'fixCannon', n.i);
    if (n && n.k === 'shop') { while (S.cooked > (S.money < C.CANNON_PRICE ? 3 : 7) && SIM.act(S, 'meat1')); if (S.oven.fuel > 3) SIM.act(S, 'woodAll'); else while (S.wood > 4 && SIM.act(S, 'wood1')); if (!S.spear) SIM.act(S, 'spear'); while (S.axes < 10 && S.money >= 10 && S.spear) SIM.act(S, 'axe'); if (needSkin && S.money >= sp) SIM.act(S, 'skin'); if (!needSkin) SIM.act(S, 'upSpear'); if (S.spear && !needSkin && S.men.length < menMax && SIM.spearPrice(S) < 2500 && S.money >= SIM.spearPrice(S)) SIM.act(S, 'spear'); }
    const upS = S.spear && S.spearLv < Math.min(5, S.level) ? C.SPEAR_UP[S.spearLv + 1] : 0, worth = S.money + S.cooked * 45 + S.wood * 100, must = needSkin ? sp : upS; if (must && worth >= must && S.oven.fuel > .6 && Math.hypot(S.x, S.y) < 700) { S.goal = SIM.atShop(); continue; }
    const ready0 = o.rush || S.level === 6 || S.built === 0 || S.t > (stamp[S.level] || 0) + (o.wait ?? 40), fp = PADS.map((p, i) => ({ ...p, i })).filter(p => !S.cannons.some(c => c.pad === p.i)).sort((a, b) => SIM.dist(a, S) - SIM.dist(b, S))[0];
    if (!must && S.spear && S.money >= C.CANNON_PRICE + (S.built === 1 && S.level < 6 && !o.rush && !o.noplan ? SIM.skinPrice(S.skins + 1) + (C.SPEAR_UP[S.spearLv + 1] || 0) : 0) && fp && ready0 && S.oven.fuel > .6 && S.hp > mh * .4) { if (n && n.k === 'pad' && !n.c) SIM.act(S, 'cannon', n.i); else go(fp, 12); continue; }
    if (n && n.k === 'shop' && S.cooked > 8) while (S.cooked > 6 && SIM.act(S, 'meat1'));
    const foe = near1(S.bears, b => SIM.dist(b, S) - b.r < 150), many = S.bears.filter(b => SIM.dist(b, S) < 190).length;
    const danger = S.bears.filter(b => SIM.dist(b, S) - b.r < (b.king ? 95 : 50));
    if (foe && S.spear && S.oven.fuel > .6) {
      const d = SIM.dist(foe, S) - foe.r;
      if (S.hp < mh * .3 && !S.cooked || many > 4) { let ax = 0, ay = 0; for (const b of S.bears) { const q = SIM.dist(b, S); if (q < 260) { ax += (S.x - b.x) / q / q; ay += (S.y - b.y) / q / q; } } const m = Math.hypot(ax, ay) || 1; const a = Math.hypot(S.x, S.y) > 1000 ? -1 : 1; S.goal = { x: S.x + ax / m * 170 * a, y: S.y + ay / m * 170 * a, stop: 3 }; continue; }
      const kingHit = foe.king && foe.atk > 0 && foe.atk < 1.3;
      if (kite && (kingHit || danger.length && !foe.king)) { let ax = 0, ay = 0; for (const b of danger.length ? danger : [foe]) { const q = SIM.dist(b, S); ax += (S.x - b.x) / q; ay += (S.y - b.y) / q; } const m = Math.hypot(ax, ay) || 1, k = kingHit ? 130 : 46; S.goal = { x: S.x + ax / m * k, y: S.y + ay / m * k, stop: 3 }; continue; }
      if (d > 50) { S.goal = { bear: foe.id, x: foe.x, y: foe.y }; continue; } S.goal = null; continue;
    }
    if (S.oven.fuel < 2.5) { if (S.wood > 2) S.goal = SIM.atOven(); else chop(); continue; }
    const thief = near1(S.bears, b => Math.hypot(b.x, b.y) < 380); if (thief && S.spear && (OH < .85 || S.level > 3 || S.wall.lv && fix > 4) && Math.hypot(S.x, S.y) < 700) { S.goal = { bear: thief.id, x: thief.x, y: thief.y }; continue; }
    if (OH < .5 && S.wood) { S.goal = SIM.atOven(); continue; }
    const king = S.bears.find(b => b.king); if (king && Math.hypot(king.x, king.y) < 750) { S.goal = { bear: king.id, x: king.x, y: king.y }; continue; }
    if (needSkin && S.money >= sp) { S.goal = SIM.atShop(); continue; }
    if (S.raw || S.oven.ready) { S.goal = SIM.atOven(); continue; }
    if (S.oven.queue && S.cooked < 4 && Math.hypot(S.x, S.y) < 120) continue;
    if (!S.wall.lv && S.money >= 300 && S.spear && S.axes) { go({ x: 300, y: 20 }, 10); continue; }
    const wantMan = S.spear && S.men.length < menMax && SIM.spearPrice(S) < 2500 && S.axes;
    if (wantMan && !needSkin && S.money >= SIM.spearPrice(S) && (S.level > 1 || S.built)) { S.goal = SIM.atShop(); continue; }
    const freeP = PADS.findIndex((p, i) => !S.cannons.some(c => c.pad === i));
    // en klog spiller gør klar (stor mur og store kanoner), før den går op i level
    const ready = o.rush || S.t > (stamp[S.level] || 0) + 200 || S.wall.lv >= Math.min(3, S.level) && S.cannons.every(c => c.up);
    if (0) { if (n && n.k === 'pad' && !n.c) SIM.act(S, 'cannon', n.i); else go(PADS[freeP], 12); continue; }
    if (S.wood >= 10 && !needSkin) { if (S.wall.lv && S.wall.lv < 3 && S.wood >= C.WALL_UP[S.wall.lv] || S.wall.lv && fix > 3) { const a = Math.atan2(S.y, S.x) + (Math.hypot(S.x, S.y) < 200 ? .2 : 0); go({ x: Math.cos(a) * 300, y: Math.sin(a) * 300 }, 10); continue; } const c = near1(S.cannons.map(c => ({ ...PADS[c.pad], c })), q => !q.c.up || q.c.hp < 120); if (c) { go(c, 42); continue; } }
    const goal2 = needSkin ? sp : wantMan ? SIM.spearPrice(S) : C.CANNON_PRICE + (S.built ? 1200 : 0); if ((S.cooked > 3 || S.wood > 3) && S.money < goal2 && worth >= goal2 && S.oven.fuel > 3) { S.goal = SIM.atShop(); continue; }
    const m = near1(S.drops, d => SIM.dist(d, S) < 500); if (m) { go(m, 5); continue; }
    if (S.cooked > 14 || S.wood + 4 > C.WOOD_CAP) { S.goal = SIM.atShop(); continue; }
    chop();
  }
  const k = S.bears.find(b => b.king); return { win: !!(S.over && S.over.win), why: S.over ? S.over.why : 'tid', t: Math.round(S.t), lv: S.level, stamp, king: kingStart ? Math.round(S.t - kingStart) : 0, kills: S.kills, men: S.men.length, menLost, canLost, peak, wall: S.wall.lv, oven: +(S.oven.hp / SIM.ovenMax(S.level)).toFixed(2), kingHp: k ? Math.round(k.hp) : 0 };
}
if (typeof module !== 'undefined') module.exports = run; else window.bot2 = run;
})();
if (typeof module !== 'undefined' && require.main === module) for (let i = 0; i < 6; i++) console.log(JSON.stringify(module.exports({ react: .8, kite: 0 })));
