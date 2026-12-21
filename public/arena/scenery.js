import { brush } from "./portrait.js";

// Um único cenário por tamanho. Os riscos ficam nos mesmos lugares
// quando o navegador repinta a mesa.
export function scenery(c, w, h) {
  const { box, poly, oval } = brush(c);
  let seed = 57;
  const random = (n) => {
    seed = (seed * 16807) % 2147483647;
    return Math.floor((seed / 2147483647) * n);
  };
  const middle = Math.floor(w / 2);
  const edge = Math.round(h * 0.41);
  const black = "#100f11";
  box(black, 0, 0, w, h);
  // Parede de tijolos. Os cantos se perdem na sombra.
  const bricks = ["#1c1e20", "#222326", "#242527", "#29292a", "#303030"];
  for (let y = -4; y < edge; y += 13) {
    for (let x = -random(26); x < w;) {
      const width = 24 + random(19);
      const light =
        2 - Math.floor((Math.abs(x + width / 2 - middle) / w) * 5) + random(3);
      const color = bricks[Math.max(0, light)];
      const top = y + random(2);
      box(color, x, top, width - 2, 11);
      box(color, x + 1, top - 1, width - 5, 1);
      box(black, x, top, random(4), 2);
      box(black, x + width - 4, top + 9, 4, 2);
      box("#151617", x + 2, top + 9, random(width - 5), 2);
      for (let i = 0; i < 5; i++)
        box("#0002", x + random(width), y + random(12), random(5), 1);
      x += width;
    }
  }
  c.save();
  c.translate(middle, edge);
  const side = Math.min(Math.floor(w * 0.32), 110);
  if (w > 210) {
    // Garrafas em silhueta, cortesia da casa.
    c.save();
    c.translate(-side, -18);
    box(black, -middle, 0, middle + 18, 7);
    box("#48403a", -middle, 1, middle + 15, 1);
    for (const [x, y, color] of [
      [-26, -33, "#353930"],
      [-13, -26, "#49342a"],
      [3, -38, "#273434"],
    ]) {
      box(black, x, y, 6, -y);
      box(black, x - 3, y + 12, 12, -y - 12);
      box(color, x + 1, y + 2, 3, 12);
      box(color, x - 1, y + 13, 8, -y - 15);
      box("#797259", x + 4, y + 13, 2, 4);
      box("#a38d68", x, y + 1, 6, 2);
      box("#756650", x - 1, -12, 8, 7);
      box(color, x, -10, 4, 1);
    }
    c.restore();
    // Folha torta com um retrato rabiscado na parede.
    c.save();
    c.translate(side, -48);
    c.rotate(-0.085);
    box(black, -14, -20, 31, 42);
    poly(
      "#806b4a",
      -16,
      -23,
      14,
      -23,
      14,
      18,
      10,
      16,
      8,
      19,
      1,
      18,
      -2,
      16,
      -6,
      19,
      -16,
      16,
    );
    box("#a28a62", -15, -22, 27, 35);
    box("#312622", -2, -22, 3, 3);
    poly("#382f27", -12, -12, -5, -7, 2, -7, 8, -12, 9, 3, 4, 7, -6, 7, -12, 2);
    for (const x of [-8, 1]) box("#c8a865", x, -2, 4, 2);
    for (const x of [-10, -5, 0, 5]) box("#463528", x, 9, 3, 3);
    poly("#5d3024", -12, -15, -9, -15, 12, 6, 9, 7);
    poly("#5d3024", 9, -15, 11, -13, -10, 8, -13, 6);
    c.restore();
    c.save();
    c.translate(side - 34, -36);
    for (const x of [0, 4, 8, 12])
      poly("#837961", x, 0, x + 2, -2, x + 1, 11, x - 1, 13);
    poly("#837961", -3, 10, 16, 0, 16, 2, -4, 12);
    c.restore();
  }
  c.restore();
  // Pranchas em perspectiva. O ponto de fuga fica atrás do rival.
  const wood = [
    "#39251f",
    "#4b3026",
    "#57372a",
    "#603d2e",
    "#6a4534",
    "#75503a",
    "#80583f",
  ];
  const seam = "#2d1e1b";
  const depth = h - edge;
  for (let y = 0; y < depth; y++) {
    const scale = 1 + (y / depth) * 1.42;
    const plank = Math.floor(48 * scale);
    for (
      let n = -Math.ceil(w / plank / 2);
      n <= Math.ceil(w / plank / 2);
      n++
    ) {
      const x = middle + Math.floor((n - 0.5) * 48 * scale);
      const end = middle + Math.floor((n + 0.5) * 48 * scale);
      const color = wood[4 + ((n * n + 3 * n + 5) % 3)];
      box(color, x, edge + y, end - x, 1);
      box(seam, x, edge + y, 1 + (y > depth * 0.62), 1);
      box("#946748", x + 1 + (y > depth * 0.62), edge + y, 1, 1);
    }
  }
  for (let i = 0; i < w * 1.9; i++) {
    const x = random(w),
      y = random(depth);
    const len = 1 + random(3) * random(9);
    const step = ((x - middle) * 1.42) / (depth + 1.42 * y);
    const color = random(5) ? "#28171832" : "#febe6929";
    for (let j = 0; j < len; j++)
      box(color, x + Math.round(step * j), edge + y + j, 1, 1);
  }
  for (let n = -5; n <= 5; n++) {
    const x = middle + n * 52 + 19;
    oval("#38251c", x, edge + 9, 2, 1);
    box("#ae8357", x - 1, edge + 8, 2, 1);
  }
  box("#ac7852", 0, edge, w, 1);
  // Luz recortada em degraus, com retícula só na transição.
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const d =
        ((x - middle) / (0.54 * w)) ** 2 + ((y - 0.48 * h) / (0.67 * h)) ** 2;
      const v = Math.floor(d * 4 + ((x + y) % 2) * 0.32);
      if (v > 0)
        box(
          ["", "#110c1033", "#100c114f", "#100d1166", "#0d0a0eb0", "#0d0a0ed9"][
            Math.min(5, v)
          ],
          x,
          y,
          1,
          1,
        );
    }
  }
}
