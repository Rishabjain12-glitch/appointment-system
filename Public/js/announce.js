// Audio announcement for the display screen (bonus feature).
//
// Two parts, both made right in the browser, no sound files needed:
//   1. A short fanfare: three deep war-drum hits, then a rising horn call.
//      (Original sound, built with the Web Audio API.)
//   2. A deep, slow voice that reads the call in a royal-court style,
//      using the browser's built-in speech (speechSynthesis).
//
// Browsers only allow sound after the person clicks something, so
// enableSound() must be called from a button click.

const FANFARE_MS = 3600; // speech starts as the last horn note fades

const LINES = [
    ({ pk, name }) => `Hear ye, hear ye! Appointment number ${pk}. ${name}. The healer awaits thee. Come forth!`,
    ({ pk, name }) => `Attention, brave one! Number ${pk}, ${name}. The royal physician summons thee. Step forward!`,
    ({ pk, name }) => `By royal decree! Appointment ${pk}. ${name}, thy hour has come. Approach the healer's chamber!`
];

/** The words for a call. Chosen from the call time, so every screen says the same line. */
export function buildLine(call) {
    const seconds = Math.floor(new Date(call.calledAt).getTime() / 1000);
    const pick = Number.isFinite(seconds) ? seconds : call.pk;
    return LINES[Math.abs(pick) % LINES.length](call);
}

let ctx = null;        // the AudioContext, created on the first click
let voice = null;      // the deepest-sounding English voice we can find
let voicesHooked = false;
let speakTimer = null;

export const soundEnabled = () => ctx !== null;

export function enableSound() {
    ctx ??= new (window.AudioContext || window.webkitAudioContext)();
    ctx.resume();
    hookVoices();
}

// ---------- voice ----------
function hookVoices() {
    const synth = window.speechSynthesis;
    if (!synth || voicesHooked) return;
    voicesHooked = true;

    const choose = () => {
        const maleWords = /male|daniel|david|fred|alex|aaron|rishi|ravi|thomas|google uk english male/i;
        const score = (v) =>
            (/en-IN/i.test(v.lang) ? 2 : 0) +
            (maleWords.test(v.name) && !/female/i.test(v.name) ? 3 : 0);
        const english = synth.getVoices().filter((v) => /^en/i.test(v.lang));
        voice = english.sort((a, b) => score(b) - score(a))[0] ?? null;
    };
    choose();
    synth.addEventListener?.("voiceschanged", choose); // voices often load a moment later
}

function speak(text) {
    const synth = window.speechSynthesis;
    if (!synth) return;
    synth.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = voice?.lang ?? "en-IN";
    if (voice) utterance.voice = voice;
    utterance.rate = 0.82;   // slow and grand
    utterance.pitch = 0.55;  // low (some voices ignore pitch)
    synth.speak(utterance);
}

// ---------- fanfare ----------
function drum(t, level) {
    // A thump: a sine wave whose pitch falls fast, plus a tiny burst of noise.
    const body = ctx.createOscillator();
    const bodyGain = ctx.createGain();
    body.type = "sine";
    body.frequency.setValueAtTime(150, t);
    body.frequency.exponentialRampToValueAtTime(45, t + 0.35);
    bodyGain.gain.setValueAtTime(level, t);
    bodyGain.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
    body.connect(bodyGain).connect(ctx.destination);
    body.start(t);
    body.stop(t + 0.6);

    const length = Math.floor(ctx.sampleRate * 0.07);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const hit = ctx.createBufferSource();
    const hitFilter = ctx.createBiquadFilter();
    const hitGain = ctx.createGain();
    hit.buffer = buffer;
    hitFilter.type = "lowpass";
    hitFilter.frequency.value = 500;
    hitGain.gain.value = level * 0.6;
    hit.connect(hitFilter).connect(hitGain).connect(ctx.destination);
    hit.start(t);
}

function horn(t, frequency, seconds) {
    // Brass-like: two slightly detuned saw waves, a filter that opens then closes, a little vibrato.
    const out = ctx.createGain();
    out.gain.setValueAtTime(0.0001, t);
    out.gain.exponentialRampToValueAtTime(0.3, t + 0.25);
    out.gain.setValueAtTime(0.3, t + seconds - 0.4);
    out.gain.exponentialRampToValueAtTime(0.0001, t + seconds);

    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(500, t);
    filter.frequency.linearRampToValueAtTime(2200, t + 0.5);
    filter.frequency.linearRampToValueAtTime(900, t + seconds);
    filter.connect(out).connect(ctx.destination);

    const vibrato = ctx.createOscillator();
    const vibratoDepth = ctx.createGain();
    vibrato.frequency.value = 5.5;
    vibratoDepth.gain.value = frequency * 0.006;
    vibrato.connect(vibratoDepth);
    vibrato.start(t);
    vibrato.stop(t + seconds);

    for (const detune of [-6, 6]) {
        const voiceOsc = ctx.createOscillator();
        voiceOsc.type = "sawtooth";
        voiceOsc.frequency.value = frequency;
        voiceOsc.detune.value = detune;
        vibratoDepth.connect(voiceOsc.frequency);
        voiceOsc.connect(filter);
        voiceOsc.start(t);
        voiceOsc.stop(t + seconds);
    }
}

function fanfare() {
    const t = ctx.currentTime + 0.05;
    drum(t, 0.9);
    drum(t + 0.5, 0.9);
    drum(t + 1.0, 1.0);
    horn(t + 1.3, 146.83, 1.3); // D3
    horn(t + 2.5, 220.0, 1.8);  // A3: a rising fifth, a call to attention
}

/** Plays the fanfare, then speaks the call. Returns false if sound was never enabled. */
export function announce(call) {
    if (!ctx) return false;
    fanfare();
    clearTimeout(speakTimer);
    speakTimer = setTimeout(() => speak(buildLine(call)), FANFARE_MS);
    return true;
}
