import { createArena } from "/arena/arena.js";
createArena(document.getElementById("landscape"), true);
import { $, tone } from "/common.js";
const name = $("player-name"),
  code = $("room-code"),
  error = $("error");
name.value = localStorage.getItem("playerName") || "";
const invite = new URLSearchParams(location.search).get("sala");
function toggle(join) {
  $("menu").hidden = join;
  $("join").hidden = $("code-field").hidden = !join;
  $("heading").textContent = join ? "Entrar na sala" : "Bora jogar?";
  $("tag").textContent = join
    ? "Use o código de cinco caracteres."
    : "2 jogadores • 5 espaços • 50 de vida";
  error.hidden = true;
  if (join && name.value.trim()) code.focus();
  else name.focus({ preventScroll: true });
}
if (invite) {
  code.value = invite.trim().toUpperCase().slice(0, 5);
  toggle(true);
}
$("code").onclick = () => toggle(true);
$("back").onclick = () => {
  history.replaceState(null, "", "/");
  toggle(false);
};
function warn(msg, field) {
  error.textContent = msg;
  error.hidden = false;
  field?.focus();
}
$("lobby").onsubmit = async (event) => {
  event.preventDefault();
  const action = $("menu").hidden
    ? "join-room"
    : event.submitter?.value || "create-room";
  if (!name.value.trim() && action !== "practice")
    return warn("Digite seu nome para jogar.", name);
  if (action === "join-room" && !/^[a-z0-9]{5}$/i.test(code.value))
    return warn("O código precisa ter cinco letras ou números.", code);
  const buttons = $("lobby").querySelectorAll("button");
  buttons.forEach((b) => (b.disabled = true));
  const button = $("lobby").querySelector(`button[value="${action}"]`);
  const content = [...button.childNodes];
  button.textContent = "Conectando…";
  error.hidden = true;
  try {
    const response = await fetch("/api/" + action, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        playerName: name.value.trim() || "Você",
        roomCode: code.value,
      }),
      signal: AbortSignal.timeout(60000),
    });
    const data = await response.json();
    if (!response.ok) return warn(data.error || "Não foi possível entrar.");
    localStorage.setItem("playerName", name.value.trim());
    sessionStorage.setItem("trunfo", JSON.stringify(data));
    tone();
    location.assign("/game");
  } catch {
    warn("Não foi possível conectar. Tente novamente.");
  } finally {
    buttons.forEach((b) => (b.disabled = false));
    button.replaceChildren(...content);
  }
};
