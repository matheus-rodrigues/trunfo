import { royalPortrait } from "../arena/cats.js";

// Índices 5×7 e naipes 7×7. A face tem resolução fixa e nunca
// depende de fontes ou emojis instalados no dispositivo.
const ranks = {
  A: [14, 17, 17, 31, 17, 17, 17],
  2: [14, 17, 1, 2, 4, 8, 31],
  3: [30, 1, 1, 14, 1, 1, 30],
  4: [2, 6, 10, 18, 31, 2, 2],
  5: [31, 16, 16, 30, 1, 1, 30],
  6: [14, 16, 16, 30, 17, 17, 14],
  7: [31, 1, 2, 4, 8, 8, 8],
  8: [14, 17, 17, 14, 17, 17, 14],
  9: [14, 17, 17, 15, 1, 1, 14],
  10: [23, 53, 21, 21, 21, 21, 23],
  J: [7, 2, 2, 2, 2, 18, 12],
  Q: [14, 17, 17, 17, 21, 18, 13],
  K: [17, 18, 20, 24, 20, 18, 17],
};
const suits = {
  "♠": [8, 28, 62, 127, 127, 42, 28],
  "♥": [54, 127, 127, 127, 62, 28, 8],
  "♦": [8, 28, 62, 127, 62, 28, 8],
  "♣": [28, 28, 8, 107, 127, 107, 28],
};
const patterns = {
  2: [
    [24, 13],
    [24, 53],
  ],
  3: [
    [24, 13],
    [24, 33],
    [24, 53],
  ],
  4: [
    [17, 15],
    [31, 15],
    [17, 51],
    [31, 51],
  ],
  6: [
    [17, 15],
    [31, 15],
    [17, 33],
    [31, 33],
    [17, 51],
    [31, 51],
  ],
  8: [
    [17, 12],
    [31, 12],
    [17, 26],
    [31, 26],
    [17, 40],
    [31, 40],
    [17, 54],
    [31, 54],
  ],
};
patterns[5] = [...patterns[4], [24, 33]];
patterns[7] = [...patterns[6], [24, 24]];
patterns[9] = [...patterns[8], [24, 33]];
patterns[10] = [...patterns[8], [24, 19], [24, 47]];

function glyph(ctx, rows, bits, x, y, scale = 1) {
  rows.forEach((row, j) => {
    for (let i = 0; i < bits; i++) {
      if (row & (1 << (bits - i - 1)))
        ctx.fillRect(x + i * scale, y + j * scale, scale, scale);
    }
  });
}

const faces = new Map();
function draw({ value, suit, color }) {
  const canvas = document.createElement("canvas");
  canvas.width = 48;
  canvas.height = 66;
  const c = canvas.getContext("2d");
  c.fillStyle = color === "red" ? "#cc353e" : "#241932";
  for (let i = 0; i < 2; i++) {
    c.save();
    if (i) {
      c.translate(48, 66);
      c.scale(-1, -1);
    }
    const wide = value === "10";
    glyph(c, ranks[value], wide ? 6 : 5, wide ? 1 : 2, 3, 2);
    glyph(c, suits[suit], 7, 3, 19);
    c.restore();
  }
  if (value === "A") glyph(c, suits[suit], 7, 13, 22, 3);
  else if (patterns[value]) {
    for (const [x, y] of patterns[value]) {
      c.save();
      c.translate(x, y);
      if (y > 33) c.scale(1, -1);
      glyph(c, suits[suit], 7, -3, -3);
      c.restore();
    }
  } else {
    royalPortrait(c, value, color);
  }
  return canvas;
}

export function cardArt(card) {
  const key = card.value + card.suit;
  if (!faces.has(key)) faces.set(key, draw(card));
  const original = faces.get(key);
  const face = original.cloneNode();
  face.setAttribute("aria-hidden", "true");
  face.getContext("2d").drawImage(original, 0, 0);
  return face;
}
