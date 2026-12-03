// Builds the factory figure for factory-explainer.html with the anatomy kit.
// Run: node 2-xray/figure/build.mjs   (writes figure-preview.html and injects into ../factory-explainer.html)
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { homedir } from "node:os";

const k = await import(join(homedir(), ".claude/skills/anatomy/kit/iso-kit.mjs"));
const HERE = dirname(fileURLToPath(import.meta.url));
const PAGE = join(HERE, "..", "factory-explainer.html");

// ---------- world plan (units ≈ px; x along the line, y toward the viewer's left, z up) ----------
const BASE = { x: -160, y: -66, w: 322, d: 128, r: 8 };
const BELT_X = [-150, 124];
const RAIL_BACK = { x: -150, y: -16, w: 274, d: 4, r: 1 };
const RAIL_FRONT = { x: -150, y: 12, w: 274, d: 4, r: 1 };
const BELT = { x: -148, y: -12, w: 270, d: 24, r: 1 };
const BELT_TOP = 12;
const PITCH = 32, SPAWN_X = -132;
const DIVERT_X = SPAWN_X + PITCH, PRESS_X = SPAWN_X + 3 * PITCH, REJECT_X = SPAWN_X + 5 * PITCH, INSPECT_X = SPAWN_X + 4 * PITCH;
const HAND_TRAY = { x: DIVERT_X - 16, y: 26, w: 32, d: 28, r: 2 };
const BIN = { x: REJECT_X - 16, y: 26, w: 32, d: 28, r: 2 };
const OUT = { x: 128, y: -20, w: 28, d: 40, r: 2 };
const DIAL = [REJECT_X + 46, 40];
const CONSOLE = { x: -152, y: 28, w: 26, d: 26, r: 2 };
const MAT = { x: DIVERT_X + 24, y: 30, w: REJECT_X - DIVERT_X - 48, d: 22, r: 2 };
const MOTOR = { x: 96, y: -42, w: 26, d: 22, r: 2 };
const LABEL = { x: 98, y: 36, w: 46, d: 16, r: 1.5 };

const W = 680, H = 360;
const fitPts = [
  ...k.boxCorners(BASE, -17, 0),
  [-146, -27, 48], [PRESS_X + 12, -50, 62], [PRESS_X, 4, 62], [-146, 14, 48],
];
const P = k.fitProjection(fitPts, W, H, { pad: 18, azimuth: 56 });

// ---------- helpers ----------
const S = (paths, o) => k.solidSvg(paths, o);
const L = (d, o) => k.lineSvg(d, o);
const dots = (pts, o) => k.dotsSvg(k.pointsAt(pts, P), o);
const slab = (plan, z, h, steps = 4, bevel = 0) => k.slabOf(plan, z, h, P, steps, bevel);
const cyl = (x, y, r, z, h, steps = 28, bevel = 0) => k.cylinder(x, y, r, z, h, P, steps, bevel);
const byDepth = (pts) => [...pts].sort((a, b) => k.depthOf([a[0], a[1], 0], P) - k.depthOf([b[0], b[1], 0], P));
const screws = (plan, inset, z, ringR = 1.6) =>
  k.corners(plan, inset).map(([x, y]) => L(k.ring(x, y, ringR, z, P, 14), { tone: "lo" })).join("") +
  dots(k.corners(plan, inset).map(([x, y]) => [x, y, z]), { size: 0.5 });

