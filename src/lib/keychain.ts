// Hero keychain motion (pure, no three.js). Every charm hangs on its own damped spring (stepSpring from lanyard.ts)
// around the view axis; this file only says where each spring is pulled to. Values from PBS's motion brief.
const deg = Math.PI / 180;

export const KEYCHAIN = {
  k: 120, // stiffness (1/s²), damping 12: overshoots once, settles in about a second
  c: 12,
  sway: 2 * deg, // idle sway amplitude
  period: 4, // s
  ramp: 1.5, // s for the idle sway to fade in, so the first frame is the rest pose (matches the poster)
  tilt: 6 * deg, // hovered charm leans toward the cursor
  give: 3 * deg, // its neighbours lean away
  limit: 40 * deg,
};

/**
 * Swing target (radians around the view axis, relative to the modelled pose) for charm `i`, charms ordered left to
 * right. `hover` is the hovered charm (-1 for none), `side` which side of it the cursor is on (-1 left, 1 right).
 * Positive angles swing the bottom of a hanging charm to the right.
 */
export function charmTarget(i: number, t: number, phase: number, hover: number, side: number) {
  let a = KEYCHAIN.sway * Math.min(1, t / KEYCHAIN.ramp) * Math.sin((2 * Math.PI * t) / KEYCHAIN.period + phase);
  if (hover === i) a += side * KEYCHAIN.tilt;
  else if (hover >= 0 && Math.abs(i - hover) === 1) a += Math.sign(i - hover) * KEYCHAIN.give;
  return Math.max(-KEYCHAIN.limit, Math.min(KEYCHAIN.limit, a));
}

// Hero framing on top of the canvas fit (Keychain.tsx): camera field of view (°), keychain scale, offset (m), turn
// (rad) and tone-mapping exposure. Calibrated against the design with ?overlay=1 in dev (KeychainTuner), which edits
// this object live and bumps `rev`; paste its "Copy config" output back here.
export const KEYCHAIN_VIEW = { fov: 30, scale: 1, posX: 0, posY: 0, rotY: 0, exposure: 1.2, rev: 0 };

export type KeychainViewKey = Exclude<keyof typeof KEYCHAIN_VIEW, "rev">;
export function tuneKeychainView(key: KeychainViewKey, value: number) {
  KEYCHAIN_VIEW[key] = value;
  KEYCHAIN_VIEW.rev++;
}
