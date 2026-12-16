// main.js — Twin Postcards: a spot-the-difference tour.
//
// Two postcards of the same place hang side by side; the right one has been
// forged. Click (or keyboard-mark) every difference before the post leaves.
// Hold SPACE to flicker-compare — the forged card blinks into the original,
// and anything that jumps is a lie. Six postcards, three difficulties,
// combo scoring, hints that cost points, and a stamp for every delivery.

import { PANEL_W, PANEL_H, paintPicture } from './paint.js';
import { SCENES, forgedPicture, honestPicture } from './scenes.js';
import { sfx, wakeAudio, setMuted, isMuted } from './audio.js';
import { shotPlan } from './shots.js';

const W = 1280, H = 800;
const PANEL_Y = 118, LEFT_X = 24, RIGHT_X = 664, OUTER_W = 592, OUTER_H = 472;
const INSET = 16; // white postcard border around the 560x440 picture

const DIFFICULTIES = {
  cozy:    { label: 'Cozy',    count: 5, timeMul: 0,    radiusMul: 1.3,  hints: 5, mistakeSec: 0 },
  classic: { label: 'Classic', count: 8, timeMul: 1,    radiusMul: 1,    hints: 3, mistakeSec: 5 },
  expert:  { label: 'Expert',  count: 8, timeMul: 0.62, radiusMul: 0.82, hints: 2, mistakeSec: 8 },
};
const DIFF_ORDER = ['cozy', 'classic', 'expert'];
/** Which of a scene's eight differences are in play (Cozy spreads five out). */
const activeDiffs = (count) => (count >= 8 ? [0, 1, 2, 3, 4, 5, 6, 7] : [0, 2, 3, 5, 7]);

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const plan = shotPlan(new URLSearchParams(location.search).get('shot'));
const shotMode = plan !== null;

const game = {
  screen: 'menu',           // menu | play | win | lose  (pause is a flag)
  paused: false,
  sceneIdx: 0,
  difficulty: 'classic',
  active: [], targets: [], honest: [], forged: [],
  found: new Set(), score: 0, chain: 0, lastFindAt: -99,
  mistakes: 0, hintsLeft: 0, hintsUsed: 0, hintPos: -1, hintUntil: 0,
  timeLeft: 0, elapsed: 0, lastTickSec: -1,
  message: '', flicker: false, shakeUntil: 0,
  cross: { side: 1, x: PANEL_W / 2, y: PANEL_H / 2, shown: false },
  particles: [], floaters: [], buttons: [], hoverId: null,
  stars: 0, bonus: 0, previewFound: 2,
  save: loadSave(),
};

function loadSave() {
  try { return JSON.parse(localStorage.getItem('twin-postcards-v1')) || {}; }
  catch { return {}; }
}
function storeSave() {
  try { localStorage.setItem('twin-postcards-v1', JSON.stringify(game.save)); } catch { /* private mode */ }
}
function announce(text) { statusEl.textContent = text; }
const scene = () => SCENES[game.sceneIdx];
const diff = () => DIFFICULTIES[game.difficulty];
const remaining = () => game.targets.length - game.found.size;
const now = () => performance.now() / 1000;

/** Prepare the current scene's pair of pictures for the menu preview. */
function preparePreview() {
  game.active = activeDiffs(diff().count);
  const forged = forgedPicture(scene(), game.active);
  game.targets = forged.targets;
  game.forged = forged.elements;
  game.honest = honestPicture(scene());
}

/** Start (or restart) the current postcard at the current difficulty. */
function startScene() {
  preparePreview();
  game.screen = 'play';
  game.paused = false;
  game.found = new Set();
  game.score = 0; game.chain = 0; game.lastFindAt = -99;
  game.mistakes = 0; game.hintsUsed = 0; game.hintPos = -1;
  game.hintsLeft = diff().hints;
  game.elapsed = 0;
  game.timeLeft = diff().timeMul ? Math.round(scene().par * diff().timeMul) : 0;
  game.lastTickSec = -1;
  game.particles = []; game.floaters = [];
  game.cross.shown = false;
  game.message = `${scene().blurb} Find ${game.targets.length} differences.`;
  announce(`Now playing ${scene().title}. Find ${game.targets.length} differences.`);
}

function toMenu() {
  game.screen = 'menu'; game.paused = false; game.flicker = false;
  preparePreview();
  announce('Twin Postcards menu. Choose a postcard and a difficulty.');
}