// ---------- base ----------
const base = [];
base.push(`<path class="iso-halo" d="${k.haloOf(BASE, -17, 12, P)}"/>`);
for (const [x, y] of byDepth(k.corners(BASE, 20))) {
  base.push(S(cyl(x, y, 7, -17, 1.6, 28), { tone: "lo" }));
  base.push(S(cyl(x, y, 5.4, -15.4, 3.4, 28), { tone: "mid" }));
}
base.push(S(slab(BASE, -12, 12, 8, 1.6), { tone: "mid", inner: L(k.sideSeam(BASE, -6, P, 8), { tone: "faint" }) }));
base.push(L(k.planOutline(k.insetPlan(BASE, 5), 0, P), { tone: "lo" }));
base.push(screws(BASE, 10, 0, 2.2));
// label plate (flat, front right) with rule lines standing for printed text
base.push(S(slab(LABEL, 0, 0.8, 4), { tone: "lo", crease: "none" }));
base.push(L(k.planOutline(k.insetPlan(LABEL, 1.6), 0.8, P), { tone: "faint" }));
[[30, 40], [22, 44], [12, 48]].forEach(([len, yy], i) =>
  base.push(L(k.lineOnTop([LABEL.x + 5, yy], [LABEL.x + 5 + len, yy], 0.8, P), { tone: i ? "lo" : "mid", free: true })));
base.push(dots([[LABEL.x + 2.6, LABEL.y + 2.6, 0.8], [LABEL.x + LABEL.w - 2.6, LABEL.y + LABEL.d - 2.6, 0.8]], { size: 0.45 }));
// ruler strip along the back edge, ticks rooted on its edge
const STRIP = { x: -60, y: -62, w: 200, d: 6, r: 1 };
base.push(S(slab(STRIP, 0, 0.6, 3), { tone: "lo", crease: "none" }));
const tk = k.topTicks(STRIP.x + 4, STRIP.x + STRIP.w - 4, 4, 5, STRIP.y + 0.6, 0.6, [2, 3.6], P);
base.push(L(tk.minor, { tone: "lo" }), L(tk.major, { tone: "mid" }));

// ---------- pusher stations (behind the belt) ----------
function pusherStatic(x0) {
  const out = [];
  for (const dx of [-8, 5]) {
    const rail = { x: x0 + dx, y: -62, w: 3, d: 46, r: 0.8 };
    out.push(S(slab(rail, 0, 11, 3, 0.4), { tone: "mid" }));
  }
  const stop = { x: x0 - 11, y: -64, w: 22, d: 4, r: 1 };
  out.push(S(slab(stop, 0, 16, 3, 0.5), { tone: "mid" }));
  out.push(dots([[x0 - 7, -62, 16], [x0 + 7, -62, 16]], { size: 0.5 }));
  // the cylinder that drives the carriage, on the stop
  out.push(S(slab({ x: x0 - 6, y: -60, w: 12, d: 8, r: 2 }, 11, 7, 6, 0.4), { tone: "lo" }));
  return out.join("");
}
// carriage + push bar + paddle, built at rest; moved +y by the live code
const PADDLE_REST = -17; // paddle front face at rest
function pusherMoving(x0) {
  const front = PADDLE_REST;
  const paddle = { x: x0 - 10, y: front - 2.5, w: 20, d: 2.5, r: 0.6 };
  const bar = { x: x0 - 2, y: front - 26, w: 4, d: 23.5, r: 0.8 };
  const car = { x: x0 - 10, y: front - 40, w: 20, d: 14, r: 1.5 };
  return [
    S(slab(car, 11, 3.5, 4, 0.5), { tone: "mid" }),
    dots(k.corners(car, 2.4).map(([x, y]) => [x, y, 14.5]), { size: 0.45 }),
    S(slab(bar, 13, 3, 3, 0.3), { tone: "mid" }),
    S(slab(paddle, 12.6, 10, 3, 0.4), { tone: "hi" }),
  ].join("");
}

