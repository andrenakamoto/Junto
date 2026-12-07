// « Le film de la soirée » (2026-12-07, demande de l'utilisateur) : un clip vertical (format story) fabriqué dans le téléphone avec
// les photos les plus aimées de l'album, dans l'ordre de la soirée : titre au début, « Fait avec EvLY · evly.ch » à la fin.
// Rien ne passe par le serveur : le film est encodé image par image dans le téléphone (WebCodecs), ou filmé en direct en secours.
// Musiques : composées ici et jouées par Web Audio (aucun fichier, aucun droit d'auteur) — « douce », « festive », « pop », ou aucune.

export type FilmMusic = 'none' | 'soft' | 'festive' | 'pop';
export type FilmPhoto = { load: () => Promise<Blob>; author: string };

export const FILM_W = 720;
export const FILM_H = 1280;
const FPS = 30;
const INTRO = 2.6;      // secondes
const PER_PHOTO = 2.3;
const FADE = 0.5;
const OUTRO = 3.2;
export const FILM_MAX_PHOTOS = 14;
const CORAL = '#ea5a2b';

/** Durée du film pour n photos (secondes) */
export const filmDuration = (n: number) => INTRO + n * PER_PHOTO + OUTRO;

/** Les photos du film : les plus aimées (14 au plus), remises dans l'ordre de la soirée */
export function pickFilmPhotos<T extends { likes: number; createdAt: string }>(photos: T[]): T[] {
  return [...photos]
    .sort((a, b) => b.likes - a.likes || a.createdAt.localeCompare(b.createdAt))
    .slice(0, FILM_MAX_PHOTOS)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

/** Format vidéo enregistrable par ce navigateur : MP4 si possible (WhatsApp, Instagram), sinon WebM ; null si impossible */
export function filmMimeType(): string | null {
  if (typeof MediaRecorder === 'undefined' || typeof HTMLCanvasElement.prototype.captureStream !== 'function') return null;
  const list = ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];
  return list.find(m => { try { return MediaRecorder.isTypeSupported(m); } catch { return false; } }) ?? null;
}

// ------------------------------------------------------------------------------------------------ musique

const NOTE: Record<string, number> = { C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11 };
/** Fréquence d'une note (« A4 » = 440 Hz) */
function hz(n: string): number {
  const m = /^([A-G]#?)(\d)$/.exec(n)!;
  return 440 * Math.pow(2, (NOTE[m[1]] + (Number(m[2]) + 1) * 12 - 69) / 12);
}

type Style = { bpm: number; chords: string[][]; bass: string[]; lead?: 'arp' | 'pluck' | 'stab'; kick?: number[]; snare?: number[]; hat?: number[]; shaker?: boolean };
// Une mesure = 4 temps, un accord par mesure ; les grilles sont des enchaînements courants (I–V–vi–IV…), libres de droits
const STYLES: Record<Exclude<FilmMusic, 'none'>, Style> = {
  soft: { bpm: 76, chords: [['C4', 'E4', 'G4'], ['G3', 'B3', 'D4'], ['A3', 'C4', 'E4'], ['F3', 'A3', 'C4']], bass: ['C3', 'G2', 'A2', 'F2'], lead: 'arp' },
  festive: { bpm: 120, chords: [['A3', 'C4', 'E4'], ['F3', 'A3', 'C4'], ['C4', 'E4', 'G4'], ['G3', 'B3', 'D4']], bass: ['A2', 'F2', 'C3', 'G2'], lead: 'stab', kick: [0, 1, 2, 3], snare: [1, 3], hat: [0.5, 1.5, 2.5, 3.5] },
  pop: { bpm: 100, chords: [['G3', 'B3', 'D4'], ['E3', 'G3', 'B3'], ['C4', 'E4', 'G4'], ['D4', 'F#4', 'A4']], bass: ['G2', 'E2', 'C3', 'D3'], lead: 'pluck', kick: [0, 2], snare: [1, 3], shaker: true },
};

function noiseBuffer(ctx: BaseAudioContext): AudioBuffer {
  const b = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return b;
}

function tone(ctx: BaseAudioContext, out: AudioNode, f: number, t: number, dur: number, type: OscillatorType, vol: number, attack = 0.01, cutoff?: number) {
  const o = ctx.createOscillator(); o.type = type; o.frequency.value = f;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  let node: AudioNode = o;
  if (cutoff) { const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = cutoff; o.connect(lp); node = lp; }
  node.connect(g); g.connect(out);
  o.start(t); o.stop(t + dur + 0.05);
}

function drum(ctx: BaseAudioContext, out: AudioNode, noise: AudioBuffer, kind: 'kick' | 'snare' | 'hat' | 'shaker', t: number) {
  if (kind === 'kick') {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.12);
    g.gain.setValueAtTime(0.9, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
    o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.32);
    return;
  }
  const s = ctx.createBufferSource(); s.buffer = noise;
  const f = ctx.createBiquadFilter(), g = ctx.createGain();
  f.type = kind === 'snare' ? 'bandpass' : 'highpass';
  f.frequency.value = kind === 'snare' ? 1800 : kind === 'hat' ? 7000 : 5000;
  const len = kind === 'snare' ? 0.18 : kind === 'hat' ? 0.05 : 0.08;
  const vol = kind === 'snare' ? 0.35 : kind === 'hat' ? 0.12 : 0.07;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + len);
  s.connect(f); f.connect(g); g.connect(out); s.start(t); s.stop(t + len + 0.02);
}