/** A guess at picture coordinates (x, y) on side 0 (left) or 1 (right). */
function guess(side, x, y) {
  if (game.screen !== 'play' || game.paused) return;
  let best = -1, bestDist = Infinity;
  game.targets.forEach((t, i) => {
    if (game.found.has(i)) return;
    const d = Math.hypot(t.x - x, t.y - y);
    if (d < t.r * diff().radiusMul + 6 && d < bestDist) { best = i; bestDist = d; }
  });
  if (best >= 0) findDifference(best);
  else registerMistake(side, x, y);
}

function findDifference(i) {
  const t = game.targets[i];
  game.found.add(i);
  game.chain = (game.elapsed - game.lastFindAt <= 6) ? game.chain + 1 : 0;
  game.lastFindAt = game.elapsed;
  const points = 100 + 25 * game.chain;
  game.score += points;
  if (game.hintPos === i) game.hintPos = -1;
  burst(LEFT_X + INSET + t.x, PANEL_Y + INSET + t.y);
  burst(RIGHT_X + INSET + t.x, PANEL_Y + INSET + t.y);
  game.floaters.push({ x: RIGHT_X + INSET + t.x, y: PANEL_Y + INSET + t.y - 34,
    text: `+${points}`, born: now(), colour: '#1d7a4f' });
  game.message = `Found — ${t.note}. ${remaining() === 0 ? '' : `${remaining()} to go.`}`;
  announce(`Found: ${t.note}. ${remaining()} remaining.`);
  sfx.find(game.chain);
  if (remaining() === 0) winScene();
}

function registerMistake(side, x, y) {
  game.mistakes += 1;
  game.chain = 0;
  game.score = Math.max(0, game.score - 40);
  game.shakeUntil = now() + 0.32;
  const px = (side === 0 ? LEFT_X : RIGHT_X) + INSET + x;
  game.floaters.push({ x: px, y: PANEL_Y + INSET + y - 18, text: '✕', born: now(), colour: '#c0392b' });
  if (diff().mistakeSec && game.timeLeft > 0) {
    game.timeLeft = Math.max(0, game.timeLeft - diff().mistakeSec);
    game.message = `Not a difference — the post leaves ${diff().mistakeSec}s sooner.`;
    if (game.timeLeft <= 0) { loseScene(); return; }
  } else {
    game.message = 'Not a difference. Look again — compare, don\'t just stare.';
  }
  announce('That was not a difference.');
  sfx.mistake();
}

function useHint() {
  if (game.screen !== 'play' || game.paused) return;
  const open = game.targets.map((_, i) => i).filter((i) => !game.found.has(i));
  if (!open.length) return;
  if (game.hintsLeft <= 0) { game.message = 'No hints left — hold SPACE and flicker-compare.'; return; }
  game.hintsLeft -= 1; game.hintsUsed += 1;
  game.score = Math.max(0, game.score - 75);
  game.hintPos = shotMode ? open[0] : open[Math.floor(Math.random() * open.length)];
  game.hintUntil = now() + 2.4;
  game.message = 'A ring pulses around something that isn\'t right…';
  announce('Hint shown.');
  sfx.hint();
}

function winScene() {
  game.screen = 'win';
  game.bonus = diff().timeMul ? Math.ceil(game.timeLeft) * 5 : 0;
  game.score += game.bonus;
  game.stars = (game.mistakes <= 1 && game.hintsUsed <= 1) ? 3 : game.mistakes <= 4 ? 2 : 1;
  const id = scene().id;
  game.save[id] = {
    stars: Math.max(game.stars, game.save[id]?.stars || 0),
    best: Math.max(game.score, game.save[id]?.best || 0),
  };
  storeSave();
  announce(`Postcard complete. Score ${game.score}.`);
  sfx.win();
  for (let i = 0; i < 90; i++) {
    game.particles.push({
      x: W / 2 + (Math.random() - 0.5) * 700, y: 130 + Math.random() * 120,
      vx: (Math.random() - 0.5) * 90, vy: 40 + Math.random() * 130,
      r: 2.5 + Math.random() * 3.5, born: now(), life: 2.6,
      colour: ['#e4572e', '#f2b134', '#2e8b8b', '#ef7aa0', '#4f86c6'][i % 5],
    });
  }
}

function loseScene() {
  game.screen = 'lose';
  game.message = 'The post left without you.';
  announce(`Time up. ${remaining()} differences were still hidden.`);
  sfx.lose();
}

function burst(x, y) {
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * Math.PI * 2 + Math.random() * 0.3;
    const sp = 55 + Math.random() * 115;
    game.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 34,
      r: 2 + Math.random() * 3, born: now(), life: 0.75,
      colour: ['#e4572e', '#f2b134', '#2e8b8b'][i % 3] });
  }
}