// ---------- belt ----------
const belt = [];
belt.push(S(slab(RAIL_BACK, 0, 12, 3, 0.4), { tone: "mid" }));
belt.push(S(slab(BELT, 8, 4, 3), { tone: "lo" }));
// moving cleats: dashed lines that flow along the belt top
for (const yy of [-8, 8]) belt.push(L(k.lineOnTop([BELT.x, yy], [BELT.x + BELT.w, yy], BELT_TOP, P), { tone: "faint", className: "cleat" }));
belt.push(S(slab(RAIL_FRONT, 0, 12, 3, 0.4), { tone: "mid", inner: L(k.sideSeam(RAIL_FRONT, 6, P, 3), { tone: "faint" }) }));
// roller hubs on the front rail face
for (const x of [-144, 118]) {
  belt.push(L(k.sideRing([x, 16, 6], 3.4, "y", P, 18), { tone: "lo" }));
  belt.push(dots([[x, 16, 6]], { size: 0.7, tone: "hi" }));
}

// feet brackets on the front rail, each with a screw
for (const x of [-140, -52, 20, 106]) {
  belt.push(S(slab({ x, y: 16, w: 7, d: 3.4, r: 0.8 }, 0, 4.5, 3, 0.3), { tone: "mid" }));
  belt.push(dots([[x + 3.5, 17.7, 4.5]], { size: 0.45 }));
}
// perforated work mat between the hand tray and the reject bin
base.push(S(slab(MAT, 0, 0.6, 4), { tone: "lo", crease: "none" }));
base.push(L(k.planOutline(k.insetPlan(MAT, 1.6), 0.6, P), { tone: "faint" }));
base.push(k.dotsSvg(k.dotGrid(MAT.x + 6, MAT.y + 5.5, Math.floor((MAT.w - 12) / 5.5) + 1, 3, 5.5, 0.6, P), { size: 0.4, tone: "lo" }));
// drive: gearbox behind the belt end, motor can on top, closed vent slots, shaft boss on the rail
const drive = [];
drive.push(S(slab({ x: MOTOR.x - 2, y: MOTOR.y - 2, w: MOTOR.w + 4, d: MOTOR.d + 4, r: 2.5 }, 0, 2, 4, 0.4), { tone: "lo" }));
drive.push(dots(k.corners({ x: MOTOR.x - 2, y: MOTOR.y - 2, w: MOTOR.w + 4, d: MOTOR.d + 4 }, 2.2).map(([x, y]) => [x, y, 2]), { size: 0.45 }));
drive.push(S(slab(MOTOR, 2, 13, 4, 0.6), { tone: "mid", inner: L(k.sideSeam(MOTOR, 5, P, 4), { tone: "faint" }) }));
for (const yy of [-36, -32, -28]) drive.push(L(k.planOutline({ x: MOTOR.x + 4, y: yy, w: 9, d: 1.6, r: 0.8 }, 15, P, 3), { tone: "lo" }));
drive.push(S(cyl(MOTOR.x + 19, MOTOR.y + 11, 4.6, 15, 9, 28, 0.4), { tone: "mid", inner: L(k.sideArc(MOTOR.x + 19, MOTOR.y + 11, 4.6, 21, P, 20), { tone: "faint" }) }));
drive.push(L(k.knurl(MOTOR.x + 19, MOTOR.y + 11, 4.6, 16, 20, 14, P), { tone: "lo" }));
drive.push(dots([[MOTOR.x + 19, MOTOR.y + 11, 24]], { size: 0.6, tone: "hi" }));
drive.push(S(slab({ x: MOTOR.x + 8, y: MOTOR.y + MOTOR.d, w: 8, d: -16 - (MOTOR.y + MOTOR.d), r: 0.8 }, 3, 6, 3, 0.3), { tone: "lo" }));

