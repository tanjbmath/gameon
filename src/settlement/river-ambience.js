import { clamp, riverAt, riverHalfWidth, shoreline } from './definitions.js';

// Pure spatial mix for the flowing Alderbrook river.
// Returns { volume, pan } with volume in [0, 1] and pan in [-1, 1], or null when silent.
export function riverMix(listener, { pov = false } = {}) {
  if (!listener || !Number.isFinite(listener.x) || !Number.isFinite(listener.z)) return null;
  const rx = riverAt(listener.z);
  const half = riverHalfWidth(listener.z);
  const dx = rx - listener.x;
  const bankDist = Math.max(0, Math.abs(dx) - half);

  if (pov) {
    const reach = 22;
    if (bankDist >= reach) return null;
    const falloff = 1 - bankDist / reach;
    const volume = falloff * falloff;
    if (volume < 0.01) return null;
    // Rotate world dx into the player's ear axis so turning around pans the brook.
    const yaw = Number.isFinite(listener.yaw) ? listener.yaw : 0;
    const rightX = Math.cos(yaw);
    const pan = clamp((dx * rightX) / Math.max(3.5, Math.abs(dx) + 2), -1, 1) * 0.72;
    return { volume, pan };
  }

  const span = Number.isFinite(listener.span) ? listener.span : 36;
  const reach = 26;
  if (bankDist >= reach || span >= 72) return null;
  const proximity = Math.pow(1 - bankDist / reach, 1.6);
  const zoom = clamp((72 - span) / 48, 0, 1);
  const volume = 0.62 * proximity * zoom;
  if (volume < 0.01) return null;
  const yaw = Number.isFinite(listener.yaw) ? listener.yaw : 0;
  const pan = clamp((dx * Math.cos(yaw)) / 18, -1, 1) * 0.55;
  return { volume, pan };
}

// Pure spatial mix for rolling ocean waves along the south shoreline (Alder Beach & river mouth).
export function oceanMix(listener, { pov = false } = {}) {
  if (!listener || !Number.isFinite(listener.x) || !Number.isFinite(listener.z)) return null;
  const shoreDist = Math.max(0, shoreline(listener.x) - listener.z);

  if (pov) {
    const reach = 36;
    if (shoreDist >= reach) return null;
    const falloff = 1 - shoreDist / reach;
    const volume = Math.pow(falloff, 1.45);
    if (volume < 0.01) return null;
    // South coast (+Z) projected onto player's right axis (cos(yaw), -sin(yaw)).
    const yaw = Number.isFinite(listener.yaw) ? listener.yaw : 0;
    const pan = clamp(-Math.sin(yaw) * clamp(shoreDist / 12 + 0.3, 0, 1), -1, 1) * 0.68;
    return { volume, pan };
  }

  const span = Number.isFinite(listener.span) ? listener.span : 36;
  const reach = 48;
  if (shoreDist >= reach || span >= 82) return null;
  const proximity = Math.pow(1 - shoreDist / reach, 1.35);
  const zoom = clamp((82 - span) / 50, 0, 1);
  const volume = 0.78 * proximity * zoom;
  if (volume < 0.01) return null;
  const yaw = Number.isFinite(listener.yaw) ? listener.yaw : 0;
  const pan = clamp(-Math.sin(yaw) * 0.45, -1, 1);
  return { volume, pan };
}

function nextRand(state) {
  return (Math.imul(state, 1664525) + 1013904223) >>> 0;
}

