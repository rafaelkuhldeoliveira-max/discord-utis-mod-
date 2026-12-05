import { strict as assert } from "node:assert";
import { test } from "node:test";
import { build } from "esbuild";
const compiled = await build({ entryPoints: ["src/components/settings/tabs/voice/voicePreferences.ts"], bundle: true, format: "esm", platform: "node", write: false });
const prefs = await import("data:text/javascript;base64," + Buffer.from(compiled.outputFiles[0].contents).toString("base64"));
const { startVoicePreview } = await import("../src/components/settings/tabs/voice/voiceDsp.ts");
test("profiles survive JSON persistence and remain separate by account; active capture is never stored", () => {
    const profiles = {};
    const a = "123456789012345678", b = "987654321098765432";
    const first = { ...prefs.DEFAULT_VOICE_PREFERENCES, preset: "robot", eq: { low: 4, mid: -2, high: 1 }, inputDeviceId: "physical", callOutputDeviceId: "virtual", sendToCall: true, active: true };
    prefs.saveVoiceProfile(profiles, a, first);
    prefs.saveVoiceProfile(profiles, b, { ...prefs.DEFAULT_VOICE_PREFERENCES, preset: "feminine" });
    const saved = JSON.parse(JSON.stringify(profiles));
    assert.equal(prefs.loadVoiceProfile(saved, a).preset, "robot");
    assert.equal(prefs.loadVoiceProfile(saved, b).preset, "feminine");
    assert.equal(saved[a].active, undefined);
    assert.deepEqual(saved[a].eq, { low: 4, mid: -2, high: 1 });
    assert.equal(prefs.loadVoiceProfile(saved, null).preset, "natural");
    assert.throws(() => prefs.saveVoiceProfile(profiles, "", first));
});
test("malformed preferences clamp EQ, reject unsupported modes and do not arm capture", () => {
    const clean = prefs.normalizeVoicePreferences({ preset: "wrong", eq: { low: 400, mid: NaN, high: -400 }, djBass: "yes", active: true });
    assert.equal(clean.preset, "natural");
    assert.deepEqual(clean.eq, { low: 12, mid: 0, high: -12 });
    assert.equal(clean.djBass, false);
    assert.equal(clean.active, undefined);
});
function environment({ rejectSink = false, pendingMic = false } = {}) {
    const events = [], connections = [];
    const originals = new Map(["navigator", "AudioContext", "document"].map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
    const track = () => Object.assign(new EventTarget(), { kind: "audio", readyState: "live", stopped: false, stop() { this.stopped = true; this.readyState = "ended"; } });
    const micTrack = track(), outTrack = track();
    const stream = t => ({ getTracks: () => [t], getAudioTracks: () => [t] });
    const param = () => ({ value: 0, cancelScheduledValues() {}, setValueAtTime() {}, setTargetAtTime() {} });
    const node = name => ({ name, gain: param(), frequency: param(), Q: param(), playbackRate: param(), delayTime: param(), threshold: param(), knee: param(), ratio: param(), attack: param(), release: param(), connect(target) { connections.push([name, target.name]); return target; }, disconnect() {}, start() {}, stop() {}, getFloatTimeDomainData(buffer) { buffer.fill(0.25); } });
    let context;
    class MockAudioContext {
        constructor() { context = this; this.currentTime = 0; this.sampleRate = 48000; this.state = "running"; this.destination = node("speakers"); }
        async resume() {}
        async close() { this.state = "closed"; events.push("closed"); }
        createGain() { return node("gain"); }
        createWaveShaper() { return node("limiter"); }
        createBiquadFilter() { return node("filter"); }
        createOscillator() { return node("oscillator"); }
        createDynamicsCompressor() { return node("compressor"); }
        createBufferSource() { return node("buffer-source"); }
        createChannelSplitter() { return node("splitter"); }
        createDelay() { return node("delay"); }
        createBuffer(channels, frames) { const data = Array.from({ length: channels }, () => new Float32Array(frames)); return { getChannelData: channel => data[channel] }; }
        createMediaStreamSource() { return node("microphone"); }
        createAnalyser() { return node("analyser"); }
        createMediaStreamDestination() { return { ...node("virtual-destination"), stream: stream(outTrack) }; }
    }
    const audio = { srcObject: null, async setSinkId(id) { events.push("sink:" + id); if (rejectSink) throw Error("sink missing"); }, async play() { events.push("play"); assert.ok(this.srcObject); }, pause() { events.push("pause"); } };
    let resolveMic, constraints;
    const devices = Object.assign(new EventTarget(), {
        getUserMedia(value) { constraints = value; return pendingMic ? new Promise(resolve => { resolveMic = resolve; }) : Promise.resolve(stream(micTrack)); },
        async enumerateDevices() { return [{ kind: "audiooutput", deviceId: "virtual-output" }]; }
    });
    for (const [key, value] of Object.entries({ navigator: { mediaDevices: devices }, AudioContext: MockAudioContext, document: { createElement: () => audio } })) Object.defineProperty(globalThis, key, { configurable: true, value });
    return { events, connections, micTrack, outTrack, audio, get constraints() { return constraints; }, get context() { return context; }, resolveMic: () => resolveMic(stream(micTrack)), restore() { for (const [key, descriptor] of originals) { if (descriptor) Object.defineProperty(globalThis, key, descriptor); else delete globalThis[key]; } } };
}
test("processed audio reaches the chosen virtual destination; sink is selected before playback and close releases everything", async () => {
    const env = environment();
    try {
        const handle = await startVoicePreview(prefs.DEFAULT_VOICE_PREFERENCES, undefined, undefined, { inputDeviceId: "physical-mic", callOutputDeviceId: "virtual-output" });
        assert.equal(env.constraints.audio.deviceId.exact, "physical-mic");
        assert.ok(env.connections.some(([from, to]) => from === "limiter" && to === "virtual-destination"));
        assert.deepEqual(env.events.slice(0, 2), ["sink:virtual-output", "play"]);
        assert.equal(handle.readMeter(), 0.25);
        await handle.close(); await handle.close();
        assert.ok(env.micTrack.stopped && env.outTrack.stopped);
        assert.equal(env.audio.srcObject, null);
        assert.equal(env.context.state, "closed");
    } finally { env.restore(); }
});
test("unavailable virtual output fails closed instead of using the default speakers", async () => {
    const env = environment({ rejectSink: true });
    try {
        await assert.rejects(startVoicePreview(prefs.DEFAULT_VOICE_PREFERENCES, undefined, undefined, { inputDeviceId: "physical", callOutputDeviceId: "virtual-output" }), /sink missing/);
        assert.ok(!env.events.includes("play"));
        assert.ok(env.micTrack.stopped && env.outTrack.stopped);
    } finally { env.restore(); }
});
test("cancel before microphone permission resolves releases late microphone tracks", async () => {
    const env = environment({ pendingMic: true });
    try {
        const abort = new AbortController();
        const opening = startVoicePreview(prefs.DEFAULT_VOICE_PREFERENCES, abort.signal);
        abort.abort();
        env.resolveMic();
        await assert.rejects(opening, { name: "AbortError" });
        assert.ok(env.micTrack.stopped);
        assert.equal(env.context.state, "closed");
    } finally { env.restore(); }
});