// ---------- hopper (intake, left) ----------
const hopper = [];
for (const yy of [-24]) {
  for (const xx of [-142, -122]) hopper.push(S(cyl(xx, yy, 2.6, 0, 40, 18), { tone: "mid", crease: "none" }));
}
const HOP = { x: -146, y: -14, w: 28, d: 28, r: 2 };
hopper.push(S(slab({ x: -146, y: -27, w: 28, d: 13, r: 1 }, 34, 4, 3, 0.3), { tone: "mid" }));
hopper.push(S(slab({ x: -141, y: -9, w: 18, d: 18, r: 1.5 }, 27, 3, 4, 0.3), { tone: "lo" }));
hopper.push(S(slab(HOP, 30, 18, 4, 0.8), { tone: "mid", inner: L(k.sideSeam(HOP, 36, P, 4), { tone: "faint" }) }));
hopper.push(L(k.planOutline(k.insetPlan(HOP, 2.5), 48, P), { tone: "lo" }));
hopper.push(dots(k.corners(HOP, 1.4).map(([x, y]) => [x, y, 48]), { size: 0.4 }));

// ---------- press (column behind, arm over the belt) ----------
const pressBack = [];
const COL = { x: PRESS_X - 12, y: -50, w: 24, d: 18, r: 2 };
pressBack.push(S(slab({ x: PRESS_X - 16, y: -54, w: 32, d: 26, r: 2.5 }, 0, 4, 4, 0.5), { tone: "lo" }));
pressBack.push(dots(k.corners({ x: PRESS_X - 16, y: -54, w: 32, d: 26 }, 3).map(([x, y]) => [x, y, 4]), { size: 0.5 }));
pressBack.push(S(slab(COL, 4, 58, 4, 0.8), { tone: "mid", inner: L(k.sideSeam(COL, 20, P, 4) + k.sideSeam(COL, 42, P, 4), { tone: "faint" }) }));
const pressTop = [];
// ram (moves in z), drawn before its housing so the part inside stays hidden
const ram = [S(cyl(PRESS_X, 0, 3.4, 26, 24, 20), { tone: "hi", crease: "none" }), S(cyl(PRESS_X, 0, 6.5, 22, 4, 28, 0.4), { tone: "hi" })].join("");
const ARM = { x: PRESS_X - 8, y: -46, w: 16, d: 52, r: 2 };
pressTop.push(S(cyl(PRESS_X, 0, 8, 42, 12, 32, 0.5), { tone: "mid", inner: L(k.sideArc(PRESS_X, 0, 8, 47, P, 24), { tone: "faint" }) }));
pressTop.push(S(slab(ARM, 54, 8, 4, 0.6), { tone: "mid" }));
pressTop.push(dots([[PRESS_X - 4, -40, 62], [PRESS_X + 4, -40, 62], [PRESS_X - 4, 0, 62], [PRESS_X + 4, 0, 62]], { size: 0.5 }));
pressTop.push(S(cyl(PRESS_X, -20, 3.2, 62, 3, 18), { tone: "lo" }));
pressTop.push(L(k.knurl(PRESS_X, -20, 3.2, 62.4, 64.6, 10, P), { tone: "lo" }));

// ---------- inspection lamp (one pitch before the reject pusher) ----------
const lamp = [];
lamp.push(S(cyl(INSPECT_X, -30, 4.4, 0, 2, 22), { tone: "lo" }));
lamp.push(S(cyl(INSPECT_X, -30, 2.4, 2, 38, 18), { tone: "mid", crease: "none", inner: L(k.sideArc(INSPECT_X, -30, 2.4, 20, P, 12), { tone: "faint" }) }));
lamp.push(S(cyl(INSPECT_X, 0, 5.2, 33, 6, 26, 0.4), { tone: "hi", inner: L(k.sideArc(INSPECT_X, 0, 5.2, 36, P, 20), { tone: "faint" }) }));
lamp.push(S(slab({ x: INSPECT_X - 2.2, y: -33, w: 4.4, d: 36, r: 1 }, 39, 3, 3, 0.3), { tone: "mid" }));
lamp.push(dots([[INSPECT_X, -30, 42], [INSPECT_X, 0, 42]], { size: 0.5 }));

