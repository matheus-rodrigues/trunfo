// Figuras do baralho, alinhadas à grade de 48 × 66 pixels.
const ink = "#181315";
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
    x: "#25242a",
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
    a: "#ba3e26",
    r: "#812615",
    t: "#ffb461",
    e: "#77af77",
    u: "#c2dc88",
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
