import { $, el, icon, dialog, tone } from "/common.js";

const session = JSON.parse(sessionStorage.getItem("trunfo") || "null");
if (!session) location.replace("/");
else play(session);

function play(auth) {
  const { playerId: id, roomCode, mode } = auth;
  const socket = io({ auth });
  const main = document.querySelector("main");
  let state,
    me,
    rival,
    selected = null,
    noticeTimer,
    result,
    connected = false,
    pending = false;
  const practice = mode === "practice";
  $("room").textContent = practice
    ? "Treino"
    : mode === "random"
      ? "Aleatória"
      : "Sala " + roomCode;
  $("code").textContent = roomCode;

  function notice(message) {
    clearTimeout(noticeTimer);
    $("notice").textContent = message;
    $("notice").hidden = false;
    noticeTimer = setTimeout(() => ($("notice").hidden = true), 3000);
  }
  function waiting(title, info = "", invite = false, back = false) {
    main.hidden = true;
    $("waiting").hidden = false;
    $("title").textContent = title;
    $("info").textContent = info;
    $("invite").hidden = !invite;
    $("return").hidden = !back;
    $("chat").hidden = true;
  }
  function closed(message) {
    connected = false;
    sessionStorage.removeItem("trunfo");
    document.querySelectorAll("dialog").forEach((d) => d.close());
    waiting("Sala encerrada", message, false, true);
  }
  function leave() {
    if (socket.connected) socket.emit("leave");
    sessionStorage.removeItem("trunfo");
    location.replace("/");
  }
  $("return").onclick = leave;
  $("exit").onclick = () => {
    if (main.hidden || state.gameOver) return leave();
    const d = dialog("Sair da partida?");
    d.append(
      el(
        "p",
        "",
        practice
          ? "Seu treino será encerrado."
          : "Isso encerra a partida para vocês dois.",
      ),
    );
    const yes = el("button", "btn danger", "Sair da partida");
    yes.onclick = leave;
    const no = el("button", "btn", "Continuar jogando");
    no.onclick = () => d.close();
    d.append(yes, no);
    d.showModal();
  };
  async function copy(value) {
    try {
      await navigator.clipboard.writeText(value);
      notice(value === roomCode ? "Código copiado!" : "Convite copiado!");
    } catch {
      const d = dialog("Copie o convite");
      const field = el("input");
      field.readOnly = true;
      field.value = value;
      d.append(field);
      d.showModal();
      field.select();
    }
  }
  $("copy").onclick = () => copy(roomCode);
  $("link").onclick = () => copy(location.origin + "/?sala=" + roomCode);

  function active() {
    return (
      connected &&
      !pending &&
      rival &&
      !rival.disconnected &&
      state.currentTurn === id
    );
  }
  function score(target, p, symbol) {
    const bar = el("div", "bar");
    const fill = el("div");
    fill.style.width = Math.min(100, (p.points / state.goal) * 100) + "%";
    bar.append(fill);
    const name = el("span", "name", p.name);
    name.title = p.name;
    const top = el("div", "scoreline");
    top.append(el("span", "suit", symbol), name);
    if (p === me && p.name !== "Você") top.append(el("small", "", "Você"));
    top.append(el("strong", "", p.points), el("span", "unit", "pts"));
    const scored = $(target).querySelector(".scored");
    $(target).replaceChildren(top, bar);
    if (scored) $(target).append(scored);
  }

  function renderCards() {
    const enabled = active();
    const first = state.board.includes(null);
    $("turn").textContent = !connected
      ? "Reconectando…"
      : rival.disconnected
        ? "Partida pausada"
        : state.gameOver
          ? "Fim da partida"
          : pending
            ? "Jogando…"
            : enabled
              ? "Sua vez"
              : "Vez de " + rival.name;
    $("turn").classList.toggle("active", Boolean(enabled));
    $("hint").textContent = !connected
      ? "Tentando recuperar a sua partida."
      : rival.disconnected
        ? "Aguardando o retorno de " + rival.name + " por até 2 minutos."
        : state.gameOver
          ? "Confira o placar final."
          : !enabled
            ? "Você pode planejar a próxima jogada."
            : selected === null
              ? "Escolha uma carta da sua mão."
              : first
                ? "Escolha um espaço vazio na mesa."
                : "Escolha uma carta desbloqueada para substituir.";
    $("hand").replaceChildren(
      ...me.hand.map((card, i) => {
        const button = cardButton(card);
        button.disabled = !enabled;
        button.setAttribute("aria-pressed", selected === i);
        button.onclick = () => {
          selected = selected === i ? null : i;
          tone(330);
          renderCards();
          $("hand").children[i].focus({ preventScroll: true });
        };
        return button;
      }),
    );
    $("board").replaceChildren(
      ...state.board.map((card, i) => {
        const button = cardButton(card);
        let label =
          "Posição " + (i + 1) + (card ? ", " + cardName(card) : ", vazia");
        const points = me.previews[selected]?.[i];
        button.disabled = !enabled || points == null;
        if (state.lockedSlots.includes(i)) {
          const lock = el("span", "lock");
          lock.append(icon("lock"));
          button.append(lock);
          label += ", bloqueada";
        }
        if (points > 0) {
          button.append(el("span", "gain", "+" + points));
          label += ", ganha " + points + " pontos";
        }
        if (!card) button.append(el("span", "number", i + 1));
        if (state.lastMove?.slotIndex === i) button.classList.add("recent");
        button.setAttribute("aria-label", label);
        button.onclick = () => {
          if (!active() || selected === null) return;
          socket.emit("playCard", { cardIndex: selected, slotIndex: i });
          pending = true;
          selected = null;
          renderCards();
        };
        return button;
      }),
    );
    $("swap").disabled = !enabled || !me.canSwap;
  }
  function missions() {
    $("list").replaceChildren(
      ...me.missions.map((m) => {
        const row = el("article", m.difficulty);
        const line = el("div", "mission-title");
        line.append(
          el("strong", "", m.title),
          el("b", "", "+" + m.points + " pts"),
        );
        const meter = el("div", "meter");
        for (let i = 0; i < m.target; i++)
          meter.append(el("i", i < m.progress ? "on" : ""));
        meter.append(el("span", "", m.progress + "/" + m.target));
        row.append(line, el("p", "", m.description), meter);
        return row;
      }),
    );
    $("swap").replaceChildren(
      icon("swap"),
      me.canSwap ? "Trocar missão (1)" : "Troca usada",
    );
  }
  $("swap").onclick = () => {
    const d = dialog("Trocar missão");
    d.append(
      el(
        "p",
        "",
        "Escolha uma missão para receber outra do mesmo nível. Você pode fazer isso uma vez por partida, sem perder a vez.",
      ),
    );
    me.missions.forEach((m, index) => {
      const button = el("button", "btn", m.title + " · " + m.points + " pts");
      button.onclick = () => {
        d.close();
        if (active()) socket.emit("swapMission", { index });
      };
      d.append(button);
    });
    d.showModal();
  };

  function lastMove() {
    const last = state.lastMove;
    if (!last) return $("last").replaceChildren();
    const player = last.id === id ? "Você" : rival.name;
    const action =
      player +
      " jogou " +
      last.card.value +
      last.card.suit +
      " na posição " +
      (last.slotIndex + 1);
    $("last").replaceChildren(el("span", "", action));
    for (const { playerId, mission } of last.completedMissions) {
      $("last").append(
        el(
          "b",
          "",
          (playerId === id ? "Você" : rival.name) +
            " +" +
            mission.points +
            " · " +
            mission.title,
        ),
      );
    }
  }

  function finish() {
    if (!result) {
      document.querySelectorAll("dialog").forEach((d) => d.close());
      result = dialog(
        state.winner.id === id ? "Você venceu!" : rival.name + " venceu!",
      );
      result.querySelector(".close").remove();
      result.oncancel = (e) => e.preventDefault();
      const exit = el("button", "btn", "Voltar ao início");
      exit.onclick = leave;
      const again = el("button", "btn gold");
      again.id = "again";
      again.onclick = () => socket.emit("rematch");
      result.append(
        el(
          "p",
          "final-score",
          me.name + " " + me.points + " × " + rival.points + " " + rival.name,
        ),
        el("p", "", $("last").innerText),
        again,
        exit,
      );
      result.showModal();
    }
    $("again").disabled =
      state.votes.includes(id) || rival.disconnected || !connected;
    $("again").textContent =
      !connected || rival.disconnected
        ? "Aguardando conexão…"
        : state.votes.includes(id)
          ? "Aguardando o rival…"
          : state.votes.length
            ? "Aceitar revanche"
            : practice
              ? "Treinar de novo"
              : "Pedir revanche";
  }

  socket.on("state", (next) => {
    const newMove = state && next.turnCount > state.turnCount;
    state = next;
    connected = true;
    pending = false;
    me = state.players[id];
    rival = Object.values(state.players).find((p) => p.id !== id);
    if (!rival) {
      return mode === "random"
        ? waiting(
            "Buscando rival…",
            "A partida começa quando alguém entrar na fila.",
          )
        : waiting(
            "Sala criada!",
            "Envie o código ou o link para um amigo.",
            true,
          );
    }
    $("waiting").hidden = true;
    main.hidden = false;
    $("chat").hidden = practice;
    $("goal").textContent = state.goal + " pts";
    score("me", me, "♠");
    score("rival", rival, "♥");
    if (!active() || newMove) selected = null;
    if (next.turnCount === 1)
      document.querySelectorAll(".scored").forEach((node) => node.remove());
    missions();
    renderCards();
    lastMove();
    if (newMove && state.lastMove.completedMissions.length && !state.gameOver) {
      for (const key of ["me", "rival"]) {
        const player = key === "me" ? me : rival;
        const gain = state.lastMove.completedMissions
          .filter((item) => item.playerId === player.id)
          .reduce((sum, item) => sum + item.mission.points, 0);
        if (gain) {
          $(key).querySelector(".scored")?.remove();
          const label = el("span", "scored", "+" + gain);
          $(key).append(label);
          setTimeout(() => label.remove(), 2500);
        }
      }
    }
    if (newMove)
      tone(
        state.lastMove.completedMissions.length
          ? 740
          : state.currentTurn === id
            ? 520
            : 270,
      );
    if (state.gameOver) finish();
    else if (result) {
      result.close();
      result = null;
    }
  });
  socket.on("closed", closed);
  socket.on("connect_error", (err) => {
    if (!socket.active) return closed(err.message);
    if (!rival) waiting("Reconectando…", "Tentando recuperar sua sala.");
  });
  socket.on("disconnect", (reason) => {
    if (reason === "io server disconnect") return;
    connected = false;
    if (!rival) return waiting("Reconectando…");
    renderCards();
    if (result) finish();
  });
  socket.on("errorMessage", (message) => {
    pending = false;
    notice(message);
    if (rival) renderCards();
  });
  initChat(socket, id);
}