// ---------- control console (two knobs: the page's two sliders) ----------
function consoleStation() {
  const p = [];
  p.push(`<path class="iso-halo" d="${k.haloOf(CONSOLE, 0, 4, P)}"/>`);
  p.push(S(slab(CONSOLE, 0, 7, 4, 0.6), { tone: "mid", inner: L(k.sideSeam(CONSOLE, 2, P, 4), { tone: "faint" }) }));
  p.push(L(k.planOutline(k.insetPlan(CONSOLE, 2), 7, P), { tone: "faint" }));
  p.push(dots(k.corners(CONSOLE, 2).map(([x, y]) => [x, y, 7]), { size: 0.4 }));
  const knobs = [[CONSOLE.x + 8, CONSOLE.y + 16], [CONSOLE.x + 18, CONSOLE.y + 16]].sort((a, c) => k.depthOf([...a, 0], P) - k.depthOf([...c, 0], P));
  for (const [x, y] of knobs) {
    p.push(L(k.ring(x, y, 4.4, 7, P, 24), { tone: "lo" }));
    p.push(S(cyl(x, y, 3.4, 7, 5, 22, 0.3), { tone: "hi" }));
    p.push(L(k.knurl(x, y, 3.4, 7.6, 11.4, 12, P), { tone: "lo" }));
    p.push(L(k.lineOnTop([x, y], [x, y - 3.2], 12, P), { tone: "hi" }));
  }
  p.push(dots([[CONSOLE.x + 8, CONSOLE.y + 6, 7], [CONSOLE.x + 13, CONSOLE.y + 6, 7], [CONSOLE.x + 18, CONSOLE.y + 6, 7]], { size: 0.7, tone: "hi" }));
  return `<g data-station="console">${p.join("")}</g>`;
}