/** Programme la musique de `start` à `start + duration` (fondu au début et à la fin) ; renvoie le nœud de volume général */
export function scheduleMusic(ctx: BaseAudioContext, dest: AudioNode, music: Exclude<FilmMusic, 'none'>, start: number, duration: number): GainNode {
  const st = STYLES[music];
  const master = ctx.createGain();
  master.gain.setValueAtTime(0.0001, start);
  master.gain.exponentialRampToValueAtTime(0.6, start + 1.2);
  master.gain.setValueAtTime(0.6, Math.max(start + 1.3, start + duration - 2.2));
  master.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  master.connect(dest);
  const noise = noiseBuffer(ctx);
  const beat = 60 / st.bpm, bar = beat * 4;
  for (let i = 0, t = start; t < start + duration; i++, t += bar) {
    const ch = st.chords[i % st.chords.length], bass = st.bass[i % st.bass.length];
    // Nappe douce
    ch.forEach(n => tone(ctx, master, hz(n), t, bar * 0.98, 'triangle', music === 'soft' ? 0.07 : 0.035, music === 'soft' ? 0.5 : 0.05, 1600));
    // Basse
    if (music === 'soft') tone(ctx, master, hz(bass), t, bar * 0.95, 'sine', 0.16, 0.08);
    else for (let b = 0; b < 4; b++) tone(ctx, master, hz(bass), t + b * beat, beat * 0.8, 'sawtooth', 0.11, 0.01, 500);
    // Mélodie
    const notes = [...ch, ch[1].replace(/\d/, d => String(Number(d) + 1))];
    if (st.lead === 'arp') for (let k = 0; k < 8; k++) tone(ctx, master, hz(notes[k % notes.length]) * 2, t + k * beat / 2, beat * 1.4, 'sine', 0.06, 0.01);
    if (st.lead === 'pluck') [0, 0.75, 1.5, 2, 2.75, 3.5].forEach((b, k) => tone(ctx, master, hz(notes[k % notes.length]) * 2, t + b * beat, beat * 0.6, 'triangle', 0.09, 0.005));
    if (st.lead === 'stab') [0.5, 1.5, 2.5, 3.5].forEach(b => ch.forEach(n => tone(ctx, master, hz(n) * 2, t + b * beat, beat * 0.3, 'square', 0.025, 0.005, 2400)));
    // Rythme
    st.kick?.forEach(b => drum(ctx, master, noise, 'kick', t + b * beat));
    st.snare?.forEach(b => drum(ctx, master, noise, 'snare', t + b * beat));
    st.hat?.forEach(b => drum(ctx, master, noise, 'hat', t + b * beat));
    if (st.shaker) for (let k = 0; k < 8; k++) drum(ctx, master, noise, 'shaker', t + k * beat / 2);
  }
  return master;
}

