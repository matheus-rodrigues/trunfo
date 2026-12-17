import { $, el, icon, dialog, tone } from "/common.js";
import { cardArt } from "./cards.js";
import { createArena } from "/arena/arena.js";
import { portrait } from "/arena/portrait.js";
import { strike, impact } from "/arena/strikes.js";
const paintArena = createArena(document.getElementById("battle"));
const reduced = matchMedia("(prefers-reduced-motion: reduce)");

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
    finishTimer,
    impactTimer,
    result,
    connected = false,
    pending = false;
  const practice = mode === "practice";
  const guest = $("portrait").getContext("2d");
  guest.translate(56, 1);
  portrait(guest, "shadow", 0);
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
    clearTimeout(finishTimer);
    clearTimeout(impactTimer);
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
      !impactTimer &&
      !state.gameOver &&
      rival &&
      !rival.disconnected &&
      state.currentTurn === id
    );
  }
  function health(target, p) {
    const root = $(target);
    if (!root.childElementCount) {
      const top = el("div", "scoreline");
      const heart = el("i", "heart");
      heart.setAttribute("aria-hidden", "true");
      top.append(heart, el("span", "name"), el("strong", "hp"));
      const bar = el("div", "bar");
      bar.setAttribute("role", "meter");
      bar.setAttribute("aria-valuemin", 0);
      bar.append(el("div", "fill"));
      root.append(top, bar);
    }
    const bar = root.querySelector(".bar");
    const label = p === me && p.name !== "Você" ? p.name + " (você)" : p.name;
    root.querySelector(".name").textContent = p === me ? "Você" : label;
    root.title = label;
    root.querySelector(".hp").textContent = p.hp + "/" + state.maxHp;
    bar.setAttribute("aria-label", "Vida de " + label);
    bar.setAttribute("aria-valuenow", p.hp);
    bar.setAttribute("aria-valuemax", state.maxHp);
    root.classList.toggle("low", p.hp <= state.maxHp * 0.25);
    bar.firstChild.style.width = (p.hp / state.maxHp) * 100 + "%";
  }

  function battle(newMove) {
    const damage =
      newMove && state.lastMove.completedMissions.length
        ? state.lastMove.damage
        : null;
    paintArena([me, rival], damage, state.turnCount === 1);
    if (!newMove && impactTimer && state.turnCount > 1) return;
    clearTimeout(impactTimer);
    impactTimer = null;
    const update = () => {
      health("me", me);
      health("rival", rival);
    };
    if (!damage) {
      update();
      if (state.turnCount === 1) $("damage").replaceChildren();
      if (newMove) tone(state.currentTurn === id ? 480 : 280);
      return;
    }
    $("damage").replaceChildren();
    if (!reduced.matches) tone(390, 820);
    impactTimer = setTimeout(
      () => {
        impactTimer = null;
        update();
        renderCards();
        const sound = strike(Math.max(...Object.values(damage)));
        if (sound === "Marretada") {
          tone(140, 32);
          tone(93, 31);
        } else if (sound === "Garrafada") {
          tone(980, 420);
          tone(1560, 700);
        } else tone(420, 80);
        for (const [index, p] of [me, rival].entries()) {
          const amount = damage[p.id];
          if (!amount) continue;
          const label = el(
            "span",
            index ? "right" : "left",
            strike(amount) + " −" + amount,
          );
          if (!index && !reduced.matches)
            $("arena").animate(
              [
                { transform: "translate(0)" },
                { transform: "translate(-5px, 3px)" },
                { transform: "translate(4px, -3px)" },
                { transform: "translate(-2px, 1px)" },
                { transform: "translate(0)" },
              ],
              { duration: 180, easing: "steps(2)" },
            );

          $("damage").append(label);
          setTimeout(() => label.remove(), 1150);
        }
      },
      reduced.matches ? 0 : impact,
    );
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
          : impactTimer
            ? strike(
                state.lastMove.damage[rival.id] || state.lastMove.damage[me.id],
              ) + "!"
            : pending
              ? "Jogando…"
              : enabled
                ? "Sua vez"
                : "Vez do rival";
    $("turn").classList.toggle("active", Boolean(enabled));
    $("hint").textContent = !connected
      ? "Tentando recuperar a sua partida."
      : rival.disconnected
        ? "Aguardando o retorno de " + rival.name + " por até 2 minutos."
        : state.gameOver
          ? "O duelo terminou."
          : impactTimer
            ? ""
            : !enabled
              ? "Aguarde a jogada."
              : selected === null
                ? "Escolha uma carta."
                : first
                  ? "Escolha um espaço vazio."
                  : "Substitua uma carta sem cadeado.";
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
        const damage = me.previews[selected]?.[i];
        button.disabled = !enabled || damage == null;
        if (state.lockedSlots.includes(i)) {
          const lock = el("span", "lock");
          lock.append(icon("lock"));
          button.append(lock);
          label += ", bloqueada";
        }
        if (damage > 0) {
          button.append(el("span", "gain", "−" + damage));
          button.title = strike(damage) + " · " + damage + " de dano";
          label += ", " + strike(damage) + ", " + damage + " de dano";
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
          el("b", "", m.points + " de dano"),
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
      const button = el(
        "button",
        "btn",
        m.title + " · " + m.points + " de dano",
      );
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
            " · " +
            mission.title +
            " · " +
            mission.points +
            " de dano",
        ),
      );
    }
  }

  function finish() {
    if (!result) {
      document.querySelectorAll("dialog").forEach((d) => d.close());
      result = dialog(
        !state.winner
          ? "Nocaute duplo!"
          : state.winner.id === id
            ? "Você venceu!"
            : rival.name + " venceu!",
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
          !state.winner
            ? "Empate! Os dois gatos ficaram sem vida."
            : state.winner.name +
                " terminou com " +
                state.winner.hp +
                " de vida.",
        ),
        el(
          "p",
          "",
          [...$("last").children].map((item) => item.textContent).join(" • "),
        ),
        again,
        exit,
      );
      const art = el("canvas", "finish-art");
      art.width = 230;
      art.height = 100;
      const podium = art.getContext("2d");
      podium.translate(56, 2);
      portrait(podium, me.cat, 0, { ko: !me.hp });
      podium.translate(116, 0);
      portrait(podium, rival.cat, 0, { ko: !rival.hp });
      result.prepend(art);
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
    battle(newMove);
    if (!active() || newMove) selected = null;

    missions();
    renderCards();
    lastMove();
    if (state.gameOver) {
      if (newMove && !reduced.matches) {
        finishTimer = setTimeout(() => {
          finishTimer = null;
          finish();
        }, 1450);
      } else if (!finishTimer) finish();
    } else {
      clearTimeout(finishTimer);
      finishTimer = null;
      if (result) {
        result.close();
        result = null;
      }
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
    button.append(cardArt(card));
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
