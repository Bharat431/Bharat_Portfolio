/*! Obsidian Widow v3: spider cursor follower. No dependencies.
 *
 * Drop-in usage (plain HTML): add one script tag before the end of body, with
 *   src="obsidian-widow.js" defer data-count="1" data-exclude="#contact"
 *
 * What it does
 *  - Draws 1 glossy 3D-shaded spider (8-leg IK gait, white silk web) on one fixed canvas.
 *  - The canvas has pointer-events:none, so every button and link stays clickable.
 *  - Spiders live in DOCUMENT coordinates. When you scroll, the cursor's document position
 *    changes, so the spiders glide from section to section on their own.
 *  - Spiders never enter the excluded section(s) (default: #contact, .contact, [data-spider="off"]).
 *    Targets are clamped away from them, a soft wall pushes spiders back, and everything drawn
 *    inside an excluded section is erased as a final guarantee.
 *  - Honors prefers-reduced-motion. Elements with [data-spider-clear] clear the web when clicked.
 *
 * Options (data-attributes on the script tag, window.OBSIDIAN_WIDOW_CONFIG, or ObsidianWidow.init({...})):
 *   count            number of spiders, 1 to 6 (default 1)
 *   sectionSelector  elements that count as sections (default "header, section, footer")
 *   excludeSelector  sections the spiders must stay out of (default "#contact, .contact, [data-spider=\"off\"]")
 *   zIndex           canvas z-index (default 50)
 */