/** Écoute d'un extrait (8 s) ; renvoie de quoi l'arrêter */
export function previewMusic(music: Exclude<FilmMusic, 'none'>): () => void {
  const ctx = new AudioContext();
  scheduleMusic(ctx, ctx.destination, music, ctx.currentTime + 0.05, 8);
  const stop = () => { ctx.close().catch(() => {}); };
  setTimeout(stop, 8300);
  return stop;
}

// ------------------------------------------------------------------------------------------------ images

function cover(g: CanvasRenderingContext2D, img: ImageBitmap, scale: number, dx: number, dy: number) {
  const k = Math.max(FILM_W / img.width, FILM_H / img.height) * scale;
  const w = img.width * k, h = img.height * k;
  g.drawImage(img, (FILM_W - w) / 2 + dx, (FILM_H - h) / 2 + dy, w, h);
}
function contain(g: CanvasRenderingContext2D, img: ImageBitmap, scale: number) {
  const k = Math.min(FILM_W / img.width, FILM_H / img.height) * scale;
  const w = img.width * k, h = img.height * k;
  g.drawImage(img, (FILM_W - w) / 2, (FILM_H - h) / 2, w, h);
}
function wrap(g: CanvasRenderingContext2D, text: string, max: number): string[] {
  const out: string[] = []; let cur = '';
  for (const w of text.split(/\s+/).filter(Boolean)) {
    const next = cur ? `${cur} ${w}` : w;
    if (cur && g.measureText(next).width > max) { out.push(cur); cur = w; } else cur = next;
  }
  if (cur) out.push(cur);
  return out.slice(0, 4);
}
const ease = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : 1 - Math.pow(1 - x, 3));

type Texts = { title: string; date: string; kicker: string; outroTitle: string; outroSub: string };

function drawIntro(g: CanvasRenderingContext2D, x: Texts, p: number) {
  const grd = g.createLinearGradient(0, 0, FILM_W, FILM_H);
  grd.addColorStop(0, '#ea5a2b'); grd.addColorStop(0.55, '#f0784f'); grd.addColorStop(1, '#f43f5e');
  g.fillStyle = grd; g.fillRect(0, 0, FILM_W, FILM_H);
  g.globalAlpha = ease(p * 2); g.textAlign = 'center'; g.fillStyle = '#fff';
  g.font = '600 30px Inter, Arial, sans-serif'; g.fillText(x.kicker.toUpperCase(), FILM_W / 2, 470);
  g.font = '800 70px Fraunces, Georgia, serif';
  const lines = wrap(g, x.title, FILM_W - 110);
  const y0 = 600 - (lines.length - 1) * 40 + (1 - ease(p * 1.6)) * 30;
  lines.forEach((l, i) => g.fillText(l, FILM_W / 2, y0 + i * 82));
  g.font = '500 32px Inter, Arial, sans-serif'; g.fillStyle = 'rgba(255,255,255,0.88)';
  g.fillText(x.date, FILM_W / 2, y0 + lines.length * 82 + 30);
  g.globalAlpha = 1;
}

function wordmark(g: CanvasRenderingContext2D, cx: number, y: number, size: number) {
  g.textAlign = 'left';
  g.font = `italic 300 ${size}px Fraunces, Georgia, serif`;
  const ev = g.measureText('Ev').width;
  g.font = `800 ${size}px Fraunces, Georgia, serif`;
  const ly = g.measureText('LY').width;
  const x = cx - (ev + ly) / 2;
  g.font = `italic 300 ${size}px Fraunces, Georgia, serif`; g.fillStyle = '#fff'; g.fillText('Ev', x, y);
  g.font = `800 ${size}px Fraunces, Georgia, serif`; g.fillStyle = CORAL; g.fillText('LY', x + ev, y);
  g.textAlign = 'center';
}

function drawOutro(g: CanvasRenderingContext2D, x: Texts, p: number) {
  g.fillStyle = '#0f172a'; g.fillRect(0, 0, FILM_W, FILM_H);
  g.globalAlpha = ease(p * 2.5);
  wordmark(g, FILM_W / 2, 560, 150);
  g.fillStyle = 'rgba(255,255,255,0.75)'; g.font = '500 30px Inter, Arial, sans-serif'; g.textAlign = 'center';
  g.fillText('Events Linked to You', FILM_W / 2, 620);
  g.fillStyle = '#fff'; g.font = '700 40px Inter, Arial, sans-serif';
  wrap(g, x.outroTitle, FILM_W - 120).forEach((l, i) => g.fillText(l, FILM_W / 2, 790 + i * 52));
  g.fillStyle = 'rgba(255,255,255,0.7)'; g.font = '500 30px Inter, Arial, sans-serif';
  g.fillText(x.outroSub, FILM_W / 2, 900);
  g.fillStyle = CORAL; g.font = '800 64px Inter, Arial, sans-serif';
  g.fillText('evly.ch', FILM_W / 2, 1060);
  g.globalAlpha = 1;
}

