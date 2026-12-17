// Coordenadas inteiras em torno do eixo do focinho. O contorno de cada
// polígono é rasterizado por linha para manter as diagonais em degraus.
export const ink = "#160f10";
const cream = "#ffe3b1";
const coats = {
  shadow: {
    dark: "#19191e",
    fur: "#303139",
    light: "#46454a",
    edge: "#936544",
    shine: "#ffc26a",
    stripe: "#1d1e26",
    muzzle: "#ddd0b9",
    iris: "#ffa820",
    eye: "#ffe765",
  },
  tabby: {
    dark: "#743119",
    fur: "#dc6c27",
    light: "#f59739",
    edge: "#ffb64d",
    shine: "#ffde86",
    stripe: "#9e401a",
    muzzle: "#ffd995",
    iris: "#5fa882",
    eye: "#b5e9a5",
  },
};
export function brush(c) {
  function box(color, x, y, w, h) {
    c.fillStyle = color;
    c.fillRect(x, y, w, h);
  }
  function oval(color, x, y, w, h) {
    for (let i = -h; i <= h; i++) {
      const r = Math.round(w * Math.sqrt(1 - (i / (h + 0.25)) ** 2));
      box(color, x - r, y + i, 2 * r + 1, 1);
    }
  }
  function poly(color, ...p) {
    const ys = p.filter((_, i) => i % 2);
    const end = Math.max(...ys);
    c.fillStyle = color;
    for (let y = Math.min(...ys); y < end; y++) {
      const cuts = [];
      for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) {
        const a = p[j + 1],
          b = p[i + 1];
        if (a > y !== b > y)
          cuts.push(Math.round(p[j] + ((y - a) * (p[i] - p[j])) / (b - a)));
      }
      cuts.sort((a, b) => a - b);
      for (let i = 0; i < cuts.length; i += 2)
        c.fillRect(cuts[i], y, cuts[i + 1] - cuts[i], 1);
    }
  }
  return { box, oval, poly };
}
// Faça a rotação de uma imagem já rasterizada. Girar cada faixa de
// um polígono isoladamente deixaria frestas entre os pixels.
const sprites = new Map();
export function sprite(c, key, w, h, x, y, draw) {
  if (!sprites.has(key)) {
    const tile = document.createElement("canvas");
    tile.width = w;
    tile.height = h;
    const ctx = tile.getContext("2d");
    ctx.translate(-x, -y);
    draw(ctx);
    sprites.set(key, tile);
  }
  c.imageSmoothingEnabled = false;
  c.drawImage(sprites.get(key), x, y);
}

function mirror(c, draw) {
  for (const sign of [-1, 1]) {
    c.save();
    c.scale(sign, 1);
    draw(sign);
    c.restore();
  }
}

function head(c, p, hurt, blink, look, ko) {
  const { box, oval, poly } = brush(c);
  mirror(c, (side) => {
    // Orelhas, luz da lamparina e penugem.
    poly(ink, 9, 19, 29, 2, 36, 0, 39, 10, 40, 33, 30, 44);
    poly(p.edge, 11, 19, 31, 3, 35, 2, 37, 13, 37, 31, 30, 38);
    poly(p.fur, 14, 20, 32, 5, 35, 6, 37, 32, 29, 37);
    poly(p.dark, 18, 23, 32, 8, 34, 11, 34, 29);
    poly("#a44a3b", 21, 23, 31, 11, 33, 27);
    poly("#e58357", 24, 22, 30, 15, 32, 25);
    poly(p.light, 25, 27, 32, 20, 31, 26, 36, 23, 33, 31);
    if (side < 0) poly(p.shine, 12, 19, 31, 3, 35, 2, 32, 5);
  });
  oval(ink, 0, 41, 39, 28);
  oval(p.dark, 0, 41, 37, 26);
  oval(p.fur, 0, 38, 37, 23);
  oval(p.light, -3, 31, 29, 15);
  poly(
    p.edge,
    -30,
    23,
    -19,
    16,
    -6,
    14,
    -9,
    11,
    1,
    13,
    9,
    11,
    7,
    15,
    18,
    16,
    24,
    20,
    6,
    17,
    -14,
    18,
  );
  poly(p.shine, -31, 23, -18, 16, -6, 14, -18, 18);
  poly(p.stripe, -4, 15, 4, 15, 0, 28);
  mirror(c, (s) => {
    poly(p.stripe, 8, 16, 16, 17, 9, 26);
    poly(ink, 34, 34, 42, 38, 39, 41, 44, 45, 40, 47, 42, 51, 33, 56, 27, 59);
    poly(p.fur, 25, 34, 39, 39, 36, 41, 41, 45, 36, 46, 39, 50, 29, 55, 24, 50);
    poly(p.stripe, 28, 43, 39, 39, 35, 44);
    poly(p.stripe, 26, 48, 38, 46, 34, 50);
    poly(
      p.muzzle,
      0,
      41,
      11,
      48,
      28,
      50,
      33,
      48,
      28,
      55,
      34,
      54,
      24,
      60,
      16,
      64,
      0,
      66,
    );
    poly(cream, 0, 43, 10, 49, 21, 51, 28, 50, 21, 56, 12, 60, 0, 60);
    if (s < 0) poly(p.shine, 31, 24, 37, 30, 38, 38, 35, 35);
    // Os olhos olham para a carta escolhida.
    if (ko) {
      poly(ink, 9, 31, 12, 30, 25, 43, 22, 45);
      poly(ink, 9, 43, 22, 30, 25, 32, 12, 45);
    } else if (blink || hurt) {
      poly(ink, 6, 38, 25, hurt ? 31 : 35, 28, 37, 7, 41);
      if (hurt) poly(ink, 6, 38, 24, 42, 25, 45, 10, 42);
    } else {
      oval(ink, 16, 37, 11, 9);
      oval(p.iris, 16, 37, 9, 7);
      oval(p.eye, 16, 39, 8, 5);
      oval(ink, 14 + look * s, 37, 4, 7);
      box("#fffbdb", 12 + look * s, 34, 3, 3);
      box("#ffffed", 17 + look * s, 40, 1, 1);
      poly(p.fur, 4, 24, 31, 24, 30, 29, 5, 35);
      poly(ink, 4, 33, 29, 27, 26, 31, 6, 36);
      poly(p.edge, 10, 30, 22, 26, 25, 26, 19, 28);
    }
    for (const [x, y] of [
      [12, 51],
      [15, 53],
      [11, 54],
    ])
      box("#955744", x, y, 1, 1);
    poly("#f8d399", 20, 51, 54, 45, 54, 46, 21, 52);
    poly("#f8d399", 21, 54, 51, 56, 51, 57, 21, 55);
    poly("#e6b579", 21, 57, 43, 64, 39, 64);
  });
  poly(ink, -5, 46, -3, 45, 4, 45, 5, 47, 0, 51);
  box("#cf6651", -3, 46, 6, 2);
  box("#ffb787", -2, 46, 2, 1);
  if (hurt) oval(ink, 0, 56, 4, 4);
  else {
    poly(
      ink,
      -10,
      53,
      -5,
      55,
      0,
      52,
      5,
      55,
      11,
      51,
      9,
      56,
      5,
      57,
      0,
      55,
      -5,
      57,
      -9,
      56,
    );
    poly("#fff9dd", 5, 57, 9, 56, 7, 60);
  }
}

