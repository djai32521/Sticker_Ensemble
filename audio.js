/* 악기 12종 합성과 합주. AudioContext와 OfflineAudioContext에서 똑같이 동작한다. */
(function (g) {
  const { TUNES, P } = RULES;
  const SCALE = { major: [0, 2, 4, 5, 7, 9, 11], minor: [0, 2, 3, 5, 7, 8, 10], dorian: [0, 2, 3, 5, 7, 9, 10], mix: [0, 2, 4, 5, 7, 9, 10] };
  const hz = (m) => 440 * 2 ** ((m - 69) / 12);
  const deg = (t, d) => t.key + SCALE[t.mode][((d % 7) + 7) % 7] + 12 * Math.floor(d / 7);
  // 악기별 음량 보정: 화면의 소리 크기 1·2·3과 실제 크기가 맞도록 측정해 정한 값
  const GAIN = { drum: 1.25, conga: 1.05, shaker: 1.7, bass: 0.68, tuba: 0.85, piano: 1.05, uke: 1.1, accordion: 1.4, trumpet: 1.2, flute: 0.38, violin: 1, xylo: 0.75 };

  class Band {
    constructor(ctx, out = ctx.destination) {
      this.ctx = ctx; this.ks = {}; this.ch = {};
      this.master = ctx.createGain(); this.master.gain.value = 0.9;
      const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 5; comp.attack.value = 0.004; comp.release.value = 0.16; comp.knee.value = 10;
      const lim = ctx.createWaveShaper(), n = 2049, c = new Float32Array(n);
      for (let i = 0; i < n; i++) { const x = (i / (n - 1)) * 2 - 1, a = Math.abs(x); c[i] = Math.sign(x) * (a < 0.6 ? a : 0.6 + 0.36 * Math.tanh((a - 0.6) / 0.36)); }
      lim.curve = c;
      const trim = ctx.createGain(); trim.gain.value = 0.72; // 압축기의 자동 보정분을 되돌린다
      this.master.connect(comp).connect(trim).connect(lim).connect(out);
      const len = ctx.sampleRate, b = ctx.createBuffer(1, len, ctx.sampleRate), d = b.getChannelData(0); let s = 1234567;
      for (let i = 0; i < len; i++) { s = (s * 16807) % 2147483647; d[i] = s / 1073741823.5 - 1; }
      this.noiseBuf = b;
      // 야외 공연장 느낌의 짧은 잔향
      const ir = ctx.createBuffer(2, Math.floor(ctx.sampleRate * 0.9), ctx.sampleRate);
      for (let k = 0; k < 2; k++) { const x = ir.getChannelData(k); for (let i = 0; i < x.length; i++) x[i] = d[(i * (k + 1) + k * 977) % len] * (1 - i / x.length) ** 3.2 * 0.35; }
      const rev = ctx.createConvolver(); rev.buffer = ir; this.send = ctx.createGain(); this.send.gain.value = 0.16; this.send.connect(rev).connect(this.master);
    }
    channel(id, pan = 0) {
      if (this.ch[id]) { this.ch[id].pan.pan.value = pan; return this.ch[id]; }
      const gain = this.ctx.createGain(), p = this.ctx.createStereoPanner(); p.pan.value = pan; gain.gain.value = 1; gain.connect(p); p.connect(this.master); p.connect(this.send);
      return this.ch[id] = { gain, pan: p };
    }
    env(t, a, peak, dur, r, out) { const e = this.ctx.createGain(), x = e.gain; x.setValueAtTime(0, t); x.linearRampToValueAtTime(peak, t + a); x.setValueAtTime(peak, Math.max(t + a, t + dur)); x.exponentialRampToValueAtTime(0.0008, Math.max(t + a, t + dur) + r); e.connect(out); return e; }
    decay(t, peak, r, out) { const e = this.ctx.createGain(); e.gain.setValueAtTime(peak, t); e.gain.exponentialRampToValueAtTime(0.0008, t + r); e.connect(out); return e; }
    osc(type, f, t, end, to, det = 0) { const o = this.ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); o.detune.value = det; o.connect(to); o.start(t); o.stop(end); return o; }
    filt(type, f, q, to) { const b = this.ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.connect(to); return b; }
    noise(t, end, to) { const s = this.ctx.createBufferSource(); s.buffer = this.noiseBuf; s.loop = true; s.connect(to); s.start(t, (t * 7.31) % 0.9); s.stop(end); }
    vib(o, t, end, rate, cents, delay = 0.12) { const l = this.ctx.createOscillator(), d = this.ctx.createGain(); l.frequency.value = rate; d.gain.setValueAtTime(0, t); d.gain.linearRampToValueAtTime(cents, t + delay + 0.1); l.connect(d); d.connect(o.detune); l.start(t); l.stop(end); }
    // 카플러스-스트롱 뜯는 현
    pluck(m, bright, len) {
      const k = [m, bright, len].join(); if (this.ks[k]) return this.ks[k];
      const sr = this.ctx.sampleRate, n = Math.floor(sr * len), b = this.ctx.createBuffer(1, n, sr), x = b.getChannelData(0), per = sr / hz(m) - 0.5, N = Math.floor(per), fr = per - N, line = new Float32Array(N + 1);
      let s = m * 7919 + 17, lp = 0, max = 0;
      for (let i = 0; i <= N; i++) { s = (s * 16807) % 2147483647; lp += bright * ((s / 1073741823.5 - 1) - lp); line[i] = lp; }
      let mean = 0; for (const v of line) mean += v / line.length; for (let i = 0; i <= N; i++) line[i] -= mean;
      const L = N + 1; let p = 0, prev = 0; const damp = 0.5 ** (1 / (hz(m) * len * 0.22));
      for (let i = 0; i < n; i++) { const a = line[p], c = line[(p + 1) % L], y = (a * (1 - fr) + c * fr); const o = (y + prev) * 0.5 * damp; prev = y; x[i] = a; line[p] = o; p = (p + 1) % L; max = Math.max(max, Math.abs(a)); }
      const f = Math.floor(sr * 0.03); for (let i = 0; i < n; i++) x[i] = x[i] / max * (i > n - f ? (n - i) / f : 1);
      return this.ks[k] = b;
    }
    play(id, e, t, out) {
      const { ctx } = this, v = (e.v ?? 1) * GAIN[id], m = e.m, f = m ? hz(m) : 0, d = e.d || 0.2, G = (x) => { const n = ctx.createGain(); n.gain.value = x; n.connect(out); return n; };
      if (id === "drum") {
        if (e.k === "K") { const o = this.osc("sine", 150, t, t + 0.34, this.decay(t, v, 0.32, out)); o.frequency.exponentialRampToValueAtTime(48, t + 0.09); this.noise(t, t + 0.02, this.filt("lowpass", 1800, 0.5, this.decay(t, v * 0.4, 0.018, out))); }
        if (e.k === "S") { this.noise(t, t + 0.2, this.filt("bandpass", 2600, 0.6, this.decay(t, v * 0.9, 0.17, out))); const o = this.osc("triangle", 230, t, t + 0.12, this.decay(t, v * 0.5, 0.11, out)); o.frequency.exponentialRampToValueAtTime(150, t + 0.08); }
        if (e.k === "H") this.noise(t, t + 0.06, this.filt("highpass", 7800, 0.7, this.decay(t, v * 0.26, 0.045, out)));
      } else if (id === "conga") {
        const fr = { l: 172, h: 262, s: 330 }[e.k], o = this.osc("sine", fr * 1.35, t, t + 0.36, this.decay(t, v, e.k === "s" ? 0.09 : 0.32, out)); o.frequency.exponentialRampToValueAtTime(fr, t + 0.03);
        this.osc("sine", fr * 2.14, t, t + 0.1, this.decay(t, v * 0.25, 0.08, out)); this.noise(t, t + 0.05, this.filt("bandpass", e.k === "s" ? 2400 : 1100, 0.8, this.decay(t, v * (e.k === "s" ? 1 : 0.4), 0.035, out)));
      } else if (id === "shaker") {
        const en = this.env(t, 0.022, v * 0.5, 0.025, 0.05, out); this.noise(t, t + 0.12, this.filt("bandpass", 6200, 1.1, en));
      } else if (id === "bass") {
        const s = ctx.createBufferSource(); s.buffer = this.pluck(m, 0.22, 1.4); const en = this.env(t, 0.004, v, d, 0.12, out); s.connect(this.filt("lowpass", 900, 0.6, en)); s.start(t); s.stop(t + Math.min(1.4, d + 0.2));
        this.osc("sine", f, t, t + d + 0.15, this.env(t, 0.008, v * 0.45, d * 0.6, 0.14, out));
      } else if (id === "tuba") {
        const en = this.env(t, 0.035, v * 0.5, d * 0.82, 0.09, out), lp = this.filt("lowpass", 260, 1, en); lp.frequency.setValueAtTime(220, t); lp.frequency.linearRampToValueAtTime(620, t + 0.05); lp.frequency.linearRampToValueAtTime(380, t + 0.2);
        const o = this.osc("sawtooth", f, t, t + d + 0.12, lp); o.detune.setValueAtTime(-60, t); o.detune.linearRampToValueAtTime(0, t + 0.05); this.osc("square", f, t, t + d + 0.12, lp);
      } else if (id === "piano") {
        [[1, 0.55, 1.3], [2.002, 0.26, 0.9], [3.006, 0.13, 0.55], [4.014, 0.09, 0.4], [6.03, 0.04, 0.2]].forEach(([r, a, l]) => { const dd = this.decay(t, a * v, l, out); this.osc("sine", f * r, t, t + l, dd); });
        this.noise(t, t + 0.03, this.filt("bandpass", 2200, 0.7, this.decay(t, v * 0.12, 0.02, out)));
      } else if (id === "uke") {
        const s = ctx.createBufferSource(); s.buffer = this.pluck(m, 0.62, 0.9); s.connect(this.filt("peaking", 700, 1, G(v * 0.8))); s.start(t); s.stop(t + 0.9);
      } else if (id === "accordion") {
        const en = this.env(t, 0.03, v * 0.16, d, 0.06, out), lp = this.filt("lowpass", 3200, 0.7, en); [-9, 0, 10].forEach((c) => this.osc(c ? "sawtooth" : "square", f, t, t + d + 0.08, lp, c));
      } else if (id === "trumpet") {
        const en = this.env(t, 0.018, v * 0.34, d * 0.9, 0.06, out), lp = this.filt("lowpass", 900, 1.4, en); lp.frequency.setValueAtTime(700, t); lp.frequency.linearRampToValueAtTime(Math.min(5200, f * 7), t + 0.045); lp.frequency.linearRampToValueAtTime(Math.min(3600, f * 4.4), t + 0.18);
        const o = this.osc("sawtooth", f, t, t + d + 0.1, lp); o.detune.setValueAtTime(-45, t); o.detune.linearRampToValueAtTime(0, t + 0.04); if (d > 0.3) this.vib(o, t + 0.05, t + d + 0.1, 5.4, 16, 0.2);
      } else if (id === "flute") {
        const en = this.env(t, 0.05, v * 0.5, d * 0.92, 0.09, out), o = this.osc("sine", f, t, t + d + 0.12, en); this.vib(o, t, t + d + 0.12, 5, 14); const h = ctx.createGain(); h.gain.value = 0.14; h.connect(en); this.osc("sine", f * 2, t, t + d + 0.12, h);
        this.noise(t, t + d + 0.1, this.filt("bandpass", f * 2.2, 3, this.env(t, 0.02, v * 0.12, d * 0.8, 0.08, out)));
      } else if (id === "violin") {
        const en = this.env(t, 0.075, v * 0.2, d * 0.95, 0.12, out), hi = this.filt("lowpass", 4200, 0.6, en), b1 = this.filt("peaking", 1100, 1.2, hi), b2 = this.filt("peaking", 2800, 1.4, b1); b1.gain.value = 7; b2.gain.value = 8;
        const o = this.osc("sawtooth", f, t, t + d + 0.15, b2); this.vib(o, t, t + d + 0.15, 5.8, 24, 0.06);
      } else if (id === "xylo") {
        this.osc("sine", f, t, t + 0.55, this.decay(t, v * 0.6, 0.5, out)); this.osc("sine", f * 3.93, t, t + 0.12, this.decay(t, v * 0.3, 0.1, out)); this.osc("sine", f * 9.2, t, t + 0.04, this.decay(t, v * 0.14, 0.03, out));
      }
    }
  }

  /* 한 마디 악보. rank: 같은 역할 중 몇 번째인지, bar: 0부터 */
  function bar(id, tune, b, rank = 0, total = 1) {
    const p = P[id], n = tune.meter * 2, w = tune.meter === 3, c = tune.chords[b % 4], ev = [], step = 30 / tune.bpm;
    const add = (s, o) => ev.push({ s, ...o, d: (o.d || 1) * step });
    const low = (d, lo) => { let m = deg(tune, d); while (m >= lo + 12) m -= 12; while (m < lo) m += 12; return m; };
    if (id === "drum") { const K = w ? "x....." : b % 4 === 3 ? "x..xx..." : "x..x.x..", S = w ? "..x.x." : b % 4 === 3 ? "..x...xx" : "..x...x."; for (let i = 0; i < n; i++) { if (K[i] === "x") add(i, { k: "K" }); if (S[i] === "x") add(i, { k: "S", v: w ? 0.5 : 0.85 }); add(i, { k: "H", v: i % 2 ? 0.6 : 1 }); } }
    if (id === "conga") [...(w ? "l.hsh." : "l.sh.lhs")].forEach((k, i) => k !== "." && add(i, { k, v: k === "s" ? 0.6 : 1 }));
    if (id === "shaker") for (let i = 0; i < n * 2; i++) add(i / 2, { v: i % 4 === 0 ? 1 : i % 2 ? 0.45 : 0.75 });
    if (id === "bass") (w ? [[0, 0, 4], [4, 4, 2]] : [[0, 0, 3], [3, 0, 1], [4, 4, 2], [6, 2, 2]]).forEach(([s, d, l]) => add(s, { m: low(c + d, 33), d: l * 0.9 }));
    if (id === "tuba") (w ? [[0, 0, 2]] : [[0, 0, 2], [4, 4, 2], [7, 0, 1]]).forEach(([s, d, l]) => add(s, { m: low(c + d, 31), d: l * 0.85 }));
    if (p.role === "chord") {
      const v = [0, 2, 4].map((d) => low(c + d, id === "accordion" ? 55 : id === "uke" ? 62 : 57)).sort((a, z) => a - z);
      const pat = { piano: w ? "x.x.x." : "x..x.x..", uke: w ? "x.xxx." : "x.xx.xxx", accordion: w ? "..x.x." : "..x...x." }[id];
      [...pat].forEach((k, i) => k === "x" && v.forEach((m, j) => add(i + (id === "uke" ? j * 0.06 : 0), { m, d: id === "accordion" ? 1.5 : 2, v: 0.55 })));
    }
    if (p.role === "melody") {
      // 두 바퀴째에는 주선율을 다음 멜로디 연주자에게 넘기고, 나머지는 3도 아래와 분산화음으로 받친다
      const lead = Math.floor(b / 4) % total, r = (rank - lead + total) % total, up = id === "flute" || id === "xylo" ? 7 : 0;
      if (r < 2) { const s = tune.mel[b % 4]; for (let i = 0; i < n; i++) { const ch = s[i]; if (ch === "-" || ch === ".") continue; let l = 1; while (s[i + l] === "-") l++; const d = "xyz0123456789".indexOf(ch) - 3; add(i, { m: deg(tune, d + up - (r ? 2 : 0)), d: l * 0.94, v: r ? 0.55 : 1 }); } }
      else for (let i = 0; i < n; i += 2) add(i, { m: deg(tune, c + [0, 2, 4, 2][(i / 2) % 4] + up), d: 0.9, v: 0.45 });
    }
    return ev;
  }
  const ranks = (cast) => cast.map((id, i) => { const same = cast.filter((x) => P[x].role === P[id].role); return [id, i, same.indexOf(id), same.length]; });
  const pan = (i, n) => n < 2 ? 0 : (i / (n - 1) - 0.5) * 1.3;
  /* bars 마디 전체 악보를 {t, id, seat, e} 목록으로 */
  function score(cast, tuneId, bars = 8) {
    const tune = TUNES[tuneId], step = 30 / tune.bpm, len = tune.meter * 2 * step, out = [];
    for (let b = 0; b < bars; b++) for (const [id, seat, r, n] of ranks(cast)) for (const e of bar(id, tune, b, r, n)) out.push({ t: b * len + e.s * step, id, seat, e, bar: b });
    // 마침 음
    for (const [id, seat, r] of ranks(cast)) { const p = P[id], t = bars * len; if (id === "drum") out.push({ t, id, seat, e: { k: "K" } }, { t, id, seat, e: { k: "S" } }); else if (id === "conga") out.push({ t, id, seat, e: { k: "l" } }); else if (id === "shaker") out.push({ t, id, seat, e: {} }); else { const base = p.role === "bass" ? tune.key - 24 : p.role === "chord" ? tune.key : tune.key + 12; (p.role === "chord" ? [0, 2, 4] : [r * 2]).forEach((d) => out.push({ t, id, seat, e: { m: base + SCALE[tune.mode][d % 7], d: 0.7, v: p.role === "chord" ? 0.6 : 1 } })); } }
    out.sort((a, z) => a.t - z.t);
    return { ev: out, barLen: len, dur: bars * len + 1.4 };
  }
  // 미리 듣기: 같은 역할의 악기는 같은 가락을 연주하므로 음색으로만 구별된다
  const RIFF = { bpm: 112, key: 60, mode: "major", chords: [0, 0, 0, 0], mel: ["0-2-4-7-", "", "", ""], meter: 4 };
  const riff = (id) => bar(id, RIFF, 0).map((e) => ({ t: e.s * 30 / RIFF.bpm, e }));
  async function render(cast, tuneId, bars = 8, sr = 44100) {
    const s = score(cast, tuneId, bars), ctx = new OfflineAudioContext(2, Math.ceil(sr * (s.dur + 0.3)), sr), b = new Band(ctx);
    for (const x of s.ev) b.play(x.id, x.e, x.t + 0.05, b.channel(x.id, pan(x.seat, cast.length)).gain);
    return ctx.startRendering();
  }
  async function renderRiff(id, sr = 44100) { const ctx = new OfflineAudioContext(2, sr * 3, sr), b = new Band(ctx); for (const x of riff(id)) b.play(id, x.e, x.t + 0.05, b.channel(id).gain); return ctx.startRendering(); }
  g.SOUND = { Band, score, riff, render, renderRiff, pan, GAIN };
})(window);