// Synthesizes a seamless 4-second stereo babbling river buffer with layered rushing body,
// stereo surface ripples, and subtle organic water droplets/burbles (no fetches).
function createRiverBuffer(context) {
  const rate = Math.min(24000, context.sampleRate || 22050);
  const duration = 4;
  const length = Math.round(rate * duration);
  const fade = Math.round(rate * 0.35);
  const buffer = context.createBuffer(2, length, rate);

  for (let ch = 0; ch < 2; ch++) {
    const raw = new Float32Array(length + fade);
    let rng = (ch === 0 ? 0x2f6e2b1 : 0x51a3d0f) >>> 0;
    let b0 = 0, b1 = 0, b2 = 0, low = 0, mid = 0, slow = 0;

    for (let i = 0; i < raw.length; i++) {
      rng = nextRand(rng);
      const white = rng / 2147483648 - 1;
      // Layer 1: Warm rushing stream body (pink-ish noise).
      b0 = 0.996 * b0 + white * 0.030;
      b1 = 0.982 * b1 + white * 0.034;
      b2 = 0.938 * b2 + white * 0.052;
      // Layer 2: Higher rippling surface flow (gentle bandpass).
      low += (white - low) * 0.36;
      mid += (low - mid) * 0.16;
      slow += (mid - slow) * 0.045;
      const t = i / rate;
      const ripple = 0.70 + 0.18 * Math.sin(t * 2 * Math.PI * 1.25 + ch * 1.8)
        + 0.12 * Math.sin(t * 2 * Math.PI * 2.75 + ch * 0.9);
      const body = (b0 + b1 + b2) * (0.86 + 0.14 * Math.sin(t * 2 * Math.PI * 0.5 + ch * 1.1));
      const surface = (low - mid) * ripple * 0.52;
      const flow = (mid - slow) * (0.82 + 0.18 * Math.sin(t * 2 * Math.PI * 0.75 + ch * 2.3)) * 0.65;
      raw[i] = (body * 1.15 + surface + flow) * 0.78;
    }

    // Layer 3: Subtle micro-bubble burbles scattered naturally along the stream.
    let dropRng = (ch === 0 ? 0x89a1c3d : 0x3b72f19) >>> 0;
    const dropCount = 38;
    for (let d = 0; d < dropCount; d++) {
      dropRng = nextRand(dropRng);
      const start = Math.floor((dropRng / 4294967296) * (length - Math.round(rate * 0.04)));
      dropRng = nextRand(dropRng);
      const f0 = 480 + (dropRng / 4294967296) * 860;
      dropRng = nextRand(dropRng);
      const amp = 0.025 + (dropRng / 4294967296) * 0.055;
      dropRng = nextRand(dropRng);
      const dur = Math.round(rate * (0.011 + (dropRng / 4294967296) * 0.019));
      let phase = 0;
      for (let k = 0; k < dur; k++) {
        const u = k / dur;
        // Authentic rising-pitch bubble cavity resonance.
        const freq = f0 * (1 + 0.75 * u);
        phase += (2 * Math.PI * freq) / rate;
        const env = Math.sin(Math.PI * Math.pow(u, 0.45)) * Math.exp(-u * 2.1);
        raw[start + k] += Math.sin(phase) * amp * env;
      }
    }

    const out = buffer.getChannelData(ch);
    for (let i = 0; i < length; i++) {
      out[i] = Math.max(-0.92, Math.min(0.92, raw[i]));
    }
    // Cross-fade tail into head for a clickless seamless loop.
    for (let i = 0; i < fade; i++) {
      const k = i / fade;
      const w = Math.sin(k * Math.PI * 0.5);
      out[i] = Math.max(-0.92, Math.min(0.92, raw[length + i] * (1 - w) + raw[i] * w));
    }
  }
  return buffer;
}

// Synthesizes a seamless 10-second stereo ocean surf buffer featuring deep rolling swell,
// asymmetric breaking crests, and hissing receding shore-foam backwash (no fetches).
function createOceanBuffer(context) {
  const rate = Math.min(24000, context.sampleRate || 22050);
  const duration = 10;
  const length = Math.round(rate * duration);
  const fade = Math.round(rate * 1.1);
  const buffer = context.createBuffer(2, length, rate);

  // Asymmetric wave shape: slow swell build, foamy crest, long hissing retreat.
  const waveEnv = u => {
    const p = ((u % 1) + 1) % 1;
    if (p < 0.32) {
      const k = p / 0.32;
      return k * k * (3 - 2 * k) * 0.55;
    }
    if (p < 0.44) {
      const k = (p - 0.32) / 0.12;
      return 0.55 + Math.sin(k * Math.PI * 0.5) * 0.45;
    }
    const k = (p - 0.44) / 0.56;
    return Math.pow(1 - k, 2.05);
  };

  // Foam hiss peaks right after each breaker collapses and retreats across wet sand.
  const foamEnv = u => {
    const p = ((u % 1) + 1) % 1;
    if (p < 0.38) return 0.04;
    if (p < 0.49) return 0.04 + ((p - 0.38) / 0.11) * 0.96;
    const k = (p - 0.49) / 0.51;
    return Math.max(0.04, Math.pow(1 - k, 1.55));
  };

  for (let ch = 0; ch < 2; ch++) {
    const raw = new Float32Array(length + fade);
    let rng = (ch === 0 ? 0x6c41a0d : 0x9e3779b) >>> 0;
    let brown = 0, b0 = 0, b1 = 0, wash = 0, foamLow = 0, foamHi = 0;
    // Slight left-to-right delay simulates angled rollers washing down Alder Beach.
    const shiftA = ch === 0 ? 0.0 : 0.032;
    const shiftB = ch === 0 ? 0.52 : 0.555;

    for (let i = 0; i < raw.length; i++) {
      rng = nextRand(rng);
      const white = rng / 2147483648 - 1;
      // Deep rolling ocean rumble (warm brown noise).
      brown = Math.max(-1, Math.min(1, brown * 0.992 + white * 0.042));
      // Mid surf body (pink-ish noise).
      b0 = 0.997 * b0 + white * 0.032;
      b1 = 0.978 * b1 + white * 0.045;
      // One-pole wash filter tracks wave crest dynamically.
      const t = i / rate;
      const uA = t / 5.0 + shiftA; // 2 main waves per 10s loop
      const uB = t / 10.0 + shiftB; // subtle overlapping long swell
      const surf = Math.min(1, waveEnv(uA) * 0.78 + waveEnv(uB) * 0.42);
      const foam = Math.min(1, foamEnv(uA) * 0.72 + foamEnv(uB) * 0.35);

      const cutoff = 0.045 + surf * 0.28;
      wash += (b0 + b1 - wash) * cutoff;

      // Soft fizzy sea spray on wet sand.
      foamLow += (white - foamLow) * 0.62;
      foamHi += (foamLow - foamHi) * 0.26;
      const fizz = (foamLow - foamHi) * foam * 0.38;

      const rumble = brown * (0.28 + 0.72 * surf) * 0.95;
      const breaker = wash * (0.20 + 0.95 * surf) * 1.1;
      raw[i] = rumble + breaker + fizz;
    }

    const out = buffer.getChannelData(ch);
    for (let i = 0; i < length; i++) {
      out[i] = Math.max(-0.92, Math.min(0.92, raw[i] * 0.72));
    }
    for (let i = 0; i < fade; i++) {
      const k = i / fade;
      const w = Math.sin(k * Math.PI * 0.5);
      out[i] = Math.max(-0.92, Math.min(0.92, (raw[length + i] * (1 - w) + raw[i] * w) * 0.72));
    }
  }
  return buffer;
}

