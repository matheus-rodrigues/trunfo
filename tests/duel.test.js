import { test } from "node:test";
import assert from "node:assert/strict";
import { GameModel } from "../models/gameModel.js";
import {
  checkMissionCompleted,
  progress,
  missionsByDifficulty,
} from "../models/utils/missionUtils.js";
const card = (value, suit = "♣") => ({
  value,
  suit,
  color: ["♥", "♦"].includes(suit) ? "red" : "black",
});
const done = (type, board) => checkMissionCompleted(board, { type });
function start() {
  const g = new GameModel();
  g.addPlayer("a", "A");
  g.addPlayer("b", "B");
  return g;
}

test("sequências aceitam valores repetidos, saltos intercalados e o Ás nas pontas", () => {
  for (const [type, values, expected] of [
    ["straight", ["2", "3", "3", "4"], true],
    ["straight3gap", ["3", "4", "5", "7"], true],
    ["straight5", ["A", "2", "3", "4", "5"], true],
    ["straightflush", ["Q", "K", "A"], true],
    ["straight", ["K", "A", "2"], false],
  ])
    assert.equal(
      done(
        type,
        values.map((v) => card(v)),
      ),
      expected,
    );
});

test("as seis novas missões respeitam os espaços vazios e as posições", () => {
  const board = [
    card("5"),
    card("2", "♥"),
    card("J"),
    card("K", "♥"),
    card("5", "♠"),
  ];
  for (const type of ["edgeColor", "centerFace", "centerRun", "edgePair"])
    assert.ok(done(type, board));
  assert.ok(!done("edgeSuit", board));
  assert.ok(!done("suitMirror", board));
  board[4] = card("7");
  assert.ok(done("edgeSuit", board));
  assert.ok(done("suitMirror", board));
  board[2] = null;
  assert.ok(!done("centerFace", board));
  assert.ok(!done("centerRun", board));
  assert.ok(done("suitMirror", board));
  board[0] = null;
  assert.ok(!done("edgeColor", board));
  assert.ok(!done("suitMirror", board));
});

test("as missões têm tipos únicos e progresso inicial zero", () => {
  const all = Object.values(missionsByDifficulty).flat();
  assert.equal(new Set(all.map((m) => m.type)).size, all.length);
  for (const m of all)
    assert.equal(progress(Array(5).fill(null), m), 0, m.type);
});

test("golpes simultâneos respeitam a vida restante e permitem nocaute duplo", () => {
  for (const [hpA, hpB, winner] of [
    [4, 3, "a"],
    [2, 4, "b"],
    [3, 3, null],
    [1, 2, null],
  ]) {
    const g = start();
    g.board[0] = card("8");
    g.players.a.hand = [card("8", "♠")];
    g.players.a.hp = hpA;
    g.players.b.hp = hpB;
    for (const p of Object.values(g.players)) {
      p.missions = [missionsByDifficulty.easy.find((m) => m.type === "pair")];
    }
    const result = g.playCard("a", 0, 1);
    assert.equal(result.completedMissions.length, 2);
    assert.deepEqual(g.lastMove.damage, { a: 3, b: 3 });
    assert.equal(g.players.a.hp, Math.max(0, hpA - 3));
    assert.equal(g.players.b.hp, Math.max(0, hpB - 3));
    assert.equal(g.winner?.id ?? null, winner);
    assert.equal(g.gameOver, true);
    assert.equal(g.currentTurn, null);
    assert.ok(g.playCard("b", 0, 2).error);
  }
});

test("um combo causa o dano previsto somente ao adversário", () => {
  const g = start();
  g.players.a.missions = [
    missionsByDifficulty.easy.find((m) => m.type === "pair"),
    missionsByDifficulty.medium.find((m) => m.type === "trio"),
  ];
  g.players.b.missions = [];
  g.board[0] = card("5");
  g.board[1] = card("5", "♥");
  g.players.a.hand[0] = card("5", "♦");
  const view = g.getState("a");
  assert.equal(view.players.a.previews[0][2], 10);
  assert.equal(view.players.b.hp, 50);
  g.playCard("a", 0, 2);
  assert.deepEqual(g.lastMove.damage, { a: 0, b: 10 });
  assert.equal(g.players.b.hp, 40);
  assert.equal(g.players.a.hp, 50);
  assert.equal(g.gameOver, false);
});

test("troca única na sua vez, preservando dificuldade e turno", () => {
  const g = start();
  const old = g.players.a.missions[1];
  assert.ok(g.swapMission("b", 1).error);
  assert.ok(g.swapMission("a", 3).error);
  assert.ok(g.swapMission("a", 1).success);
  const mission = g.players.a.missions[1];
  assert.notEqual(mission.type, old.type);
  assert.equal(mission.difficulty, old.difficulty);
  assert.equal(g.currentTurn, "a");
  assert.ok(g.swapMission("a", 0).error);
});

test("a reciclagem preserva as 52 cartas em 150 jogadas", () => {
  const g = start();
  for (const p of Object.values(g.players)) p.missions = [];
  for (let i = 0; i < 150; i++) {
    assert.ok(g.playCard(g.currentTurn, i % 4, i % 5).success);
    const cards = [
      ...g.deck,
      ...g.board.filter(Boolean),
      ...g.discardPile,
      ...g.players.a.hand,
      ...g.players.b.hand,
    ];
    assert.equal(cards.length, 52);
    assert.equal(new Set(cards.map((c) => c.value + c.suit)).size, 52);
  }
});
