// scenes.js — the six postcards and the forgeries hidden in them.
//
// A scene is data: a backdrop (sky, ground bands, speckle), a list of
// elements for paint.js to draw, and eight differences. The right-hand
// postcard is never drawn separately — it is the same element list with the
// difference operations applied (hide / tint / scale / shift / flip / set /
// extra), so the pair can differ only exactly where a difference says so,
// and every difference carries the note the game reads out when you find it.

/** Shorthand for one painted element. See paint.js for the fields. */
const E = (k, x, y, s, c, d, extra = {}) => ({ k, x, y, s, c, d, seed: x * 3 + y * 7, ...extra });

export const SCENES = [
  {
    id: 'canal', title: 'Canal Town at Noon', place: 'Vireo Canal', par: 150, seed: 11,
    blurb: 'Two postcards of the same sunny canal. One of them is lying.',
    sky: ['#9fdcf2', '#eaf8ec'],
    band: { y: 288, c: '#e3cd9e', wave: 3 },
    band2: { y: 338, c: '#37a3bd' },
    elements: [
      E('sun', 492, 60, 29, '#ffd76a', '#f2b134'),
      E('cloud', 108, 56, 25, '#ffffff'),
      E('cloud', 332, 40, 19, '#ffffff'),
      E('bird', 212, 92, 14, '#33566b'),
      E('bird', 264, 72, 11, '#33566b'),
      E('house', 76, 208, 50, '#f6d8a8', '#c94f4f'),
      E('house', 180, 196, 57, '#f9b8a0', '#7a4a8c'),
      E('tower', 284, 182, 53, '#e8dcc0', '#3d7ea6'),
      E('house', 392, 200, 55, '#bfe3c8', '#b85c38'),
      E('house', 494, 212, 47, '#f6e3b8', '#4f86c6'),
      E('tree', 26, 270, 33, '#4d9e57', '#e4572e'),
      E('tree', 534, 264, 31, '#57a85e', '#f2b134'),
      E('lamp', 140, 274, 29, '#ffd76a'),
      E('lamp', 440, 274, 29, '#ffd76a', null, { flip: true }),
      E('bench', 206, 300, 23, '#8a5a3a', '#5b3a24'),
      E('cat', 354, 298, 20, '#454552', '#e4572e'),
      E('flowers', 68, 304, 21, '#ef7aa0', '#c94f7c'),
      E('flowers', 496, 306, 19, '#f2b134', '#e4572e'),
      E('bridge', 282, 332, 50, '#b08968', '#8a6a4a'),
      E('boat', 116, 384, 39, '#ffffff', '#c94f4f'),
      E('boat', 454, 396, 31, '#ffe9a8', '#2e8b8b'),
    ],
    diffs: [
      { at: 0, op: 'tint', value: '#ff9d5c', note: 'the sun blushed orange' },
      { at: 6, op: 'tintD', value: '#57a85e', note: 'a roof was repainted green' },
      { at: 7, op: 'tintD', value: '#c94f7c', note: 'the tower roof and flag turned pink' },
      { at: 11, op: 'scale', value: 1.38, note: 'the right-hand tree grew' },
      { at: 12, op: 'flip', note: 'a lamp turned to face the other way' },
      { at: 15, op: 'set', fields: { d: null }, note: "the cat's collar was stolen" },
      { at: 19, op: 'tint', value: '#ff8a66', note: "the boat's sail turned coral" },
      { at: -1, op: 'extra', el: E('bird', 428, 108, 13, '#33566b'), note: 'an extra bird joined the sky' },
    ],
  },
  {
    id: 'meadow', title: 'Balloon Meadow', place: 'Perrin Fields', par: 150, seed: 23,
    blurb: 'Festival morning. The balloons are up; so is somebody\'s mischief.',
    sky: ['#ffd9a0', '#fff6dc'],
    band: { y: 296, c: '#93d16f', wave: 15, phase: 1.2 },
    band2: { y: 376, c: '#6db356' },
    elements: [
      E('sun', 66, 62, 28, '#ffd76a', '#f2a134'),
      E('cloud', 238, 52, 21, '#ffffff'),
      E('cloud', 478, 44, 18, '#ffffff'),
      E('bird', 352, 96, 12, '#7a5a3a'),
      E('balloon', 150, 128, 43, '#e4572e', '#ffd76a'),
      E('balloon', 302, 86, 35, '#2e8b8b', '#ffffff'),
      E('balloon', 430, 146, 29, '#7a4a8c', '#f2b134'),
      E('windmill', 464, 244, 56, '#f3e5c8', '#b85c38'),
      E('tree', 82, 294, 40, '#4d9e57', '#e4572e'),
      E('tree', 196, 322, 30, '#57a85e', '#f2b134'),
      E('pine', 530, 310, 34, '#2f7d4f', '#3c9963'),
      E('tent', 302, 342, 43, '#e8a04c', '#7a4a2b'),
      E('fence', 138, 396, 25, '#c9a06a', '#a87f4c'),
      E('sheep', 404, 372, 29, '#fffaf0', '#5b4a3f'),
      E('sheep', 488, 404, 23, '#fffaf0', '#5b4a3f', { flip: true }),
      E('flowers', 262, 404, 22, '#ef7aa0', '#ffffff'),
      E('flowers', 60, 356, 18, '#ffffff', '#f2b134'),
    ],
    diffs: [
      { at: 0, op: 'scale', value: 1.42, note: 'the sun swelled' },
      { at: 2, op: 'hide', note: 'a cloud drifted away' },
      { at: 4, op: 'tintD', value: '#4f86c6', note: "a balloon's stripes turned blue" },
      { at: 7, op: 'tintD', value: '#2e8b8b', note: 'the windmill cap turned teal' },
      { at: 8, op: 'tintD', value: '#4f86c6', note: 'the apples turned blue' },
      { at: 11, op: 'tint', value: '#7a4a8c', note: 'the tent was dyed purple' },
      { at: 13, op: 'flip', note: 'a sheep turned around' },
      { at: -1, op: 'extra', el: E('bird', 96, 150, 12, '#7a5a3a'), note: 'an extra bird slipped in' },
    ],
  },
  {
    id: 'lagoon', title: 'Coral Lagoon', place: 'Tidemere Reef', par: 165, seed: 37,
    blurb: 'Underwater, even the fish keep secrets. Eight of them, exactly.',
    sky: ['#8fd8ec', '#1d6f9f'],
    band: { y: 374, c: '#f2dfae', wave: 6, phase: 0.6 },
    speckle: { n: 42, h: 400, c: '#eafcff' },
    elements: [
      E('rock', 66, 392, 43, '#7a8a99', '#9fb4c4'),
      E('rock', 502, 398, 37, '#7a8a99', null),
      E('coral', 112, 332, 41, '#ff7a8a', '#ffd76a'),
      E('coral', 464, 324, 35, '#b07ac9', '#ffb8c8'),
      E('seaweed', 192, 354, 39, '#2f9e6e', '#57c98a'),
      E('seaweed', 394, 362, 33, '#2f9e6e', '#57c98a'),
      E('shell', 284, 406, 29, '#ffb8c8', '#e47aa0'),
      E('starfish', 172, 410, 23, '#f28c3c', '#ffd76a'),
      E('starfish', 430, 414, 18, '#ef7aa0', '#ffffff'),
      E('turtle', 302, 192, 51, '#57a85e', '#2f7d4f'),
      E('fish', 128, 150, 33, '#f28c3c', '#4f86c6'),
      E('fish', 442, 118, 27, '#f2d13c', '#2e8b8b', { flip: true }),
      E('fish', 494, 224, 23, '#ef7aa0', '#c94f7c', { flip: true }),
      E('fish', 82, 242, 21, '#3cb8b0', '#ffd76a'),
      E('bubbles', 222, 302, 25, '#ffffff'),
      E('bubbles', 362, 266, 19, '#ffffff'),
      E('coral', 300, 356, 26, '#f2b134', '#ff7a8a'),
    ],
    diffs: [
      { at: 2, op: 'tint', value: '#3cb8b0', note: 'the coral turned teal' },
      { at: 5, op: 'set', fields: { c: '#7a4a8c', d: '#b07ac9' }, note: 'the seaweed went purple' },
      { at: 6, op: 'tintD', value: '#4f86c6', note: "the shell's ridges turned blue" },
      { at: 7, op: 'scale', value: 1.5, note: 'a starfish grew' },
      { at: 9, op: 'tintD', value: '#b85c38', note: "the turtle's shell turned rusty" },
      { at: 10, op: 'flip', note: 'a fish swam the other way' },
      { at: 14, op: 'hide', note: 'a trail of bubbles vanished' },
      { at: -1, op: 'extra', el: E('fish', 248, 92, 20, '#7ac9e8', '#ffffff'), note: 'an extra fish arrived' },
    ],
  },
  {
    id: 'tram', title: 'Autumn Tram Street', place: 'Marigold Avenue', par: 165, seed: 41,
    blurb: 'The 4:10 tram, the baker\'s awning, and a forger with a paintbrush.',
    sky: ['#f7cfa0', '#fdeeda'],
    band: { y: 332, c: '#96857a', wave: 2 },
    band2: { y: 394, c: '#6e5f58' },
    speckle: { n: 26, h: 310, c: '#e8a04c' },
    elements: [
      E('sun', 512, 54, 25, '#ffcf87', '#f2a134'),
      E('cloud', 120, 50, 22, '#fff6ea'),
      E('bird', 300, 74, 12, '#7a5a3a'),
      E('house', 282, 182, 53, '#f3e0c0', '#8c5a3a'),
      E('awningShop', 84, 212, 61, '#f6d8a8', '#c94f4f'),
      E('awningShop', 476, 212, 61, '#f9cfa8', '#2e8b8b'),
      E('tree', 192, 264, 41, '#e8833a', '#c94f2e'),
      E('tree', 378, 264, 41, '#d95f43', '#f2b134'),
      E('lamp', 138, 302, 28, '#ffd76a'),
      E('lamp', 426, 302, 28, '#ffd76a', null, { flip: true }),
      E('bench', 94, 340, 22, '#8a5a3a', '#5b3a24'),
      E('umbrella', 178, 334, 25, '#c94f7c', '#fff6e0'),
      E('cat', 456, 348, 20, '#e8933c', '#2e8b8b'),
      E('crate', 512, 362, 23, '#c9a06a', '#8a6a44'),
      E('flowers', 500, 402, 18, '#ef7aa0', '#f2b134'),
      E('tram', 282, 358, 53, '#2e8b8b', '#f3e5c8'),
    ],
    diffs: [
      { at: 3, op: 'tintD', value: '#4f86c6', note: 'the middle roof turned blue' },
      { at: 5, op: 'tintD', value: '#7a4a8c', note: "the baker's awning turned purple" },
      { at: 6, op: 'scale', value: 1.34, note: 'an autumn tree grew' },
      { at: 9, op: 'flip', note: 'a lamp turned around' },
      { at: 11, op: 'hide', note: 'the umbrella was taken away' },
      { at: 12, op: 'flip', note: 'the cat turned around' },
      { at: 15, op: 'tint', value: '#c94f4f', note: 'the tram was repainted red' },
      { at: -1, op: 'extra', el: E('bird', 404, 108, 12, '#7a5a3a'), note: 'an extra bird appeared' },
    ],
  },
  {
    id: 'alpine', title: 'Alpine Cable Cars', place: 'Mount Sorrel', par: 180, seed: 53,
    blurb: 'Thin air, thick snow, and two cable cars that should match.',
    sky: ['#a8dcf7', '#eef9ff'],
    band: { y: 320, c: '#ffffff', wave: 10, phase: 2.1 },
    band2: { y: 388, c: '#dceef8' },
    wires: [[-10, 108, 570, 58], [-10, 126, 570, 76]],
    elements: [
      E('sun', 66, 58, 27, '#ffd76a', '#f2b134'),
      E('cloud', 300, 46, 20, '#ffffff'),
      E('cloud', 478, 86, 17, '#ffffff'),
      E('mountain', 108, 244, 84, '#8fb8d8', '#ffffff'),
      E('mountain', 302, 220, 102, '#7aa8cc', '#ffffff'),
      E('mountain', 482, 248, 78, '#8fb8d8', '#ffffff'),
      E('cablecar', 168, 152, 35, '#c94f4f', '#f3e5c8'),
      E('cablecar', 394, 120, 31, '#2e8b8b', '#ffd76a'),
      E('pine', 52, 336, 36, '#2f7d4f', '#3c9963'),
      E('pine', 158, 352, 31, '#2f7d4f', '#3c9963'),
      E('pine', 528, 330, 38, '#2f7d4f', '#3c9963'),
      E('house', 450, 334, 45, '#c98a5a', '#8c4a2e'),
      E('flagpole', 96, 332, 35, '#c94f4f', '#ffd76a'),
      E('skier', 252, 372, 33, '#e4572e', '#2e8b8b'),
      E('bird', 216, 70, 11, '#33566b'),
      E('flowers', 340, 404, 17, '#ef7aa0', '#ffffff'),
    ],
    diffs: [
      { at: 1, op: 'hide', note: 'a cloud vanished' },
      { at: 4, op: 'tintD', value: '#ffb8c8', note: 'the snowcap turned pink' },
      { at: 6, op: 'tint', value: '#f2b134', note: 'a cable car turned yellow' },
      { at: 9, op: 'scale', value: 1.45, note: 'a pine tree grew' },
      { at: 11, op: 'tintD', value: '#2e8b8b', note: "the cabin roof turned teal" },
      { at: 12, op: 'tint', value: '#7a4a8c', note: 'the flag turned purple' },
      { at: 13, op: 'tint', value: '#4f86c6', note: "the skier's jacket turned blue" },
      { at: -1, op: 'extra', el: E('bird', 452, 168, 12, '#33566b'), note: 'an extra bird flew in' },
    ],
  },
  {
    id: 'bazaar', title: 'Night Bazaar', place: 'Lantern Row', par: 180, seed: 67,
    blurb: 'Lanterns, spice stalls, and a cat who saw everything.',
    sky: ['#232a52', '#4a3a6b'],
    band: { y: 346, c: '#5b4460', wave: 3 },
    band2: { y: 400, c: '#483652' },
    speckle: { n: 70, h: 240, c: '#fff6d8' },
    wires: [[30, 96, 210, 74], [210, 74, 390, 72], [390, 72, 540, 100]],
    elements: [
      E('moon', 488, 62, 29, '#f7ead0', '#2c3260'),
      E('tower', 64, 214, 55, '#6b4a7a', '#e8a04c'),
      E('house', 494, 226, 51, '#7a5570', '#c94f7c'),
      E('lantern', 118, 122, 19, '#ff9d5c', '#c94f2e'),
      E('lantern', 212, 98, 17, '#ffd76a', '#e8a04c'),
      E('lantern', 302, 118, 19, '#ef7aa0', '#c94f7c'),
      E('lantern', 392, 96, 17, '#7ac9e8', '#4f86c6'),
      E('stall', 152, 302, 53, '#c94f4f', '#8a5a3a'),
      E('stall', 400, 302, 53, '#2e8b8b', '#8a5a3a'),
      E('lamp', 278, 306, 27, '#ffd76a'),
      E('cat', 282, 382, 21, '#2e2e3c', '#f2b134'),
      E('crate', 82, 384, 24, '#a87f4c', '#7a5a38'),
      E('crate', 480, 388, 22, '#a87f4c', '#7a5a38'),
      E('rug', 282, 416, 38, '#c94f7c', '#7a2e52'),
      E('flowers', 196, 398, 17, '#ef7aa0', '#ffd76a'),
      E('flagpole', 356, 366, 30, '#f2b134', '#ffd76a'),
    ],
    diffs: [
      { at: 0, op: 'scale', value: 1.4, note: 'the moon swelled' },
      { at: 1, op: 'tintD', value: '#3cb8b0', note: 'the tower roof turned teal' },
      { at: 6, op: 'tint', value: '#7fd069', note: 'a lantern turned green' },
      { at: 7, op: 'tint', value: '#7a4a8c', note: "a stall's awning turned purple" },
      { at: 9, op: 'flip', note: 'the lamp turned around' },
      { at: 10, op: 'set', fields: { d: null }, note: "the cat's collar was stolen" },
      { at: 13, op: 'tintD', value: '#2e8b8b', note: 'the rug changed its border' },
      { at: -1, op: 'extra', el: E('lantern', 256, 158, 15, '#ffd76a', '#e8a04c'), note: 'an extra lantern was hung' },
    ],
  },
];