// ---------- front stations (depth sorted) ----------
function trayStation(plan, wall, id) {
  const back = [], front = [];
  back.push(`<path class="iso-halo" d="${k.haloOf(plan, 0, 2, P)}"/>`);
  back.push(S(slab(plan, 0, 2, 4, 0.4), { tone: "lo" }));
  // four low walls; the back two before the blocks, the front two after
  const t = 1.6;
  const walls = {
    back: { x: plan.x, y: plan.y, w: plan.w, d: t, r: 0.6 },
    left: { x: plan.x, y: plan.y, w: t, d: plan.d, r: 0.6 },
    right: { x: plan.x + plan.w - t, y: plan.y, w: t, d: plan.d, r: 0.6 },
    front: { x: plan.x, y: plan.y + plan.d - t, w: plan.w, d: t, r: 0.6 },
  };
  back.push(S(slab(walls.back, 2, wall, 3, 0.3), { tone: "mid" }), S(slab(walls.left, 2, wall, 3, 0.3), { tone: "mid" }));
  front.push(S(slab(walls.right, 2, wall, 3, 0.3), { tone: "mid" }), S(slab(walls.front, 2, wall, 3, 0.3), { tone: "mid" }));
  front.push(dots(k.corners(plan, 0.8).map(([x, y]) => [x, y, 2 + wall]), { size: 0.4 }));
  return `<g data-station="${id}">${back.join("")}<g data-slot="${id}"></g>${front.join("")}</g>`;
}
function outStation() {
  const parts = [];
  parts.push(`<path class="iso-halo" d="${k.haloOf(OUT, 0, 8, P)}"/>`);
  for (const [x, y] of byDepth(k.corners(OUT, 4))) parts.push(S(cyl(x, y, 2, 0, 2, 14), { tone: "lo" }));
  parts.push(S(slab(OUT, 2, 6, 4, 0.6), { tone: "mid" }));
  parts.push(L(k.planOutline(k.insetPlan(OUT, 3), 8, P), { tone: "faint" }));
  parts.push(dots(k.corners(OUT, 1.6).map(([x, y]) => [x, y, 8]), { size: 0.4 }));
  return `<g data-station="out">${parts.join("")}<g data-slot="out"></g></g>`;
}
const [DX, DY] = DIAL;
const DIAL_R = 10, DIAL_Z = 14;
const SWEEP = [-0.75 * Math.PI, 1.5 * Math.PI];
function dialStation() {
  const p = [];
  p.push(`<path class="iso-halo" d="${k.haloOf({ x: DX - 14, y: DY - 14, w: 28, d: 28, r: 14 }, 0, 3, P)}"/>`);
  p.push(S(cyl(DX, DY, 14, 0, 2.4, 48, 0.5), { tone: "lo" }));
  p.push(dots([0, 1, 2, 3].map((i) => [DX + 11.5 * Math.sin(i * Math.PI / 2 + 0.6), DY - 11.5 * Math.cos(i * Math.PI / 2 + 0.6), 2.4]), { size: 0.45 }));
  p.push(S(cyl(DX, DY, 12, 2.4, 9, 56, 0.6), { tone: "mid", inner: L(k.sideArc(DX, DY, 12, 7, P, 40), { tone: "faint" }) }));
  p.push(L(k.knurl(DX, DY, 12, 3.2, 6.4, 36, P), { tone: "lo" }));
  p.push(S(cyl(DX, DY, 11, 11.4, 2.6, 56, 0.4), { tone: "hi" }));
  p.push(L(k.ring(DX, DY, DIAL_R, DIAL_Z, P, 56), { tone: "lo" }));
  const t = k.radialTicks(DX, DY, DIAL_R - 0.3, 20, 5, DIAL_Z, [1.2, 2.4], P, SWEEP[0], SWEEP[1]);
  p.push(L(t.minor, { tone: "lo" }), L(t.major, { tone: "mid" }));
  // zero mark (100%) in hi
  const a1 = SWEEP[0] + SWEEP[1];
  p.push(L(k.lineOnTop([DX + Math.sin(a1) * (DIAL_R - 3), DY - Math.cos(a1) * (DIAL_R - 3)], [DX + Math.sin(a1) * (DIAL_R - 0.3), DY - Math.cos(a1) * (DIAL_R - 0.3)], DIAL_Z, P), { tone: "hi" }));
  p.push(`<path class="iso-line" data-tone="lit" data-free="" data-needle d=""/>`);
  p.push(dots([[DX, DY, DIAL_Z]], { size: 1.1, tone: "hi" }));
  return `<g data-station="dial">${p.join("")}</g>`;
}
const stations = [
  { c: [HAND_TRAY.x + 16, HAND_TRAY.y + 14], svg: trayStation(HAND_TRAY, 4, "hand") },
  { c: [BIN.x + 16, BIN.y + 14], svg: trayStation(BIN, 9, "bin") },
  { c: [OUT.x + 14, OUT.y + 20], svg: outStation() },
  { c: DIAL, svg: dialStation() },
  { c: [CONSOLE.x + 13, CONSOLE.y + 13], svg: consoleStation() },
].sort((a, b) => k.depthOf([...a.c, 0], P) - k.depthOf([...b.c, 0], P));

// ---------- blocks (templates built at the origin, base on the belt top) ----------
const ROUTINE = { w: 14, d: 14, h: 6 }, EXPLORE = { w: 11, d: 11, h: 13 };
const blockSvg = (b, extra) => S(slab({ x: -b.w / 2, y: -b.d / 2, w: b.w, d: b.d, r: 1.2 }, BELT_TOP, b.h, 4, 0.5), { tone: "hi", lit: true, ...extra });

