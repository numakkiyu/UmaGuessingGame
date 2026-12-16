import fragment from "./match-curtain.frag?raw";
const clamp = (value: number) => Math.max(0, Math.min(1, value));
export const smooth = (value: number) => {
  const x = clamp(value);
  return x * x * x * (x * (x * 6 - 15) + 10);
};

// Integrate motion rather than multiplying the elapsed time by a changing speed.
export class MarqueeClock {
  phase = 0;
  warmth = 0;
  impulse = 0;
  time = 0;
  private last: number | undefined;
  private target = 0;
  private sinceMatch = Infinity;

  advance(now: number, confirming: number, still: boolean) {
    const dt = still || this.last === undefined ? 0 : Math.max(0, Math.min(0.064, (now - this.last) / 1000));
    this.last = now;
    if (confirming > this.target) this.sinceMatch = 0;
    this.target = confirming;
    if (still) this.sinceMatch = Infinity;
    this.sinceMatch += dt;

    // Let the colour lead. Accelerate gently, crest after 320 ms and coast back.
    const age = this.sinceMatch;
    this.impulse = smooth(age / 0.32) * (1 - smooth((age - 0.32) / 1.2));
    this.warmth = still ? confirming : confirming + (this.warmth - confirming) * Math.exp(-dt * 5);
    const cruise = 0.051 + 0.004 * Math.sin(this.time * 1.22) + 0.002 * Math.sin(this.time * 0.76);
    const speed = cruise + 0.019 * this.warmth + 0.037 * this.impulse;
    this.phase = (this.phase + dt * speed) % 1;
    this.time += dt;
  }
}

const vertex = `attribute vec2 position;void main(){gl_Position=vec4(position,0.,1.);}`;

