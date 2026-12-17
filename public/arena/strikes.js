import { brush, paw, ink, sprite } from "./portrait.js";

export const impact = 340;
export const duration = 820;
export function strike(damage) {
  if (!damage) return null;
  if (damage < 5) return "Patada";
  if (damage < 10) return "Garrafada";
  return "Marretada";
}

function bottle(c) {
  const { poly, box } = brush(c);
  poly(ink, -5, 5, -5, -15, -10, -21, -10, -54, 10, -54, 10, -21, 5, -15, 5, 5);
  poly(
    "#296247",
    -3,
    4,
    -3,
    -16,
    -8,
    -22,
    -8,
    -52,
    8,
    -52,
    8,
    -22,
    3,
    -16,
    3,
    4,
  );
  box("#134135", 3, -51, 5, 29);
  box("#7fb064", -7, -51, 3, 28);
  box("#bcce91", -6, -50, 2, 7);
  box("#edce89", -8, -42, 16, 14);
  box("#c48e54", 4, -42, 4, 14);
  poly("#963524", 0, -41, 5, -35, 0, -29, -5, -35);
  box("#80ae6b", -3, -16, 2, 9);
  box("#ba8d4d", -5, -11, 10, 4);
}
function hammer(c) {
  const { box, poly } = brush(c);
  box(ink, -5, -62, 10, 81);
  box("#a65728", -3, -60, 6, 77);
  box("#e69240", -3, -60, 2, 77);
  box(ink, -27, -57, 54, 29);
  box("#7d3a23", -25, -55, 50, 25);
  box("#b3612c", -25, -55, 50, 16);
  box("#e3994c", -25, -55, 50, 4);
  for (const x of [-23, 13]) {
    box(ink, x, -57, 10, 29);
    box("#565154", x + 1, -56, 8, 27);
    box("#9f9690", x + 1, -56, 8, 18);
    box("#ded5bd", x + 1, -55, 8, 4);
    box("#3c3534", x + 4, -45, 3, 3);
    box("#fff2c9", x + 4, -46, 2, 2);
  }
  poly("#6c341c", -11, -45, 4, -43, 9, -46, 4, -41);
  box("#5b291a", -1, -36, 12, 1);
}

function counter(c, cat, x, y, scale) {
  // A pata do rival continua presa ao ombro ao avançar até a câmera.
  const { poly } = brush(c);
  const w = Math.round(scale * 9);
  const fur = cat === "shadow" ? "#34333a" : "#d56829";
  const shade = cat === "shadow" ? "#201f26" : "#9c401b";
  poly(ink, -34, 95, -15, 95, x + w + 2, y, x - w - 2, y);
  poly(shade, -33, 96, -17, 96, x + w, y, x - w, y);
  poly(fur, -31, 96, -24, 96, x + 2, y, x - w + 2, y);
}

function arm(c, cat, kind, enemy) {
  const { poly, oval, box } = brush(c);
  const color = cat === "shadow" ? "#34333a" : "#d56829";
  const shade = cat === "shadow" ? "#201f26" : "#9c401b";
  if (!enemy) {
    poly(ink, -11, 6, 11, 5, 35, 256, -37, 256);
    poly(shade, -9, 6, 9, 5, 32, 256, -34, 256);
    poly(color, -9, 7, 4, 6, 1, 256, -34, 256);
    for (let i = 0; i < 3; i++)
      poly(shade, -11, 16 + i * 12, 0, 21 + i * 12, -11, 20 + i * 12);
  }
  if (kind === "Garrafada") bottle(c);
  if (kind === "Marretada") hammer(c);
  c.save();
  c.rotate(Math.PI);
  if (kind === "Patada") c.scale(2, 2);
  paw(c, cat);
  if (kind === "Patada") {
    if (enemy) {
      oval("#df8474", 0, 1, 5, 4);
      for (const x of [-6, 0, 6]) oval("#faab8e", x, 7, 2, 2);
    } else {
      for (const x of [-6, 0, 6])
        poly("#fff0cc", x - 2, 11, x + 1, 11, x + 1, 18);
    }
  } else if (!enemy) box(shade, -7, -6, 14, 3);
  c.restore();
}

function burst(c, x, y, p, power) {
  const { poly } = brush(c);
  c.save();
  c.translate(x, y);
  for (let i = 0; i < 10; i++) {
    const r = Math.round((15 + p * 22) * power);
    const l = Math.round((1 - p) * (i % 2 ? 14 : 25) * power);
    if (l > 0) poly(i % 2 ? "#ffaf32" : "#fff1c7", r, -3, r + l, 0, r, 3);
    c.rotate(Math.PI / 5);
  }
  c.restore();
}

// O golpe sai do canto inferior direito. A resposta do oponente parte
// da mesa e cresce em direção à câmera, inclusive em ataques simultâneos.
export function swing(c, cat, damage, ms, enemy, both) {
  const kind = strike(damage);
  if (!kind || ms < 0 || ms >= duration) return;
  const heavy = kind === "Marretada",
    slap = kind === "Patada";
  const reach = slap ? 12 : heavy ? 43 : 47;
  const a = Math.min(1, ms / impact);
  const b = Math.max(0, (ms - impact) / (duration - impact));
  const inSwing = Math.min(1, a * 1.7);
  const snap = Math.pow(a, heavy ? 4 : 3);
  const retreat = Math.pow(Math.max(0, b - 0.17) / 0.83, 1.7);
  const distance = 1 - snap + retreat;
  const tx = enemy ? (both ? -42 : 0) : 12;
  const ty = enemy ? 144 : 63;
  const scale = enemy
    ? 0.55 + (1 - distance) * (both ? 1.1 : 1.9)
    : 1.15 + distance * 0.55;
  const angle = enemy ? -1.15 * distance + 0.23 : -0.63 + distance * 0.98;
  const x = enemy ? tx + (-28 - tx) * distance : tx + 88 * distance;
  const y = enemy
    ? ty + (93 - ty) * distance
    : ty + (1 - inSwing) * 175 + distance * 40 + retreat * 175;
  c.save();
  if (enemy) {
    c.globalAlpha = Math.min(1, inSwing * 2, 2 * (1 - b));
    counter(
      c,
      cat,
      Math.round(x - Math.sin(angle) * reach * scale),
      Math.round(y + Math.cos(angle) * reach * scale),
      scale,
    );
  }
  c.translate(Math.round(x), Math.round(y));
  c.rotate(angle);
  c.scale(scale, scale);
  c.translate(0, reach);

  sprite(c, [cat, kind, enemy].join("/"), 76, 322, -38, -64, (ctx) =>
    arm(ctx, cat, kind, enemy),
  );
  c.restore();
  if (b > 0 && b < 0.52)
    burst(c, tx, ty, b / 0.52, heavy ? 1.55 : slap ? 0.8 : 1);
}