// ---------------------------------------------------------------- input ---

function toLogical(event) {
  const r = canvas.getBoundingClientRect();
  return { x: (event.clientX - r.left) / r.width * W, y: (event.clientY - r.top) / r.height * H };
}
const inRect = (p, b) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h;

/** Picture coordinates if the point is on a postcard, else null. */
function panelHit(p) {
  for (const [side, ox] of [[0, LEFT_X], [1, RIGHT_X]]) {
    const x = p.x - ox - INSET, y = p.y - PANEL_Y - INSET;
    if (x >= 0 && x <= PANEL_W && y >= 0 && y <= PANEL_H) return { side, x, y };
  }
  return null;
}

canvas.addEventListener('pointerdown', (event) => {
  wakeAudio();
  const p = toLogical(event);
  const button = game.buttons.find((b) => inRect(p, b));
  if (button) {
    if (button.id === 'flicker') { game.flicker = true; return; }
    sfx.click();
    button.action();
    return;
  }
  const hit = panelHit(p);
  if (!hit) return;
  if (game.screen === 'menu') { startScene(); return; }
  game.cross = { side: hit.side, x: hit.x, y: hit.y, shown: false };
  guess(hit.side, hit.x, hit.y);
});
window.addEventListener('pointerup', () => { if (!keysHeld.has(' ')) game.flicker = false; });
canvas.addEventListener('pointermove', (event) => {
  const p = toLogical(event);
  const button = game.buttons.find((b) => inRect(p, b));
  game.hoverId = button ? button.id : null;
  canvas.style.cursor = button || panelHit(p) ? 'pointer' : 'default';
});

const keysHeld = new Set();
window.addEventListener('keydown', (event) => {
  const key = event.key;
  if ([' ', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(key)) event.preventDefault();
  wakeAudio();
  keysHeld.add(key.toLowerCase());
  if (event.repeat && !key.startsWith('Arrow')) return;

  if (key === 'm' || key === 'M') { setMuted(!isMuted()); return; }
  if (game.screen === 'menu') {
    if (key >= '1' && key <= '6') { game.sceneIdx = Number(key) - 1; preparePreview(); }
    else if (key === 'd' || key === 'D') cycleDifficulty();
    else if (key === 'Enter') startScene();
    return;
  }
  if (game.screen === 'win' || game.screen === 'lose') {
    if (key === 'Enter') game.screen === 'win' ? nextScene() : startScene();
    else if (key === 'Escape') toMenu();
    return;
  }
  // playing
  if (key === ' ' || key === 'f' || key === 'F') game.flicker = true;
  else if (key === 'h' || key === 'H') useHint();
  else if (key === 'p' || key === 'P' || key === 'Escape') game.paused = !game.paused;
  else if (key === 'r' || key === 'R') startScene();
  else if (key.startsWith('Arrow')) moveCross(key, event.shiftKey ? 26 : 9);
  else if (key === 'Enter' && game.cross.shown) guess(game.cross.side, game.cross.x, game.cross.y);
  else if (key === 'Tab') { event.preventDefault(); game.cross.side = 1 - game.cross.side; game.cross.shown = true; }
});
window.addEventListener('keyup', (event) => {
  keysHeld.delete(event.key.toLowerCase());
  if (event.key === ' ' || event.key === 'f' || event.key === 'F') game.flicker = false;
});

function moveCross(key, step) {
  const c = game.cross;
  c.shown = true;
  if (key === 'ArrowLeft') c.x -= step;
  if (key === 'ArrowRight') c.x += step;
  if (key === 'ArrowUp') c.y -= step;
  if (key === 'ArrowDown') c.y += step;
  if (c.x < 0 && c.side === 1) { c.side = 0; c.x = PANEL_W + c.x; }
  if (c.x > PANEL_W && c.side === 0) { c.side = 1; c.x -= PANEL_W; }
  c.x = Math.max(0, Math.min(PANEL_W, c.x));
  c.y = Math.max(0, Math.min(PANEL_H, c.y));
}
function cycleDifficulty() {
  const i = DIFF_ORDER.indexOf(game.difficulty);
  game.difficulty = DIFF_ORDER[(i + 1) % DIFF_ORDER.length];
  preparePreview();
}
function nextScene() {
  game.sceneIdx = (game.sceneIdx + 1) % SCENES.length;
  startScene();
}

// -------------------------------------------------------------- drawing ---

function rrect(x, y, w, h, r, fill, stroke) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 2; ctx.stroke(); }
}
function text(str, x, y, size, colour, align = 'left', weight = 700) {
  ctx.font = `${weight} ${size}px "Trebuchet MS", "Segoe UI", system-ui, sans-serif`;
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillStyle = colour;
  ctx.fillText(str, x, y);
}
const fmtTime = (s) => `${Math.floor(s / 60)}:${String(Math.max(0, Math.ceil(s % 60))).padStart(2, '0')}`;