function cardBack(c, i) {
  c.save();
  c.translate(0, 94);
  c.rotate((i - 1.5) * 0.32);
  sprite(c, "back", 18, 26, -9, -26, (ctx) => {
    const { box, poly } = brush(ctx);
    box("#3d1918", -9, -26, 18, 26);
    box("#f6cd86", -8, -25, 16, 24);
    box("#94332b", -7, -24, 14, 22);
    for (let j = 0; j < 5; j++)
      for (let k = 0; k < 3; k++) box("#c05838", -5 + k * 4, -22 + j * 4, 2, 2);
    poly("#ffcc72", 0, -22, 5, -15, 0, -8, -5, -15);
    poly("#973729", 0, -20, 3, -15, 0, -10, -3, -15);
  });
  c.restore();
}

// Patas vistas por cima, com os dedos apoiados nas cartas.
export function paw(c, cat) {
  const p = coats[cat];
  const { oval, box, poly } = brush(c);
  oval(ink, 0, 5, 11, 12);
  oval(p.dark, 0, 5, 10, 10);
  oval(p.fur, 0, 2, 9, 8);
  poly(p.light, -8, -1, -5, -5, 0, -6, 5, -5, 8, -2, -1, -4);
  for (const x of [-6, 0, 6]) {
    const y = x ? 8 : 9;
    oval(ink, x, y, 5, 5);
    oval(p.fur, x, y - 1, 4, 5);
    oval(p.light, x - 1, y - 3, 3, 2);
    box(p.edge, x - 2, y - 4, 3, 1);
  }
  poly(p.stripe, -7, 0, -6, -3, -2, 1);
  poly(p.stripe, -1, -4, 2, -4, 0, 1);
}

export function portrait(
  c,
  cat,
  t,
  { hurt = false, ko = false, look = 0, recoil = 0, attack = false } = {},
) {
  const p = coats[cat];
  const { oval, poly, box } = brush(c);
  const bob = Math.round(Math.sin(t * 2.6));
  oval("#10090777", 0, 87, 50, 5);
  // Ombros e lenço.
  oval(ink, 0, 72, 35, 10);
  oval(p.dark, 0, 70, 32, 10);
  poly("#6a1713", -27, 53, 26, 53, 22, 68, 0, 79, -25, 66);
  poly("#bf3321", -25, 54, 27, 56, 19, 66, -2, 75, -21, 65);
  poly("#ff7131", -23, 59, -2, 68, 20, 62, 2, 71);
  poly("#b6341f", 20, 63, 38, 56, 35, 64, 30, 66, 39, 72, 25, 70, 20, 67);
  box("#ff9f3b", 27, 61, 4, 2);
  c.save();
  c.translate(-recoil, ko ? 11 : bob + Math.floor(recoil / 3));
  c.rotate(ko ? -0.19 : -recoil * 0.015);
  const blink = t % 4.6 > 4.43;
  sprite(
    c,
    [cat, Boolean(hurt), blink, look, ko].join("/"),
    112,
    72,
    -56,
    0,
    (ctx) => head(ctx, p, hurt, blink, look, ko),
  );
  c.restore();
  c.save();
  c.translate(0, ko ? 7 : -3 - bob);
  for (let i = 0; i < 4; i++) cardBack(c, i);
  c.restore();
  mirror(c, (s) => {
    if (attack && s < 0) return;
    c.translate(23, 77);
    c.rotate(0.33);
    sprite(c, cat, 26, 27, -13, -8, (ctx) => paw(ctx, cat));
  });
}
