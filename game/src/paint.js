// paint.js — the postcard painter. Every picture in Twin Postcards is drawn
// from code at runtime: a scene is a list of little vector "stamps"
// (elements), and this module knows how to draw each kind. No image assets,
// no fonts to load, nothing fetched — just canvas paths.
//
// An element is { k, x, y, s, c, d, flip, seed }:
//   k     kind name, a key of PAINTERS below
//   x, y  centre in panel coordinates (the panel picture is 560x440)
//   s     scale, roughly the element's radius in pixels
//   c, d  main and accent colours
//   flip  mirror horizontally (some differences are a flipped element)
//   seed  small integer so speckles/stars are stable between the two panels

export const PANEL_W = 560;
export const PANEL_H = 440;

/** Deterministic 0..1 from an integer seed — same speckle on both postcards. */
export function hash01(n) {
  let x = (n * 2654435761) >>> 0;
  x ^= x >> 13; x = (x * 1274126177) >>> 0; x ^= x >> 16;
  return (x >>> 0) / 4294967296;
}

function circle(ctx, x, y, r, fill) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
}
function ellipse(ctx, x, y, rx, ry, fill, rot = 0) {
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
}
function rect(ctx, x, y, w, h, fill) {
  if (fill) ctx.fillStyle = fill;
  ctx.fillRect(x, y, w, h);
}
function rrect(ctx, x, y, w, h, r, fill) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
}
function poly(ctx, pts, fill) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
}
function line(ctx, x1, y1, x2, y2, stroke, w) {
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2);
  ctx.strokeStyle = stroke; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.stroke();
}

/** Vertical gradient backdrop plus a far band (sea, meadow, rooftops...). */
export function paintBackdrop(ctx, scene) {
  const g = ctx.createLinearGradient(0, 0, 0, PANEL_H);
  g.addColorStop(0, scene.sky[0]); g.addColorStop(1, scene.sky[1]);
  ctx.fillStyle = g; ctx.fillRect(0, 0, PANEL_W, PANEL_H);
  if (scene.band) {
    ctx.fillStyle = scene.band.c;
    ctx.beginPath();
    ctx.moveTo(0, scene.band.y);
    for (let x = 0; x <= PANEL_W; x += 40) {
      ctx.lineTo(x, scene.band.y + Math.sin(x / 90 + (scene.band.phase || 0)) * (scene.band.wave || 0));
    }
    ctx.lineTo(PANEL_W, PANEL_H); ctx.lineTo(0, PANEL_H); ctx.closePath(); ctx.fill();
  }
  if (scene.band2) {
    ctx.fillStyle = scene.band2.c;
    ctx.fillRect(0, scene.band2.y, PANEL_W, PANEL_H - scene.band2.y);
  }
  // Cables and lantern strings strung across the scene.
  if (scene.wires) {
    for (const [x1, y1, x2, y2] of scene.wires) {
      ctx.beginPath(); ctx.moveTo(x1, y1);
      ctx.quadraticCurveTo((x1 + x2) / 2, Math.max(y1, y2) + 16, x2, y2);
      ctx.strokeStyle = 'rgba(40,44,60,0.75)'; ctx.lineWidth = 2.5; ctx.stroke();
    }
  }
  // Stable speckle: stars at night, plankton in the lagoon, dust in the bazaar.
  if (scene.speckle) {
    for (let i = 0; i < scene.speckle.n; i++) {
      const x = hash01(scene.seed * 977 + i * 31) * PANEL_W;
      const y = hash01(scene.seed * 613 + i * 47) * scene.speckle.h;
      const r = 1 + hash01(i * 7 + scene.seed) * 1.8;
      ctx.globalAlpha = 0.35 + hash01(i * 13) * 0.6;
      circle(ctx, x, y, r, scene.speckle.c);
    }
    ctx.globalAlpha = 1;
  }
}

