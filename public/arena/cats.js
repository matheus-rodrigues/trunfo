// Sprites em grade. A origem é o ponto de apoio entre as duas patas.
// A mesma pose pode olhar para os dois lados sem interpolar os pixels.
const ink = "#140f29";
const common = {
  "#": ink,
  p: "#ed798a",
  P: "#ffb499",
  w: "#fff8db",
  m: "#ff9b79",
  y: "#ffd566",
  g: "#9c523a",
  v: "#8577a4",
  s: "#5f7197",
  i: "#d8efff",
};
const palettes = {
  shadow: {
    ...common,
    x: "#292541",
    d: "#19172f",
    b: "#393653",
    l: "#585575",
    h: "#8e8198",
    f: "#f7e4c9",
    a: "#ff5448",
    r: "#ac2345",
    t: "#ff9460",
    e: "#ffca31",
    u: "#ffe971",
  },
  tabby: {
    ...common,
    x: "#ff9b43",
    d: "#b74732",
    b: "#fa762d",
    l: "#ffbd5d",
    h: "#fff399",
    f: "#fff2cd",
    a: "#2ed6d1",
    r: "#18739a",
    t: "#acfff0",
    e: "#34decb",
    u: "#acffde",
  },
};

function stamp(ctx, colors, sprite, x, y) {
  for (const [j, row] of sprite.entries()) {
    for (let i = 0; i < row.length; i++) {
      const color = colors[row[i]];
      if (!color) continue;
      ctx.fillStyle = color;
      ctx.fillRect(x + i, y + j, 1, 1);
    }
  }
}

