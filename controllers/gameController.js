import { randomBytes, randomInt } from "node:crypto";
import { GameModel } from "../models/gameModel.js";

const alphabet = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const codeOf = (value) =>
  typeof value === "string" ? value.trim().toUpperCase() : "";
const text = (value, length) =>
  typeof value === "string" ? value.trim().slice(0, length) : "";
const BOT = "bot";

function startRound(room) {
  room.game = new GameModel();
  room.votes.clear();
  const seats = [...room.seats];

  for (const [id, seat] of seats) {
    room.game.addPlayer(id, seat.name);
    if (id !== BOT && !seat.socket) room.game.removePlayer(id);
  }
  // O gato de cada jogador permanece o mesmo na revanche.
  if (room.reverse) room.game.currentTurn = seats[1][0];
}

function practiceMove(game) {
  const moves = [];
  game.previews(game.players[BOT]).forEach((row, cardIndex) =>
    row.forEach((points, slotIndex) => {
      if (points !== null) moves.push({ cardIndex, slotIndex, points });
    }),
  );
  const best = Math.max(...moves.map((m) => m.points));
  const options = moves.filter((m) => m.points === best);
  return options[randomInt(options.length)];
}

export function setupRooms(
  app,
  io,
  limiter,
  { grace = 120_000, idle = 30 * 60_000, think = 1550 } = {},
) {
  const rooms = new Map();

  function close(room, reason) {
    if (!rooms.delete(room.code)) return;
    clearTimeout(room.expiry);
    clearTimeout(room.botTimer);
    for (const seat of room.seats.values()) {
      clearTimeout(seat.timeout);
      seat.socket?.emit("closed", reason);
      seat.socket?.disconnect(true);
    }
  }

  function expireLater(room, seat) {
    clearTimeout(seat.timeout);
    seat.timeout = setTimeout(
      () => close(room, "O tempo para reconectar acabou."),
      grace,
    ).unref();
  }

  function touch(room) {
    clearTimeout(room.expiry);
    room.expiry = setTimeout(
      () => close(room, "Sala encerrada por inatividade."),
      idle,
    ).unref();
  }

  function publish(room) {
    const game = room.game;
    for (const [id, seat] of room.seats) {
      seat.socket?.emit("state", {
        ...game.getState(id),
        mode: room.mode,
        votes: [...room.votes],
      });
    }
    clearTimeout(room.botTimer);
    if (game.isReady() && game.currentTurn === BOT) {
      room.botTimer = setTimeout(() => {
        const { cardIndex, slotIndex } = practiceMove(game);
        game.playCard(BOT, cardIndex, slotIndex);
        publish(room);
      }, think).unref();
    }
  }

  function create(mode) {
    let code;
    do {
      code = Array.from(
        { length: 5 },
        () => alphabet[randomInt(alphabet.length)],
      ).join("");
    } while (rooms.has(code));
    const room = {
      mode,
      code,
      seats: new Map(),
      votes: new Set(),
      reverse: false,
    };
    rooms.set(code, room);
    return room;
  }

  function lobby(action) {
    return (req, res) => {
      const name = text(req.body?.playerName, 20);
      if (!name)
        return res.status(400).json({ error: "Digite seu nome para jogar." });
      let room;
      if (action === "join") {
        room = rooms.get(codeOf(req.body?.roomCode));
        if (!room || room.mode !== "code")
          return res
            .status(404)
            .json({ error: "Sala não encontrada. Confira o código." });
        if (room.seats.size === 2)
          return res
            .status(409)
            .json({ error: "Essa sala já tem dois jogadores." });
      } else if (action === "random") {
        room = [...rooms.values()].find(
          (candidate) =>
            candidate.mode === "random" &&
            candidate.seats.size === 1 &&
            [...candidate.seats.values()][0].socket !== null,
        );
      }
      room ??= create(action);
      const playerId = randomBytes(16).toString("hex");
      const sessionToken = randomBytes(32).toString("hex");
      const seat = { name, sessionToken };
      room.seats.set(playerId, seat);
      if (action === "practice") room.seats.set(BOT, { name: "Fagulha" });
      if (!room.game) startRound(room);
      else {
        room.game.addPlayer(playerId, name);
        room.game.removePlayer(playerId);
      }
      expireLater(room, seat);
      touch(room);
      res
        .set("Cache-Control", "no-store")
        .json({ roomCode: room.code, playerId, sessionToken, mode: room.mode });
    };
  }
  app.post("/api/create-room", limiter, lobby("code"));
  app.post("/api/join-room", limiter, lobby("join"));
  app.post("/api/join-random", limiter, lobby("random"));
  app.post("/api/practice", limiter, lobby("practice"));

  io.use((socket, next) => {
    const { roomCode, playerId, sessionToken } = socket.handshake.auth ?? {};
    const room = rooms.get(codeOf(roomCode));
    const seat = room?.seats.get(playerId);
    if (!seat || !seat.sessionToken || seat.sessionToken !== sessionToken)
      return next(
        new Error("Sala ou sessão expirada. Entre em uma nova partida."),
      );
    socket.data = { room, seat, id: playerId };
    next();
  });

  io.on("connection", (socket) => {
    const { room, seat, id } = socket.data;
    const old = seat.socket;
    seat.socket = socket;
    old?.emit("closed", "Partida aberta em outra aba.");
    old?.disconnect(true);
    clearTimeout(seat.timeout);
    room.game.addPlayer(id, seat.name);
    socket.join(room.code);
    publish(room);

    // Não deixe uma aba substituída executar eventos já enfileirados.
    let windowStart = Date.now(),
      actions = 0;
    socket.use((_, next) => {
      if (seat.socket !== socket || !rooms.has(room.code)) return;
      if (Date.now() - windowStart >= 1000) {
        actions = 0;
        windowStart = Date.now();
      }
      if (++actions > 30) {
        if (actions === 31) socket.emit("errorMessage", "Aguarde um instante.");
        return;
      }
      next();
    });
    let lastMessage = 0;
    socket.on("chatMessage", (payload) => {
      const message = text(payload?.message, 200);
      if (!message || Date.now() - lastMessage < 400) return;
      lastMessage = Date.now();
      io.to(room.code).emit("chatMessage", {
        id,
        playerName: seat.name,
        message,
      });
    });

    function act(result) {
      if (result.error) return socket.emit("errorMessage", result.error);
      touch(room);
      publish(room);
    }
    socket.on("playCard", (data) =>
      act(room.game.playCard(id, data?.cardIndex, data?.slotIndex)),
    );
    socket.on("swapMission", (data) =>
      act(room.game.swapMission(id, data?.index)),
    );
    socket.on("rematch", () => {
      if (!room.game.gameOver || !room.game.isReady() || room.votes.has(id))
        return;
      room.votes.add(id);
      if (room.mode === "practice" || room.votes.size === 2) {
        room.reverse = !room.reverse;
        startRound(room);
      }
      touch(room);
      publish(room);
    });
    socket.on("leave", () => close(room, "Um jogador saiu da sala."));
    socket.on("disconnect", () => {
      if (seat.socket !== socket || !rooms.has(room.code)) return;
      seat.socket = null;
      room.game.removePlayer(id);
      expireLater(room, seat);
      publish(room);
    });
  });
  return () => {
    for (const room of rooms.values())
      close(room, "Servidor reiniciando. Abra uma nova sala.");
  };
}
