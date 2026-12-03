// Live code for the factory figure. Inlined by build.mjs; reads the page's model through
// window.factoryAcceptance() (first-try acceptance of a routine factory PR) and window.factoryRoutine().
(() => {
  const C = __CONST__;
  const fig = document.querySelector(".iso-figure");
  if (!fig) return;
  const svg = fig.querySelector("svg");
  const ns = "http://www.w3.org/2000/svg";
  const slot = (id) => svg.querySelector(`[data-slot="${id}"]`);
  const tpl = { r: svg.querySelector('[data-tpl="r"]'), e: svg.querySelector('[data-tpl="e"]') };
  const readout = fig.querySelector("[data-readout]");
  const needle = svg.querySelector("[data-needle]");
  const moveEl = { divert: svg.querySelector('[data-move="divert"]'), reject: svg.querySelector('[data-move="reject"]'), ram: svg.querySelector('[data-move="ram"]') };
  const cleats = [...svg.querySelectorAll(".cleat")];
  const unitX = Math.hypot(C.EX[0], C.EX[1]);
  cleats.forEach((c) => c.setAttribute("stroke-dasharray", `${(3 * unitX).toFixed(2)} ${(5 * unitX).toFixed(2)}`));

  const scr = (x, y, z) => [C.O[0] + x * C.EX[0] + y * C.EY[0] + z * C.EZ[0], C.O[1] + x * C.EX[1] + y * C.EY[1] + z * C.EZ[1]];
  const off = (dx, dy, dz) => `translate(${(dx * C.EX[0] + dy * C.EY[0] + dz * C.EZ[0]).toFixed(2)} ${(dx * C.EX[1] + dy * C.EY[1] + dz * C.EZ[1]).toFixed(2)})`;
  const ease = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

  const MOVE = 0.75, DWELL = 0.85, CYCLE = MOVE + DWELL, TRAVEL = 24;
  const at = (n) => C.SPAWN_X + n * C.PITCH; // pitch positions
  const N_DIVERT = 1, N_PRESS = 3, N_REJECT = 5, N_END = 7;

  let blocks = [], accR = 0, accF = 0, counts = { merged: 0, rejected: 0, hand: 0 };
  let cycleT = 0, shown = 0.5;

  function spawn() {
    const r = window.factoryRoutine();
    accR += r;
    const kind = accR >= 1 - 1e-9 ? "r" : "e";
    if (kind === "r") accR -= 1;
    const el = tpl[kind].cloneNode(true);
    el.removeAttribute("data-tpl");
    slot("belt").appendChild(el);
    blocks.push({ el, kind, n: 0, x: at(0), y: 0, z: 0, age: 0, state: "belt", fly: null, rest: 0, alpha: 0 });
  }
  function moveTo(b, id) { slot(id).appendChild(b.el); }
  function kick(b, target, slotId) {
    b.state = "kicked";
    b.fly = { from: [b.x, b.y, 0], to: [target[0], target[1], target[2] - C.BELT_TOP], t: 0, slotId };
  }

  function push(el, s) { el.setAttribute("transform", off(0, s * TRAVEL, 0)); }

  function step(dt) {
    const p = window.factoryAcceptance();
    shown += (p - shown) * (1 - Math.exp(-dt / 0.35));
    const prev = cycleT;
    cycleT += dt;
    if (cycleT >= CYCLE) {
      cycleT -= CYCLE;
      // the belt index ends: every block on the belt moves to its next pitch position
      for (const b of blocks) if (b.state === "belt") b.n += 1;
      spawn();
    }
    const moving = cycleT < MOVE;
    const m = moving ? ease(cycleT / MOVE) : 1;
    // dwell phase s ∈ [0,1]
    const s = moving ? -1 : (cycleT - MOVE) / DWELL;
    const pushS = s < 0 ? 0 : s < 0.45 ? ease(s / 0.45) : s < 0.9 ? 1 - ease((s - 0.45) / 0.45) : 0;

    let divertActive = false, rejectActive = false, stamp = 0;
    for (const b of blocks) {
      b.age += dt;
      if (b.state === "belt") {
        const xFrom = at(b.n - 1), xTo = at(b.n);
        b.x = b.n === 0 ? at(0) : moving ? xFrom + (xTo - xFrom) * m : xTo;
        b.alpha = Math.min(1, b.age / 0.5);
        if (!moving) {
          if (b.n === N_DIVERT && b.kind === "e") {
            divertActive = true;
            b.y = Math.max(0, C.PADDLE_REST + pushS * TRAVEL + C.EXPLORE.d / 2);
            if (s > 0.42) kick(b, C.HAND, "hand");
          }
          if (b.n === N_PRESS && b.kind === "r") stamp = Math.sin(Math.min(1, s / 0.5) * Math.PI);
          if (b.n === N_REJECT && b.kind === "r") {
            if (b.decided === undefined) {
              accF += 1 - p;
              b.decided = accF >= 1 - 1e-9;
              if (b.decided) accF -= 1;
            }
            if (b.decided) {
              rejectActive = true;
              b.y = Math.max(0, C.PADDLE_REST + pushS * TRAVEL + C.ROUTINE.d / 2);
              if (s > 0.42) kick(b, C.BIN, "bin");
            }
          }
        }
        if (b.n >= N_END + 1 && moving) {
          // runs off the belt end onto the merge table
          b.state = "out";
          b.fly = { from: [at(N_END), 0, 0], to: [C.OUT[0], C.OUT[1], C.OUT[2] - C.BELT_TOP], t: 0, slotId: "out" };
        }
      }
      if (b.fly) {
        const f = b.fly;
        f.t += dt / 0.45;
        const t = ease(f.t);
        b.x = f.from[0] + (f.to[0] - f.from[0]) * t;
        b.y = f.from[1] + (f.to[1] - f.from[1]) * t;
        b.z = f.from[2] + (f.to[2] - f.from[2]) * (f.t * f.t > 1 ? 1 : f.t * f.t) + Math.sin(Math.min(1, f.t) * Math.PI) * 3;
        if (f.slotId !== "out" ? b.y > 17 : b.x > C.BELT_X[1] + 6) { if (b.el.parentNode !== slot(f.slotId)) moveTo(b, f.slotId); }
        if (f.t >= 1) {
          b.fly = null;
          b.state = "rest";
          b.z = f.to[2];
          counts[f.slotId === "hand" ? "hand" : f.slotId === "bin" ? "rejected" : "merged"]++;
        }
      }
      if (b.state === "rest") {
        b.rest += dt;
        b.alpha = Math.max(0, 1 - Math.max(0, b.rest - 1.6) / 0.8);
      }
      b.el.setAttribute("transform", off(b.x, b.y, b.z));
      b.el.setAttribute("opacity", b.alpha.toFixed(2));
    }
    blocks = blocks.filter((b) => { if (b.state === "rest" && b.alpha <= 0) { b.el.remove(); return false; } return true; });

    push(moveEl.divert, divertActive ? pushS : 0);
    push(moveEl.reject, rejectActive ? pushS : 0);
    moveEl.ram.setAttribute("transform", off(0, 0, -3 * stamp));
    // belt cleats follow the index motion
    const travel = (moving ? m : 1) * C.PITCH;
    cleats.forEach((c) => c.setAttribute("stroke-dashoffset", (-(travel % (8)) * unitX).toFixed(2)));
    drawNeedle(shown);
    say(p);
  }

  function drawNeedle(p) {
    const [cx, cy, z, r] = C.DIAL;
    const a = C.SWEEP[0] + C.SWEEP[1] * Math.max(0, Math.min(1, p));
    const tip = scr(cx + Math.sin(a) * r, cy - Math.cos(a) * r, z);
    const tail = scr(cx - Math.sin(a) * 2.4, cy + Math.cos(a) * 2.4, z);
    needle.setAttribute("d", `M${tail[0].toFixed(1)} ${tail[1].toFixed(1)}L${tip[0].toFixed(1)} ${tip[1].toFixed(1)}`);
  }
  let lastSaid = "";
  function say(p) {
    const text = `accept ${Math.round(p * 100)}% · ${counts.merged} merged · ${counts.rejected} rejected · ${counts.hand} by hand`;
    if (text !== lastSaid && readout) { readout.textContent = text; lastSaid = text; }
  }

  let last = 0, running = false, visible = true;
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000 || 0);
    last = now;
    step(dt);
    if (running) requestAnimationFrame(frame);
  }
  function start() { if (running || reduced || !visible) return; running = true; last = performance.now(); requestAnimationFrame(frame); }
  function stop() { running = false; }
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; visible ? start() : stop(); }).observe(svg);
  document.addEventListener("visibilitychange", () => (document.hidden ? stop() : start()));
  window.factoryFigureUpdate = () => { if (!running) { shown = window.factoryAcceptance(); drawNeedle(shown); say(shown); } };
  shown = window.factoryAcceptance();
  // reduced motion: one still frame of the line mid-run, from the same stepping code
  if (reduced) for (let i = 0; i < 700; i++) step(0.02);
  drawNeedle(shown);
  say(shown);
  start();
})();
