// Cada regra mede o progresso na mesa compartilhada. O mesmo cálculo alimenta
// as prévias, o treino e a pontuação efetiva.
const catalog = new Map();
export const missionsByDifficulty = { easy: [], medium: [], hard: [] };

function define(difficulty, type, title, description, points, target, measure) {
  const mission = { difficulty, type, title, description, points, target };
  missionsByDifficulty[difficulty].push(mission);
  catalog.set(type, { mission, measure });
}
const easy = (...args) => define("easy", ...args);
const medium = (...args) => define("medium", ...args);
const hard = (...args) => define("hard", ...args);

function rank({ value }) {
  return { A: 14, K: 13, Q: 12, J: 11 }[value] ?? Number(value);
}
const face = (card) => ["J", "Q", "K"].includes(card.value);
const odd = (card) => card.value === "A" || rank(card) % 2 === 1;
const count = (predicate) => (cards) => cards.filter(predicate).length;
const red = count((card) => card.color === "red");
const black = count((card) => card.color === "black");

function groups(cards, key) {
  const counts = new Map();
  for (const card of cards)
    counts.set(card[key], (counts.get(card[key]) ?? 0) + 1);
  return [...counts.values()].sort((a, b) => b - a);
}
const ranks = (cards) => groups(cards, "value");
const suits = (cards) => groups(cards, "suit");
const matching = (cards) => ranks(cards)[0] ?? 0;
const suited = (cards) => suits(cards)[0] ?? 0;
function twoGroups(groupsOf, first, second) {
  return (cards) => {
    const [a = 0, b = 0] = groupsOf(cards);
    return Math.min(a, first) + Math.min(b, second);
  };
}

// Um Ás pode abrir ou encerrar uma sequência, sem dar a volta de K para 2.
function run(cards, step = 1) {
  const values = new Set(cards.map(rank));
  if (values.has(14)) values.add(1);
  let longest = 0;
  for (const start of values) {
    let length = 1;
    while (values.has(start + length * step)) length++;
    longest = Math.max(length, longest);
  }
  return longest;
}

function edges(key, left = 0, right = 4) {
  return (_, board) => {
    const a = board[left],
      b = board[right];
    return a && b && a[key] === b[key] ? 2 : Number(Boolean(a || b));
  };
}

easy("pair", "Par", "2 cartas de mesmo valor", 3, 2, matching);
easy("flush", "Trinca de naipe", "3 cartas do mesmo naipe", 3, 3, suited);
easy("redcard", "No vermelho", "3 cartas vermelhas", 3, 3, red);
easy("blackcard", "Tinta preta", "3 cartas pretas", 3, 3, black);
easy(
  "rainbow3",
  "Tricolor",
  "3 naipes diferentes",
  2,
  3,
  (cards) => suits(cards).length,
);
easy(
  "low3",
  "Jogo baixo",
  "3 cartas de 2 a 6",
  3,
  3,
  count((c) => rank(c) <= 6),
);
easy(
  "nopair",
  "Sem repetir",
  "3 valores diferentes",
  2,
  3,
  (cards) => ranks(cards).length,
);
easy("onesuit", "Dupla de naipe", "2 cartas do mesmo naipe", 2, 2, suited);
easy("facecard", "Dupla da corte", "2 figuras (J, Q ou K)", 3, 2, count(face));
easy("odd3", "Ímpares", "3 valores ímpares", 3, 3, count(odd));
easy(
  "edgeColor",
  "Ponta a ponta",
  "Mesma cor nas duas pontas",
  3,
  2,
  edges("color"),
);
easy("centerFace", "Trono", "J, Q ou K no centro", 3, 1, (_, b) =>
  Number(!!b[2] && face(b[2])),
);