function drawBackdrop() {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#0d2b3a'); g.addColorStop(1, '#14404f');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // a dotted postal route wandering behind everything
  ctx.save();
  ctx.strokeStyle = 'rgba(255,243,214,0.16)'; ctx.lineWidth = 3; ctx.setLineDash([2, 14]);
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-20, 700);
  ctx.bezierCurveTo(320, 560, 420, 760, 700, 640);
  ctx.bezierCurveTo(940, 540, 1080, 700, 1300, 600);
  ctx.stroke();
  ctx.setLineDash([]);
  // compass rose, top right, very faint
  ctx.translate(1196, 66); ctx.strokeStyle = 'rgba(255,243,214,0.2)'; ctx.lineWidth = 2;
  for (let i = 0; i < 4; i++) {
    ctx.rotate(Math.PI / 2);
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(9, -12); ctx.lineTo(0, -44); ctx.lineTo(-9, -12);
    ctx.closePath(); ctx.stroke();
  }
  ctx.restore();
  // airmail stripe along the very top
  for (let x = -24; x < W; x += 48) {
    ctx.fillStyle = '#c94f4f';
    ctx.beginPath(); ctx.moveTo(x, 10); ctx.lineTo(x + 24, 0); ctx.lineTo(x + 36, 0); ctx.lineTo(x + 12, 10); ctx.fill();
    ctx.fillStyle = '#4f86c6';
    ctx.beginPath(); ctx.moveTo(x + 24, 10); ctx.lineTo(x + 48, 0); ctx.lineTo(x + 60, 0); ctx.lineTo(x + 36, 10); ctx.fill();
  }
}

/** One postcard: white border with airmail ticks, the picture, a caption chip. */
function drawPostcard(ox, elements, caption, captionColour) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = 22; ctx.shadowOffsetY = 8;
  rrect(ox, PANEL_Y, OUTER_W, OUTER_H, 10, '#fffaf0');
  ctx.restore();
  // airmail ticks inside the border
  ctx.save();
  ctx.beginPath(); ctx.roundRect(ox + 3, PANEL_Y + 3, OUTER_W - 6, OUTER_H - 6, 8); ctx.clip();
  for (let x = ox - 20; x < ox + OUTER_W; x += 34) {
    ctx.fillStyle = '#d96a6a';
    ctx.beginPath(); ctx.moveTo(x, PANEL_Y + 11); ctx.lineTo(x + 15, PANEL_Y); ctx.lineTo(x + 24, PANEL_Y); ctx.lineTo(x + 9, PANEL_Y + 11); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x, PANEL_Y + OUTER_H); ctx.lineTo(x + 15, PANEL_Y + OUTER_H - 11); ctx.lineTo(x + 24, PANEL_Y + OUTER_H - 11); ctx.lineTo(x + 9, PANEL_Y + OUTER_H); ctx.fill();
  }
  ctx.restore();
  ctx.save();
  ctx.translate(ox + INSET, PANEL_Y + INSET);
  paintPicture(ctx, scene(), elements);
  ctx.strokeStyle = 'rgba(30,40,50,0.35)'; ctx.lineWidth = 2;
  ctx.strokeRect(0, 0, PANEL_W, PANEL_H);
  ctx.restore();
  // caption chip
  ctx.font = '700 15px "Trebuchet MS", system-ui, sans-serif';
  const w = ctx.measureText(caption).width + 26;
  rrect(ox + INSET + 10, PANEL_Y + INSET + 10, w, 30, 15, captionColour);
  text(caption, ox + INSET + 10 + w / 2, PANEL_Y + INSET + 26, 15, '#ffffff', 'center');
}

