import { test } from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { io } from "socket.io-client";
import { createServer } from "../server.js";

async function setup(t, options) {
  const { server, close } = createServer(options);
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const url = "http://127.0.0.1:" + server.address().port;
  const clients = [];
  t.after(async () => {
    clients.forEach((c) => c.disconnect());
    await close();
  });
  async function post(path, playerName, roomCode, status = 200) {
    const r = await fetch(url + "/api/" + path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ playerName, roomCode }),
    });
    assert.equal(r.status, status);
    return r.json();
  }
  async function connect(auth, expected = "state") {
    const socket = io(url, {
      auth,
      transports: ["websocket"],
      reconnection: false,
    });
    clients.push(socket);
    const [state] = await once(socket, expected);
    return { socket, state };
  }
  return { url, post, connect };
}
const opts = { timeout: 8000 };
test(
  "duelo privado, pausa, reconexão e isolamento das mãos",
  opts,
  async (t) => {
    const { post, connect, url } = await setup(t);
    assert.deepEqual(await (await fetch(url + "/health")).json(), {
      status: "ok",
    });
    await post("create-room", " ", null, 400);
    const a = await post("create-room", "Lia");
    const { socket: first, state: initial } = await connect(a);
    const b = await post("join-room", "Caio", a.roomCode.toLowerCase());
    await post("join-room", "Terceiro", a.roomCode, 409);
    const ready = once(first, "state");
    const { socket: second, state } = await connect(b);
    const [both] = await ready;
    assert.deepEqual(
      both.players[a.playerId].hand,
      initial.players[a.playerId].hand,
    );
    for (const [view, me, rival] of [
      [both, a, b],
      [state, b, a],
    ]) {
      assert.equal(view.players[me.playerId].hand.length, 4);
      assert.equal(view.players[me.playerId].missions.length, 3);
      assert.deepEqual(Object.keys(view.players[rival.playerId]).sort(), [
        "cat",
        "disconnected",
        "hp",
        "id",
        "name",
      ]);
      assert.ok(!JSON.stringify(view).includes(rival.sessionToken));
    }
    const invalid = once(second, "errorMessage");
    second.emit("playCard", null);
    await invalid;
    const played = once(second, "state");
    first.emit("playCard", { cardIndex: 0, slotIndex: 3 });
    const [after] = await played;
    const pause = once(second, "state");
    first.disconnect();
    const [paused] = await pause;
    assert.equal(paused.players[a.playerId].disconnected, true);
    const error = once(second, "errorMessage");
    second.emit("playCard", { cardIndex: 0, slotIndex: 1 });
    assert.match((await error)[0], /aguarde/i);
    const returned = await connect(a);
    assert.deepEqual(returned.state.board, after.board);
    assert.equal(returned.state.currentTurn, b.playerId);
    const message = once(returned.socket, "chatMessage");
    second.emit("chatMessage", { message: "Oi!" });
    assert.equal((await message)[0].message, "Oi!");
    const gone = once(second, "closed");
    returned.socket.emit("leave");
    await gone;
    await post("join-room", "Lia", a.roomCode, 404);
  },
);

test(
  "sessão vinculada à sala, substituição de aba e expiração",
  opts,
  async (t) => {
    const { post, connect } = await setup(t, { grace: 300 });
    const a = await post("create-room", "A"),
      b = await post("create-room", "B");
    await connect({ ...a, roomCode: b.roomCode }, "connect_error");
    await connect({ ...a, sessionToken: "invalida" }, "connect_error");
    const first = await connect(a);
    const replaced = once(first.socket, "closed");
    const second = await connect(a);
    await replaced;
    assert.deepEqual(first.state.players, second.state.players);
    second.socket.disconnect();
    await new Promise((resolve) => setTimeout(resolve, 450));
    await connect(a, "connect_error");
  },
);

