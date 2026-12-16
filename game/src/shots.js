// shots.js — the three frozen moments behind ?shot=start|play|end, used for
// the entry screenshots (shots.json). Each plan is a state the real game
// reaches in real play: the menu with its preview pair, a canal postcard
// three finds in with a hint ring pulsing, and a completed tram street.
// main.js applies a plan and freezes the clocks, so the same URL always
// renders the same frame.

const PLANS = {
  start: {
    screen: 'menu', scene: 0, difficulty: 'classic', previewFound: 2,
  },
  play: {
    screen: 'play', scene: 0, difficulty: 'classic',
    found: [0, 2, 5],            // orange sun, pink tower, stolen collar
    score: 375, chain: 2, mistakes: 1,
    hintsLeft: 2, hintsUsed: 1, hintPos: 6,   // ring around the coral sail
    elapsed: 46, timeLeft: 104,
    message: "Found — the cat's collar was stolen. 5 to go.",
    cross: { side: 1, x: 116, y: 384 },       // keyboard ring on the boat
    floater: { x: 1034, y: 398, text: '+150', colour: '#1d7a4f' },
  },
  end: {
    screen: 'win', scene: 3, difficulty: 'classic',
    found: [0, 1, 2, 3, 4, 5, 6, 7],
    score: 1425, chain: 0, mistakes: 1,
    hintsLeft: 2, hintsUsed: 1, hintPos: -1,
    elapsed: 127, timeLeft: 38, bonus: 190, stars: 3,
    message: 'Found — the tram was repainted red.',
    cross: null, floater: null,
  },
};

/** The staging plan for a ?shot= name, or null for ordinary play. */
export function shotPlan(name) {
  return PLANS[name] ? { ...PLANS[name] } : null;
}
