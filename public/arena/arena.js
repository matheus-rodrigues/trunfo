import { cat } from "./cats.js";
import { landscape } from "./scenery.js";

const reduced = matchMedia("(prefers-reduced-motion: reduce)");
export function createArena(canvas, poster = false) {
  const ctx = canvas.getContext("2d");
  let scene,
    ground,
    center,
    spacing,
    lastFrame = -1000,
    started = -5000;
  let roster = [
    { cat: "shadow", hp: 50 },
    { cat: "tabby", hp: 50 },
  ];
  let hits = [0, 0];

  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    const compact = w <= 800;
    // Garante espaço para as duas silhuetas em retrato e em telas largas.
    const height = poster
      ? Math.max(compact ? 88 : 167, Math.ceil((h / w) * (compact ? 105 : 205)))
      : 84;
    canvas.width = Math.round((w / h) * height);
    canvas.height = height;
    center = Math.round(canvas.width * (poster && !compact ? 0.305 : 0.5));
    ground = poster ? Math.round(height * (compact ? 0.92 : 0.79)) : 74;
    spacing = Math.round(Math.min(center * 0.52, poster ? 48 : 83));
    scene = landscape(canvas.width, height, center, ground);
    paint(performance.now());
  }

  function paint(now) {
    if (!scene || !canvas.clientWidth) return;
    lastFrame = now;
    const ms = now - started;
    const t = reduced.matches ? 0 : now / 1000;
    ctx.drawImage(scene, 0, 0);
    const pos = [center - spacing, center + spacing];
    // Pétalas em profundidades diferentes.
    for (let i = 0; i < canvas.width / 8; i++) {
      const x = Math.floor(
        (i * 73 + t * (5 + (i % 7)) + 3 * Math.sin(t * 2 + i)) % canvas.width,
      );
      const y = Math.floor((i * 31 + t * (6 + (i % 8))) % ground);
      ctx.fillStyle = i % 3 ? "#ffb1b1" : "#fff0c7";
      ctx.fillRect(x, y, 1 + Number(Math.sin(i + t) > 0), 1);
    }
    for (let i = 0; i < 2; i++) {
      const facing = i ? -1 : 1;
      const attacking = hits[1 - i] > 0;
      const hurt = hits[i] > 0;
      const p = roster[i];
      const action = !reduced.matches && ms >= 0;
      let x = pos[i],
        y = ground,
        pose = "idle",
        power = 0;
      if (action && attacking && ms < 360) {
        const f = Math.sin((ms / 360) * Math.PI);
        x += f * f * facing * Math.min(spacing * 0.35, 18);
        y -= 5 * f;
        pose = "attack";
      }
      if (action && hurt && ms >= 325 && ms < 690) {
        power = (ms - 325) / 365;
        pose = "hit";
        x -=
          facing * (6 * Math.sin(power * Math.PI) + Math.sin(ms * 0.09) * 1.6);
        y -= Math.sin(power * Math.PI) * 5;
      }
      if (!action || ms >= 690) {
        if (!p.hp) pose = "ko";
        else if (!roster[1 - i].hp) pose = "win";
      }
      cat(ctx, p.cat, x, y, facing, t, pose, power);
    }
    if (!reduced.matches && ms < 700) {
      hits.forEach((n, i) => {
        if (!n) return;
        const dir = i ? 1 : -1;
        if (ms > 130 && ms < 345) {
          const travel = (ms - 130) / 215;
          const x = Math.round(
            pos[1 - i] +
              dir *
                (Math.min(34, spacing * 0.7) * (1 - travel) +
                  2 * spacing * travel),
          );
          const y = ground - 17 - Math.round(Math.sin(Math.PI * travel) * 6);
          for (let k = 6; k >= 0; k--) {
            ctx.fillStyle = k > 3 ? "#ff6041" : k > 1 ? "#ffcc52" : "#fffbd6";
            ctx.fillRect(
              x - dir * 3 * k,
              y - 3 + Math.floor(k / 2),
              5,
              7 - Math.floor(k / 2) * 2,
            );
          }
        }
        if (ms >= 325 && ms < 545) {
          const f = (ms - 325) / 220;
          for (let r = 0; r < 8; r++) {
            const a = (r * Math.PI) / 4 + 0.35;
            for (let d = 4 + f * 15; d < 19 + f * 5; d++) {
              ctx.fillStyle = d > 15 ? "#ff8c44" : "#fffcd3";
              ctx.fillRect(
                Math.round(pos[i] + Math.cos(a) * d),
                ground - 18 + Math.round(Math.sin(a) * d),
                2,
                2,
              );
            }
          }
        }
      });
    }
  }
  function tick(now) {
    if (!reduced.matches && now - lastFrame > (now - started < 800 ? 28 : 85))
      paint(now);
    requestAnimationFrame(tick);
  }
  new ResizeObserver(resize).observe(canvas);
  reduced.addEventListener("change", () => paint(performance.now()));
  resize();
  requestAnimationFrame(tick);
  return (players, damage, reset) => {
    roster = players;
    if (damage) {
      hits = players.map((p) => damage[p.id]);
      started = performance.now();
    } else if (reset) {
      started = -5000;
      hits = [0, 0];
    }
    paint(performance.now());
  };
}