function createAmbientBed(getContext, enabled, {
  mixFor,
  buildBuffer,
  filterType = 'lowpass',
  filterFreq = 1800,
  filterQ = 0.6,
  lfoFreq = 0.22,
  lfoDepth = 180,
  baseGain = 0.14,
}) {
  let context = null, source = null, filter = null, gain = null, panner = null, lfo = null, lfoGain = null;
  let running = false;

  function teardown() {
    if (source) {
      try { source.stop(); } catch { /* already stopped */ }
      try { source.disconnect(); } catch { /* ignored */ }
      source = null;
    }
    if (lfo) {
      try { lfo.stop(); } catch { /* already stopped */ }
      try { lfo.disconnect(); } catch { /* ignored */ }
      lfo = null;
    }
    try { lfoGain?.disconnect(); } catch { /* ignored */ }
    try { filter?.disconnect(); } catch { /* ignored */ }
    try { gain?.disconnect(); } catch { /* ignored */ }
    try { panner?.disconnect(); } catch { /* ignored */ }
    lfoGain = null; filter = null; gain = null; panner = null; running = false;
  }

  function ensureGraph(next) {
    if (context !== next) { teardown(); context = next; }
    if (running) return true;
    if (!next || next.state !== 'running') return false;
    source = next.createBufferSource();
    source.buffer = buildBuffer(next);
    source.loop = true;

    filter = next.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.value = filterFreq;
    filter.Q.value = filterQ;

    gain = next.createGain();
    gain.gain.value = 0;

    lfo = next.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.value = lfoFreq;
    lfoGain = next.createGain();
    lfoGain.gain.value = lfoDepth;
    lfo.connect(lfoGain).connect(filter.frequency);

    source.connect(filter).connect(gain);
    if (typeof next.createStereoPanner === 'function') {
      panner = next.createStereoPanner();
      panner.pan.value = 0;
      gain.connect(panner).connect(next.destination);
    } else {
      gain.connect(next.destination);
    }
    lfo.start();
    source.start();
    running = true;
    return true;
  }

  function update(listener, options) {
    const mix = enabled() ? mixFor(listener, options) : null;
    const next = getContext();
    if (!next || next.state !== 'running') {
      if (running) teardown();
      return;
    }
    if (!mix) {
      if (running && gain) gain.gain.setTargetAtTime(0, next.currentTime, 0.16);
      return;
    }
    if (!ensureGraph(next)) return;
    const now = next.currentTime;
    gain.gain.setTargetAtTime(baseGain * mix.volume, now, 0.22);
    if (panner) panner.pan.setTargetAtTime(mix.pan, now, 0.18);
  }

  function stop() {
    if (running && gain && context?.state === 'running') {
      gain.gain.setTargetAtTime(0, context.currentTime, 0.08);
    }
    teardown();
  }

  return { update, stop };
}

export function createRiverAmbience(getContext, enabled) {
  return createAmbientBed(getContext, enabled, {
    mixFor: riverMix,
    buildBuffer: createRiverBuffer,
    filterType: 'lowpass',
    filterFreq: 2100,
    filterQ: 0.45,
    lfoFreq: 0.29,
    lfoDepth: 280,
    baseGain: 0.16,
  });
}

export function createOceanAmbience(getContext, enabled) {
  return createAmbientBed(getContext, enabled, {
    mixFor: oceanMix,
    buildBuffer: createOceanBuffer,
    filterType: 'lowpass',
    filterFreq: 1450,
    filterQ: 0.4,
    lfoFreq: 0.12,
    lfoDepth: 260,
    baseGain: 0.24,
  });
}