// Sans le prénom de la personne qui a pris la photo (retiré le 2026-12-07, demande de l'utilisateur)
function drawPhoto(g: CanvasRenderingContext2D, img: ImageBitmap, local: number, index: number) {
  const p = local / PER_PHOTO;
  // Fond : la même photo en grand, assombrie (et floutée si le navigateur sait le faire)
  g.save();
  try { g.filter = 'blur(28px) brightness(0.55)'; } catch { /* pas de filtre */ }
  cover(g, img, 1.15, 0, 0);
  g.restore();
  g.fillStyle = 'rgba(15,23,42,0.25)'; g.fillRect(0, 0, FILM_W, FILM_H);
  // Photo entière avec un lent zoom (effet Ken Burns), une fois sur deux dans l'autre sens
  const z = index % 2 ? 1.08 - 0.08 * p : 1 + 0.08 * p;
  contain(g, img, z);
}

/** Le navigateur sait-il fabriquer le film (WebCodecs, sinon MediaRecorder) ? */
export const filmSupported = () => typeof VideoEncoder !== 'undefined' || !!filmMimeType();

type Draw = (g: CanvasRenderingContext2D, time: number) => void;
type Progress = (p: number) => void;
type Signal = { cancelled: boolean } | undefined;

/**
 * Fabrique le film : charge les photos, puis encode le film image par image (WebCodecs → vrai MP4 1080 × 1920, durée complète,
 * plus rapide que le temps réel). Sans WebCodecs (ou codec refusé) : ancien enregistrement en direct du canvas (MediaRecorder).
 * (2026-12-07 : dans les apps, l'enregistrement en direct donnait une vidéo floue, saccadée et coupée après 3 secondes au partage.)
 * `onCanvas` reçoit le canvas (aperçu à l'écran) ; `onProgress` va de 0 à 1.
 */
export async function makeAlbumFilm(opts: {
  photos: FilmPhoto[]; music: FilmMusic; texts: Texts;
  onProgress: (p: number, phase: 'load' | 'record') => void; onCanvas?: (c: HTMLCanvasElement) => void; signal?: { cancelled: boolean };
}): Promise<{ blob: Blob; ext: 'mp4' | 'webm' }> {
  if (!filmSupported()) throw new Error('unsupported');
  try { await Promise.all([document.fonts.load('800 70px Fraunces'), document.fonts.load('italic 300 70px Fraunces'), document.fonts.load('600 30px Inter')]); } catch { /* police par défaut */ }

  // Photos d'abord (sinon des images manqueraient pendant l'enregistrement)
  const imgs: { img: ImageBitmap; author: string }[] = [];
  for (let i = 0; i < opts.photos.length; i++) {
    if (opts.signal?.cancelled) throw new Error('cancelled');
    try { imgs.push({ img: await createImageBitmap(await opts.photos[i].load()), author: opts.photos[i].author }); } catch { /* photo illisible : sautée */ }
    opts.onProgress((i + 1) / opts.photos.length, 'load');
  }
  if (imgs.length < 2) { imgs.forEach(i => i.img.close()); throw new Error('photos'); }

  const duration = filmDuration(imgs.length);
  const draw: Draw = (g, time) => {
    if (time < INTRO) { drawIntro(g, opts.texts, time / INTRO); }
    const end = INTRO + imgs.length * PER_PHOTO;
    for (let i = 0; i < imgs.length; i++) {
      const s = INTRO + i * PER_PHOTO - FADE;
      const local = time - (INTRO + i * PER_PHOTO);
      if (time < s || time > INTRO + (i + 1) * PER_PHOTO + FADE) continue;
      g.globalAlpha = Math.min(1, Math.max(0, (time - (INTRO + i * PER_PHOTO - FADE)) / FADE));
      drawPhoto(g, imgs[i].img, Math.max(0, local), i);
      g.globalAlpha = 1;
    }
    if (time >= end - FADE) {
      const p = (time - end + FADE) / OUTRO;
      g.globalAlpha = Math.min(1, Math.max(0, (time - (end - FADE)) / FADE));
      drawOutro(g, opts.texts, p);
      g.globalAlpha = 1;
    }
  };
  const progress: Progress = p => opts.onProgress(Math.min(1, p), 'record');
  try {
    const encoded = await encodeFilm(draw, duration, opts.music, progress, opts.onCanvas, opts.signal);
    if (encoded) return encoded;
    if (!filmMimeType()) throw new Error('unsupported');
    return await recordFilm(draw, duration, opts.music, progress, opts.onCanvas, opts.signal);
  } finally {
    imgs.forEach(i => i.img.close());
  }
}