const suits = { "♣": "paus", "♥": "copas", "♠": "espadas", "♦": "ouros" };
function cardName(card) {
  return (
    ({ A: "Ás", J: "Valete", Q: "Dama", K: "Rei" }[card.value] || card.value) +
    " de " +
    suits[card.suit]
  );
}
function cardButton(card) {
  const button = el("button", card ? "card" : "card empty");
  if (card) {
    const column = [
      "A",
      "2",
      "3",
      "4",
      "5",
      "6",
      "7",
      "8",
      "9",
      "10",
      "J",
      "Q",
      "K",
    ].indexOf(card.value);
    // Fileiras do SVG original: paus, copas, espadas e ouros.
    const row = Object.keys(suits).indexOf(card.suit);
    button.style.backgroundPosition =
      (column * 100) / 12 + "% " + (row * 100) / 3 + "%";
    button.setAttribute("aria-label", cardName(card));
  }
  return button;
}

function initChat(socket, id) {
  const log = el("div", "log");
  log.setAttribute("role", "log");
  socket.on("chatMessage", (data) => {
    const row = el("p");
    row.append(
      el("strong", "", data.id === id ? "Você" : data.playerName),
      " · " + data.message,
    );
    log.append(row);
    if (log.childElementCount > 80) log.firstChild.remove();
    log.scrollTop = log.scrollHeight;
    if (!log.isConnected) $("chat").classList.add("unread");
  });
  $("chat").onclick = () => {
    $("chat").classList.remove("unread");
    const d = dialog("Conversa");
    const form = el("form", "compose");
    const input = el("input");
    input.placeholder = "Escreva uma mensagem";
    input.maxLength = 200;
    input.setAttribute("aria-label", "Mensagem");
    const send = el("button", "btn gold");
    send.setAttribute("aria-label", "Enviar");
    send.append(icon("send"));
    form.append(input, send);
    form.onsubmit = (e) => {
      e.preventDefault();
      if (!input.value.trim() || !socket.connected || send.disabled) return;
      socket.emit("chatMessage", { message: input.value });
      input.value = "";
      input.focus();
      send.disabled = true;
      setTimeout(() => (send.disabled = false), 450);
    };
    d.append(log, form);
    d.showModal();
    input.focus();
    log.scrollTop = log.scrollHeight;
  };
}