/** Found rings (both cards), the hint ring, and — on a loss — the answers. */
function drawMarkers(foundSet) {
  const t = now();
  for (const ox of [LEFT_X, RIGHT_X]) {
    game.targets.forEach((target, i) => {
      const x = ox + INSET + target.x, y = PANEL_Y + INSET + target.y;
      if (foundSet.has(i)) {
        ctx.beginPath(); ctx.arc(x, y, target.r * 0.72, 0, Math.PI * 2);
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 6; ctx.stroke();
        ctx.strokeStyle = '#e4572e'; ctx.lineWidth = 3.5; ctx.stroke();
        // a little stamp tick at the ring's shoulder
        circle(x + target.r * 0.52, y - target.r * 0.52, 11, '#e4572e');
        text('✓', x + target.r * 0.52, y - target.r * 0.52 + 1, 14, '#ffffff', 'center');
      } else if (game.screen === 'lose') {
        ctx.beginPath(); ctx.arc(x, y, target.r * 0.72, 0, Math.PI * 2);
        ctx.setLineDash([7, 6]); ctx.strokeStyle = '#33414f'; ctx.lineWidth = 3.5; ctx.stroke();
        ctx.setLineDash([]);
      }
      if (i === game.hintPos && t < game.hintUntil) {
        const pulse = 0.75 + Math.sin(t * 7) * 0.22;
        ctx.beginPath(); ctx.arc(x, y, target.r * pulse + 12, 0, Math.PI * 2);
        ctx.setLineDash([10, 8]); ctx.lineDashOffset = -t * 46;
        ctx.strokeStyle = '#f2b134'; ctx.lineWidth = 5; ctx.stroke();
        ctx.setLineDash([]);
      }
    });
  }
  if (game.cross.shown && game.screen === 'play') {
    const ox = game.cross.side === 0 ? LEFT_X : RIGHT_X;
    const x = ox + INSET + game.cross.x, y = PANEL_Y + INSET + game.cross.y;
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(x, y, 21, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = '#14404f'; ctx.lineWidth = 2.5; ctx.stroke();
    for (const [dx, dy] of [[0, -30], [0, 30], [-30, 0], [30, 0]]) {
      ctx.beginPath(); ctx.moveTo(x + dx * 0.72, y + dy * 0.72); ctx.lineTo(x + dx, y + dy);
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4; ctx.stroke();
    }
    circle(x, y, 3.5, '#e4572e');
  }
}
function circle(x, y, r, fill) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = fill; ctx.fill();
}

/** The big counter badge overlapping both cards: how many are left. */
function drawCounterBadge(foundCount) {
  const cx = W / 2, cy = PANEL_Y + OUTER_H / 2;
  const left = game.targets.length - foundCount;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.4)'; ctx.shadowBlur = 16; ctx.shadowOffsetY = 5;
  circle(cx, cy, 50, '#fff6e0');
  ctx.restore();
  ctx.beginPath(); ctx.arc(cx, cy, 50, 0, Math.PI * 2);
  ctx.strokeStyle = '#c94f4f'; ctx.lineWidth = 3; ctx.setLineDash([6, 5]); ctx.stroke(); ctx.setLineDash([]);
  // progress arc
  ctx.beginPath();
  ctx.arc(cx, cy, 42, -Math.PI / 2, -Math.PI / 2 + (foundCount / game.targets.length) * Math.PI * 2);
  ctx.strokeStyle = '#2e8b8b'; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.stroke();
  text(String(left), cx, cy - 9, 42, '#14404f', 'center', 800);
  text(game.screen === 'menu' ? 'TO FIND' : 'LEFT', cx, cy + 24, 14, '#c94f4f', 'center', 800);
}

function chip(x, y, label, value, colour = '#fff6e0', valueColour = '#14404f') {
  ctx.font = '800 12px "Trebuchet MS", system-ui, sans-serif';
  const labelW = ctx.measureText(label).width;
  ctx.font = '800 24px "Trebuchet MS", system-ui, sans-serif';
  const w = labelW + ctx.measureText(value).width + 52;
  rrect(x, y, w, 46, 23, colour);
  text(label, x + 16, y + 24, 12, '#8a6a4a', 'left', 800);
  text(value, x + w - 16, y + 24, 24, valueColour, 'right', 800);
  return w;
}

function button(id, x, y, w, h, label, action, style = {}) {
  const hover = game.hoverId === id;
  const fill = style.fill || (hover ? '#f2b134' : '#fff6e0');
  rrect(x, y, w, h, h / 2, fill, style.stroke || null);
  text(label, x + w / 2, y + h / 2 + 1, style.size || 18, style.colour || '#14404f', 'center', 800);
  game.buttons.push({ id, x, y, w, h, action });
}