/** Canvas du film à l'échelle voulue (dessin toujours en 720 × 1280 « logiques ») */
function filmCanvas(scale: number): { c: HTMLCanvasElement; g: CanvasRenderingContext2D } {
  const c = document.createElement('canvas'); c.width = Math.round(FILM_W * scale); c.height = Math.round(FILM_H * scale);
  const g = c.getContext('2d', { alpha: false })!;
  g.setTransform(scale, 0, 0, scale, 0, 0);
  g.imageSmoothingQuality = 'high';
  g.textBaseline = 'alphabetic';
  return { c, g };
}

const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));

/** Encodage image par image (WebCodecs + mp4-muxer). null si le navigateur ne propose pas de codec H.264 (ou AAC / Opus avec musique). */
async function encodeFilm(draw: Draw, duration: number, music: FilmMusic, progress: Progress, onCanvas: ((c: HTMLCanvasElement) => void) | undefined, signal: Signal): Promise<{ blob: Blob; ext: 'mp4' } | null> {
  if (typeof VideoEncoder === 'undefined' || typeof VideoFrame === 'undefined') return null;
  // Vidéo : 1080 × 1920 si possible, sinon 720 × 1280
  let video: { config: VideoEncoderConfig; scale: number } | null = null;
  outer: for (const scale of [1.5, 1]) {
    for (const codec of ['avc1.640028', 'avc1.4d0028', 'avc1.42e028', 'avc1.42001f']) {
      const config: VideoEncoderConfig = {
        codec, width: Math.round(FILM_W * scale), height: Math.round(FILM_H * scale), bitrate: scale > 1 ? 12_000_000 : 8_000_000,
        framerate: FPS, avc: { format: 'avc' },
      };
      try { if ((await VideoEncoder.isConfigSupported(config)).supported) { video = { config, scale }; break outer; } } catch { /* suivant */ }
    }
  }
  if (!video) return null;
  // Son : AAC (lu partout), sinon Opus
  let audio: { config: AudioEncoderConfig; codec: 'aac' | 'opus' } | null = null;
  const SR = 48000;
  if (music !== 'none') {
    if (typeof AudioEncoder === 'undefined' || typeof AudioData === 'undefined' || typeof OfflineAudioContext === 'undefined') return null;
    for (const [codec, kind] of [['mp4a.40.2', 'aac'], ['opus', 'opus']] as const) {
      const config: AudioEncoderConfig = { codec, sampleRate: SR, numberOfChannels: 2, bitrate: 160_000 };
      try { if ((await AudioEncoder.isConfigSupported(config)).supported) { audio = { config, codec: kind }; break; } } catch { /* suivant */ }
    }
    if (!audio) return null;
  }

  const { Muxer, ArrayBufferTarget } = await import('mp4-muxer');
  const muxer = new Muxer({
    target: new ArrayBufferTarget(),
    video: { codec: 'avc', width: video.config.width, height: video.config.height, frameRate: FPS },
    ...(audio ? { audio: { codec: audio.codec, numberOfChannels: 2, sampleRate: SR } } : {}),
    fastStart: 'in-memory',
    firstTimestampBehavior: 'offset',
  });
  let failure: unknown = null;
  const venc = new VideoEncoder({ output: (chunk, meta) => muxer.addVideoChunk(chunk, meta), error: e => { failure = e; } });
  venc.configure(video.config);

  // Musique : calculée d'avance (OfflineAudioContext), puis encodée par paquets d'une seconde
  if (audio) {
    const frames = Math.ceil(SR * duration);
    const ctx = new OfflineAudioContext(2, frames, SR);
    scheduleMusic(ctx, ctx.destination, music as Exclude<FilmMusic, 'none'>, 0.1, duration);
    const buf = await ctx.startRendering();
    const aenc = new AudioEncoder({ output: (chunk, meta) => muxer.addAudioChunk(chunk, meta), error: e => { failure = e; } });
    aenc.configure(audio.config);
    const left = buf.getChannelData(0), right = buf.getChannelData(1);
    for (let off = 0; off < frames; off += SR) {
      const n = Math.min(SR, frames - off);
      const data = new Float32Array(n * 2);
      data.set(left.subarray(off, off + n), 0); data.set(right.subarray(off, off + n), n);
      const ad = new AudioData({ format: 'f32-planar', sampleRate: SR, numberOfFrames: n, numberOfChannels: 2, timestamp: Math.round(off / SR * 1e6), data });
      aenc.encode(ad); ad.close();
    }
    await aenc.flush(); aenc.close();
  }

  const { c, g } = filmCanvas(video.scale);
  draw(g, 0);
  onCanvas?.(c);
  const total = Math.round(duration * FPS);
  const step = 1e6 / FPS;
  for (let i = 0; i < total; i++) {
    if (signal?.cancelled) { try { venc.close(); } catch { /* déjà fermé */ } throw new Error('cancelled'); }
    if (failure) throw failure;
    draw(g, i / FPS);
    const frame = new VideoFrame(c, { timestamp: Math.round(i * step), duration: Math.round(step) });
    venc.encode(frame, { keyFrame: i % (FPS * 2) === 0 });
    frame.close();
    // Laisser respirer l'encodeur et l'écran (aperçu, barre de progression)
    while (venc.encodeQueueSize > 6) await sleep(4);
    if (i % 3 === 0) { progress(i / total); await sleep(0); }
  }
  await venc.flush();
  venc.close();
  if (failure) throw failure;
  muxer.finalize();
  progress(1);
  return { blob: new Blob([muxer.target.buffer], { type: 'video/mp4' }), ext: 'mp4' };
}