const head = [
  "...###..................###..",
  "..#hlb##..............##lh#..",
  "..#lxxxb#............#bxxl#..",
  "..#bxpxxb##########x#xxpxl#..",
  "..#bxPPxlbhhlllllllbxxPPxb#..",
  "..#bxppbxxxxxxxxxxxxxbppxb#..",
  "..#bxpbxxxxxxxxxxxxxxxbpxb#..",
  "..#bxxxxxxxxxxxxxxxxxxxxxb#..",
  ".#bxxxxxxxxxxxxxxxxxxxxxxxl#.",
  ".#bxxxxxxxxxxxxxxxxxxxxxxxl#.",
  ".#bxxxxxxxxxxxxxxxxxxxxxxxl#.",
  "#bbxxxxxxxxxxxxxxxxxxxxxxxlb#",
  "#bbxxxxxxxxxxxxxxxxxxxxxxxxb#",
  "#bxxxxxxxxxxxxxxxxxxxxxxxxxb#",
  ".#bxxxxxxxxxxxxxfffxxxxxxxb#.",
  "##bbxxxxxxxxxfffffffffxxxxb##",
  "..#dbbxxxxxwfffpppffffwxxb#..",
  ".#ddbbxxxxwwfff###ffffwwxb#..",
  "..##dbbbxxffff#fff#ffffbb#...",
  "....##ddbbffffwfffwfffbd#....",
  "......###dbbffffffffbd##.....",
  ".........#############.......",
];
const eyes = [
  "#.......#.....#",
  "##.....###...##",
  ".#######.#####.",
  ".#uuee#...#uee#",
  ".#we#e#...#w#e#",
  "..#eee#...#ee#.",
  "...###.....##..",
];
const tail = [
  "....#####.......",
  "..##llblb#......",
  ".#lbxxbb##......",
  ".#bxx###........",
  "#bxx#...........",
  "#bxx#...........",
  "#bbx#...........",
  ".#bxb#..........",
  ".#bxxb##........",
  "..#bxxxb####....",
  "...#dbxxxxxbl##.",
  "....##dbbxxxxxb#",
  "......###dddddd#",
  ".........######.",
];
const body = [
  ".......###########....",
  ".....##bxxxxxxxxxb#...",
  "....#bxxxbbffffffxb#..",
  "...#bxxxb#bffffffxxb#.",
  "..#bxxxb#bfffffffxbb#.",
  ".#bxxbb#bxfffwwwfxbb#.",
  ".#bxxb#bbxfffwwwfxbb#.",
  "..####bbbxffffffxbdb#.",
  "....#ddbbxxffffxbdd#..",
  "...#bbxddbbxxxxbbdd#..",
  "..#bbxxbdd######bxb#..",
  "..#bxbbd##.....#bxb##.",
  ".#bbxxb#.......#bxxxb#",
  ".#ffflb#.......#ffffb#",
  "..#####.........#####.",
];
const scarf = [
  ".##.................##.",
  "#ta#################aa#",
  "#ratttaaaaaaaaaaaattaa#",
  ".#rraaaaaaaaaaaaaaarr#.",
  "..##rrrrraaaaaaarrr##..",
  "....#####raayaar###....",
  ".........#rygyr#.......",
  "..........#ryr#........",
  "...........###.........",
];
const arm = [
  "..#####..",
  ".#lxxxl#.",
  "#lxxxxxb#",
  "#xxffffb#",
  "#bfffffb#",
  ".#bfffb#.",
  "..#####..",
];
const blade = [
  "..............##",
  ".............#w#",
  "............#wi#",
  "...........#wis#",
  "..........#wis#.",
  ".........#wis#..",
  "........#wis#...",
  ".......#wis#....",
  "......#wis#.....",
  ".##..#wis#......",
  "#yy##wis#.......",
  ".#yy#is#........",
  "..#yy##.........",
  "..##yy#.........",
  ".#gr#yy#........",
  "#gr#.#y#........",
  ".##...#.........",
];
const tabbyStripes = [
  "dbb..dbb..db",
  ".db..dbb..d.",
  ".db..dbb..d.",
  ".....db.....",
];
const fallen = [
  "........###..........###.....",
  "......##xlx##########llx#....",
  ".....#xppxblllllllllbxpx#....",
  "....#bxxxxxxxxxxxxxxxxxxb#...",
  "...#bxxxxxxxxxxxxxxxxxxxxb#..",
  "..#bxxxx#xx#xxxxxxx#xx#xxb#..",
  "..#bxxxxx##xxxxxxxxx##xxxb#..",
  "..#bxxxxx##xxxffffxx##xxxb#..",
  "..#bbxxx#xx#fffpfff#xx#xxb#..",
  ".#dbbbxxxxfffff#fffffxxbbb#..",
  ".#dbbbbxxffffffwffffffxbbbd#.",
  "..#########################..",
];