function drawHeader() {
  if (game.screen === 'menu') {
    text('TWIN POSTCARDS', 28, 52, 46, '#fff6e0', 'left', 800);
    text('a spot-the-difference tour · one of these postcards is forged', 30, 88, 19, '#bfe0ea', 'left', 600);
    // difficulty chips + start, top right
    let x = 806;
    for (const key of DIFF_ORDER) {
      const active = game.difficulty === key;
      button(`diff-${key}`, x, 30, 108, 42, DIFFICULTIES[key].label,
        () => { game.difficulty = key; preparePreview(); },
        { fill: active ? '#e4572e' : 'rgba(255,246,224,0.16)', colour: active ? '#ffffff' : '#fff6e0', size: 17 });
      x += 116;
    }
    button('start', 806, 80, 340, 34, `▶  POST IT — ${scene().title}`,
      () => startScene(), { fill: '#2e8b8b', colour: '#ffffff', size: 17 });
    return;
  }
  text(scene().title.toUpperCase(), 28, 44, 32, '#fff6e0', 'left', 800);
  text(`${scene().place} · ${diff().label}${game.save[scene().id] ? ` · best ${game.save[scene().id].best}` : ''}`,
    30, 78, 17, '#bfe0ea', 'left', 600);
  const timed = diff().timeMul > 0;
  const timeValue = timed ? fmtTime(game.timeLeft) : fmtTime(game.elapsed);
  const urgent = timed && game.timeLeft <= 15 && game.screen === 'play';
  let x = 762;
  x += chip(x, 26, timed ? 'TIME LEFT' : 'ELAPSED', timeValue,
    urgent ? '#c94f4f' : '#fff6e0', urgent ? '#ffffff' : '#14404f') + 12;
  x += chip(x, 26, 'SCORE', String(game.score)) + 12;
  chip(x, 26, 'FOUND', `${game.found.size}/${game.targets.length}`);
  if (game.chain > 0 && game.screen === 'play') {
    text(`combo ×${game.chain + 1} — keep going!`, 1252, 92, 17, '#f2b134', 'right', 800);
  }
}

function drawFooter() {
  game.buttons = game.buttons.filter((b) => b.id.startsWith('diff-') || b.id === 'start');
  if (game.screen === 'menu') {
    // the postcard rack: six miniatures, the chosen one ringed
    SCENES.forEach((s, i) => {
      const x = 24 + i * 206, y = 612, w = 194, h = 118;
      const chosen = i === game.sceneIdx;
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.4)'; ctx.shadowBlur = 12; ctx.shadowOffsetY = 4;
      rrect(x, y, w, h, 8, '#fffaf0');
      ctx.restore();
      if (chosen) rrect(x - 3, y - 3, w + 6, h + 6, 10, null, '#f2b134');
      ctx.save();
      ctx.beginPath(); ctx.roundRect(x + 7, y + 7, w - 14, h - 40, 5); ctx.clip();
      ctx.translate(x + 7, y + 7);
      ctx.scale((w - 14) / PANEL_W, (h - 40) / PANEL_H);
      const keep = game.sceneIdx;
      game.sceneIdx = i;
      paintPicture(ctx, s, honestPicture(s));
      game.sceneIdx = keep;
      ctx.restore();
      text(`${i + 1} · ${s.title}`, x + w / 2, y + h - 17, 14.5, '#14404f', 'center', 800);
      const saved = game.save[s.id];
      if (saved) text('★'.repeat(saved.stars), x + w - 10, y + 18, 15, '#f2b134', 'right', 800);
      game.buttons.push({ id: `scene-${i}`, x, y, w, h,
        action: () => { if (game.sceneIdx === i) startScene(); else { game.sceneIdx = i; preparePreview(); } } });
    });
    text('Click a difference on either postcard · hold SPACE to flicker-compare · H hint · arrows + Enter to mark by keyboard · D difficulty',
      W / 2, 762, 17, '#bfe0ea', 'center', 600);
    return;
  }
  // message bar + found pips
  rrect(24, 606, 1232, 40, 20, 'rgba(255,246,224,0.12)');
  text(game.message, 48, 627, 19, '#fff6e0', 'left', 600);
  game.targets.forEach((_, i) => {
    const x = 1196 - (game.targets.length - 1 - i) * 34;
    circle(x, 626, 12, game.found.has(i) ? '#2e8b8b' : 'rgba(255,246,224,0.25)');
    if (game.found.has(i)) text('✓', x, 627, 14, '#ffffff', 'center', 800);
  });
  if (game.screen === 'play' && !game.paused) {
    button('hint', 24, 662, 196, 54, `💡 Hint (${game.hintsLeft})  H`, useHint);
    button('flicker', 234, 662, 268, 54, game.flicker ? 'FLICKERING…' : 'Hold to flicker  SPACE',
      () => {}, { fill: game.flicker ? '#f2b134' : '#fff6e0' });
    button('pause', 516, 662, 150, 54, '❚❚ Pause  P', () => { game.paused = true; });
    button('restart', 680, 662, 170, 54, '↺ Restart  R', startScene);
    button('menu', 864, 662, 150, 54, '✉ Postcards', toMenu);
    button('mute', 1028, 662, 228, 54, isMuted() ? '🔇 Sound off  M' : '🔊 Sound on  M',
      () => setMuted(!isMuted()));
    text('Click either postcard where they differ · a wrong guess costs points and time · Tab switches the keyboard ring',
      W / 2, 754, 16, '#8fb8c4', 'center', 600);
  }
}