test(
  "fila, partida completa, vida, privacidade do vencedor e revanche",
  opts,
  async (t) => {
    const { post, connect } = await setup(t);
    // Partida reprodutível, inclusive com os limites de eventos por segundo.
    let seed = 101;
    t.mock.method(Math, "random", () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    });
    const a = await post("join-random", "Lia");
    const { socket: first } = await connect(a);
    await post("join-room", "Intruso", a.roomCode, 404);
    const b = await post("join-random", "Caio");
    assert.equal(a.roomCode, b.roomCode);
    const ready = once(first, "state");
    const { socket: second, state: initial } = await connect(b);
    let [s1] = await ready,
      s2 = initial;
    for (let i = 0; i < 500 && !s1.gameOver; i++) {
      const turn = s1.currentTurn;
      const [socket, view] = turn === a.playerId ? [first, s1] : [second, s2];
      const player = view.players[turn];
      const candidates = player.previews
        .flatMap((row, cardIndex) =>
          row.map((points, slotIndex) => ({ points, slotIndex, cardIndex })),
        )
        .filter((move) => move.points !== null);
      const best = Math.max(...candidates.map((m) => m.points));
      const moves = candidates.filter((m) => m.points === best);
      const next = Promise.all([once(first, "state"), once(second, "state")]);
      socket.emit("playCard", moves[Math.floor(Math.random() * moves.length)]);
      [[s1], [s2]] = await next;
      assert.deepEqual(s1.board, s2.board);
      const target = turn === a.playerId ? b.playerId : a.playerId;
      assert.equal(s1.lastMove.damage[target], best);
      assert.equal(
        s1.players[target].hp,
        Math.max(0, view.players[target].hp - best),
      );
      assert.equal(s1.players[target].hp, s2.players[target].hp);
      assert.equal(s1.players[a.playerId].hand.length, 4);
    }
    assert.ok(s1.gameOver);
    assert.ok(Object.values(s1.players).some((p) => p.hp === 0));
    if (s1.winner) {
      assert.ok(s1.winner.hp > 0);
      assert.equal(s1.winner.hand, undefined);
    } else assert.ok(Object.values(s1.players).every((p) => p.hp === 0));
    const voted = once(second, "state");
    first.emit("rematch");
    assert.deepEqual((await voted)[0].votes, [a.playerId]);
    const again = once(second, "state");
    second.emit("rematch");
    const [fresh] = await again;
    assert.equal(fresh.currentTurn, b.playerId);
    assert.equal(fresh.gameOver, false);
    assert.notEqual(
      fresh.players[a.playerId].cat,
      fresh.players[b.playerId].cat,
    );
    for (const p of Object.values(fresh.players)) {
      assert.equal(p.hp, 50);
      assert.equal(p.cat, s1.players[p.id].cat);
    }
    assert.equal(fresh.lastMove, null);
    assert.deepEqual(fresh.board, Array(5).fill(null));
  },
);

test("treino joga pelas mesmas regras e responde ao turno", opts, async (t) => {
  const { post, connect } = await setup(t, { think: 10 });
  const a = await post("practice", "Lia");
  const { socket, state } = await connect(a);
  assert.equal(state.players.bot.hand, undefined);
  const next = once(socket, "state");
  socket.emit("swapMission", { index: 2 });
  const [swapped] = await next;
  assert.equal(swapped.players[a.playerId].canSwap, false);
  assert.equal(swapped.currentTurn, a.playerId);
  const turn = once(socket, "state");
  socket.emit("playCard", { slotIndex: 0, cardIndex: 0 });
  assert.equal((await turn)[0].currentTurn, "bot");
  const [back] = await once(socket, "state");
  assert.equal(back.currentTurn, a.playerId);
  assert.equal(back.board.filter(Boolean).length, 2);
});

test(
  "pedidos simultâneos de partida aleatória entram na mesma sala",
  opts,
  async (t) => {
    const { post, connect } = await setup(t);
    const [a, b] = await Promise.all([
      post("join-random", "A"),
      post("join-random", "B"),
    ]);
    assert.equal(a.roomCode, b.roomCode);
    const { socket } = await connect(a);
    const next = once(socket, "state");
    await connect(b);
    const [state] = await next;
    assert.equal(state.players[b.playerId].disconnected, false);
  },
);