// ---------- assemble ----------
const body = [
  `<g data-layer="base">${base.join("")}</g>`,
  `<g data-layer="hopper-posts">${hopper.slice(0, 2).join("")}</g>`,
  `<g data-layer="pushers">${pusherStatic(DIVERT_X)}${pusherStatic(REJECT_X)}`,
  `<g data-move="divert">${pusherMoving(DIVERT_X)}</g><g data-move="reject">${pusherMoving(REJECT_X)}</g></g>`,
  `<g data-layer="press-back">${drive.join("")}${pressBack.join("")}${lamp.slice(0, 2).join("")}</g>`,
  `<g data-layer="belt">${belt.join("")}</g>`,
  `<g data-slot="belt"></g>`,
  `<g data-layer="hopper">${hopper.slice(2).join("")}</g>`,
  `<g data-layer="lamp-head" data-lamp>${lamp.slice(2).join("")}</g>`,
  `<g data-move="ram">${ram}</g>`,
  `<g data-layer="press-top">${pressTop.join("")}</g>`,
  ...stations.map((s) => s.svg),
  `<g data-templates style="display:none"><g data-tpl="r">${blockSvg(ROUTINE)}</g><g data-tpl="e">${blockSvg(EXPLORE)}</g></g>`,
].join("");

const svg = k.figureSvg({
  width: W, height: H, body,
  label: "An isometric bench-top production line: intent blocks drop from a hopper onto a belt. A pusher kicks exploratory blocks onto a hand tray, a press stamps the routine ones into pull requests, a second pusher kicks rejected ones into a bin, and accepted ones run onto the merge table. A dial reads the factory's first-try acceptance.",
});
const plate = k.plateHtml({
  fig: "Fig 1",
  title: "The factory line",
  hint: "Move the sliders",
  readout: "",
  keys: [
    { mark: "lit", label: "Routine intent (flat tile)" },
    { mark: "lit", label: "Exploratory intent (tall block)" },
    { mark: "edge", label: "First-try acceptance (dial needle)" },
  ],
  caption: "Exploratory work is kicked to the hand tray and done by a person. Routine work goes through the press; the share kicked into the reject bin is one minus the acceptance on the dial, from the same model as the cards.",
  body: svg,
});

// projection constants for the live code (screen = O + x·EX + y·EY + z·EZ)
const O = k.iso([0, 0, 0], P);
const C = { O, EX: k.axisVector(P, [1, 0, 0]), EY: k.axisVector(P, [0, 1, 0]), EZ: k.axisVector(P, [0, 0, 1]) };
const CONST = {
  ...C, BELT_X, DIVERT_X, REJECT_X, PRESS_X, BELT_TOP, PADDLE_REST, DIAL: [DX, DY, DIAL_Z, DIAL_R - 2], SWEEP,
  HAND: [HAND_TRAY.x + 16, HAND_TRAY.y + 14, 2], BIN: [BIN.x + 16, BIN.y + 14, 2], OUT: [OUT.x + 14, OUT.y + 20, 8],
  ROUTINE, EXPLORE, PITCH, SPAWN_X,
};

const live = readFileSync(join(HERE, "live.js"), "utf8").replace("__CONST__", JSON.stringify(CONST));
const css = k.ISO_CSS;

// preview page
const LIGHT = process.argv.includes("--light");
writeFileSync(join(HERE, LIGHT ? "figure-preview-light.html" : "figure-preview.html"), k.pageHtml({ title: "Factory figure", theme: LIGHT ? "light" : "dark", body: plate, width: 720, script: `window.factoryAcceptance=()=>0.5;window.factoryRoutine=()=>0.7;\n${live}` }));

// inject into the explainer between markers
let page = readFileSync(PAGE, "utf8");
const swap = (text, tag, content) => {
  const re = new RegExp(`(<!--${tag}:start-->)[\\s\\S]*?(<!--${tag}:end-->)|(/\\*${tag}:start\\*/)[\\s\\S]*?(/\\*${tag}:end\\*/)`);
  if (!re.test(text)) throw new Error(`marker ${tag} missing`);
  return text.replace(re, (m, a, b, c, d) => (a ? `${a}${content}${b}` : `${c}${content}${d}`));
};
page = swap(page, "FIG", plate);
page = swap(page, "FIGCSS", css);
page = swap(page, "FIGJS", live);
writeFileSync(PAGE, page);
console.log("built", { scale: P.scale.toFixed(3), bytes: plate.length });