export class EdgeField {
  canvas: HTMLCanvasElement;
  gl: WebGLRenderingContext | null = null;
  ctx: CanvasRenderingContext2D | null = null;
  uniforms: Record<string, WebGLUniformLocation | null> = {};
  alpha: number;
  forming: number;
  frame: number;
  confirming = 0;
  private clock = new MarqueeClock();
  w = 0;
  h = 0;
  failure = 0;
  private boundSignal: AbortSignal | undefined;
  private disposeGL: (() => void) | undefined;
  constructor(canvas: HTMLCanvasElement, fallback = false) {
    this.canvas = canvas;
    this.alpha = 0;
    this.forming = -1;
    this.frame = 0;
    try {
      if (fallback) throw Error("Requested 2D preview");
      const gl = canvas.getContext("webgl", {
        alpha: true,
        antialias: false,
        premultipliedAlpha: false,
        preserveDrawingBuffer: false,
      });
      if (!gl) throw Error("WebGL unavailable");
      const shader = (type: number, source: string) => {
        const s = gl.createShader(type);
        if (!s) throw Error("Shader allocation failed");
        gl.shaderSource(s, source);
        gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS))
          throw Error(gl.getShaderInfoLog(s) ?? "Shader compilation failed");
        return s;
      };
      const program = gl.createProgram();
      if (!program) throw Error("Program allocation failed");
      gl.attachShader(program, shader(gl.VERTEX_SHADER, vertex));
      gl.attachShader(program, shader(gl.FRAGMENT_SHADER, fragment));
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS))
        throw Error(gl.getProgramInfoLog(program) ?? "Program linking failed");
      gl.useProgram(program);
      const buffer = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      const pos = gl.getAttribLocation(program, "position");
      gl.enableVertexAttribArray(pos);
      gl.vertexAttribPointer(pos, 2, gl.FLOAT, false, 0, 0);
      this.gl = gl;
      this.uniforms = Object.fromEntries(
        [
          "size",
          "resolution",
          "time",
          "amount",
          "forming",
          "orbit",
          "response",
          "impulse",
          "failure",
        ].map((name) => [name, gl.getUniformLocation(program, name)]),
      );
      canvas.dataset.renderer = "webgl";
      this.disposeGL = () => {
        gl.deleteBuffer(buffer);
        for (const shader of gl.getAttachedShaders(program) ?? []) gl.deleteShader(shader);
        gl.deleteProgram(program);
      };
    } catch {
      // A canvas with an allocated GL context cannot subsequently become a 2D canvas.
      this.ctx = canvas.getContext("2d");
      if (!this.ctx) {
        const replacement = canvas.cloneNode() as HTMLCanvasElement;
        canvas.replaceWith(replacement);
        this.canvas = replacement;
        this.ctx = replacement.getContext("2d");
      }
      this.canvas.dataset.renderer = this.ctx ? "2d" : "static";
    }
    if (this.gl) this.canvas.addEventListener("webglcontextlost", this.onContextLost);
  }
  private onContextLost = (event: Event) => {
    event.preventDefault();
    this.gl = null;
    this.canvas.dataset.renderer = "static";
  };
  resize(w: number, h: number, still = false) {
    this.w = w;
    this.h = h;
    // Only the diffuse light is sampled here. DOM panels and text stay at native resolution.
    const ratio = Math.min(this.gl ? 1 : 0.55, Math.sqrt((this.gl ? 390000 : 215000) / Math.max(1, w * h)));
    this.canvas.width = Math.max(1, Math.round(w * ratio));
    this.canvas.height = Math.max(1, Math.round(h * ratio));
    if (this.alpha > 0 || this.forming >= 0) this.render(performance.now(), still);
  }
  render(now: number, still = false) {
    if (!this.w || !this.h) return;
    this.clock.advance(now, this.confirming, still);
    const t = this.clock.time;
    if (this.gl) {
      const gl = this.gl;
      gl.viewport(0, 0, this.canvas.width, this.canvas.height);
      gl.uniform2f(this.uniforms.size!, this.w, this.h);
      gl.uniform2f(this.uniforms.resolution!, this.canvas.width, this.canvas.height);
      gl.uniform1f(this.uniforms.forming!, this.forming);
      gl.uniform1f(this.uniforms.orbit!, this.clock.phase);
      gl.uniform1f(this.uniforms.response!, this.clock.warmth);
      gl.uniform1f(this.uniforms.impulse!, this.clock.impulse);
      gl.uniform1f(this.uniforms.failure!, this.failure);
      gl.uniform1f(this.uniforms.time!, t);
      gl.uniform1f(this.uniforms.amount!, this.alpha);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    } else if (this.ctx) {
      const c = this.ctx,
        w = this.w,
        h = this.h;
      c.setTransform(this.canvas.width / w, 0, 0, this.canvas.height / h, 0, 0);
      c.clearRect(0, 0, w, h);
      if (this.alpha === 0 && this.forming < 0) return;
      const perimeter = 2 * (w + h);
      const fill = this.forming >= 0 ? clamp(this.forming / 0.93) : 1;
      const travel = fill * fill * (3 - 2 * fill);
      // Overlap soft radial samples on the perimeter so corners stay luminous without seams.
      const step = Math.max(10, Math.min(22, Math.min(w, h) * 0.022));
      const stops = [
        [34, 215, 255],
        [48, 92, 255],
        [155, 67, 255],
        [255, 61, 167],
        [255, 151, 72],
        [255, 92, 163],
        [111, 126, 255],
        [34, 215, 255],
      ];
      for (let i = 0; i < perimeter; i += step) {
        const s = (i - w / 2) / perimeter;
        const age = travel * 0.25 - Math.abs(s - Math.round(s * 2) * 0.5);
        if (age < 0) continue;
        const wake = this.forming < 0 ? 1 : smooth((age + 0.048 * smooth((this.forming - 0.76) / 0.24)) / 0.043);
        const u = s - this.clock.phase + 0.024 * Math.sin(s * 6 * Math.PI - t);
        const energy = (0.5 + 0.5 * Math.cos(4 * Math.PI * u)) ** 3;
        const radius = (8 + Math.min(w, h) * 0.038) * (0.85 + energy * 0.74 + this.clock.impulse * 0.36);
        const hue = ((((-u * 2) % 1) + 1) % 1) * 7;
        const k = Math.floor(hue);
        const rgb = stops[k]!.map((v, j) => {
          const color = v + (stops[k + 1]![j]! - v) * (hue - k);
          const warm = color + ([245, 92, 177][j]! - color) * this.clock.warmth * 0.46;
          return Math.round(255 + (warm + ([255, 48, 55][j]! - warm) * this.failure - 255) * wake);
        });
        const x = i < w ? i : i < w + h ? w : i < 2 * w + h ? 2 * w + h - i : 0;
        const y = i < w ? 0 : i < w + h ? i - w : i < 2 * w + h ? h : perimeter - i;
        const g = c.createRadialGradient(x, y, 0, x, y, radius * 1.9);
        const a = Math.min(1, (step * 1.86) / radius) * (this.forming >= 0 ? 0.94 : this.alpha);
        g.addColorStop(0, "rgba(" + rgb + "," + a + ")");
        g.addColorStop(0.38, "rgba(" + rgb + "," + a * 0.32 + ")");
        g.addColorStop(1, "rgba(" + rgb + ",0)");
        c.fillStyle = g;
        c.fillRect(x - radius * 2, y - radius * 2, radius * 4, radius * 4);
      }
    }
  }
  destroy() {
    this.canvas.removeEventListener("webglcontextlost", this.onContextLost);
    this.pause();
    this.disposeGL?.();
    this.gl = null;
    this.ctx = null;
  }
  pause() {
    cancelAnimationFrame(this.frame);
    this.canvas.dataset.motion = "stopped";
  }
  start(signal: AbortSignal, still: () => boolean = () => false) {
    cancelAnimationFrame(this.frame);
    const step = (now: number) => {
      if (signal.aborted) return;
      const stationary = still();
      this.canvas.dataset.motion = stationary ? "still" : "flowing";
      this.render(now, stationary);
      if (!stationary) this.frame = requestAnimationFrame(step);
    };
    if (this.boundSignal !== signal) {
      this.boundSignal = signal;
      signal.addEventListener(
        "abort",
        () => {
          cancelAnimationFrame(this.frame);
          this.alpha = 0;
          this.forming = -1;
          this.canvas.dataset.motion = "stopped";
          this.render(performance.now());
        },
        { once: true },
      );
    }
    this.frame = requestAnimationFrame(step);
  }
}