/**
 * Build the forged (right-hand) element list for the active differences,
 * plus the click target of each difference, in the same order.
 * `active` is a list of indices into scene.diffs.
 */
export function forgedPicture(scene, active) {
  const elements = scene.elements.map((e) => ({ ...e }));
  const targets = [];
  for (const di of active) {
    const diff = scene.diffs[di];
    if (diff.op === 'extra') {
      elements.push({ ...diff.el });
      targets.push(targetFor(diff, diff.el));
      continue;
    }
    const e = elements[diff.at];
    targets.push(targetFor(diff, e));
    if (diff.op === 'hide') e.hidden = true;
    else if (diff.op === 'tint') e.c = diff.value;
    else if (diff.op === 'tintD') e.d = diff.value;
    else if (diff.op === 'scale') e.s = Math.round(e.s * diff.value);
    else if (diff.op === 'shift') { e.x += diff.dx || 0; e.y += diff.dy || 0; }
    else if (diff.op === 'flip') e.flip = !e.flip;
    else if (diff.op === 'set') Object.assign(e, diff.fields);
  }
  return { elements: elements.filter((e) => !e.hidden), targets };
}

function targetFor(diff, e) {
  return {
    x: e.x, y: e.y,
    r: diff.r || Math.min(58, Math.max(32, e.s * 1.05)),
    note: diff.note,
  };
}

/** The untouched (left-hand) element list. */
export function honestPicture(scene) {
  return scene.elements.map((e) => ({ ...e }));
}