/** Secours : le canvas filmé en temps réel (MediaRecorder) */
async function recordFilm(draw: Draw, duration: number, music: FilmMusic, progress: Progress, onCanvas: ((c: HTMLCanvasElement) => void) | undefined, signal: Signal): Promise<{ blob: Blob; ext: 'mp4' | 'webm' }> {
  const mime = filmMimeType()!;
  const { c, g } = filmCanvas(1);
  draw(g, 0);
  onCanvas?.(c);
  const stream = c.captureStream(FPS);
  const tracks = [...stream.getVideoTracks()];
  let audio: AudioContext | null = null;
  if (music !== 'none') {
    audio = new AudioContext();
    await audio.resume().catch(() => {});
    const dest = audio.createMediaStreamDestination();
    scheduleMusic(audio, dest, music, audio.currentTime + 0.1, duration);
    tracks.push(...dest.stream.getAudioTracks());
  }
  const rec = new MediaRecorder(new MediaStream(tracks), { mimeType: mime, videoBitsPerSecond: 8_000_000, audioBitsPerSecond: 160_000 });
  const chunks: Blob[] = [];
  rec.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
  const stopped = new Promise<void>(r => { rec.onstop = () => r(); });
  rec.start(); // sans découpage : un seul fichier complet à l'arrêt
  const t0 = performance.now();
  await new Promise<void>((resolve, reject) => {
    const tick = () => {
      if (signal?.cancelled) { reject(new Error('cancelled')); return; }
      const time = (performance.now() - t0) / 1000;
      draw(g, Math.min(time, duration));
      progress(time / duration);
      if (time >= duration) resolve(); else requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }).finally(() => { if (rec.state !== 'inactive') rec.stop(); });
  await stopped;
  tracks.forEach(t => t.stop());
  audio?.close().catch(() => {});
  const type = mime.split(';')[0];
  return { blob: new Blob(chunks, { type }), ext: type === 'video/mp4' ? 'mp4' : 'webm' };
}
