/*
 * OraculoX, based on Endcord.
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

export type VoicePreset = "natural" | "radio" | "robot" | "feminine" | "masculine";

export interface VoiceEq {
    low: number;
    mid: number;
    high: number;
}

export interface VoiceSettings {
    preset: VoicePreset;
    djBass: boolean;
    djBassAmount?: number;
    eq: VoiceEq;
    monitor: boolean;
}

export interface VoicePreview {
    setSettings(settings: VoiceSettings): void;
    readMeter(): number;
    close(): Promise<void>;
}

export interface VoiceDevices {
    inputDeviceId: string;
    callOutputDeviceId?: string;
}

export const EQ_MIN_DB = -12;
export const EQ_MAX_DB = 12;
export function safeDjAmount(value: number | undefined): number {
    return typeof value === "number" && Number.isFinite(value) ? Math.max(0, Math.min(100, value)) : 70;
}

export const DEFAULT_VOICE_SETTINGS: VoiceSettings = {
    preset: "natural",
    djBass: false,
    eq: { low: 0, mid: 0, high: 0 },
    monitor: false
};

export function safeEqGain(gainDb: number): number {
    return Number.isFinite(gainDb) ? Math.max(EQ_MIN_DB, Math.min(EQ_MAX_DB, gainDb)) : 0;
}

/** Mic RMS, not an absolute loudness measurement. Returned level is bounded for rendering. */
export function meterRms(samples: ArrayLike<number>): number {
    if (!samples.length) return 0;
    let sum = 0;
    for (let i = 0; i < samples.length; i++) {
        const sample = samples[i];
        if (Number.isFinite(sample)) sum += sample * sample;
    }
    return Math.min(1, Math.sqrt(sum / samples.length));
}

export interface VoiceGraph {
    input: GainNode;
    output: AudioNode;
    setSound(settings: Pick<VoiceSettings, "eq" | "preset" | "djBass" | "djBassAmount">, immediate?: boolean): void;
    disconnect(): void;
}

type PresetParameters = {
    highPass: number;
    lowPass: number;
    robotWet: number;
    robotDry: number;
    carrier: number;
    semitones?: number;
};

const PRESETS: Record<VoicePreset, PresetParameters> = {
    natural: { highPass: 20, lowPass: 18000, robotWet: 0, robotDry: 1, carrier: 45 },
    radio: { highPass: 350, lowPass: 2700, robotWet: 0, robotDry: 1, carrier: 45 },
    robot: { highPass: 75, lowPass: 8000, robotWet: 0.8, robotDry: 0.2, carrier: 45 },
    feminine: { highPass: 65, lowPass: 18000, robotWet: 0, robotDry: 0, carrier: 45, semitones: 4 },
    masculine: { highPass: 35, lowPass: 14000, robotWet: 0, robotDry: 0, carrier: 45, semitones: -4 }
};

function adjust(param: AudioParam, value: number, now: number, immediate: boolean) {
    param.cancelScheduledValues(now);
    if (immediate) {
        param.setValueAtTime(value, now);
    } else {
        param.setTargetAtTime(value, now, 0.025);
    }
}

function filter(context: BaseAudioContext, type: BiquadFilterType, frequency: number, q?: number) {
    const biquad = context.createBiquadFilter();
    biquad.type = type;
    biquad.frequency.value = Math.min(frequency, context.sampleRate * 0.475);
    if (q !== undefined) biquad.Q.value = q;
    return biquad;
}

/** Two overlapping delay sweeps change pitch without changing the speaking rate. */
function pitchShifter(context: BaseAudioContext, input: AudioNode, output: AudioNode) {
    const frames = Math.round(context.sampleRate * 0.05);
    const sweep = frames / context.sampleRate;
    const curves = context.createBuffer(4, frames, context.sampleRate);
    const clock = context.createBufferSource();
    const splitter = context.createChannelSplitter(4);
    const level = context.createGain();
    const nodes: AudioNode[] = [clock, splitter, level];
    const depths: GainNode[] = [];
    level.gain.value = 0;
    level.connect(output);
    for (let head = 0; head < 2; head++) {
        const ramp = curves.getChannelData(head * 2);
        const envelope = curves.getChannelData(head * 2 + 1);
        for (let i = 0; i < frames; i++) {
            const phase = (i / frames + head / 2) % 1;
            ramp[i] = phase - 0.5;
            envelope[i] = Math.sin(Math.PI * phase) ** 2;
        }
        const delay = context.createDelay(0.1);
        const depth = context.createGain();
        const window = context.createGain();
        delay.delayTime.value = sweep / 2 + 0.002;
        window.gain.value = 0;
        depth.gain.value = 0;
        splitter.connect(depth, head * 2);
        depth.connect(delay.delayTime);
        splitter.connect(window.gain, head * 2 + 1);
        input.connect(delay).connect(window).connect(level);
        depths.push(depth);
        nodes.push(delay, depth, window);
    }
    clock.buffer = curves;
    clock.loop = true;
    clock.connect(splitter);
    clock.start();
    let lastPitch: number | undefined;
    return {
        set(semitones: number, now: number, immediate: boolean) {
            if (lastPitch === semitones) return;
            lastPitch = semitones;
            const slope = 1 - 2 ** (semitones / 12);
            adjust(clock.playbackRate, Math.abs(slope), now, immediate);
            for (const depth of depths) adjust(depth.gain, Math.sign(slope) * sweep, now, immediate);
            adjust(level.gain, semitones ? 1 : 0, now, immediate);
        },
        close() {
            clock.stop();
            for (const node of nodes) node.disconnect();
        }
    };
}