const PAINTERS = {
  sun(ctx, e) {
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      line(ctx, Math.cos(a) * e.s * 1.15, Math.sin(a) * e.s * 1.15,
        Math.cos(a) * e.s * 1.55, Math.sin(a) * e.s * 1.55, e.d, e.s * 0.16);
    }
    circle(ctx, 0, 0, e.s, e.c);
    circle(ctx, -e.s * 0.3, -e.s * 0.25, e.s * 0.55, 'rgba(255,255,255,0.35)');
  },
  moon(ctx, e) {
    circle(ctx, 0, 0, e.s, e.c);
    circle(ctx, e.s * 0.45, -e.s * 0.3, e.s * 0.82, e.d); // d = sky colour, bites the crescent
  },
  cloud(ctx, e) {
    ellipse(ctx, 0, 0, e.s * 1.5, e.s * 0.62, e.c);
    circle(ctx, -e.s * 0.7, -e.s * 0.25, e.s * 0.62, e.c);
    circle(ctx, e.s * 0.15, -e.s * 0.5, e.s * 0.8, e.c);
    circle(ctx, e.s * 0.85, -e.s * 0.2, e.s * 0.55, e.c);
    ellipse(ctx, 0, e.s * 0.28, e.s * 1.35, e.s * 0.4, 'rgba(90,110,160,0.18)');
  },
  bird(ctx, e) {
    ctx.beginPath();
    ctx.arc(-e.s * 0.55, 0, e.s * 0.6, Math.PI * 1.15, Math.PI * 1.95);
    ctx.arc(e.s * 0.55, 0, e.s * 0.6, Math.PI * 1.05, Math.PI * 1.85);
    ctx.strokeStyle = e.c; ctx.lineWidth = Math.max(2, e.s * 0.18); ctx.lineCap = 'round'; ctx.stroke();
  },
  mountain(ctx, e) {
    poly(ctx, [[-e.s * 1.7, e.s], [0, -e.s * 1.25], [e.s * 1.7, e.s]], e.c);
    poly(ctx, [[0, -e.s * 1.25], [e.s * 1.7, e.s], [e.s * 0.35, e.s]], 'rgba(0,0,0,0.14)');
    if (e.d) poly(ctx, [[-e.s * 0.42, -e.s * 0.68], [0, -e.s * 1.25], [e.s * 0.42, -e.s * 0.68],
      [e.s * 0.18, -e.s * 0.82], [0, -e.s * 0.62], [-e.s * 0.2, -e.s * 0.84]], e.d);
  },
  hill(ctx, e) {
    ellipse(ctx, 0, e.s * 0.9, e.s * 2.6, e.s * 1.15, e.c);
    for (let i = 0; i < 7; i++) {
      const x = (hash01(e.seed + i * 3) - 0.5) * e.s * 4;
      const y = e.s * 0.35 + hash01(e.seed + i * 5) * e.s * 0.7;
      line(ctx, x, y, x + 3, y - e.s * 0.22, e.d, 2);
    }
  },
  tree(ctx, e) {
    rect(ctx, -e.s * 0.11, 0, e.s * 0.22, e.s * 1.05, '#7a4a2b');
    circle(ctx, 0, -e.s * 0.55, e.s * 0.78, e.c);
    circle(ctx, -e.s * 0.62, -e.s * 0.1, e.s * 0.55, e.c);
    circle(ctx, e.s * 0.62, -e.s * 0.12, e.s * 0.58, e.c);
    circle(ctx, -e.s * 0.25, -e.s * 0.8, e.s * 0.4, 'rgba(255,255,255,0.22)');
    for (let i = 0; i < 6; i++) {
      const a = hash01(e.seed + i * 11) * Math.PI * 2;
      const r = e.s * (0.3 + hash01(e.seed + i * 17) * 0.55);
      circle(ctx, Math.cos(a) * r, -e.s * 0.4 + Math.sin(a) * r * 0.8, e.s * 0.11, e.d);
    }
  },
  pine(ctx, e) {
    rect(ctx, -e.s * 0.1, e.s * 0.55, e.s * 0.2, e.s * 0.6, '#6b4026');
    for (let i = 0; i < 3; i++) {
      const w = e.s * (1.05 - i * 0.27), y = e.s * (0.75 - i * 0.62);
      poly(ctx, [[-w, y], [0, y - e.s * 0.95], [w, y]], i % 2 ? e.d : e.c);
    }
  },
  palm(ctx, e) {
    ctx.beginPath(); ctx.moveTo(0, e.s * 1.1);
    ctx.quadraticCurveTo(e.s * 0.35, 0, e.s * 0.75, -e.s * 0.95);
    ctx.strokeStyle = '#8a5a33'; ctx.lineWidth = e.s * 0.2; ctx.lineCap = 'round'; ctx.stroke();
    for (let i = 0; i < 6; i++) {
      const a = Math.PI * (0.95 + i * 0.22);
      ctx.beginPath(); ctx.moveTo(e.s * 0.75, -e.s * 0.95);
      ctx.quadraticCurveTo(e.s * 0.75 + Math.cos(a) * e.s * 0.9, -e.s * 0.95 + Math.sin(a) * e.s * 0.55 - e.s * 0.3,
        e.s * 0.75 + Math.cos(a) * e.s * 1.35, -e.s * 0.95 + Math.sin(a) * e.s * 0.9 + e.s * 0.25);
      ctx.strokeStyle = e.c; ctx.lineWidth = e.s * 0.13; ctx.stroke();
    }
    circle(ctx, e.s * 0.62, -e.s * 0.82, e.s * 0.17, e.d);
    circle(ctx, e.s * 0.88, -e.s * 0.78, e.s * 0.15, e.d);
  },
  house(ctx, e) {
    rect(ctx, -e.s * 0.85, -e.s * 0.15, e.s * 1.7, e.s * 1.25, e.c);
    poly(ctx, [[-e.s * 1.02, -e.s * 0.12], [0, -e.s * 1.05], [e.s * 1.02, -e.s * 0.12]], e.d);
    rect(ctx, -e.s * 0.22, e.s * 0.42, e.s * 0.44, e.s * 0.68, '#5b3a24');
    circle(ctx, e.s * 0.12, e.s * 0.78, e.s * 0.05, '#ffd76a');
    for (const wx of [-0.58, 0.42]) {
      rect(ctx, e.s * wx, e.s * 0.12, e.s * 0.34, e.s * 0.4, '#ffe9a8');
      line(ctx, e.s * (wx + 0.17), e.s * 0.12, e.s * (wx + 0.17), e.s * 0.52, '#8a6a44', 2);
    }
    rect(ctx, e.s * 0.45, -e.s * 0.95, e.s * 0.26, e.s * 0.5, '#9a5a4a');
  },
  tower(ctx, e) {
    rect(ctx, -e.s * 0.55, -e.s * 0.7, e.s * 1.1, e.s * 1.85, e.c);
    for (let i = 0; i < 4; i++) rect(ctx, -e.s * 0.55 + i * e.s * 0.3, -e.s * 0.95, e.s * 0.2, e.s * 0.28, e.c);
    poly(ctx, [[-e.s * 0.72, -e.s * 0.68], [0, -e.s * 1.5], [e.s * 0.72, -e.s * 0.68]], e.d);
    rrect(ctx, -e.s * 0.2, -e.s * 0.35, e.s * 0.4, e.s * 0.62, e.s * 0.18, '#ffe9a8');
    rrect(ctx, -e.s * 0.24, e.s * 0.55, e.s * 0.48, e.s * 0.62, e.s * 0.2, '#4a3220');
    line(ctx, 0, -e.s * 1.5, 0, -e.s * 1.95, '#4a3220', 3);
    poly(ctx, [[0, -e.s * 1.95], [e.s * 0.55, -e.s * 1.78], [0, -e.s * 1.6]], e.d);
  },
  boat(ctx, e) {
    poly(ctx, [[-e.s * 1.15, e.s * 0.35], [e.s * 1.15, e.s * 0.35], [e.s * 0.8, e.s * 0.85], [-e.s * 0.8, e.s * 0.85]], e.d);
    line(ctx, 0, e.s * 0.4, 0, -e.s * 1.25, '#6b4026', e.s * 0.1);
    poly(ctx, [[e.s * 0.08, -e.s * 1.2], [e.s * 0.08, e.s * 0.25], [e.s * 0.85, e.s * 0.25]], e.c);
    poly(ctx, [[-e.s * 0.08, -e.s * 0.95], [-e.s * 0.08, e.s * 0.25], [-e.s * 0.62, e.s * 0.25]], '#ffffff');
    poly(ctx, [[0, -e.s * 1.25], [e.s * 0.42, -e.s * 1.12], [0, -e.s * 0.98]], '#e4572e');
    ellipse(ctx, 0, e.s * 1.02, e.s * 1.05, e.s * 0.14, 'rgba(255,255,255,0.4)');
  },
  balloon(ctx, e) {
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.ellipse(0, -e.s * 0.35, e.s * (0.32 + Math.abs(i) * 0.3), e.s * 1.0, 0, 0, Math.PI * 2);
      ctx.fillStyle = i % 2 === 0 ? e.c : e.d; ctx.fill();
    }
    line(ctx, -e.s * 0.55, e.s * 0.5, -e.s * 0.3, e.s * 1.05, '#6b4a2f', 2);
    line(ctx, e.s * 0.55, e.s * 0.5, e.s * 0.3, e.s * 1.05, '#6b4a2f', 2);
    rrect(ctx, -e.s * 0.36, e.s * 1.0, e.s * 0.72, e.s * 0.5, 4, '#a06a3a');
    line(ctx, -e.s * 0.36, e.s * 1.18, e.s * 0.36, e.s * 1.18, '#7a4f28', 3);
  },
  tram(ctx, e) {
    rrect(ctx, -e.s * 1.7, -e.s * 0.85, e.s * 3.4, e.s * 1.55, e.s * 0.28, e.c);
    rrect(ctx, -e.s * 1.7, e.s * 0.28, e.s * 3.4, e.s * 0.42, e.s * 0.12, e.d);
    for (let i = 0; i < 5; i++) rrect(ctx, -e.s * 1.48 + i * e.s * 0.62, -e.s * 0.62, e.s * 0.46, e.s * 0.68, 5, '#dff2ff');
    line(ctx, -e.s * 0.5, -e.s * 0.85, 0, -e.s * 1.35, '#3c3c46', 3);
    line(ctx, e.s * 0.5, -e.s * 0.85, 0, -e.s * 1.35, '#3c3c46', 3);
    line(ctx, -e.s * 0.55, -e.s * 1.38, e.s * 0.55, -e.s * 1.38, '#3c3c46', 4);
    circle(ctx, -e.s * 1.05, e.s * 0.85, e.s * 0.3, '#2e2e38');
    circle(ctx, e.s * 1.05, e.s * 0.85, e.s * 0.3, '#2e2e38');
    circle(ctx, -e.s * 1.05, e.s * 0.85, e.s * 0.13, '#b9c2cc');
    circle(ctx, e.s * 1.05, e.s * 0.85, e.s * 0.13, '#b9c2cc');
    circle(ctx, e.s * 1.52, e.s * 0.05, e.s * 0.14, '#ffe9a8');
  },
  cablecar(ctx, e) {
    line(ctx, 0, -e.s * 1.3, 0, -e.s * 0.55, '#3c3c46', 4);
    circle(ctx, 0, -e.s * 1.32, e.s * 0.16, '#3c3c46');
    rrect(ctx, -e.s * 0.95, -e.s * 0.55, e.s * 1.9, e.s * 1.5, e.s * 0.22, e.c);
    rrect(ctx, -e.s * 0.95, -e.s * 0.55, e.s * 1.9, e.s * 0.72, e.s * 0.22, '#dff2ff');
    line(ctx, 0, -e.s * 0.55, 0, e.s * 0.17, e.c, e.s * 0.12);
    rect(ctx, -e.s * 0.95, e.s * 0.42, e.s * 1.9, e.s * 0.18, e.d);
    circle(ctx, e.s * 0.55, e.s * 0.78, e.s * 0.13, '#ffffff');
  },
  windmill(ctx, e) {
    poly(ctx, [[-e.s * 0.62, e.s * 1.25], [-e.s * 0.34, -e.s * 0.7], [e.s * 0.34, -e.s * 0.7], [e.s * 0.62, e.s * 1.25]], e.c);
    poly(ctx, [[-e.s * 0.42, -e.s * 0.68], [0, -e.s * 1.15], [e.s * 0.42, -e.s * 0.68]], e.d);
    rrect(ctx, -e.s * 0.18, e.s * 0.6, e.s * 0.36, e.s * 0.65, e.s * 0.16, '#5b3a24');
    rrect(ctx, -e.s * 0.16, -e.s * 0.3, e.s * 0.32, e.s * 0.4, 4, '#ffe9a8');
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2 + 0.5;
      const tx = Math.cos(a) * e.s * 1.35, ty = -e.s * 0.85 + Math.sin(a) * e.s * 1.35;
      line(ctx, 0, -e.s * 0.85, tx, ty, '#7a5a38', 4);
      poly(ctx, [[tx, ty], [tx - Math.sin(a) * e.s * 0.34, ty + Math.cos(a) * e.s * 0.34],
        [tx * 0.55 - Math.sin(a) * e.s * 0.3, -e.s * 0.85 + (ty + e.s * 0.85) * 0.55 + Math.cos(a) * e.s * 0.3]], '#fff6e0');
    }
    circle(ctx, 0, -e.s * 0.85, e.s * 0.14, '#5b3a24');
  },
  tent(ctx, e) {
    poly(ctx, [[-e.s * 1.25, e.s * 0.8], [0, -e.s * 0.85], [e.s * 1.25, e.s * 0.8]], e.c);
    poly(ctx, [[0, -e.s * 0.85], [e.s * 1.25, e.s * 0.8], [e.s * 0.3, e.s * 0.8]], 'rgba(0,0,0,0.13)');
    poly(ctx, [[-e.s * 0.38, e.s * 0.8], [0, -e.s * 0.05], [e.s * 0.38, e.s * 0.8]], e.d);
    line(ctx, 0, -e.s * 0.85, 0, -e.s * 1.3, '#6b4a2f', 3);
    poly(ctx, [[0, -e.s * 1.3], [e.s * 0.5, -e.s * 1.16], [0, -e.s * 1.0]], '#e4572e');
  },
  lamp(ctx, e) {
    line(ctx, 0, e.s * 1.15, 0, -e.s * 0.75, '#33414f', e.s * 0.13);
    ctx.beginPath(); ctx.moveTo(0, -e.s * 0.75);
    ctx.quadraticCurveTo(e.s * 0.45, -e.s * 1.0, e.s * 0.62, -e.s * 0.7);
    ctx.strokeStyle = '#33414f'; ctx.lineWidth = e.s * 0.11; ctx.stroke();
    circle(ctx, e.s * 0.62, -e.s * 0.52, e.s * 0.34, 'rgba(255,214,106,0.35)');
    circle(ctx, e.s * 0.62, -e.s * 0.52, e.s * 0.2, e.c);
    poly(ctx, [[e.s * 0.34, -e.s * 0.66], [e.s * 0.9, -e.s * 0.66], [e.s * 0.62, -e.s * 0.92]], '#33414f');
    rect(ctx, -e.s * 0.24, e.s * 1.05, e.s * 0.48, e.s * 0.16, '#33414f');
  },
  bench(ctx, e) {
    for (let i = 0; i < 3; i++) rect(ctx, -e.s * 1.15, -e.s * (0.55 - i * 0.3), e.s * 2.3, e.s * 0.17, e.c);
    rect(ctx, -e.s * 1.15, e.s * 0.42, e.s * 2.3, e.s * 0.18, e.c);
    rect(ctx, -e.s * 1.0, -e.s * 0.62, e.s * 0.14, e.s * 1.45, e.d);
    rect(ctx, e.s * 0.86, -e.s * 0.62, e.s * 0.14, e.s * 1.45, e.d);
  },
  cat(ctx, e) {
    ellipse(ctx, 0, e.s * 0.45, e.s * 0.85, e.s * 0.55, e.c);           // body
    circle(ctx, e.s * 0.72, -e.s * 0.18, e.s * 0.48, e.c);               // head
    poly(ctx, [[e.s * 0.38, -e.s * 0.5], [e.s * 0.5, -e.s * 0.95], [e.s * 0.72, -e.s * 0.58]], e.c);
    poly(ctx, [[e.s * 0.78, -e.s * 0.6], [e.s * 1.0, -e.s * 0.92], [e.s * 1.08, -e.s * 0.42]], e.c);
    circle(ctx, e.s * 0.86, -e.s * 0.22, e.s * 0.07, '#22303c');         // eye
    ctx.beginPath(); ctx.moveTo(-e.s * 0.8, e.s * 0.3);
    ctx.quadraticCurveTo(-e.s * 1.45, e.s * 0.1, -e.s * 1.3, -e.s * 0.55);
    ctx.strokeStyle = e.c; ctx.lineWidth = e.s * 0.2; ctx.lineCap = 'round'; ctx.stroke();
    for (const lx of [-0.5, 0.45]) rect(ctx, e.s * lx, e.s * 0.78, e.s * 0.2, e.s * 0.42, e.c);
    if (e.d) { // collar with a bell — a favourite thing for a forger to steal
      ctx.beginPath(); ctx.arc(e.s * 0.62, e.s * 0.12, e.s * 0.34, 0.3, 2.2);
      ctx.strokeStyle = e.d; ctx.lineWidth = e.s * 0.13; ctx.stroke();
      circle(ctx, e.s * 0.72, e.s * 0.42, e.s * 0.11, '#ffd76a');
    }
  },
  sheep(ctx, e) {
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      circle(ctx, Math.cos(a) * e.s * 0.62, Math.sin(a) * e.s * 0.34, e.s * 0.42, e.c);
    }
    circle(ctx, 0, 0, e.s * 0.55, e.c);
    ellipse(ctx, e.s * 0.95, -e.s * 0.1, e.s * 0.34, e.s * 0.28, e.d);
    circle(ctx, e.s * 1.05, -e.s * 0.16, e.s * 0.06, '#ffffff');
    for (const lx of [-0.55, 0.45]) rect(ctx, e.s * lx, e.s * 0.55, e.s * 0.15, e.s * 0.5, e.d);
  },
  fish(ctx, e) {
    ellipse(ctx, 0, 0, e.s * 1.05, e.s * 0.58, e.c);
    poly(ctx, [[-e.s * 0.9, 0], [-e.s * 1.55, -e.s * 0.62], [-e.s * 1.55, e.s * 0.62]], e.d);
    poly(ctx, [[-e.s * 0.1, -e.s * 0.5], [e.s * 0.35, -e.s * 0.95], [e.s * 0.55, -e.s * 0.42]], e.d);
    circle(ctx, e.s * 0.62, -e.s * 0.12, e.s * 0.13, '#ffffff');
    circle(ctx, e.s * 0.66, -e.s * 0.12, e.s * 0.07, '#17303c');
    ctx.beginPath(); ctx.arc(e.s * 0.25, 0, e.s * 0.45, -1.1, 1.1);
    ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = e.s * 0.12; ctx.stroke();
  },
  turtle(ctx, e) {
    ellipse(ctx, 0, 0, e.s * 1.15, e.s * 0.78, e.c);
    ellipse(ctx, 0, -e.s * 0.08, e.s * 0.85, e.s * 0.55, e.d);
    for (const [hx, hy] of [[-0.4, -0.25], [0.25, -0.3], [-0.05, 0.18], [0.5, 0.12]]) {
      poly(ctx, [[e.s * (hx - 0.22), e.s * hy], [e.s * hx, e.s * (hy - 0.2)], [e.s * (hx + 0.22), e.s * hy],
        [e.s * hx, e.s * (hy + 0.2)]], 'rgba(255,255,255,0.28)');
    }
    circle(ctx, e.s * 1.35, -e.s * 0.15, e.s * 0.34, e.c);
    circle(ctx, e.s * 1.46, -e.s * 0.22, e.s * 0.06, '#17303c');
    ellipse(ctx, -e.s * 0.75, e.s * 0.72, e.s * 0.42, e.s * 0.18, e.c, 0.6);
    ellipse(ctx, e.s * 0.8, e.s * 0.72, e.s * 0.42, e.s * 0.18, e.c, -0.6);
  },
  coral(ctx, e) {
    ctx.strokeStyle = e.c; ctx.lineCap = 'round';
    const branch = (x, y, a, len, w, depth) => {
      const nx = x + Math.cos(a) * len, ny = y + Math.sin(a) * len;
      line(ctx, x, y, nx, ny, e.c, w);
      circle(ctx, nx, ny, w * 0.62, e.d);
      if (depth <= 0) return;
      branch(nx, ny, a - 0.55, len * 0.72, w * 0.72, depth - 1);
      branch(nx, ny, a + 0.5, len * 0.75, w * 0.72, depth - 1);
    };
    branch(0, e.s * 0.9, -Math.PI / 2, e.s * 0.85, e.s * 0.3, 3);
  },
  seaweed(ctx, e) {
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath(); ctx.moveTo(i * e.s * 0.4, e.s * 1.0);
      ctx.bezierCurveTo(i * e.s * 0.4 - e.s * 0.4, e.s * 0.3, i * e.s * 0.4 + e.s * 0.45, -e.s * 0.3,
        i * e.s * 0.4 + (i === 0 ? -e.s * 0.15 : e.s * 0.2), -e.s * (1.05 - Math.abs(i) * 0.25));
      ctx.strokeStyle = i === 0 ? e.c : e.d; ctx.lineWidth = e.s * 0.24; ctx.lineCap = 'round'; ctx.stroke();
    }
  },
  shell(ctx, e) {
    ctx.beginPath(); ctx.arc(0, e.s * 0.45, e.s * 0.95, Math.PI, 0); ctx.closePath();
    ctx.fillStyle = e.c; ctx.fill();
    for (let i = 0; i <= 4; i++) {
      const a = Math.PI + (i / 4) * Math.PI;
      line(ctx, 0, e.s * 0.45, Math.cos(a) * e.s * 0.92, e.s * 0.45 + Math.sin(a) * e.s * 0.92, e.d, 3);
    }
    ellipse(ctx, 0, e.s * 0.5, e.s * 0.95, e.s * 0.18, e.d);
  },
  starfish(ctx, e) {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i / 10) * Math.PI * 2;
      const r = i % 2 === 0 ? e.s : e.s * 0.48;
      const x = Math.cos(a) * r, y = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath(); ctx.fillStyle = e.c; ctx.fill();
    circle(ctx, 0, 0, e.s * 0.16, e.d);
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI / 2 + (i / 5) * Math.PI * 2;
      circle(ctx, Math.cos(a) * e.s * 0.55, Math.sin(a) * e.s * 0.55, e.s * 0.09, e.d);
    }
  },
  bubbles(ctx, e) {
    for (let i = 0; i < 5; i++) {
      const x = (hash01(e.seed + i * 7) - 0.5) * e.s * 1.5;
      const y = -i * e.s * 0.48 + e.s * 0.8;
      const r = e.s * (0.16 + hash01(e.seed + i * 3) * 0.16);
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(220,245,255,0.35)'; ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 1.6; ctx.stroke();
      circle(ctx, x - r * 0.35, y - r * 0.35, r * 0.28, 'rgba(255,255,255,0.9)');
    }
  },
  bridge(ctx, e) {
    ctx.beginPath();
    ctx.moveTo(-e.s * 2.1, e.s * 0.55);
    ctx.quadraticCurveTo(0, -e.s * 0.85, e.s * 2.1, e.s * 0.55);
    ctx.lineTo(e.s * 2.1, e.s * 0.95);
    ctx.quadraticCurveTo(0, -e.s * 0.35, -e.s * 2.1, e.s * 0.95);
    ctx.closePath(); ctx.fillStyle = e.c; ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-e.s * 2.1, e.s * 0.42);
    ctx.quadraticCurveTo(0, -e.s * 0.98, e.s * 2.1, e.s * 0.42);
    ctx.strokeStyle = e.d; ctx.lineWidth = e.s * 0.14; ctx.stroke();
    for (let i = -3; i <= 3; i++) {
      const x = i * e.s * 0.55;
      const top = e.s * 0.42 - (1 - (x / (e.s * 2.1)) ** 2) * e.s * 1.05;
      line(ctx, x, top, x, top + e.s * 0.42, e.d, e.s * 0.09);
    }
  },
  stall(ctx, e) {
    rect(ctx, -e.s * 1.25, -e.s * 0.1, e.s * 2.5, e.s * 1.15, e.d);
    for (let i = 0; i < 6; i++) {
      const x = -e.s * 1.45 + i * e.s * 0.49;
      poly(ctx, [[x, -e.s * 0.12], [x + e.s * 0.24, -e.s * 0.85], [x + e.s * 0.49, -e.s * 0.12]],
        i % 2 ? '#fff6e0' : e.c);
    }
    for (let i = 0; i < 5; i++) {
      circle(ctx, -e.s * 0.95 + i * e.s * 0.48, e.s * 0.28, e.s * 0.2,
        ['#e4572e', '#f2b134', '#7fb069', '#c94f7c', '#4f86c6'][i]);
    }
    rect(ctx, -e.s * 1.25, e.s * 0.52, e.s * 2.5, e.s * 0.14, '#6b4a2f');
    rect(ctx, -e.s * 1.32, -e.s * 0.18, e.s * 0.13, e.s * 1.3, '#6b4a2f');
    rect(ctx, e.s * 1.19, -e.s * 0.18, e.s * 0.13, e.s * 1.3, '#6b4a2f');
  },
  lantern(ctx, e) {
    circle(ctx, 0, 0, e.s * 1.35, 'rgba(255,190,90,0.22)');
    ellipse(ctx, 0, 0, e.s * 0.78, e.s * 0.95, e.c);
    for (const k of [-0.5, 0, 0.5]) {
      ctx.beginPath(); ctx.ellipse(0, 0, e.s * Math.abs(k) * 1.1 + e.s * 0.12, e.s * 0.95, 0, 0, Math.PI * 2);
      ctx.strokeStyle = e.d; ctx.lineWidth = 2; ctx.stroke();
    }
    rect(ctx, -e.s * 0.34, -e.s * 1.08, e.s * 0.68, e.s * 0.2, '#8a5a2b');
    rect(ctx, -e.s * 0.34, e.s * 0.9, e.s * 0.68, e.s * 0.2, '#8a5a2b');
    line(ctx, 0, e.s * 1.1, 0, e.s * 1.45, e.d, 3);
    circle(ctx, 0, e.s * 1.52, e.s * 0.12, e.d);
  },
  crate(ctx, e) {
    rrect(ctx, -e.s * 0.85, -e.s * 0.7, e.s * 1.7, e.s * 1.4, 5, e.c);
    line(ctx, -e.s * 0.85, -e.s * 0.7, e.s * 0.85, e.s * 0.7, e.d, e.s * 0.13);
    line(ctx, e.s * 0.85, -e.s * 0.7, -e.s * 0.85, e.s * 0.7, e.d, e.s * 0.13);
    ctx.strokeStyle = e.d; ctx.lineWidth = e.s * 0.13;
    ctx.strokeRect(-e.s * 0.85, -e.s * 0.7, e.s * 1.7, e.s * 1.4);
  },
  rug(ctx, e) {
    poly(ctx, [[-e.s * 1.6, e.s * 0.55], [-e.s * 0.9, -e.s * 0.55], [e.s * 1.6, -e.s * 0.55], [e.s * 0.9, e.s * 0.55]], e.c);
    poly(ctx, [[-e.s * 1.25, e.s * 0.38], [-e.s * 0.75, -e.s * 0.38], [e.s * 1.25, -e.s * 0.38], [e.s * 0.75, e.s * 0.38]], e.d);
    poly(ctx, [[-e.s * 0.55, 0], [0, -e.s * 0.3], [e.s * 0.55, 0], [0, e.s * 0.3]], e.c);
  },
  flagpole(ctx, e) {
    line(ctx, 0, e.s * 1.2, 0, -e.s * 1.25, '#5b4a38', e.s * 0.11);
    poly(ctx, [[0, -e.s * 1.25], [e.s * 1.05, -e.s * 1.02], [0, -e.s * 0.72]], e.c);
    circle(ctx, 0, -e.s * 1.32, e.s * 0.13, e.d);
  },
  skier(ctx, e) {
    circle(ctx, e.s * 0.25, -e.s * 0.95, e.s * 0.3, '#f2c79b');
    poly(ctx, [[-e.s * 0.08, -e.s * 1.05], [e.s * 0.58, -e.s * 1.05], [e.s * 0.25, -e.s * 1.42]], e.d);
    line(ctx, e.s * 0.2, -e.s * 0.68, -e.s * 0.05, e.s * 0.05, e.c, e.s * 0.34);
    line(ctx, -e.s * 0.05, e.s * 0.05, e.s * 0.42, e.s * 0.62, '#33414f', e.s * 0.24);
    line(ctx, -e.s * 0.05, e.s * 0.05, -e.s * 0.5, e.s * 0.55, '#33414f', e.s * 0.24);
    line(ctx, e.s * 0.12, -e.s * 0.45, e.s * 0.85, -e.s * 0.1, e.c, e.s * 0.2);
    line(ctx, -e.s * 0.95, e.s * 0.82, e.s * 0.85, e.s * 0.68, e.d, e.s * 0.13);
    line(ctx, -e.s * 0.7, e.s * 1.0, e.s * 1.05, e.s * 0.88, e.d, e.s * 0.13);
  },
  flowers(ctx, e) {
    for (let i = 0; i < 9; i++) {
      const x = (hash01(e.seed + i * 19) - 0.5) * e.s * 3.4;
      const y = (hash01(e.seed + i * 23) - 0.5) * e.s * 1.1;
      line(ctx, x, y + e.s * 0.35, x, y, '#3f7d44', 2.5);
      for (let p = 0; p < 5; p++) {
        const a = (p / 5) * Math.PI * 2;
        circle(ctx, x + Math.cos(a) * e.s * 0.13, y + Math.sin(a) * e.s * 0.13, e.s * 0.11,
          i % 3 === 0 ? e.d : e.c);
      }
      circle(ctx, x, y, e.s * 0.09, '#fff3b0');
    }
  },
  fence(ctx, e) {
    for (let i = 0; i < 6; i++) {
      const x = -e.s * 1.9 + i * e.s * 0.76;
      poly(ctx, [[x, e.s * 0.65], [x, -e.s * 0.5], [x + e.s * 0.19, -e.s * 0.72], [x + e.s * 0.38, -e.s * 0.5], [x + e.s * 0.38, e.s * 0.65]], e.c);
    }
    rect(ctx, -e.s * 2.0, -e.s * 0.32, e.s * 4.15, e.s * 0.15, e.d);
    rect(ctx, -e.s * 2.0, e.s * 0.28, e.s * 4.15, e.s * 0.15, e.d);
  },
  awningShop(ctx, e) {
    rect(ctx, -e.s * 1.15, -e.s * 1.15, e.s * 2.3, e.s * 2.35, e.c);
    for (let r = 0; r < 2; r++) for (let i = 0; i < 3; i++) {
      rect(ctx, -e.s * 0.88 + i * e.s * 0.68, -e.s * 0.92 + r * e.s * 0.72, e.s * 0.44, e.s * 0.52,
        (i + r) % 2 ? '#ffe9a8' : '#cfe8f5');
    }
    for (let i = 0; i < 6; i++) {
      const x = -e.s * 1.3 + i * e.s * 0.44;
      poly(ctx, [[x, e.s * 0.62], [x + e.s * 0.1, e.s * 0.28], [x + e.s * 0.44, e.s * 0.28], [x + e.s * 0.44, e.s * 0.62]],
        i % 2 ? '#fff6e0' : e.d);
    }
    rect(ctx, -e.s * 0.95, e.s * 0.66, e.s * 1.9, e.s * 0.55, '#7a4f35');
    rect(ctx, -e.s * 0.85, e.s * 0.74, e.s * 1.7, e.s * 0.4, '#dff2ff');
  },
  rock(ctx, e) {
    poly(ctx, [[-e.s * 1.25, e.s * 0.7], [-e.s * 0.8, -e.s * 0.35], [-e.s * 0.15, -e.s * 0.75],
      [e.s * 0.7, -e.s * 0.5], [e.s * 1.25, e.s * 0.7]], e.c);
    poly(ctx, [[-e.s * 0.15, -e.s * 0.75], [e.s * 0.7, -e.s * 0.5], [e.s * 0.35, e.s * 0.7], [-e.s * 0.3, e.s * 0.7]], 'rgba(255,255,255,0.18)');
    if (e.d) circle(ctx, -e.s * 0.45, -e.s * 0.1, e.s * 0.16, e.d);
  },
  umbrella(ctx, e) {
    ctx.beginPath(); ctx.arc(0, e.s * 0.25, e.s * 1.25, Math.PI, 0); ctx.closePath();
    ctx.fillStyle = e.c; ctx.fill();
    for (let i = 0; i < 4; i++) {
      const a = Math.PI + (i + 0.5) * Math.PI / 4;
      line(ctx, 0, e.s * 0.25, Math.cos(a) * e.s * 1.22, e.s * 0.25 + Math.sin(a) * e.s * 1.22, e.d, 3);
    }
    line(ctx, 0, e.s * 0.25, 0, e.s * 1.25, '#6b4a2f', e.s * 0.11);
    ctx.beginPath(); ctx.arc(e.s * 0.18, e.s * 1.25, e.s * 0.18, 0, Math.PI);
    ctx.strokeStyle = '#6b4a2f'; ctx.lineWidth = e.s * 0.11; ctx.stroke();
  },
};

/** Draw one element at its panel position, honouring its flip. */
export function paintElement(ctx, e) {
  const painter = PAINTERS[e.k];
  if (!painter) return;
  ctx.save();
  ctx.translate(e.x, e.y);
  if (e.flip) ctx.scale(-1, 1);
  painter(ctx, e);
  ctx.restore();
}

/** Draw a whole picture: backdrop, then elements back to front. */
export function paintPicture(ctx, scene, elements) {
  ctx.save();
  ctx.beginPath(); ctx.rect(0, 0, PANEL_W, PANEL_H); ctx.clip();
  paintBackdrop(ctx, scene);
  for (const e of elements) paintElement(ctx, e);
  ctx.restore();
}