medium("trio", "Trinca", "3 cartas de mesmo valor", 7, 3, matching);
medium("straight", "Escada", "3 valores consecutivos", 6, 3, (cards) =>
  run(cards),
);
medium(
  "twopair",
  "Dois pares",
  "2 pares de valores diferentes",
  6,
  4,
  twoGroups(ranks, 2, 2),
);
medium("flush4", "Quarteto de naipe", "4 cartas do mesmo naipe", 7, 4, suited);
medium(
  "even",
  "Pares",
  "3 cartas de valor par",
  5,
  3,
  count((c) => !odd(c)),
);
medium("straight4", "Escada longa", "4 valores consecutivos", 8, 4, (cards) =>
  run(cards),
);
medium(
  "high3",
  "Jogo alto",
  "3 cartas de 10 a Ás",
  5,
  3,
  count((c) => rank(c) >= 10),
);
medium(
  "foursuits",
  "Quatro naipes",
  "1 carta de cada naipe",
  5,
  4,
  (cards) => suits(cards).length,
);
medium(
  "distinct5",
  "Todos distintos",
  "5 valores diferentes",
  5,
  5,
  (cards) => ranks(cards).length,
);
medium(
  "colorbalance",
  "Equilíbrio",
  "3 cartas de uma cor e 2 da outra",
  5,
  5,
  (cards) => Math.min(3, red(cards)) + Math.min(3, black(cards)),
);
medium(
  "nokings",
  "Sem rei",
  "5 cartas sem nenhum K",
  5,
  5,
  count((c) => c.value !== "K"),
);
medium("allcourts", "Corte real", "3 figuras (J, Q ou K)", 6, 3, count(face));
medium(
  "straight3gap",
  "Salto duplo",
  "3 valores de 2 em 2, como 3, 5 e 7",
  6,
  3,
  (cards) => run(cards, 2),
);
medium(
  "aceking",
  "Dupla real",
  "Um Ás e um Rei",
  5,
  2,
  (cards) => ranks(cards.filter((c) => rank(c) >= 13)).length,
);
medium(
  "mid3",
  "Meio-termo",
  "3 cartas de 7 a 9",
  6,
  3,
  count((c) => rank(c) >= 7 && rank(c) <= 9),
);
medium(
  "noaces",
  "Sem ás",
  "5 cartas sem nenhum Ás",
  5,
  5,
  count((c) => c.value !== "A"),
);
medium(
  "twoflush",
  "Dois duos",
  "2 cartas de um naipe e 2 de outro",
  5,
  4,
  twoGroups(suits, 2, 2),
);
medium("edgeSuit", "Ponte", "Mesmo naipe nas duas pontas", 6, 2, edges("suit"));
medium(
  "centerRun",
  "Passarela",
  "3 cartas em ordem crescente nos espaços 2, 3 e 4",
  6,
  3,
  (_, b) => {
    const center = b.slice(1, 4).filter(Boolean);
    let best = 0;
    for (let i = 0; i < center.length; i++) {
      let n = 1;
      for (
        let j = i + 1;
        j < center.length && rank(center[j]) > rank(center[j - 1]);
        j++
      )
        n++;
      best = Math.max(best, n);
    }
    return best;
  },
);

hard(
  "fullhouse",
  "Full house",
  "Uma trinca e um par de outro valor",
  15,
  5,
  twoGroups(ranks, 3, 2),
);
hard("straight5", "Escada completa", "5 valores consecutivos", 11, 5, (cards) =>
  run(cards),
);
hard("flush5", "Um só naipe", "5 cartas do mesmo naipe", 11, 5, suited);
hard("quad", "Quadra", "4 cartas de mesmo valor", 18, 4, matching);
hard(
  "alternate5",
  "Zigue-zague",
  "5 cartas com cores alternadas",
  11,
  5,
  (_, board) => {
    const matches = board.filter(
      (c, i) => c && c.color === (i % 2 ? "red" : "black"),
    ).length;
    return Math.max(matches, board.filter(Boolean).length - matches);
  },
);
hard(
  "straightflush",
  "Escada de naipe",
  "3 valores consecutivos do mesmo naipe",
  11,
  3,
  (cards) =>
    Math.max(
      0,
      ...cards.map((c) => run(cards.filter((other) => other.suit === c.suit))),
    ),
);
hard("allodd", "Tudo ímpar", "5 valores ímpares", 11, 5, count(odd));
hard(
  "alleven",
  "Tudo par",
  "5 valores pares",
  11,
  5,
  count((c) => !odd(c)),
);
hard("royalcourt", "Baile real", "4 figuras (J, Q ou K)", 12, 4, count(face));
hard(
  "norepeat",
  "Arco-íris",
  "5 valores diferentes e os 4 naipes",
  10,
  5,
  (cards) => Math.min(ranks(cards).length, suits(cards).length + 1),
);
hard(
  "edgePair",
  "Espelho",
  "Mesmo valor nas duas pontas",
  10,
  2,
  edges("value"),
);
hard(
  "suitMirror",
  "Simetria",
  "Mesmo naipe em 1 e 5, e em 2 e 4",
  11,
  4,
  (_, b) => edges("suit")(null, b) + edges("suit", 1, 3)(null, b),
);

export function progress(board, { type }) {
  const rule = catalog.get(type);
  return rule
    ? Math.min(rule.mission.target, rule.measure(board.filter(Boolean), board))
    : 0;
}
export function checkMissionCompleted(board, mission) {
  const rule = catalog.get(mission.type);
  return Boolean(rule && progress(board, mission) === rule.mission.target);
}

function pick(options) {
  return { ...options[Math.floor(Math.random() * options.length)] };
}
export function getRandomMissionByDifficulty(difficulty) {
  return pick(missionsByDifficulty[difficulty]);
}
export function getInitialMissions(exclude = {}) {
  return Object.entries(missionsByDifficulty).map(([difficulty, pool]) =>
    pick(pool.filter((m) => !exclude[difficulty]?.includes(m.type))),
  );
}
export function getNewMissionOfSameDifficulty(mission, board = [], avoid = []) {
  const available = missionsByDifficulty[mission.difficulty].filter(
    (m) => m.type !== mission.type && !checkMissionCompleted(board, m),
  );
  const unique = available.filter((m) => !avoid.includes(m.type));
  return available.length ? pick(unique.length ? unique : available) : null;
}