/** Audio-only graph. Callers choose an output explicitly; this never opens a device. */
export function createVoiceGraph(context: BaseAudioContext): VoiceGraph {
    const input = context.createGain();
    const output = context.createGain();
    const low = filter(context, "lowshelf", 180);
    const mid = filter(context, "peaking", 1000, 0.85);
    const high = filter(context, "highshelf", 3500);
    const hp = filter(context, "highpass", 20, 0.707);
    const lp = filter(context, "lowpass", 18000, 0.707);
    const dry = context.createGain();
    const wet = context.createGain();
    const ring = context.createGain();
    const carrier = context.createOscillator();
    const compressor = context.createDynamicsCompressor();
    const bass = filter(context, "lowshelf", 145);
    const body = filter(context, "peaking", 110, 0.8);
    const limiter = context.createWaveShaper();
    const curve = new Float32Array(8193);
    for (let i = 0; i < curve.length; i++) {
        const x = i * 2 / (curve.length - 1) - 1;
        const a = Math.abs(x);
        curve[i] = Math.sign(x) * (a <= 0.7 ? a : 0.7 + 0.25 * Math.tanh((a - 0.7) / 0.25));
    }
    limiter.curve = curve;
    limiter.oversample = "2x";
    compressor.threshold.value = -9;
    compressor.knee.value = 10;
    compressor.ratio.value = 8;
    compressor.attack.value = 0.004;
    compressor.release.value = 0.12;
    output.gain.value = 0.65;

    input.connect(low).connect(mid).connect(high).connect(hp).connect(lp);
    lp.connect(dry).connect(bass);
    lp.connect(ring).connect(wet).connect(bass);
    const pitch = pitchShifter(context, lp, bass);
    bass.connect(body).connect(compressor);
    compressor.connect(output).connect(limiter);
    carrier.type = "sine";
    ring.gain.value = 0;
    carrier.connect(ring.gain);
    carrier.start();

    let disconnected = false;
    function setSound(settings: Pick<VoiceSettings, "eq" | "preset" | "djBass" | "djBassAmount">, immediate = false) {
        if (disconnected) return;
        const preset = Object.hasOwn(PRESETS, settings.preset) ? PRESETS[settings.preset] : PRESETS.natural;
        const now = context.currentTime;
        pitch.set(preset.semitones ?? 0, now, immediate);
        const amount = settings.djBass ? safeDjAmount(settings.djBassAmount) / 100 : 0;
        adjust(bass.gain, 12 * amount, now, immediate);
        adjust(body.gain, 5 * amount, now, immediate);
        adjust(compressor.threshold, -9 - 6 * amount, now, immediate);
        adjust(output.gain, 0.65 - 0.2 * amount, now, immediate);
        adjust(low.gain, safeEqGain(settings.eq.low), now, immediate);
        adjust(mid.gain, safeEqGain(settings.eq.mid), now, immediate);
        adjust(high.gain, safeEqGain(settings.eq.high), now, immediate);
        adjust(hp.frequency, Math.min(preset.highPass, context.sampleRate * 0.475), now, immediate);
        adjust(lp.frequency, Math.min(preset.lowPass, context.sampleRate * 0.475), now, immediate);
        adjust(dry.gain, preset.robotDry, now, immediate);
        adjust(wet.gain, preset.robotWet, now, immediate);
        adjust(carrier.frequency, preset.carrier, now, immediate);
    }
    setSound(DEFAULT_VOICE_SETTINGS, true);

    return {
        input,
        output: limiter,
        setSound,
        disconnect() {
            if (disconnected) return;
            disconnected = true;
            carrier.stop();
            pitch.close();
            for (const node of [input, output, low, mid, high, hp, lp, dry, wet, ring, carrier, bass, body, compressor, limiter]) node.disconnect();
        }
    };
}

/**
 * Explicit microphone processing. Optional call output is a selected virtual
 * audio endpoint; Discord must use the corresponding virtual microphone.
 * Monitoring stays muted unless explicitly enabled in settings.
 */
