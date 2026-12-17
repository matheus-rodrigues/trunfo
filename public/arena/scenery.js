// A paisagem é desenhada uma vez por tamanho de tela, na resolução do jogo.
export function landscape(width, height, center, ground) {
  const layer = document.createElement("canvas");
  layer.width = width;
  layer.height = height;
  const ctx = layer.getContext("2d");
  let seed = 819;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const rect = (x, y, w, h, c) => {
    ctx.fillStyle = c;
    ctx.fillRect(Math.round(x), Math.round(y), Math.ceil(w), Math.ceil(h));
  };
  function disk(x, y, r, c) {
    for (let j = -r; j <= r; j++) {
      const dx = Math.round(Math.sqrt(r * r - j * j));
      rect(x - dx, y + j, 2 * dx + 1, 1, c);
    }
  }
  const horizon = ground - Math.round(ground * 0.18);
  const sky = [
    "#201c4c",
    "#292153",
    "#382364",
    "#492972",
    "#5e347f",
    "#77428c",
    "#974d96",
    "#bd5797",
    "#db6190",
    "#ef7585",
    "#ff8c7f",
    "#ffa579",
    "#ffbb7b",
    "#ffd48d",
  ];
  for (let y = 0; y < horizon; y++) {
    const k = (y / (horizon - 1)) * (sky.length - 1);
    rect(0, y, width, 1, sky[Math.floor(k)]);
    if (k % 1 > 0.55)
      for (let i = 0; i < width / 20; i++)
        rect(random() * width, y, random() * 10, 1, sky[Math.ceil(k)]);
  }
  for (let i = 0; i < (width * ground) / 210; i++) {
    const x = random() * width,
      y = random() * horizon * 0.64;
    rect(x, y, 1, 1, "#ffe6c58c");
    if (random() < 0.08) {
      rect(x - 1, y, 3, 1, "#ffe7ba");
      rect(x, y - 1, 1, 3, "#ffe7ba");
    }
  }
  const radius = Math.round(ground * 0.184);
  const sunY = horizon - radius + 3;
  disk(center, sunY, Math.round(radius * 1.5), "#ffba733b");
  disk(center, sunY, Math.round(radius * 1.22), "#ffe79144");
  disk(center, sunY, radius, "#ffefad");
  for (let j = 0; j < 3; j++)
    rect(center - radius, sunY + j * 4, radius * 2, 1, "#ffa87599");
  for (let i = 0; i < width / 7; i++) {
    const x = random() * width,
      y = horizon * (0.35 + random() * 0.6);
    const size = random() * ground * 0.24;
    const c = random() > 0.5 ? "#ffd3946b" : "#ff98858f";
    rect(x, y, size, 1, c);
    rect(x + size * 0.24, y - 1, size * 0.46, 1, c);
    if (size > 13) rect(x - 5, y + 2, size * 0.65, 1, c);
  }

  function ridge(y, color, lit, phase, amp) {
    let noise = 0;
    for (let x = 0; x < width; x++) {
      const delta = (x - center) / ground;
      const height =
        Math.min(0.75, Math.abs(delta)) * amp +
        Math.sin(delta * 15 + phase) * amp * 0.19 +
        Math.cos(delta * 31 + phase) * amp * 0.064;
      noise = noise * 0.81 + random() * 1.6 - 0.74;
      const top = Math.round(y - height + noise);
      rect(x, top, 1, horizon - top + 1, color);
      if (random() > 0.26) rect(x, top, 1, 1 + random() * 2, lit);
    }
  }
  ridge(horizon - 2, "#af5489", "#df768f", 0.5, ground * 0.31);
  ridge(horizon + 2, "#753775", "#a5548a", 1.1, ground * 0.27);
  ridge(horizon + 4, "#4b2b63", "#683778", 1.8, ground * 0.24);
  rect(0, horizon, width, ground - horizon, "#784881");
  for (let i = 0; i < width * 0.9; i++) {
    const y = horizon + random() * (ground - horizon);
    rect(
      random() * width,
      y,
      random() * 14,
      1,
      random() > 0.5 ? "#e27690" : "#ac6098",
    );
  }
  for (let y = horizon; y < ground; y++) {
    const len = radius * (0.4 + random() * 0.8);
    rect(
      center - len / 2 + random() * 5 - 3,
      y,
      len,
      1,
      y % 3 ? "#ffd699" : "#ff9375",
    );
  }

  // Fileiras de pinheiros. A altura cai no centro, deixando livre o lago.
  for (const [color, maxH] of [
    ["#46255d", 0.36],
    ["#2c1d4d", 0.29],
  ]) {
    for (let x = 0; x < width; x += 2 + Math.floor(random() * 4)) {
      const distance = Math.min(1, Math.abs(center - x) / (width * 0.48));
      if (distance < 0.27) continue;
      const h = Math.round(
        (distance - 0.23) * ground * maxH * (0.5 + random()),
      );
      const y = ground - h;
      rect(x, y, 1, h, color);
      for (let j = 1; j < h; j++) {
        const half = Math.floor(j * 0.24 * (0.8 + (j % 4) * 0.12));
        rect(x - half, y + j, half * 2 + 1, 1, color);
      }
    }
  }
  // Cerejeiras recortam os dois cantos.
  for (const side of [1, -1]) {
    ctx.save();
    ctx.translate(side === 1 ? 0 : width, 0);
    ctx.scale(side, 1);
    const bark = "#211733",
      bough = ground * 0.35;
    const branch = (x, y, dx, dy, w) => {
      const n = Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)));
      for (let i = 0; i <= n; i++)
        rect(x + (i * dx) / n, y + (i * dy) / n, w, Math.max(w - 1, 1), bark);
    };
    const crown = (x, y, size) => {
      for (let i = 0; i < 14; i++) {
        const px = x + random() * size * 2 - size,
          py = y + random() * size - size * 0.45;
        const r = Math.round(2 + random() * size * 0.4);
        disk(px, py, r, "#502053");
        disk(px - 1, py - 2, r, "#8a2c65");
        disk(px + 1, py - 3, Math.max(1, r - 1), "#ca4275");
        rect(px, py - r - 3, Math.max(2, r), 1, "#fa7482");
      }
      for (let j = 0; j < 32; j++)
        rect(
          x + random() * size * 2.6 - size * 1.3,
          y + random() * size * 1.35 - 4,
          random() * 1.7,
          1,
          "#ff878d",
        );
    };
    branch(-3, ground, ground * 0.09, -ground * 0.46, 6);
    branch(ground * 0.05, ground * 0.62, -ground * 0.11, -ground * 0.2, 5);
    branch(ground * 0.08, ground * 0.65, bough * 0.6, -ground * 0.23, 3);
    branch(ground * 0.17, ground * 0.55, bough * 0.48, -ground * 0.04, 2);
    branch(ground * 0.09, ground * 0.57, -2, -ground * 0.22, 3);
    crown(ground * 0.05, ground * 0.37, ground * 0.18);
    crown(ground * 0.22, ground * 0.41, ground * 0.11);
    crown(ground * 0.34, ground * 0.49, ground * 0.073);
    crown(ground * 0.025, ground * 0.56, ground * 0.09);
    for (let j = 0; j < ground * 0.7; j++) {
      const x = random() * ground * 0.54;
      disk(x, ground - random() * 6, Math.ceil(random() * 5), "#1d163a");
    }
    ctx.restore();
  }
  // Ponte de pedra em primeiro plano.
  rect(0, ground, width, height - ground, "#15112c");
  rect(0, ground, width, 2, "#ffb375");
  rect(0, ground + 2, width, 3, "#ab5260");
  for (let x = 0; x < width; x += 3) {
    rect(
      x,
      ground + random() * 3,
      random() * 4,
      1,
      random() > 0.5 ? "#da7459" : "#ffcf8b",
    );
    if (random() > 0.6) rect(x, ground + 3, random() * 4, 1, "#77354e");
  }
  for (let y = ground + 5; y < height; y += 6) {
    for (let x = (y % 2) - 12 + random() * 10; x < width;) {
      const size = Math.floor(random() * 11) + 9;
      rect(x, y, size - 1, 5, y === ground + 5 ? "#5d3452" : "#302141");
      rect(x, y, size - 2, 1, y === ground + 5 ? "#904659" : "#47294b");
      rect(x, y + 1, 1, 3, "#704058");
      x += size;
    }
  }
  return layer;
}