(function () {
  'use strict';

  const scriptEl = document.currentScript;
  const TAU = Math.PI * 2;

  /* ---------- spider geometry (local units, +x is forward) ---------- */
  const L1 = 36, L2 = 38, TIP = 17;
  const HIPS = [[14, 7], [9, 7.6], [4, 7.6], [-1, 7]];
  const ANG = [34, 70, 108, 146].map((d) => d * Math.PI / 180);
  const REST = [68, 66, 66, 70];
  const LX = -0.55, LY = -0.835; // world light direction, up and to the left
  const EYES = [
    [17.5, -4.6, 1.25], [18.6, -1.6, 1.7], [18.6, 1.6, 1.7], [17.5, 4.6, 1.25],
    [14.6, -3.6, 1.3], [14.6, 3.6, 1.3], [11.8, -2.6, 1.0], [11.8, 2.6, 1.0]
  ];

  const DEFAULTS = {
    count: 1,
    sectionSelector: 'header, section, footer',
    excludeSelector: '#contact, .contact, [data-spider="off"]',
    clearSelector: '[data-spider-clear]',
    zIndex: 50,
    maxThreads: 260,
    webLife: 20
  };

  function profileFor(i) {
    const p = [
      { scale: 1.0, ang: 0, rad: 0, speed: 1.0, stop: 52 },
      { scale: 0.82, ang: 2.45, rad: 130, speed: 0.92, stop: 26 },
      { scale: 0.66, ang: -2.45, rad: 210, speed: 0.84, stop: 22 }
    ];
    if (i < p.length) return p[i];
    return { scale: Math.max(0.55, 1 - i * 0.15), ang: i * 2.1, rad: 90 + i * 55, speed: 0.8, stop: 22 };
  }

  function readOptions(user) {
    const o = Object.assign({}, DEFAULTS, window.OBSIDIAN_WIDOW_CONFIG || {}, user || {});
    if (scriptEl && scriptEl.dataset) {
      const d = scriptEl.dataset;
      if (d.count) o.count = parseInt(d.count, 10) || DEFAULTS.count;
      if (d.exclude) o.excludeSelector = d.exclude;
      if (d.sections) o.sectionSelector = d.sections;
      if (d.zindex) o.zIndex = parseInt(d.zindex, 10) || DEFAULTS.zIndex;
    }
    o.count = Math.max(1, Math.min(6, o.count | 0));
    return o;
  }

  function makeSpider(i) {
    const s = {
      i, prof: profileFor(i), x: 0, y: 0, vx: 0, vy: 0, h: -0.4, tx: 0, ty: 0,
      S: 1, cosH: 1, sinH: 0, speed: 0, ready: false,
      legs: [], nodes: [], threads: [], orbs: [], lastNode: null, spinX: 0, spinY: 0,
      lag: 0, idle: 0, cool: 0
    };
    for (const side of [1, -1]) {
      for (let k = 0; k < 4; k++) {
        const hx = HIPS[k][0], hy = HIPS[k][1] * side;
        s.legs.push({
          side, k,
          group: (k + (side > 0 ? 0 : 1)) % 2, // tetrapod groups: L1 R2 L3 R4 vs R1 L2 R3 L4
          hip: [hx, hy],
          rest: [hx + Math.cos(ANG[k]) * REST[k], hy + Math.sin(ANG[k]) * REST[k] * side],
          ideal: { x: 0, y: 0 }, foot: { x: 0, y: 0 }, from: { x: 0, y: 0 }, to: { x: 0, y: 0 },
          t: 0, dur: 0.16, stepping: false, lift: 0, over: 0, reach: 0, g: {}
        });
      }
    }
    return s;
  }

  function init(user) {
    if (window.__obsidianWidow) return window.__obsidianWidow;
    const o = readOptions(user);

    const canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true');
    canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:' + o.zIndex + ';';
    document.body.appendChild(canvas);
    const ctx = canvas.getContext('2d');

    let W = 0, H = 0, dpr = 1, sv = 1, sx = 0, sy = 0;
    const spiders = [];
    for (let i = 0; i < o.count; i++) spiders.push(makeSpider(i));
    const P = { x: 0, y: 0 };
    let gLX = LX, gLY = LY;

    /* ---------- motion preference ---------- */
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    let reduced = mq.matches;
    const onMq = (e) => { reduced = e.matches; ptr.dirty = true; };
    if (mq.addEventListener) mq.addEventListener('change', onMq); else if (mq.addListener) mq.addListener(onMq);

    /* ---------- input (client coords; converted to document coords every frame) ---------- */
    const ptr = { x: 0, y: 0, active: false, dirty: false };
    let scrollDirty = false, lastScrollT = 0;
    const onPointer = (e) => { ptr.x = e.clientX; ptr.y = e.clientY; ptr.active = true; ptr.dirty = true; };
    const onScroll = () => { scrollDirty = true; lastScrollT = performance.now() / 1000; };
    window.addEventListener('pointermove', onPointer, { passive: true });
    window.addEventListener('pointerdown', onPointer, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });

    /* ---------- section zones (document coordinates) ---------- */
    let zoneEls = [], blockedEls = [], zonesAt = -10;
    let allowed = [], blocked = [];

    function refreshZoneEls(t) {
      if (t - zonesAt < 0.5) return;
      zonesAt = t;
      zoneEls = [];
      document.querySelectorAll(o.sectionSelector).forEach((el) => {
        const cs = getComputedStyle(el);
        if (cs.position === 'fixed' || cs.position === 'sticky' || cs.display === 'none' || cs.visibility === 'hidden') return;
        if (el.matches(o.excludeSelector) || el.closest(o.excludeSelector)) return;
        zoneEls.push(el);
      });
      blockedEls = Array.prototype.slice.call(document.querySelectorAll(o.excludeSelector));
    }

    function buildZones(t) {
      refreshZoneEls(t);
      const PAD = 96 * sv; // keeps the whole leg span out of excluded sections
      blocked = [];
      for (const el of blockedEls) {
        const r = el.getBoundingClientRect();
        if (r.width > 8 && r.height > 8) blocked.push({ l: r.left + sx, t: r.top + sy, r: r.right + sx, b: r.bottom + sy });
      }
      allowed = [];
      for (const el of zoneEls) {
        const r = el.getBoundingClientRect();
        if (r.width < 8 || r.height < 8) continue;
        const z = { l: r.left + sx, t: r.top + sy, r: r.right + sx, b: r.bottom + sy };
        for (const x of blocked) {
          if (x.l < z.r && x.r > z.l) {
            if (Math.abs(z.b - x.t) < 3) z.b -= PAD;
            if (Math.abs(z.t - x.b) < 3) z.t += PAD;
          }
        }
        if (z.b < z.t) { const m = (z.b + z.t) / 2; z.t = m; z.b = m; }
        allowed.push(z);
      }
      if (!allowed.length) {
        allowed.push({ l: 0, t: 0, r: document.documentElement.scrollWidth, b: document.documentElement.scrollHeight });
      }
    }

    function insideBlocked(x, y, pad) {
      for (const b of blocked) if (x > b.l - pad && x < b.r + pad && y > b.t - pad && y < b.b + pad) return true;
      return false;
    }

    // nearest point inside any allowed section, never inside an excluded one
    function clampToZones(x, y, out) {
      let bx = x, by = y, bd = Infinity;
      for (const z of allowed) {
        const cx = Math.min(Math.max(x, z.l), z.r), cy = Math.min(Math.max(y, z.t), z.b);
        const d = (cx - x) * (cx - x) + (cy - y) * (cy - y);
        if (d < bd) { bd = d; bx = cx; by = cy; }
      }
      const pad = 96 * sv;
      for (let pass = 0; pass < 2; pass++) {
        for (const b of blocked) {
          const l = b.l - pad, r = b.r + pad, tp = b.t - pad, bt = b.b + pad;
          if (bx > l && bx < r && by > tp && by < bt) {
            const dl = bx - l, dr = r - bx, du = by - tp, dd = bt - by;
            const m = Math.min(dl, dr, du, dd);
            if (m === du) by = tp; else if (m === dd) by = bt; else if (m === dl) bx = l; else bx = r;
          }
        }
      }
      out.x = bx; out.y = by;
      return out;
    }

    /* ---------- leg and body helpers ---------- */
    function toWorld(s, lx, ly, out) {
      out.x = s.x + (lx * s.cosH - ly * s.sinH) * s.S;
      out.y = s.y + (lx * s.sinH + ly * s.cosH) * s.S;
      return out;
    }

    function placeLegs(s) {
      s.cosH = Math.cos(s.h); s.sinH = Math.sin(s.h);
      for (const lg of s.legs) {
        toWorld(s, lg.rest[0], lg.rest[1], lg.ideal);
        lg.foot.x = lg.ideal.x; lg.foot.y = lg.ideal.y;
        lg.stepping = false; lg.lift = 0;
      }
    }

    function startStep(s, lg, speed) {
      lg.stepping = true; lg.t = 0;
      lg.from.x = lg.foot.x; lg.from.y = lg.foot.y;
      let tx = lg.ideal.x + s.vx * 0.2, ty = lg.ideal.y + s.vy * 0.2;
      toWorld(s, lg.hip[0], lg.hip[1], P);
      const maxR = (L1 + L2 + TIP) * s.S * 0.88;
      const dx = tx - P.x, dy = ty - P.y, d = Math.hypot(dx, dy);
      if (d > maxR) { tx = P.x + dx / d * maxR; ty = P.y + dy / d * maxR; }
      lg.to.x = tx; lg.to.y = ty;
      lg.dur = 0.11 + 0.08 * (1 - Math.min(speed / 400, 1));
    }

    /* ---------- web ---------- */
    function addThread(s, a, b, now) {
      const len = Math.hypot(b.x - a.x, b.y - a.y);
      const beads = [];
      if (len > 70) {
        const nb = Math.min(4, 1 + Math.floor(len / 95));
        for (let i = 0; i < nb; i++) beads.push({ u: 0.14 + 0.72 * ((i + Math.random() * 0.8) / nb), r: 0.9 + Math.random() * 0.9, ph: Math.random() * TAU });
      }
      s.threads.push({
        a, b, born: now, dying: 0, sag: 4 + len * 0.1, amp: 1.6 + len * 0.028,
        sp: 0.7 + Math.random() * 0.9, ph: Math.random() * TAU, grow: 0.3 + Math.random() * 0.15, beads
      });
    }

    function dropNode(s, x, y, now) {
      const n = { x, y, born: now, dying: 0 };
      if (s.lastNode) addThread(s, s.lastNode, n, now);
      const live = s.nodes.filter((m) => !m.dying);
      const m = live.length;
      if (m >= 2 && Math.random() < 0.85) addThread(s, live[m - 2], n, now);
      if (m >= 4 && Math.random() < 0.4) addThread(s, live[m - 4], n, now);
      const R = 170 * sv;
      let best = null, bd = R * R;
      for (let i = 0; i < m - 5; i++) {
        const q = live[i], d = (q.x - x) * (q.x - x) + (q.y - y) * (q.y - y);
        if (d < bd) { bd = d; best = q; }
      }
      if (best && Math.random() < 0.7) addThread(s, best, n, now);
      s.nodes.push(n);
      s.lastNode = n;
      let alive = 0;
      for (const th of s.threads) if (!th.dying) alive++;
      for (let i = 0; alive > o.maxThreads && i < s.threads.length; i++) {
        if (!s.threads[i].dying) { s.threads[i].dying = now; alive--; }
      }
    }

    function clearWeb() {
      const now = performance.now() / 1000;
      for (const s of spiders) {
        for (const th of s.threads) if (!th.dying) th.dying = now;
        for (const n of s.nodes) if (!n.dying) n.dying = now;
        for (const ob of s.orbs) if (!ob.dying) ob.dying = now;
        s.lastNode = null;
      }
    }

    function spin(s, now, speed) {
      toWorld(s, -35, 0, P);
      s.spinX = P.x; s.spinY = P.y;
      if (insideBlocked(s.spinX, s.spinY, 0)) return;
      if (!s.lastNode) { dropNode(s, s.spinX, s.spinY, now); return; }
      if (speed > 22 && Math.hypot(s.spinX - s.lastNode.x, s.spinY - s.lastNode.y) >= 56 * s.S) {
        dropNode(s, s.spinX, s.spinY, now);
      }
    }

    /* a resting spider weaves a small orb web around itself, but never near an excluded section */
    function tryOrb(s, t) {
      const R = (62 + Math.random() * 22) * s.S;
      const cx = s.x, cy = s.y;
      for (const b of blocked) {
        if (cx + R + 24 > b.l && cx - R - 24 < b.r && cy + R + 24 > b.t && cy - R - 24 < b.b) return;
      }
      let live = 0;
      for (const q of spiders) {
        for (const ob of q.orbs) {
          if (ob.dying) continue;
          live++;
          if (Math.hypot(ob.cx - cx, ob.cy - cy) < (ob.r + R) * 0.8) return;
        }
      }
      if (live >= 4) return;
      const n = 9, rad = [], a0 = Math.random() * TAU;
      for (let i = 0; i < n; i++) rad.push({ a: a0 + i / n * TAU + (Math.random() - 0.5) * 0.22, r: R * (0.88 + Math.random() * 0.2) });
      s.orbs.push({ cx, cy, r: R, born: t, dying: 0, n, rad, rings: 5, ph: Math.random() * TAU });
    }

    /* ---------- simulation ---------- */
    const goal = { x: 0, y: 0 };

    function updateSpider(s, dt, t, base, hop) {
      let gx = base.x, gy = base.y;
      if (s.prof.rad > 0) {
        const a = s.prof.ang + Math.sin(t * 0.4 + s.i) * 0.35;
        gx += Math.cos(a) * s.prof.rad * sv;
        gy += Math.sin(a) * s.prof.rad * sv;
      }
      clampToZones(gx, gy, goal);

      if (!s.ready) {
        s.ready = true;
        s.x = goal.x; s.y = goal.y + (s.i + 1) * 30 * sv; s.tx = goal.x; s.ty = goal.y;
        s.h = -0.4 + s.i;
        placeLegs(s);
      }

      // smoothed goal: no jerk when the clamp target jumps between sections
      const ks = 1 - Math.exp(-dt * 12);
      s.tx += (goal.x - s.tx) * ks;
      s.ty += (goal.y - s.ty) * ks;

      if (reduced) {
        s.speed = 0;
        if (hop) {
          const dx = goal.x - s.x, dy = goal.y - s.y, d = Math.hypot(dx, dy) || 1;
          const stop = (56 + s.i * 34) * sv;
          if (d > stop) { s.x = goal.x - dx / d * stop; s.y = goal.y - dy / d * stop; }
          s.h = Math.atan2(dy, dx); s.vx = 0; s.vy = 0;
          s.tx = goal.x; s.ty = goal.y;
          placeLegs(s);
        }
        s.cosH = Math.cos(s.h); s.sinH = Math.sin(s.h);
        return;
      }

      const dx = s.tx - s.x, dy = s.ty - s.y, dist = Math.hypot(dx, dy);
      const stop = s.prof.stop * sv;
      // longer trips (for example across sections) get a speed boost, capped so the gait stays believable
      const maxV = Math.min(700, 360 + dist * 0.35) * s.prof.speed * sv;
      const want = Math.max(0, Math.min(maxV, (dist - stop) * 4.2));
      const ux = dist > 0.001 ? dx / dist : 0, uy = dist > 0.001 ? dy / dist : 0;
      const k = 1 - Math.exp(-dt * 5);
      s.vx += (ux * want - s.vx) * k;
      s.vy += (uy * want - s.vy) * k;

      // keep spiders from stacking on each other
      for (const q of spiders) {
        if (q === s) continue;
        const ddx = s.x - q.x, ddy = s.y - q.y, dd = Math.hypot(ddx, ddy) || 1;
        const minD = (s.S + q.S) * 38;
        if (dd < minD) {
          const f = (minD - dd) / minD * 260 * sv;
          s.vx += ddx / dd * f * dt; s.vy += ddy / dd * f * dt;
        }
      }

      s.x += s.vx * dt; s.y += s.vy * dt;

      // soft wall around excluded sections
      const wm = 60 * sv, kw = 1 - Math.exp(-dt * 10);
      for (const b of blocked) {
        const l = b.l - wm, r = b.r + wm, tp = b.t - wm, bt = b.b + wm;
        if (s.x > l && s.x < r && s.y > tp && s.y < bt) {
          const dl = s.x - l, dr = r - s.x, du = s.y - tp, dd = bt - s.y;
          const m = Math.min(dl, dr, du, dd);
          if (m === du) { s.y += (tp - s.y) * kw; if (s.vy > 0) s.vy *= 0.8; }
          else if (m === dd) { s.y += (bt - s.y) * kw; if (s.vy < 0) s.vy *= 0.8; }
          else if (m === dl) { s.x += (l - s.x) * kw; if (s.vx > 0) s.vx *= 0.8; }
          else { s.x += (r - s.x) * kw; if (s.vx < 0) s.vx *= 0.8; }
        }
      }

      const speed = Math.hypot(s.vx, s.vy);
      s.speed = speed;
      const th = speed > 16 ? Math.atan2(s.vy, s.vx) : (dist > stop * 0.6 ? Math.atan2(dy, dx) : s.h);
      let diff = th - s.h;
      diff = Math.atan2(Math.sin(diff), Math.cos(diff));
      s.h += diff * (1 - Math.exp(-dt * (speed > 16 ? 9 : 4)));
      s.cosH = Math.cos(s.h); s.sinH = Math.sin(s.h);
      // the abdomen swings out opposite to a turn, then settles
      const lagT = -Math.max(-0.35, Math.min(0.35, diff * 0.8)) * Math.min(1, speed / 120);
      s.lag += (lagT - s.lag) * (1 - Math.exp(-dt * 5));
      // resting for a moment: weave an orb web
      s.idle = speed < 28 ? s.idle + dt : 0;
      s.cool = Math.max(0, s.cool - dt);
      if (s.idle > 1.0 && s.cool === 0) { tryOrb(s, t); s.cool = 5; s.idle = 0; }

      /* alternating tetrapod gait */
      for (const lg of s.legs) toWorld(s, lg.rest[0], lg.rest[1], lg.ideal);
      let stA = false, stB = false;
      for (const lg of s.legs) if (lg.stepping) { if (lg.group === 0) stA = true; else stB = true; }
      const thr = (20 + Math.min(speed, 380) * 0.05) * s.S;
      const hard = (L1 + L2 + TIP) * s.S * 0.93;
      const needs = [];
      for (const lg of s.legs) {
        if (lg.stepping) continue;
        lg.over = Math.hypot(lg.foot.x - lg.ideal.x, lg.foot.y - lg.ideal.y);
        toWorld(s, lg.hip[0], lg.hip[1], P);
        lg.reach = Math.hypot(lg.foot.x - P.x, lg.foot.y - P.y);
        needs.push(lg);
      }
      needs.sort((a, b) => b.over - a.over);
      for (const lg of needs) {
        const other = lg.group === 0 ? stB : stA;
        const same = lg.group === 0 ? stA : stB;
        const forced = lg.reach > hard;
        const go = lg.over > thr || forced || (same && lg.over > thr * 0.4);
        if (go && (!other || forced)) {
          startStep(s, lg, speed);
          if (lg.group === 0) stA = true; else stB = true;
        }
      }
      for (const lg of s.legs) {
        if (!lg.stepping) continue;
        lg.t += dt / lg.dur;
        if (lg.t >= 1) {
          lg.stepping = false; lg.lift = 0;
          lg.foot.x = lg.to.x; lg.foot.y = lg.to.y;
        } else {
          const e = lg.t * lg.t * (3 - 2 * lg.t);
          lg.foot.x = lg.from.x + (lg.to.x - lg.from.x) * e;
          lg.foot.y = lg.from.y + (lg.to.y - lg.from.y) * e;
          lg.lift = Math.sin(Math.PI * lg.t);
        }
      }
      spin(s, t, speed);
    }

    /* two-bone IK plus a tapered tarsus tip */
    function solveLeg(s, lg) {
      toWorld(s, lg.hip[0], lg.hip[1], P);
      const hx = P.x, hy = P.y, fx = lg.foot.x, fy = lg.foot.y;
      const l1 = L1 * s.S, l2 = L2 * s.S, tip = TIP * s.S;
      const dx = fx - hx, dy = fy - hy, d = Math.hypot(dx, dy) || 1;
      let ax = fx - dx / d * tip, ay = fy - dy / d * tip;
      let ad = Math.hypot(ax - hx, ay - hy) || 1;
      const maxd = (l1 + l2) * 0.995;
      if (ad > maxd) { const k = maxd / ad; ax = hx + (ax - hx) * k; ay = hy + (ay - hy) * k; ad = maxd; }
      // a foot tucked under its hip would make the knee solve blow up (division by a tiny distance),
      // so keep the ankle at a believable minimum distance, pushed out along the leg's outward side
      const minD = (l1 + l2) * 0.34;
      if (ad < minD) {
        let ux = ax - hx, uy = ay - hy;
        const ul = Math.hypot(ux, uy);
        if (ul > 0.5) { ux /= ul; uy /= ul; }
        else {
          const oc = lg.side * -s.sinH, os = lg.side * s.cosH; // sideways of the body
          ux = oc; uy = os;
        }
        ax = hx + ux * minD; ay = hy + uy * minD; ad = minD;
      }
      const a = (l1 * l1 - l2 * l2 + ad * ad) / (2 * ad);
      const h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
      const ex = (ax - hx) / ad, ey = (ay - hy) / ad;
      const mx = hx + ex * a, my = hy + ey * a;
      const k1x = mx - ey * h, k1y = my + ex * h, k2x = mx + ey * h, k2y = my - ex * h;
      const d1 = (k1x - s.x) * (k1x - s.x) + (k1y - s.y) * (k1y - s.y);
      const d2 = (k2x - s.x) * (k2x - s.x) + (k2y - s.y) * (k2y - s.y);
      const g = lg.g;
      g.hx = hx; g.hy = hy; g.ax = ax; g.ay = ay; g.fx = fx; g.fy = fy;
      if (d1 > d2) { g.kx = k1x; g.ky = k1y; } else { g.kx = k2x; g.ky = k2y; }
    }

    /* ---------- drawing ---------- */
    const SKX = 0.62, SKY = 0.92; // how far a shadow slides per unit of height above the floor

    // tapered, gently bowed limb outline
    function taper(c, ax, ay, bx, by, w0, w1, bow, begin) {
      const dx = bx - ax, dy = by - ay, d = Math.hypot(dx, dy) || 1;
      const nx = -dy / d, ny = dx / d, N = 7, pts = [];
      for (let i = 0; i <= N; i++) {
        const t = i / N, w = (w0 + (w1 - w0) * t) / 2, off = bow * Math.sin(Math.PI * t);
        const cx = ax + dx * t + nx * off, cy = ay + dy * t + ny * off;
        pts.push(cx + nx * w, cy + ny * w, cx - nx * w, cy - ny * w);
      }
      if (begin) c.beginPath();
      c.moveTo(pts[0], pts[1]);
      for (let i = 1; i <= N; i++) c.lineTo(pts[i * 4], pts[i * 4 + 1]);
      for (let i = N; i >= 0; i--) c.lineTo(pts[i * 4 + 2], pts[i * 4 + 3]);
      c.closePath();
    }

    function chitin(ax, ay, bx, by, w0, w1, bow, awayX, awayY) {
      const dx = bx - ax, dy = by - ay, d = Math.hypot(dx, dy) || 1;
      const nx = -dy / d, ny = dx / d;
      const mx = (ax + bx) / 2, my = (ay + by) / 2;
      if (awayX !== undefined && (mx - awayX) * nx + (my - awayY) * ny < 0) bow = -bow;
      const nl = nx * gLX + ny * gLY < 0 ? -1 : 1; // sign that makes the normal face the light
      const w = (w0 + w1) / 2;
      const g = ctx.createLinearGradient(mx + nx * nl * w / 2, my + ny * nl * w / 2, mx - nx * nl * w / 2, my - ny * nl * w / 2);
      g.addColorStop(0, '#6a7494');
      g.addColorStop(0.2, '#2d3144');
      g.addColorStop(0.58, '#0e0f15');
      g.addColorStop(1, '#030305');
      taper(ctx, ax, ay, bx, by, w0, w1, bow, true);
      ctx.fillStyle = g;
      ctx.fill();
      ctx.lineWidth = 0.6;
      ctx.strokeStyle = 'rgba(0,0,0,0.55)';
      ctx.lineJoin = 'round';
      ctx.stroke();
      // glossy streak riding the lit side of the bowed centre line
      ctx.beginPath();
      for (let i = 0; i <= 8; i++) {
        const t = 0.1 + 0.78 * (i / 8), wt = w0 + (w1 - w0) * t;
        const off = bow * Math.sin(Math.PI * t) + nl * wt * 0.2;
        const px = ax + dx * t + nx * off, py = ay + dy * t + ny * off;
        if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py);
      }
      ctx.lineCap = 'round';
      ctx.strokeStyle = 'rgba(190,200,235,0.22)';
      ctx.lineWidth = Math.max(0.8, w * 0.36);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(240,244,255,0.6)';
      ctx.lineWidth = Math.max(0.45, w * 0.13);
      ctx.stroke();
    }

    function hairs(ax, ay, bx, by, w0, w1, bow, seed, n, len) {
      const dx = bx - ax, dy = by - ay, d = Math.hypot(dx, dy) || 1;
      const ux = dx / d, uy = dy / d, nx = -uy, ny = ux;
      ctx.strokeStyle = 'rgba(165,175,215,0.34)';
      ctx.lineWidth = 0.6; ctx.lineCap = 'round';
      ctx.beginPath();
      for (let j = 0; j < n; j++) {
        const t = 0.16 + 0.72 * ((j + 0.5) / n);
        const r = Math.sin(seed * 12.9898 + j * 78.233) * 43758.5453, f = r - Math.floor(r);
        const sd = f > 0.5 ? 1 : -1, w = (w0 + (w1 - w0) * t) / 2, off = bow * Math.sin(Math.PI * t);
        const px = ax + dx * t + nx * off + nx * sd * w * 0.92, py = ay + dy * t + ny * off + ny * sd * w * 0.92;
        ctx.moveTo(px, py);
        ctx.lineTo(px + (nx * sd + ux) * len * 0.7, py + (ny * sd + uy) * len * 0.7);
      }
      ctx.stroke();
    }

    function joint(x, y, r) {
      const g = ctx.createRadialGradient(x + gLX * r * 0.45, y + gLY * r * 0.45, r * 0.05, x, y, r);
      g.addColorStop(0, '#8e97b8');
      g.addColorStop(0.35, '#2a2e3e');
      g.addColorStop(1, '#07080b');
      ctx.beginPath(); ctx.arc(x, y, r, 0, TAU);
      ctx.fillStyle = g; ctx.fill();
      ctx.beginPath(); ctx.arc(x + gLX * r * 0.45, y + gLY * r * 0.45, r * 0.2, 0, TAU);
      ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.fill();
    }

    function drawLeg(s, lg) {
      const g = lg.g, S = s.S, L = lg.lift, seed = lg.k * 2 + (lg.side > 0 ? 0 : 1) + 1;
      gLX = LX; gLY = LY;
      const wl = 1 + L * 0.05;
      chitin(g.hx, g.hy, g.kx, g.ky, 6.9 * S * wl, 5.2 * S, 2.4 * S, s.x, s.y);
      chitin(g.kx, g.ky, g.ax, g.ay, 5.2 * S, 3.3 * S, 1.2 * S, s.x, s.y);
      chitin(g.ax, g.ay, g.fx, g.fy, 3.4 * S, 0.6 * S, 0.6 * S, s.x, s.y);
      hairs(g.hx, g.hy, g.kx, g.ky, 7.6 * S, 5.6 * S, 0, seed, 3, 2.6 * S);
      hairs(g.kx, g.ky, g.ax, g.ay, 5.6 * S, 3.5 * S, 0, seed + 9, 4, 2.4 * S);
      hairs(g.ax, g.ay, g.fx, g.fy, 3.4 * S, 0.6 * S, 0, seed + 17, 2, 2.0 * S);
      joint(g.kx, g.ky, 3.1 * S);
      joint(g.ax, g.ay, 1.7 * S);
    }

    function drawShadow(s) {
      const OFF = 6000, S = s.S;
      ctx.save();
      ctx.translate(-OFF, 0);
      ctx.fillStyle = '#000';
      ctx.shadowColor = 'rgba(0,0,0,0.78)';
      ctx.shadowOffsetX = OFF * dpr;
      ctx.shadowOffsetY = 0;
      // each limb joint casts from its own height, so raised knees throw longer shadows
      for (const lg of s.legs) {
        const g = lg.g, L = lg.lift;
        const hH = 9 * S, kH = (17 + L * 9) * S, aH = (5 + L * 7) * S, fH = L * 7 * S;
        ctx.shadowBlur = (3 + L * 3) * dpr;
        taper(ctx, g.hx + SKX * hH, g.hy + SKY * hH, g.kx + SKX * kH, g.ky + SKY * kH, 7 * S, 5.2 * S, 0, true); ctx.fill();
        taper(ctx, g.kx + SKX * kH, g.ky + SKY * kH, g.ax + SKX * aH, g.ay + SKY * aH, 5.2 * S, 3.2 * S, 0, true); ctx.fill();
        taper(ctx, g.ax + SKX * aH, g.ay + SKY * aH, g.fx + SKX * fH, g.fy + SKY * fH, 3 * S, 0.6 * S, 0, true); ctx.fill();
      }
      // body shadows
      const bodyH = [[-15, 15], [8, 12]];
      for (let pass = 0; pass < 2; pass++) {
        ctx.shadowBlur = (pass ? 24 : 11) * dpr;
        ctx.shadowColor = pass ? 'rgba(0,0,0,0.38)' : 'rgba(0,0,0,0.7)';
        for (let i = 0; i < 2; i++) {
          toWorld(s, bodyH[i][0], 0, P);
          const h = bodyH[i][1] * S;
          ctx.save();
          ctx.translate(P.x + SKX * h, P.y + SKY * h);
          ctx.rotate(s.h); ctx.scale(S, S);
          ctx.beginPath();
          if (i === 0) ctx.ellipse(0, 0, 19, 16, 0, 0, TAU); else ctx.ellipse(0, 0, 12, 10, 0, 0, TAU);
          ctx.fill();
          ctx.restore();
        }
      }
      ctx.restore();
      // tight contact shadow under every planted foot
      ctx.fillStyle = 'rgba(0,0,0,0.42)';
      for (const lg of s.legs) {
        if (lg.lift > 0.15) continue;
        ctx.beginPath(); ctx.ellipse(lg.foot.x + 0.6 * S, lg.foot.y + 0.9 * S, 2.3 * S, 1.6 * S, 0, 0, TAU); ctx.fill();
      }
    }

    function ptOn(kind, rx, ry, th) {
      const u = Math.cos(th), v = Math.sin(th);
      if (kind === 'a') return [rx * u * (u < 0 ? 1.1 : 1), ry * v * (1 + 0.1 * u)];
      return [rx * u * (u > 0 ? 1.14 : 1), ry * v * (1 - 0.22 * Math.max(0, u))];
    }

    function bodyPath(cx, cy, rx, ry, kind) {
      ctx.beginPath();
      for (let i = 0; i <= 44; i++) {
        const p = ptOn(kind, rx, ry, i / 44 * TAU);
        if (i) ctx.lineTo(cx + p[0], cy + p[1]); else ctx.moveTo(cx + p[0], cy + p[1]);
      }
      ctx.closePath();
    }

    function shell(cx, cy, rx, ry, kind, lx, ly) {
      bodyPath(cx, cy, rx, ry, kind);
      const g = ctx.createRadialGradient(cx + lx * rx * 0.4, cy + ly * ry * 0.4, 1.2, cx + lx * rx * 0.1, cy + ly * ry * 0.1, rx * 1.3);
      g.addColorStop(0, '#5f6682');
      g.addColorStop(0.14, '#2c3042');
      g.addColorStop(0.46, '#0e0f16');
      g.addColorStop(1, '#020203');
      ctx.fillStyle = g;
      ctx.fill();
    }

    function gloss(cx, cy, rx, ry, lx, ly) {
      // soft broad highlight
      const hx = cx + lx * rx * 0.5, hy = cy + ly * ry * 0.5;
      ctx.save();
      ctx.translate(hx, hy);
      ctx.rotate(Math.atan2(ly, lx) + Math.PI / 2);
      ctx.scale(1, 0.5);
      const sg = ctx.createRadialGradient(0, 0, 0, 0, 0, rx * 0.46);
      sg.addColorStop(0, 'rgba(255,255,255,0.7)');
      sg.addColorStop(0.2, 'rgba(225,232,255,0.34)');
      sg.addColorStop(0.6, 'rgba(180,190,255,0.08)');
      sg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = sg;
      ctx.beginPath(); ctx.arc(0, 0, rx * 0.46, 0, TAU); ctx.fill();
      ctx.restore();
      // window reflection: the crisp bright streak that makes a surface look wet
      ctx.save();
      ctx.translate(cx + lx * rx * 0.4, cy + ly * ry * 0.4);
      ctx.rotate(Math.atan2(ly, lx) + Math.PI / 2);
      const wg = ctx.createLinearGradient(-rx * 0.32, 0, rx * 0.32, 0);
      wg.addColorStop(0, 'rgba(255,255,255,0)');
      wg.addColorStop(0.35, 'rgba(235,241,255,0.8)');
      wg.addColorStop(0.7, 'rgba(235,241,255,0.55)');
      wg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = wg;
      ctx.beginPath(); ctx.ellipse(0, 0, rx * 0.32, ry * 0.075, 0, 0, TAU); ctx.fill();
      ctx.globalAlpha = 0.28;
      ctx.beginPath(); ctx.ellipse(0, -ry * 0.2, rx * 0.2, ry * 0.035, 0, 0, TAU); ctx.fill();
      ctx.restore();
      // specular pin-point
      ctx.beginPath(); ctx.arc(hx, hy, 1.15, 0, TAU);
      ctx.fillStyle = 'rgba(255,255,255,0.96)'; ctx.fill();
    }

    function drawAbdomen(lx, ly, t) {
      const cx = -15, cy = 0, rx = 19, ry = 16;
      shell(cx, cy, rx, ry, 'a', lx, ly);
      ctx.save();
      ctx.clip(); // clip to the abdomen outline
      // cool sky light on the shadow side
      const rr = ctx.createRadialGradient(cx - lx * rx * 1.05, cy - ly * ry * 1.05, 0, cx - lx * rx * 1.05, cy - ly * ry * 1.05, rx * 0.85);
      rr.addColorStop(0, 'rgba(120,140,255,0.34)');
      rr.addColorStop(0.5, 'rgba(120,140,255,0.07)');
      rr.addColorStop(1, 'rgba(120,140,255,0)');
      ctx.fillStyle = rr; ctx.fillRect(cx - rx * 1.4, cy - ry * 1.4, rx * 2.8, ry * 2.8);
      // crimson light bounced up from the hourglass
      const wb = ctx.createRadialGradient(cx - lx * rx * 0.2, cy - ly * ry * 0.2, 0, cx - lx * rx * 0.2, cy - ly * ry * 0.2, rx * 0.8);
      wb.addColorStop(0, 'rgba(229,72,77,0.07)');
      wb.addColorStop(1, 'rgba(229,72,77,0)');
      ctx.fillStyle = wb; ctx.fillRect(cx - rx * 1.4, cy - ry * 1.4, rx * 2.8, ry * 2.8);

      // hourglass emblem
      const pulse = reduced ? 0.5 : (Math.sin(t * 2.2) * 0.5 + 0.5);
      const amb = ctx.createRadialGradient(cx, cy, 0, cx, cy, 12);
      amb.addColorStop(0, 'rgba(229,72,77,0.2)');
      amb.addColorStop(1, 'rgba(229,72,77,0)');
      ctx.fillStyle = amb; ctx.beginPath(); ctx.arc(cx, cy, 12, 0, TAU); ctx.fill();
      ctx.save();
      ctx.translate(cx + 0.5, cy);
      const hl = 9, hw = 6.4, wz = 1.2;
      ctx.beginPath();
      ctx.moveTo(-hl, -hw);
      ctx.quadraticCurveTo(-hl * 0.3, -wz * 1.2, 0, -wz);
      ctx.quadraticCurveTo(hl * 0.3, -wz * 1.2, hl, -hw);
      ctx.quadraticCurveTo(hl + 1.5, 0, hl, hw);
      ctx.quadraticCurveTo(hl * 0.3, wz * 1.2, 0, wz);
      ctx.quadraticCurveTo(-hl * 0.3, wz * 1.2, -hl, hw);
      ctx.quadraticCurveTo(-hl - 1.5, 0, -hl, -hw);
      ctx.closePath();
      const eg = ctx.createLinearGradient(lx * hw, ly * hw, -lx * hw, -ly * hw);
      eg.addColorStop(0, '#FF9396');
      eg.addColorStop(0.5, '#E5484D');
      eg.addColorStop(1, '#9E2029');
      ctx.fillStyle = eg;
      ctx.lineJoin = 'round';
      ctx.shadowColor = '#E5484D';
      ctx.shadowBlur = (6 + pulse * 4) * dpr; ctx.fill();
      ctx.shadowBlur = (3 + pulse * 2) * dpr; ctx.fill();
      ctx.shadowBlur = 0; ctx.shadowColor = 'transparent';
      ctx.strokeStyle = 'rgba(229,72,77,0.9)'; ctx.lineWidth = 0.7; ctx.stroke();
      ctx.clip(); // glassy sheen only inside the emblem
      const sh = ctx.createLinearGradient(lx * hw, ly * hw, 0, 0);
      sh.addColorStop(0, 'rgba(255,255,255,0.45)');
      sh.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = sh; ctx.fillRect(-hl - 2, -hw - 1, hl * 2 + 4, hw * 2 + 2);
      ctx.restore();

      gloss(cx, cy, rx, ry, lx, ly);
      // fresnel edge: bright on the lit rim, cool blue on the far rim
      bodyPath(cx, cy, rx, ry, 'a');
      const fg = ctx.createLinearGradient(cx + lx * rx, cy + ly * ry, cx - lx * rx, cy - ly * ry);
      fg.addColorStop(0, 'rgba(255,255,255,0.2)');
      fg.addColorStop(0.5, 'rgba(255,255,255,0)');
      fg.addColorStop(1, 'rgba(130,150,255,0.45)');
      ctx.strokeStyle = fg; ctx.lineWidth = 2.2; ctx.stroke();
      ctx.restore();
      // spinnerets at the rear tip
      for (const sd of [-1, 1]) {
        ctx.beginPath(); ctx.ellipse(cx - rx * 1.1 + 0.8, sd * 1.5, 1.9, 1.25, 0, 0, TAU);
        ctx.fillStyle = '#14161e'; ctx.fill();
        ctx.beginPath(); ctx.arc(cx - rx * 1.1 + 0.1, sd * 1.3, 0.45, 0, TAU);
        ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.fill();
      }
    }

    function drawCeph(lx, ly) {
      const cx = 8, cy = 0, rx = 12, ry = 10;
      shell(cx, cy, rx, ry, 'c', lx, ly);
      ctx.save();
      ctx.clip();
      const rr = ctx.createRadialGradient(cx - lx * rx * 1.05, cy - ly * ry * 1.05, 0, cx - lx * rx * 1.05, cy - ly * ry * 1.05, rx * 0.8);
      rr.addColorStop(0, 'rgba(120,140,255,0.32)');
      rr.addColorStop(0.5, 'rgba(120,140,255,0.06)');
      rr.addColorStop(1, 'rgba(120,140,255,0)');
      ctx.fillStyle = rr; ctx.fillRect(cx - rx * 1.4, cy - ry * 1.4, rx * 2.8, ry * 2.8);
      // carapace grooves: central fovea and radiating striae
      ctx.lineCap = 'round';
      for (const [ang, ln] of [[0, 4.6], [0.72, 6.4], [-0.72, 6.4], [1.35, 6], [-1.35, 6], [2.1, 5], [-2.1, 5]]) {
        const x0 = cx - 1.5, x1 = x0 + Math.cos(ang) * ln, y1 = Math.sin(ang) * ln * 0.9;
        ctx.strokeStyle = 'rgba(0,0,0,0.65)'; ctx.lineWidth = 0.9;
        ctx.beginPath(); ctx.moveTo(x0, 0); ctx.lineTo(x1, y1); ctx.stroke();
        ctx.strokeStyle = 'rgba(255,255,255,0.1)'; ctx.lineWidth = 0.5;
        ctx.beginPath(); ctx.moveTo(x0 + lx * 0.8, ly * 0.8); ctx.lineTo(x1 + lx * 0.8, y1 + ly * 0.8); ctx.stroke();
      }
      gloss(cx, cy, rx, ry, lx, ly);
      bodyPath(cx, cy, rx, ry, 'c');
      const fg = ctx.createLinearGradient(cx + lx * rx, cy + ly * ry, cx - lx * rx, cy - ly * ry);
      fg.addColorStop(0, 'rgba(255,255,255,0.18)');
      fg.addColorStop(0.5, 'rgba(255,255,255,0)');
      fg.addColorStop(1, 'rgba(130,150,255,0.42)');
      ctx.strokeStyle = fg; ctx.lineWidth = 2; ctx.stroke();
      ctx.restore();
      // fine bristles around the carapace edge
      ctx.strokeStyle = 'rgba(195,203,235,0.3)'; ctx.lineWidth = 0.5;
      ctx.beginPath();
      for (let i = 0; i < 30; i++) {
        const th = i / 30 * TAU, p = ptOn('c', rx, ry, th), p2 = ptOn('c', rx + 2.1, ry + 2.1, th);
        ctx.moveTo(cx + p[0], cy + p[1]); ctx.lineTo(cx + p2[0], cy + p2[1]);
      }
      ctx.stroke();
    }

    const EYES = [
      [17.8, -4.7, 1.3], [19, -1.7, 1.8], [19, 1.7, 1.8], [17.8, 4.7, 1.3],
      [14.8, -3.7, 1.35], [14.8, 3.7, 1.35], [12, -2.7, 1.05], [12, 2.7, 1.05]
    ];

    function drawBody(s, t) {
      const lx = LX * s.cosH + LY * s.sinH, ly = -LX * s.sinH + LY * s.cosH;
      gLX = lx; gLY = ly;
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate(s.h);
      ctx.scale(s.S, s.S);

      // abdomen lags behind turns and breathes
      ctx.save();
      const c = Math.cos(s.lag), sn = Math.sin(s.lag), br = reduced ? 1 : 1 + 0.012 * Math.sin(t * 2.6 + s.i);
      ctx.translate(-4, 0); ctx.rotate(s.lag); ctx.scale(br, br); ctx.translate(4, 0);
      drawAbdomen(lx * c + ly * sn, -lx * sn + ly * c, t);
      ctx.restore();

      // pedicel joining the two halves
      ctx.beginPath(); ctx.ellipse(-3.5, 0, 3.6, 2.8, 0, 0, TAU);
      ctx.fillStyle = '#0b0c11'; ctx.fill();

      // chelicerae sit under the face, fangs tipped in crimson
      for (const sd of [-1, 1]) {
        chitin(19.5, 2.7 * sd, 25.2, 2.5 * sd, 5.2, 3.6, 0, 0, 0);
        ctx.beginPath(); ctx.moveTo(25, 2.3 * sd); ctx.quadraticCurveTo(28.2, 2.4 * sd, 28.6, 1.4 * sd);
        ctx.strokeStyle = '#8a2228'; ctx.lineWidth = 1.2; ctx.lineCap = 'round'; ctx.stroke();
      }
      // pedipalps
      for (const sd of [-1, 1]) {
        chitin(18, 4.6 * sd, 25.8, 7.6 * sd, 3.9, 2.8, 0.8, 0, 0);
        chitin(25.8, 7.6 * sd, 31, 4.8 * sd, 2.8, 1.5, 0.6, 0, 0);
        joint(25.8, 7.6 * sd, 1.9);
      }

      drawCeph(lx, ly);

      for (const e of EYES) {
        const ex = e[0], ey = e[1], er = e[2];
        ctx.beginPath(); ctx.arc(ex, ey, er * 1.3, 0, TAU);
        ctx.fillStyle = '#0a0506'; ctx.fill();
        const eg = ctx.createRadialGradient(ex + lx * er * 0.3, ey + ly * er * 0.3, 0, ex, ey, er);
        eg.addColorStop(0, '#ff7f85');
        eg.addColorStop(0.45, '#c0313a');
        eg.addColorStop(1, '#3a0c10');
        ctx.shadowColor = '#E5484D'; ctx.shadowBlur = 5 * dpr;
        ctx.beginPath(); ctx.arc(ex, ey, er, 0, TAU);
        ctx.fillStyle = eg; ctx.fill();
        ctx.shadowBlur = 0; ctx.shadowColor = 'transparent';
        const glint = reduced ? 0.9 : 0.6 + 0.4 * Math.sin(t * 3 + ex * 3 + ey);
        ctx.beginPath(); ctx.arc(ex + lx * er * 0.42, ey + ly * er * 0.42, er * 0.28, 0, TAU);
        ctx.fillStyle = 'rgba(255,240,240,' + glint.toFixed(2) + ')'; ctx.fill();
      }
      ctx.restore();
    }

    /* ---------- silk ---------- */
    const SILK = 'rgba(255,255,255,0.22)';

    function lifeAlpha(x, now) {
      if (x.dying) { const f = (now - x.dying) / 0.7; return f >= 1 ? -1 : 1 - f; }
      const age = now - x.born;
      if (age > o.webLife) { const f = (age - o.webLife) / 4; return f >= 1 ? -1 : 1 - f; }
      return 1;
    }

    function silkStyle(alpha, base) {
      return alpha === 1 && base === 0.22 ? SILK : 'rgba(255,255,255,' + (base * alpha).toFixed(3) + ')';
    }

    function drawThread(th, now, alpha) {
      const a = th.a, b = th.b;
      let g = reduced ? 1 : Math.min(1, (now - th.born) / th.grow);
      g = 1 - (1 - g) * (1 - g);
      const ex = a.x + (b.x - a.x) * g, ey = a.y + (b.y - a.y) * g;
      const dx = ex - a.x, dy = ey - a.y, d = Math.hypot(dx, dy) || 1;
      const nx = -dy / d, ny = dx / d;
      const sw = reduced ? 0 : Math.sin(now * th.sp + th.ph) * th.amp;
      const cx = (a.x + ex) / 2 + nx * sw, cy = (a.y + ey) / 2 + ny * sw + th.sag * g;
      ctx.lineCap = 'round';
      ctx.lineWidth = 0.9;
      ctx.strokeStyle = silkStyle(alpha, 0.22);
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.quadraticCurveTo(cx, cy, ex, ey); ctx.stroke();
      // a second, finer strand makes the thread read as twisted silk
      ctx.lineWidth = 0.5;
      ctx.strokeStyle = silkStyle(alpha, 0.1);
      ctx.beginPath();
      ctx.moveTo(a.x + nx * 0.8, a.y + ny * 0.8);
      ctx.quadraticCurveTo(cx + nx * 1.7, cy + ny * 1.7, ex + nx * 0.8, ey + ny * 0.8);
      ctx.stroke();
      for (const bd of th.beads) {
        if (bd.u > g) continue;
        const u = bd.u, iu = 1 - u;
        const px = iu * iu * a.x + 2 * iu * u * cx + u * u * ex, py = iu * iu * a.y + 2 * iu * u * cy + u * u * ey;
        const tw = reduced ? 0.6 : 0.5 + 0.5 * Math.sin(now * 1.7 + bd.ph);
        ctx.beginPath(); ctx.arc(px, py, bd.r, 0, TAU);
        ctx.fillStyle = 'rgba(255,255,255,' + (0.1 * alpha).toFixed(3) + ')'; ctx.fill();
        ctx.lineWidth = 0.5; ctx.strokeStyle = 'rgba(255,255,255,' + (0.22 * alpha).toFixed(3) + ')'; ctx.stroke();
        ctx.beginPath(); ctx.arc(px + LX * bd.r * 0.4, py + LY * bd.r * 0.4, bd.r * 0.32, 0, TAU);
        ctx.fillStyle = 'rgba(255,255,255,' + ((0.35 + 0.5 * tw) * alpha).toFixed(3) + ')'; ctx.fill();
      }
    }

    function drawOrb(ob, now, alpha) {
      const R = ob.r, n = ob.n, RN = ob.rings;
      const p = reduced ? 1 : Math.min(1, (now - ob.born) / 3.6);
      const rp = Math.min(1, p / 0.3);
      const wx = reduced ? 0 : Math.sin(now * 0.9 + ob.ph) * 1.4, wy = reduced ? 0 : Math.cos(now * 0.7 + ob.ph) * 1.0;
      const pt = (i, f) => {
        const rd = ob.rad[i % n], rr = rd.r * f;
        return [ob.cx + Math.cos(rd.a) * rr + wx * f, ob.cy + Math.sin(rd.a) * rr + R * 0.05 * f * f + wy * f];
      };
      ctx.lineCap = 'round';
      ctx.lineWidth = 0.8;
      ctx.strokeStyle = silkStyle(alpha, 0.22);
      ctx.beginPath();
      for (let i = 0; i < n; i++) {
        const e = pt(i, rp);
        ctx.moveTo(ob.cx, ob.cy); ctx.lineTo(e[0], e[1]);
      }
      ctx.stroke();
      ctx.lineWidth = 0.6;
      ctx.strokeStyle = silkStyle(alpha, 0.17);
      for (let k = 1; k <= RN; k++) {
        const start = 0.3 + (k - 1) / RN * 0.7, lp = Math.max(0, Math.min(1, (p - start) / (0.7 / RN)));
        if (lp <= 0) continue;
        const f = 0.18 + 0.82 * (k - 1) / (RN - 1), m = Math.max(1, Math.floor(lp * n));
        ctx.beginPath();
        let q = pt(0, f);
        ctx.moveTo(q[0], q[1]);
        for (let i = 0; i < m; i++) {
          const q2 = pt(i + 1, f), mx = (q[0] + q2[0]) / 2, my = (q[1] + q2[1]) / 2;
          ctx.quadraticCurveTo(ob.cx + (mx - ob.cx) * 0.9, ob.cy + (my - ob.cy) * 0.9 + 1.2 * f, q2[0], q2[1]);
          q = q2;
        }
        ctx.stroke();
        if (lp >= 1) {
          for (let i = 0; i < n; i++) {
            if ((i + k) % 3) continue;
            const q3 = pt(i, f);
            ctx.beginPath(); ctx.arc(q3[0], q3[1], 1.1, 0, TAU);
            ctx.fillStyle = 'rgba(255,255,255,' + (0.2 * alpha).toFixed(3) + ')'; ctx.fill();
            ctx.beginPath(); ctx.arc(q3[0] - 0.3, q3[1] - 0.4, 0.4, 0, TAU);
            ctx.fillStyle = 'rgba(255,255,255,' + (0.7 * alpha).toFixed(3) + ')'; ctx.fill();
          }
        }
      }
      ctx.beginPath(); ctx.arc(ob.cx + wx * 0.2, ob.cy, 1.6, 0, TAU);
      ctx.fillStyle = 'rgba(255,255,255,' + (0.28 * alpha).toFixed(3) + ')'; ctx.fill();
    }

    function renderWeb(s, now) {
      const vl = sx - 60, vr = sx + W + 60, vt = sy - 60, vb = sy + H + 60;
      for (let i = s.orbs.length - 1; i >= 0; i--) {
        const ob = s.orbs[i], al = lifeAlpha(ob, now);
        if (al < 0) { s.orbs.splice(i, 1); continue; }
        if (ob.cx + ob.r < vl || ob.cx - ob.r > vr || ob.cy + ob.r < vt || ob.cy - ob.r > vb) continue;
        drawOrb(ob, now, al);
      }
      for (let i = s.threads.length - 1; i >= 0; i--) {
        const th = s.threads[i], al = lifeAlpha(th, now);
        if (al < 0) { s.threads.splice(i, 1); continue; }
        const a = th.a, b = th.b;
        if ((a.x < vl && b.x < vl) || (a.x > vr && b.x > vr) || (a.y < vt && b.y < vt) || (a.y > vb && b.y > vb)) continue;
        drawThread(th, now, al);
      }
      for (let i = s.nodes.length - 1; i >= 0; i--) {
        const n = s.nodes[i], al = lifeAlpha(n, now);
        if (al < 0) { s.nodes.splice(i, 1); continue; }
        if (n.x < vl || n.x > vr || n.y < vt || n.y > vb) continue;
        ctx.beginPath(); ctx.arc(n.x, n.y, 2.4 * s.S, 0, TAU);
        ctx.fillStyle = 'rgba(255,255,255,' + (0.06 * al).toFixed(3) + ')'; ctx.fill();
        ctx.beginPath(); ctx.arc(n.x, n.y, 1.3 * s.S, 0, TAU);
        ctx.fillStyle = 'rgba(255,255,255,' + (0.34 * al).toFixed(3) + ')'; ctx.fill();
      }
      if (!reduced && s.lastNode) {
        const a = s.lastNode, dx = s.spinX - a.x, dy = s.spinY - a.y, d = Math.hypot(dx, dy) || 1;
        const nx = -dy / d, ny = dx / d, sw = Math.sin(now * 2.2) * 1.2;
        ctx.lineWidth = 0.9; ctx.strokeStyle = SILK; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(a.x, a.y);
        ctx.quadraticCurveTo((a.x + s.spinX) / 2 + nx * sw, (a.y + s.spinY) / 2 + ny * sw + 3, s.spinX, s.spinY);
        ctx.stroke();
        if (s.speed > 22) {
          ctx.beginPath(); ctx.arc(s.spinX, s.spinY, 1.7, 0, TAU);
          ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.fill();
        }
      }
    }

    function render(t) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      ctx.save();
      ctx.translate(-sx, -sy);
      const vis = spiders.filter((s) => s.ready && s.x > sx - 300 && s.x < sx + W + 300 && s.y > sy - 300 && s.y < sy + H + 300);

      for (const s of spiders) renderWeb(s, t);
      for (const s of vis) {
        const r = 200 * s.S;
        const pool = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, r);
        pool.addColorStop(0, 'rgba(150,162,210,0.10)');
        pool.addColorStop(1, 'rgba(150,162,210,0)');
        ctx.fillStyle = pool;
        ctx.fillRect(s.x - r, s.y - r, r * 2, r * 2);
      }
      for (let i = vis.length - 1; i >= 0; i--) {
        const s = vis[i];
        for (const lg of s.legs) solveLeg(s, lg);
        drawShadow(s);
        for (const lg of s.legs) drawLeg(s, lg);
        drawBody(s, t);
      }
      ctx.restore();

      // final guarantee: nothing is ever visible inside an excluded section
      for (const b of blocked) ctx.clearRect(b.l - sx, b.t - sy, b.r - b.l, b.b - b.t);
    }

    /* ---------- loop ---------- */
    let last = performance.now(), raf = 0, destroyed = false;
    function frame(now) {
      if (destroyed) return;
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const t = now / 1000;
      sx = window.pageXOffset || 0; sy = window.pageYOffset || 0;
      buildZones(t);

      const base = { x: 0, y: 0 };
      if (ptr.active) { base.x = ptr.x + sx; base.y = ptr.y + sy; }
      else if (!reduced) {
        base.x = sx + W * 0.5 + Math.cos(t * 0.38) * W * 0.30;
        base.y = sy + H * 0.52 + Math.sin(t * 0.61) * H * 0.20;
      } else { base.x = sx + W * 0.5; base.y = sy + H * 0.5; }

      let hop = false;
      if (reduced) {
        if (ptr.dirty) { hop = true; ptr.dirty = false; }
        if (scrollDirty && t - lastScrollT > 0.15) { hop = true; scrollDirty = false; }
      } else { ptr.dirty = false; scrollDirty = false; }

      for (const s of spiders) updateSpider(s, dt, t, base, hop);
      render(t);
    }

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = window.innerWidth; H = window.innerHeight;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      sv = Math.max(0.72, Math.min(1.1, W / 1100));
      for (const s of spiders) s.S = sv * s.prof.scale;
    }
    window.addEventListener('resize', resize);
    resize();

    const onClick = (e) => { if (e.target.closest && e.target.closest(o.clearSelector)) clearWeb(); };
    document.addEventListener('click', onClick);

    raf = requestAnimationFrame(frame);

    const api = {
      clearWeb,
      destroy() {
        destroyed = true;
        cancelAnimationFrame(raf);
        window.removeEventListener('pointermove', onPointer);
        window.removeEventListener('pointerdown', onPointer);
        window.removeEventListener('scroll', onScroll);
        window.removeEventListener('resize', resize);
        document.removeEventListener('click', onClick);
        canvas.remove();
        window.__obsidianWidow = null;
      }
    };
    window.__obsidianWidow = api;
    return api;
  }

  window.ObsidianWidow = { init };
  if (!window.OBSIDIAN_WIDOW_MANUAL) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => init());
    else init();
  }
})();