export async function startVoicePreview(
    settings: VoiceSettings = DEFAULT_VOICE_SETTINGS,
    signal?: AbortSignal,
    onEnded?: () => void,
    devices?: VoiceDevices,
    providedContext?: AudioContext
): Promise<VoicePreview> {
    if (!navigator.mediaDevices?.getUserMedia || typeof AudioContext === "undefined") {
        throw new Error("O microfone ou o processamento de áudio não está disponível nesta janela.");
    }
    signal?.throwIfAborted();

    const context = providedContext ?? new AudioContext();
    let stream: MediaStream | undefined;
    let source: MediaStreamAudioSourceNode | undefined;
    let micMeter: AnalyserNode | undefined;
    let monitor: GainNode | undefined;
    let graph: VoiceGraph | undefined;
    let callDestination: MediaStreamAudioDestinationNode | undefined;
    let callAudio: HTMLAudioElement | undefined;
    let closure: Promise<void> | undefined;
    let audioTracks: MediaStreamTrack[] = [];
    let ended = false;
    const close = () => {
        if (closure) return closure;
        signal?.removeEventListener("abort", onAbort);
        navigator.mediaDevices.removeEventListener("devicechange", onDeviceChange);
        for (const track of audioTracks) track.removeEventListener("ended", onTrackEnded);
        source?.disconnect();
        micMeter?.disconnect();
        monitor?.disconnect();
        graph?.disconnect();
        if (callAudio) {
            callAudio.pause();
            callAudio.srcObject = null;
        }
        callDestination?.disconnect();
        callDestination?.stream.getTracks().forEach(track => track.stop());
        if (stream) for (const track of stream.getTracks()) track.stop();
        return closure = context.state === "closed" ? Promise.resolve() : context.close();
    };
    function onAbort() { void close().catch(() => { }); }
    async function onDeviceChange() {
        if (!devices?.callOutputDeviceId || closure) return;
        try {
            const listed = await navigator.mediaDevices.enumerateDevices();
            if (listed.some(device => device.kind === "audiooutput" && device.deviceId === devices.callOutputDeviceId)) return;
        } catch { /* A lost device must stop routing rather than fall back to speakers. */ }
        if (ended || closure) return;
        ended = true;
        void close().catch(() => {});
        onEnded?.();
    }
    function onTrackEnded() {
        if (ended || closure || audioTracks.some(track => track.readyState !== "ended")) return;
        ended = true;
        void close().catch(() => { });
        onEnded?.();
    }

    try {
        // Resume in the original click gesture, but surface resume errors only
        // after acquiring capture. The early catch also avoids unhandled rejection.
        const resume = context.resume().then(() => null, (error: unknown) => ({ error }));
        signal?.addEventListener("abort", onAbort, { once: true });
        stream = await navigator.mediaDevices.getUserMedia({
            audio: devices?.inputDeviceId ? { deviceId: { exact: devices.inputDeviceId } } : true,
            video: false
        });
        if (signal?.aborted) {
            // Cancellation can precede browser permission; release late tracks.
            for (const track of stream.getTracks()) track.stop();
            signal.throwIfAborted();
        }
        const resumeError = await resume;
        if (resumeError) throw resumeError.error;
        signal?.throwIfAborted();

        audioTracks = stream.getAudioTracks();
        if (!audioTracks.some(track => track.readyState === "live")) {
            throw new DOMException("No live microphone audio track.", "NotFoundError");
        }
        for (const track of audioTracks) track.addEventListener("ended", onTrackEnded);
        source = context.createMediaStreamSource(stream);
        micMeter = context.createAnalyser();
        micMeter.fftSize = 2048;
        const buffer = new Float32Array(micMeter.fftSize);
        monitor = context.createGain();
        monitor.gain.value = 0;
        graph = createVoiceGraph(context);
        // Configure the graph before connecting any audible output.
        graph.setSound(settings, true);
        source.connect(micMeter).connect(graph.input);
        graph.output.connect(monitor).connect(context.destination);
        if (devices?.callOutputDeviceId) {
            if (!devices.inputDeviceId || ["default", "communications"].includes(devices.inputDeviceId)
                || ["default", "communications"].includes(devices.callOutputDeviceId)) {
                throw new Error("Selecione um microfone fisico e uma saida virtual explicitos.");
            }
            callDestination = context.createMediaStreamDestination();
            callAudio = document.createElement("audio");
            if (typeof callAudio.setSinkId !== "function") throw new Error("Este cliente nao permite selecionar a saida de audio.");
            // Select the endpoint before any audio is attached or played.
            await callAudio.setSinkId(devices.callOutputDeviceId);
            signal?.throwIfAborted();
            callAudio.srcObject = callDestination.stream;
            graph.output.connect(callDestination);
            await callAudio.play();
            signal?.throwIfAborted();
            navigator.mediaDevices.addEventListener("devicechange", onDeviceChange);
        }
        // Snapshot variables; they are set above and are not reassigned.
        const activeMeter = micMeter;
        const activeGraph = graph;
        const activeMonitor = monitor;
        const setSettings = (next: VoiceSettings, immediate = false) => {
            if (closure) return;
            activeGraph.setSound(next, immediate);
            adjust(activeMonitor.gain, next.monitor ? 1 : 0, context.currentTime, immediate);
        };
        setSettings(settings, true);
        return {
            setSettings,
            readMeter() {
                if (closure) return 0;
                activeMeter.getFloatTimeDomainData(buffer);
                return meterRms(buffer);
            },
            close
        };
    } catch (error) {
        await close().catch(() => { });
        throw error;
    }
}
