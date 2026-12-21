import { scenery } from "./scenery.js";
import { paw, portrait } from "./portrait.js";
import { impact, duration, swing } from "./strikes.js";

const reduced = matchMedia("(prefers-reduced-motion: reduce)");
export function createArena(canvas, poster = false) {
  const ctx = canvas.getContext("2d");
  const ground = document.createElement("canvas");
  const effects = poster ? null : document.getElementById("fx");
  const fx = effects?.getContext("2d");
  const hands = poster ? [] : [...document.querySelectorAll(".paw")];
  let rival = { cat: "tabby", hp: 50 },
    me = { cat: "shadow", hp: 50 };
  let start = -Infinity,
    outgoing = 0,
    incoming = 0,
    look = 0;
  let last = -Infinity,
    frame;
  function resize() {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h) return;
    canvas.width = ground.width = Math.round((270 * w) / h);
    canvas.height = ground.height = 270;
    if (effects) {
      effects.width = canvas.width;
      effects.height = canvas.height;
    }
    scenery(ground.getContext("2d"), canvas.width, 270);
  }
  function draw(now) {
    last = now;
    const ms = reduced.matches ? Infinity : now - start;
    const t = reduced.matches ? 0 : now / 1000;
    const hit = ms - impact;
    const hurt = outgoing > 0 && hit >= 0 && hit < 365;
    const attacking = ms < duration;
    const center = Math.round(canvas.width / 2);
    ctx.drawImage(ground, 0, 0);
    ctx.save();
    ctx.translate(center, poster ? 26 : 27);
    const recoil = hurt
      ? Math.round(Math.min(outgoing, 12) * (1 - hit / 365) ** 2)
      : 0;
    portrait(ctx, rival.cat, t, {
      look,
      recoil,
      hurt,
      ko: rival.hp === 0 && hit >= 0,
      attack: attacking && incoming,
    });
    ctx.restore();
    if (fx) {
      fx.clearRect(0, 0, canvas.width, 270);
      fx.save();
      fx.translate(center, 0);
      if (attacking) {
        swing(fx, me.cat, outgoing, ms, false, incoming);
        swing(fx, rival.cat, incoming, ms, true, outgoing);
      }
      fx.restore();
      hands[1].hidden = Boolean(attacking && outgoing);
    }
  }
  function tick(now) {
    if (reduced.matches || !canvas.clientWidth) {
      frame = null;
      return;
    }
    if (now - last >= (now - start < duration ? 1000 / 48 : 1000 / 12))
      draw(now);
    frame = requestAnimationFrame(tick);
  }
  function refresh() {
    draw(performance.now());
    if (!frame && !reduced.matches) frame = requestAnimationFrame(tick);
  }
  new ResizeObserver(() => {
    resize();
    refresh();
  }).observe(canvas);
  reduced.addEventListener("change", refresh);
  document.getElementById("hand")?.addEventListener("pointerover", (e) => {
    const card = e.target.closest("button");
    look = card
      ? Math.sign([...card.parentElement.children].indexOf(card) - 1.5)
      : 0;
  });
  document
    .getElementById("hand")
    ?.addEventListener("pointerleave", () => (look = 0));
  return (players, damage, reset) => {
    [me, rival] = players;
    if (damage || reset) {
      outgoing = damage?.[rival.id] || 0;
      incoming = damage?.[me.id] || 0;
      start = damage ? performance.now() : -Infinity;
    }
    for (const hand of hands) {
      if (hand.dataset.cat === me.cat) continue;
      hand.dataset.cat = me.cat;
      const c = hand.getContext("2d");
      c.save();
      c.translate(14, 15);
      c.rotate(Math.PI);
      paw(c, me.cat);
      c.restore();
    }
    refresh();
  };
}
