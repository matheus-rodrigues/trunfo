export const $ = (id) => document.getElementById(id);
export function el(tag, cls, content) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (content != null) node.textContent = content;
  return node;
}

const paths = {
  plus: "M12 5v14M5 12h14",
  key: "M14 14a6 6 0 1 0-4-4L3 17v4h4v-3h3v-2zM17 7h.01",
  shuffle:
    "M3 6h3c5 0 7 12 12 12h3m-3-3 3 3-3 3M3 18h3c2 0 3-1 4-3m4-6c1-2 2-3 4-3h3m-3-3 3 3-3 3",
  robot: "M12 8V4H9M4 9h16v11H4zM1.5 14h2M20 14h2.5M9 13v3m6-3v3",
  help: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM9 9a3 3 0 1 1 4.5 2.6c-1.1.7-1.5 1.1-1.5 2.4m0 3h.01",
  sound: "M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8m3-11q7 7 0 14",
  silent: "M3 9h4l5-5v16l-5-5H3zM16 9l6 6m0-6-6 6",
  exit: "M10 4H4v16h6M9 12h12m-5-5 5 5-5 5",
  chat: "M4 4h16q2 0 2 2v10q0 2-2 2H9l-6 4v-4q-1 0-1-2V6q0-2 2-2Z",
  copy: "M9 9h12v12H9zM5 15H3V3h12v2",
  lock: "M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3m-4 5v2",
  close: "m5 5 14 14M5 19 19 5",
  user: "M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM4 21a8 7 0 0 1 16 0",
  send: "m3 3 18 9-18 9 3-9zM6 12h15",
  swap: "M4 10a8 8 0 0 1 14-3l2 2V4m0 5h-5M20 14a8 8 0 0 1-14 3l-2-2v5m0-5h5",
  arrow: "M3 12h18m-7-7 7 7-7 7",
  trophy:
    "M6 3h12v6a6 6 0 0 1-12 0V3Zm0 2H2q0 7 5 7m11-7h4q0 7-5 7m-5 3v5m-5 1h10",
};
export function icon(name) {
  const span = el("span", "icon");
  span.setAttribute("aria-hidden", "true");
  span.innerHTML = `<svg viewBox="0 0 24 24"><path d="${paths[name]}"/></svg>`;
  return span;
}
document
  .querySelectorAll("[data-icon]")
  .forEach((e) => e.prepend(icon(e.dataset.icon)));

export function dialog(title) {
  const d = el("dialog", "paper");
  d.setAttribute("aria-label", title);
  const close = el("button", "close");
  close.setAttribute("aria-label", "Fechar");
  close.append(icon("close"));
  close.onclick = () => d.close();
  d.append(close, el("h2", "", title));
  document.body.append(d);
  d.onclose = () => d.remove();
  return d;
}
$("help").onclick = () => {
  const d = dialog("Como jogar");
  for (const [heading, body] of [
    [
      "Derrube o gato rival",
      "Cada gato começa com 50 de vida, 4 cartas e 3 missões secretas. Complete missões na mesa compartilhada para atacar. Uma missão de 6 causa 6 de dano.",
    ],
    [
      "Escolha uma carta e uma posição",
      "Comece pelos espaços vazios. Com a mesa cheia, substitua uma carta. As duas últimas posições usadas ficam bloqueadas.",
    ],
    [
      "Monte combinações",
      "Os números dourados mostram o dano que você pode causar. Cada missão cumprida dá lugar a outra do mesmo nível. Uma vez por partida, troque uma missão sem gastar a vez.",
    ],
    [
      "Conheça o baralho",
      "J vale 11, Q vale 12 e K vale 13. O Ás é alto, conta como ímpar e pode abrir ou fechar sequências. Só a ordem indicada na missão importa.",
    ],
    [
      "Força do golpe",
      "A cada jogada, some o dano das suas missões. De 1 a 4, você dá uma patada. De 5 a 9, uma garrafada. A partir de 10, uma marretada.",
    ],
    [
      "Golpes simultâneos",
      "Uma carta pode completar missões dos dois lados. Os golpes se somam e atingem os dois gatos ao mesmo tempo. Quem ficar sem vida perde. Se os dois chegarem a zero, é empate.",
    ],
  ])
    d.append(el("h3", "", heading), el("p", "", body));
  const ok = el("button", "btn gold", "Entendi");
  ok.onclick = () => d.close();
  d.append(ok);
  d.showModal();
};
let ctx;
let sound = localStorage.getItem("trunfo-sound") !== "off";
function drawSound() {
  $("sound").replaceChildren(icon(sound ? "sound" : "silent"));
  $("sound").title = sound ? "Desativar som" : "Ativar som";
  $("sound").setAttribute("aria-label", $("sound").title);
}
export function tone(freq = 440, end = freq) {
  if (!sound || !window.AudioContext) return;
  ctx ??= new AudioContext();
  const osc = ctx.createOscillator(),
    gain = ctx.createGain();
  osc.type = "triangle";
  osc.frequency.value = freq;
  osc.frequency.exponentialRampToValueAtTime(end, ctx.currentTime + 0.15);
  gain.gain.value = 0.075;
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.18);
  osc.connect(gain).connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + 0.2);
}
$("sound").onclick = () => {
  sound = !sound;
  localStorage.setItem("trunfo-sound", sound ? "on" : "off");
  drawSound();
  tone();
};
drawSound();