function drawOverlayCard(title, subtitle, rows, buttons) {
  ctx.fillStyle = 'rgba(9,30,40,0.55)';
  ctx.fillRect(0, PANEL_Y, W, OUTER_H);
  const x = W / 2 - 270, y = 196, w = 540, h = 356;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 30; ctx.shadowOffsetY = 10;
  rrect(x, y, w, h, 18, '#fffaf0');
  ctx.restore();
  // postmark stamp, rotated in the corner
  ctx.save();
  ctx.translate(x + w - 86, y + 74); ctx.rotate(-0.28);
  ctx.beginPath(); ctx.arc(0, 0, 52, 0, Math.PI * 2);
  ctx.strokeStyle = '#c94f4f'; ctx.lineWidth = 3; ctx.setLineDash([6, 5]); ctx.stroke(); ctx.setLineDash([]);
  text(game.screen === 'win' ? 'DELIVERED' : 'RETURNED', 0, -8, 15, '#c94f4f', 'center', 800);
  text(scene().place.toUpperCase(), 0, 14, 11, '#c94f4f', 'center', 700);
  ctx.restore();
  text(title, x + 36, y + 58, 38, '#14404f', 'left', 800);
  text(subtitle, x + 38, y + 98, 18, '#7a6a55', 'left', 600);
  rows.forEach(([label, value], i) => {
    const ry = y + 148 + i * 40;
    text(label, x + 38, ry, 18, '#7a6a55', 'left', 600);
    text(value, x + w - 140, ry, 20, '#14404f', 'right', 800);
  });
  buttons.forEach(([id, label, action, primary], i) => {
    button(id, x + 36 + i * 164, y + h - 74, 152, 50, label, action,
      primary ? { fill: '#2e8b8b', colour: '#ffffff' } : {});
  });
}

function drawEndOverlay() {
  if (game.screen === 'win') {
    const stars = '★'.repeat(game.stars) + '☆'.repeat(3 - game.stars);
    drawOverlayCard('Postcard complete!', 'Every forgery found. Stamp earned.', [
      ['Stars', stars],
      ['Score', String(game.score - game.bonus)],
      ['Time bonus', `+${game.bonus}`],
      ['Mistakes · hints', `${game.mistakes} · ${game.hintsUsed}`],
    ], [
      ['next', 'Next postcard ▶', nextScene, true],
      ['replay', '↺ Replay', startScene, false],
      ['menu2', '✉ Postcards', toMenu, false],
    ]);
  } else if (game.screen === 'lose') {
    drawOverlayCard('Return to sender', `The post left with ${remaining()} ${remaining() === 1 ? 'forgery' : 'forgeries'} still hidden (dashed rings).`, [
      ['Found', `${game.found.size} of ${game.targets.length}`],
      ['Score', String(game.score)],
      ['Mistakes', String(game.mistakes)],
      ['Difficulty', diff().label],
    ], [
      ['retry', '↺ Try again', startScene, true],
      ['menu2', '✉ Postcards', toMenu, false],
    ]);
  } else if (game.paused) {
    drawOverlayCard('Paused', 'The postcards wait. No peeking at the answers.', [
      ['Found', `${game.found.size} of ${game.targets.length}`],
      ['Score', String(game.score)],
    ], [
      ['resume', '▶ Resume', () => { game.paused = false; }, true],
      ['restart2', '↺ Restart', startScene, false],
      ['menu2', '✉ Postcards', toMenu, false],
    ]);
  }
}

function drawParticlesAndFloaters() {
  const t = now();
  for (const p of game.particles) {
    const age = t - p.born;
    if (age > p.life) continue;
    ctx.globalAlpha = 1 - age / p.life;
    circle(p.x, p.y, p.r, p.colour);
  }
  ctx.globalAlpha = 1;
  for (const f of game.floaters) {
    const age = shotMode ? 0.25 : t - f.born;
    if (age > 1.15) continue;
    ctx.globalAlpha = 1 - age / 1.15;
    text(f.text, f.x, f.y - age * 44, 26, f.colour, 'center', 800);
  }
  ctx.globalAlpha = 1;
}

