type Mote = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  birth: number;
  life: number;
  color: string;
  kind: "star" | "dot" | "ripple";
};

const tints = ["#fff3a9", "#8dffff", "#ffcdf6", "#ffffff"];
const actionable = "button:not(:disabled),a[href],summary,[role=button],[role=tab],[role=option],.stage-cast";
const editable = "input,textarea,[contenteditable=true]";
const maxMotes = 72;
const tau = Math.PI * 2;

/** Screen-space effects. The SVG cursor is painted by the OS, independent of the frame loop. */
export function attachPointerEffects(signal: AbortSignal) {
  const canvas = document.createElement("canvas");
  canvas.className = "game-sparks";
  canvas.setAttribute("aria-hidden", "true");
  let ctx: CanvasRenderingContext2D | null = null;
  let idle = 0;
  const motes: Mote[] = [];
  let last: { x: number; y: number; time: number } | null = null;
  let frame = 0;
  const size = (ctx: CanvasRenderingContext2D) => {
    const ratio = Math.min(devicePixelRatio || 1, 2, Math.sqrt(2600000 / (innerWidth * innerHeight)));
    canvas.width = Math.round(innerWidth * ratio);
    canvas.height = Math.round(innerHeight * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  };
  function reset() {
    window.clearTimeout(idle);
    cancelAnimationFrame(frame);
    frame = 0;
    motes.length = 0;
    last = null;
    canvas.remove();
    canvas.width = canvas.height = 0;
  }
  function paint(now: number) {
    frame = 0;
    if (!ctx) return;
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    for (let i = motes.length - 1; i >= 0; --i) {
      const m = motes[i]!;
      const t = Math.max(0, (now - m.birth) / m.life);
      if (t >= 1) {
        motes.splice(i, 1);
        continue;
      }
      const ease = 1 - (1 - t) ** 3;
      const r = m.size * (1 - t ** 1.7);
      ctx.save();
      ctx.translate(m.x + m.vx * ease, m.y + m.vy * ease + 16 * t * t);
      ctx.globalAlpha = 1 - t * t;
      if (m.kind === "ripple") {
        ctx.translate(0, -16 * t * t);
        ctx.beginPath();
        ctx.arc(0, 0, 4 + m.size * ease, 0, tau);
        ctx.strokeStyle = m.color;
        ctx.lineWidth = 2.4 * (1 - t);
        ctx.stroke();
      } else {
        ctx.fillStyle = m.color;
        ctx.beginPath();
        if (m.kind === "star") {
          ctx.rotate(t * 1.75);
          ctx.shadowBlur = 5;
          ctx.shadowColor = "#56adff";
          ctx.moveTo(0, -r);
          for (let j = 0; j < 4; j++) {
            ctx.quadraticCurveTo(0.13 * r, -0.13 * r, r, 0);
            ctx.rotate(Math.PI / 2);
          }
        } else ctx.arc(0, 0, r, 0, tau);
        ctx.fill();
      }
      ctx.restore();
    }
    if (motes.length) frame = requestAnimationFrame(paint);
    else {
      canvas.hidden = true;
      idle = window.setTimeout(reset, 4000);
    }
  }
  function schedule() {
    if (!canvas.isConnected) {
      ctx ??= canvas.getContext("2d");
      if (!ctx) {
        motes.length = 0;
        return;
      }
      size(ctx);
      document.body.append(canvas);
    }
    if (canvas.hidden) window.clearTimeout(idle);
    canvas.hidden = false;
    if (motes.length > maxMotes) motes.splice(0, motes.length - maxMotes);
    if (!frame) frame = requestAnimationFrame(paint);
  }
  const options = { signal, passive: true, capture: true };
  document.addEventListener(
    "pointermove",
    (e) => {
      if (e.pointerType !== "mouse" || e.buttons || !e.isPrimary || document.hidden) return;
      const el = e.target;
      if (!(el instanceof Element) || el.closest(editable)) {
        last = null;
        return;
      }
      const x = e.clientX,
        y = e.clientY,
        time = performance.now();
      const from = last;
      if (!from || time - from.time > 100) {
        last = { x, y, time };
        return;
      }
      const distance = Math.hypot(x - from.x, y - from.y);
      if (distance < 10 || time - from.time < 10) return;
      last = { x, y, time };
      const count = Math.min(4, Math.floor(distance / 10));
      const hot = !!el.closest(actionable);
      for (let j = 1; j <= count; j++) {
        const k = j / count;
        const star = Math.random() < 0.28;
        motes.push({
          x: from.x + (x - from.x) * k,
          y: from.y + (y - from.y) * k,
          vx: Math.random() * 9 - 4,
          vy: -9 * Math.random(),
          size: star ? 4 + Math.random() * 3 : 1 + Math.random() * 1.4,
          kind: star ? "star" : "dot",
          birth: time,
          life: 210 + Math.random() * 180,
          color: hot ? "#ffe788" : "#affbff",
        });
      }
      schedule();
    },
    options,
  );
  document.addEventListener(
    "pointerdown",
    (e) => {
      if (
        !e.isPrimary ||
        e.button !== 0 ||
        !(e.target instanceof Element) ||
        e.target.closest(editable + ",:disabled,[aria-disabled=true]")
      )
        return;
      last = null;
      const active = !!e.target.closest(actionable);
      if (!active && e.pointerType !== "mouse") return;
      const x = e.clientX,
        y = e.clientY,
        birth = performance.now();
      const count = active ? 13 : 6;
      const phase = Math.random() * tau;
      for (let i = 0; i < count; i++) {
        const angle = phase + (i * tau) / count;
        const distance = (active ? 29 : 15) + Math.random() * 26;
        motes.push({
          x,
          y,
          vx: distance * Math.cos(angle),
          vy: distance * Math.sin(angle) - 8,
          size: i % 2 ? 2 : 4 + Math.random() * 5,
          birth,
          life: 325 + Math.random() * 230,
          color: tints[i % tints.length]!,
          kind: i % 2 ? "dot" : "star",
        });
      }
      motes.push({
        x,
        y,
        vx: 0,
        vy: 0,
        size: active ? 42 : 24,
        birth,
        life: 370,
        color: "#fff9d9",
        kind: "ripple",
      });
      schedule();
    },
    options,
  );
  window.addEventListener("resize", reset, { signal });
  window.addEventListener("blur", reset, { signal });
  document.addEventListener("visibilitychange", reset, { signal });
  signal.addEventListener("abort", reset, { once: true });
}
