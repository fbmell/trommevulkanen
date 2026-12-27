(() => {
// Prøvespiller: en bot, der spiller nogenlunde som et barn (langsomme reaktioner, går frem og tilbage)
const SIM = typeof window !== 'undefined' ? window.SIM : require('../src/sim.js'); const { C, PADS, SHOP, OVEN } = SIM;
function run(o = {}) {
  const S = o.S || SIM.create(), dt = 1 / 30; let think = 0; const stamp = {}; let minOven = 1, deaths = null; const log = {};
  let kingStart = 0, last = 1;
  while (!S.over && S.t < 3000) {
    (o.step || SIM.step)(S, dt); for (const e of S.ev) { log[e.n] = (log[e.n] || 0) + 1; if (e.n === 'level') stamp[e.n + e.n2] = 0; if (e.n === 'king') kingStart = S.t; } S.ev.length = 0;
    if (S.level !== last) { stamp[S.level] = Math.round(S.t); last = S.level; }
    minOven = Math.min(minOven, S.oven.hp / SIM.ovenMax(S.level));
    think -= dt; if (think > 0) continue; think = o.react || .7;
    const mh = SIM.maxHp(S), n = SIM.near(S), go = (p, stop) => S.goal = { x: p.x, y: p.y, stop };
    if ((S.hp < mh * .55 || S.food < 35) && S.cooked) SIM.act(S, 'eat');
    const foe = S.bears.filter(b => SIM.dist(b, S) < 230).sort((a, b) => SIM.dist(a, S) - SIM.dist(b, S))[0];
    const needSkin = S.skins < S.level - 1, sp = SIM.skinPrice(S.skins + 1);
    if (n && n.k === 'oven' && S.oven.fuel < 5 && S.wood) SIM.act(S, 'fuelMax');
    if (n && n.k === 'shop') {
      while (S.cooked > 6 && SIM.act(S, 'meat1')); 
      if (S.oven.fuel > 3) SIM.act(S, 'woodAll'); else while (S.wood > 3 && SIM.act(S, 'wood1'));
      if (!S.spear) SIM.act(S, 'spear'); while (S.axes < 6 && S.money >= 10 && S.spear) SIM.act(S, 'axe');
      if (needSkin && S.money >= sp) SIM.act(S, 'skin');
      if (S.spear && !needSkin && S.men.length < (o.men ?? S.level) && S.money >= SIM.spearPrice(S)) SIM.act(S, 'spear');
    }
    if (S.chopping !== null && !(foe && S.spear)) continue;
    if (foe && S.spear && S.hp > mh * .35 && S.oven.fuel > 1) { S.goal = { bear: foe.id, x: foe.x, y: foe.y }; continue; }
    if (foe && S.hp <= mh * .35 && S.oven.fuel > 1 && Math.hypot(S.x,S.y) > 90) { go(OVEN, 70); continue; }
    const money = S.money, wantMan = S.men.length < (o.men ?? S.level) && S.spear;
    if (S.oven.fuel < 2.5) { if (S.wood > 3) { go(OVEN, 72); continue; } const t = S.trees.filter(t => t.up).sort((a, b) => SIM.dist(a, S) - SIM.dist(b, S))[0]; if (t) go(t, 40); continue; }
    else if (needSkin && money >= sp) { go(SHOP, 70); continue; }
    else if (!needSkin && money >= C.CANNON_PRICE && S.spear && S.level < 6 && (o.rush || !wantMan)) { const i = PADS.findIndex((p, i) => !S.cannons.some(c => c.pad === i)); if (n && n.k === 'pad' && !n.c) SIM.act(S, 'cannon', n.i); else go(PADS[i], 40); continue; }
    else if (!S.wall.lv && S.level > 1 && !needSkin && money >= 300 && !o.rush) { if (n && n.k === 'wall') SIM.act(S, 'wall'); else go({ x: 300, y: 20 }, 10); continue; }
    if (S.raw || S.oven.ready) { go(OVEN, 72); continue; }
    if (S.oven.queue && Math.hypot(S.x, S.y) < 120) continue;
    const m = S.drops[0]; if (m) { go(S.drops.sort((a, b) => SIM.dist(a, S) - SIM.dist(b, S))[0], 5); continue; }
    if (S.wood + 4 > C.WOOD_CAP || (S.wood && S.level === 6 && S.money < 300 && 0)) {
      const c = !o.rush && S.cannons.find(c => !c.up); if (c && !needSkin && S.money > 200 && !wantMan) { const p = PADS[c.pad]; if (n && n.k === 'pad' && n.c === c) SIM.act(S, 'upCannon', c.pad); else go(p, 40); continue; }
      go(SHOP, 70); continue;
    }
    if (S.cooked > 8) { go(SHOP, 70); continue; }
    if (S.kingT > 0 && S.kingT < 15 || S.king) { const k = S.bears.find(b => b.king); if (k && Math.hypot(k.x, k.y) < 600) S.goal = { bear: k.id, x: k.x, y: k.y }; else go({ x: 60, y: 90 }, 10); continue; }
    const t = S.trees.filter(t => t.up).sort((a, b) => SIM.dist(a, S) - SIM.dist(b, S))[0]; if (t) go(t, 40);
  }
  if (!S.over && o.dbg) console.log(JSON.stringify({t:S.t,x:S.x,y:S.y,hp:S.hp,mh:SIM.maxHp(S),food:S.food,money:S.money,wood:S.wood,raw:S.raw,ck:S.cooked,sk:S.skins,lv:S.level,king:S.king,kt:S.kingT,fuel:S.oven.fuel,goal:S.goal,bears:S.bears.map(b=>[Math.round(b.x),Math.round(b.y),b.hp,b.tgt&&b.tgt.k,b.king]),spawnT:S.spawnT,trees:S.trees.filter(t=>t.up).length,drops:S.drops.length,drop:S.drops[0]}));
  return { win: S.over && S.over.win, why: S.over && S.over.why, t: Math.round(S.t), lv: S.level, stamp, king: kingStart ? Math.round(S.t - kingStart) : 0, kills: S.kills, men: S.men.length, minOven: +minOven.toFixed(2), kingHp: S.king ? Math.round((S.bears.find(b => b.king) || { hp: 0 }).hp) : '-' };
}
if (typeof module !== 'undefined') module.exports = run; else window.bot = run;
if (typeof module !== 'undefined' && require.main === module) for (const [name, o] of [['normal', {}], ['langsom', { react: 1.6 }], ['ingen mænd', { men: 0 }], ['skynder sig', { rush: 1, men: 0 }]]) {
  console.log('==', name); const R = Array.from({ length: 6 }, () => run(o)); R.forEach(r => console.log(JSON.stringify(r)));
}

})();