function draw() {
  drawBackdrop();
  game.buttons = [];
  drawHeader();
  ctx.save();
  if (now() < game.shakeUntil) {
    const k = (game.shakeUntil - now()) * 26;
    ctx.translate(Math.sin(now() * 90) * k, 0);
  }
  const preview = game.screen === 'menu';
  const foundSet = preview
    ? new Set(game.targets.map((_, i) => i).slice(0, game.previewFound))
    : game.found;
  drawPostcard(LEFT_X, game.honest, 'ORIGINAL', '#2e8b8b');
  const rightElements = game.flicker && game.screen === 'play' ? game.honest : game.forged;
  drawPostcard(RIGHT_X, rightElements,
    game.flicker && game.screen === 'play' ? 'FLICKER — ORIGINAL' : 'FORGED?',
    game.flicker && game.screen === 'play' ? '#f2b134' : '#c94f4f');
  drawMarkers(foundSet);
  drawCounterBadge(preview ? 0 : foundSet.size);
  ctx.restore();
  drawFooter();
  drawParticlesAndFloaters();
  drawEndOverlay();
}

// ----------------------------------------------------------------- loop ---

let lastFrame = performance.now();
function frame(tms) {
  const dt = Math.min(0.05, (tms - lastFrame) / 1000);
  lastFrame = tms;
  if (game.screen === 'play' && !game.paused && !shotMode) {
    game.elapsed += dt;
    if (diff().timeMul > 0) {
      game.timeLeft -= dt;
      const sec = Math.ceil(game.timeLeft);
      if (sec <= 5 && sec >= 1 && sec !== game.lastTickSec) { game.lastTickSec = sec; sfx.tick(); }
      if (game.timeLeft <= 0) { game.timeLeft = 0; loseScene(); }
    }
    if (game.elapsed - game.lastFindAt > 6) game.chain = 0;
  }
  const t = now();
  if (!shotMode) for (const p of game.particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 190 * dt; }
  if (!shotMode) game.particles = game.particles.filter((p) => t - p.born < p.life);
  if (!shotMode) game.floaters = game.floaters.filter((f) => t - f.born < 1.15);
  draw();
  requestAnimationFrame(frame);
}

function fitCanvas() {
  const scale = Math.min(window.innerWidth / W, window.innerHeight / H);
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(W * scale * dpr);
  canvas.height = Math.round(H * scale * dpr);
  canvas.style.width = `${W * scale}px`;
  canvas.style.height = `${H * scale}px`;
  ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

// ------------------------------------------------------- screenshot staging
// ?shot=start|play|end freezes a representative moment (see shots.js) so the
// entry screenshots are real renders of the real game, deterministically.
if (plan) {
  game.sceneIdx = plan.scene;
  game.difficulty = plan.difficulty;
  if (plan.screen === 'menu') {
    game.previewFound = plan.previewFound;
    toMenu();
  } else {
    startScene();
    for (const i of plan.found) game.found.add(i);
    game.score = plan.score;
    game.chain = plan.chain;
    game.mistakes = plan.mistakes;
    game.hintsLeft = plan.hintsLeft;
    game.hintsUsed = plan.hintsUsed;
    game.elapsed = plan.elapsed;
    game.timeLeft = plan.timeLeft;
    game.message = plan.message;
    if (plan.hintPos >= 0) { game.hintPos = plan.hintPos; game.hintUntil = Infinity; }
    if (plan.cross) { game.cross = { ...plan.cross, shown: true }; }
    if (plan.screen === 'win') {
      game.screen = 'win';
      game.bonus = plan.bonus;
      game.stars = plan.stars;
      // a frozen confetti sprinkle so the win card sits in a celebration
      for (let i = 0; i < 70; i++) {
        game.particles.push({
          x: 90 + ((i * 173) % 1100), y: 120 + ((i * 97) % 430),
          vx: 0, vy: 0, r: 2.5 + (i % 4), born: now(), life: 999,
          colour: ['#e4572e', '#f2b134', '#2e8b8b', '#ef7aa0', '#4f86c6'][i % 5],
        });
      }
    }
    if (plan.floater) {
      game.floaters.push({ ...plan.floater, born: now() - 0.25 });
    }
  }
} else {
  toMenu();
}
requestAnimationFrame(frame);