export function cat(ctx, kind, x, y, facing, time, pose = "idle", power = 0) {
  const p = palettes[kind];
  const t = time + (kind === "tabby" ? 1.7 : 0);
  const bob = Math.sin(t * 3.7) > 0 ? 1 : 0;
  const hit = pose === "hit",
    attack = pose === "attack",
    win = pose === "win";
  const push = attack ? 4 : hit ? -3 : 0;
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  ctx.scale(facing, 1);
  ctx.fillStyle = "#100d28a6";
  ctx.fillRect(-16, -1, 32, 2);
  ctx.fillRect(-12, 1, 24, 1);
  if (pose === "ko") {
    stamp(ctx, p, tail, -27, -13);
    stamp(ctx, p, fallen, -13, -12);
    stamp(ctx, p, arm, -13, -6);
    stamp(ctx, p, arm, 8, -6);
    for (let i = 0; i < 3; i++) {
      const a = t * 3 + i * 2.1;
      const sx = Math.round(Math.cos(a) * 10),
        sy = -17 + Math.round(Math.sin(a) * 2);
      ctx.fillStyle = "#fff2a0";
      ctx.fillRect(sx - 1, sy, 3, 1);
      ctx.fillRect(sx, sy - 1, 1, 3);
    }
    ctx.restore();
    return;
  }
  if (win) ctx.translate(0, -Math.round(Math.abs(Math.sin(time * 5)) * 5));
  const sway = Math.round(1.4 * Math.sin(t * 3));
  stamp(ctx, p, tail, -24, -17 + sway);
  if (kind === "tabby") stamp(ctx, p, [".ddd", "ddd"], -24, -13 + sway);
  stamp(ctx, p, body, -11, -15);
  ctx.translate(push, hit ? 2 : bob);
  // As duas pontas soltas do lenço seguem a oscilação do corpo.
  for (let i = 0; i < 17; i++) {
    const dy = Math.round(Math.sin(t * 5 - i * 0.36) * 1.6 - i * 0.21);
    ctx.fillStyle = ink;
    ctx.fillRect(-8 - i, -17 + dy, 1, 5);
    ctx.fillStyle = i % 9 === 4 ? p.t : p.a;
    ctx.fillRect(-8 - i, -16 + dy, 1, 2);
    ctx.fillStyle = p.r;
    ctx.fillRect(-8 - i, -14 + dy, 1, 1);
  }
  stamp(
    ctx,
    p,
    ["....##raa", "..##raar#", "##rraa##.", "#raa##...", "####....."],
    -18,
    -14,
  );
  stamp(ctx, p, head, -13, -36);
  if (kind === "tabby") {
    stamp(ctx, p, tabbyStripes, -4, -31);
    stamp(ctx, p, ["ddbb", ".dd.", "....", "ddb."], -12, -24);
  } else {
    stamp(ctx, p, ["..ll", "llb.", "bb.."], -9, -30);
  }
  const blink = t % 3.5 < 0.13;
  if (hit || blink || win) {
    stamp(
      ctx,
      p,
      hit
        ? ["##.........##", "..##.....##..", "##.........##"]
        : ["..###.....###", "#....#...#...#"],
      -5,
      -24,
    );
  } else {
    stamp(ctx, p, eyes, -5, -28);
  }
  stamp(ctx, p, ["ppp...............pp"], -7, -21);
  stamp(ctx, p, scarf, -11, -18);
  // A pata da frente acompanha o movimento da espada.
  stamp(ctx, p, arm, -12, -11);
  if (attack) {
    stamp(
      ctx,
      p,
      [
        "..............###",
        "....##########wi#",
        "####wwwwwwwwwww#",
        "gyyyiiiiiiiiis#",
        "####sssssssss#",
        "....#########",
      ],
      9,
      -15,
    );
    stamp(ctx, p, arm, 7, -13);
  } else {
    stamp(ctx, p, blade, 7, -24 + (hit ? 3 : -bob));
    stamp(ctx, p, arm, 5, -12);
  }
  if (power > 0) {
    ctx.fillStyle = "#fff19e";
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3 + 0.3;
      ctx.fillRect(
        Math.round(6 + Math.cos(a) * power * 19),
        Math.round(-20 + Math.sin(a) * power * 16),
        2,
        2,
      );
    }
  }
  ctx.restore();
}

const crowns = {
  K: [
    "......##......",
    "..##.#yy#.##..",
    "..#y#yww#yy#..",
    "..#yyyyyyyy#..",
    "...#ygppgy#...",
    "...########...",
  ],
  Q: [
    "......#......",
    ".....#p#.....",
    "..#.#pwp#.#..",
    ".#y#yygyy#y#.",
    "..#ygyyygy#..",
    "..#########..",
  ],
  J: [
    ".........###.",
    ".......##tt#.",
    "....###aaa#..",
    "...#raaaa#...",
    "..#aaaaaa#...",
    "..#yyyyyyy#..",
    "..#########..",
  ],
};
export function royalPortrait(ctx, value, color) {
  const p = palettes[color === "red" ? "tabby" : "shadow"];
  stamp(ctx, p, head, 10, 22);
  stamp(ctx, p, eyes, 18, 30);
  stamp(ctx, p, scarf, 12, 41);
  stamp(ctx, p, crowns[value], 18, value === "J" ? 20 : 21);
}
