/* OraculoX voice preferences. SPDX-License-Identifier: GPL-3.0-or-later */
import { DEFAULT_VOICE_SETTINGS, safeEqGain, safeDjAmount } from "./voiceDsp";
import type { VoiceSettings } from "./voiceDsp";

export interface VoicePreferences extends VoiceSettings {
    inputDeviceId: string;
    callOutputDeviceId: string;
    sendToCall: boolean;
}
export function normalizeVoicePreferences(value?: Partial<VoicePreferences> | null): VoicePreferences {
    const preset = value?.preset;
    return {
        preset: ["natural", "feminine", "masculine", "radio", "robot"].includes(preset ?? "") ? preset! : "natural",
        eq: { low: safeEqGain(value?.eq?.low ?? 0), mid: safeEqGain(value?.eq?.mid ?? 0), high: safeEqGain(value?.eq?.high ?? 0) },
        djBass: value?.djBass === true,
        djBassAmount: safeDjAmount(value?.djBassAmount),
        monitor: value?.monitor === true,
        inputDeviceId: typeof value?.inputDeviceId === "string" ? value.inputDeviceId.slice(0, 256) : "",
        callOutputDeviceId: typeof value?.callOutputDeviceId === "string" ? value.callOutputDeviceId.slice(0, 256) : "",
        sendToCall: value?.sendToCall === true
    };
}
export const DEFAULT_VOICE_PREFERENCES = normalizeVoicePreferences(DEFAULT_VOICE_SETTINGS);
export function loadVoiceProfile(profiles: Record<string, VoicePreferences>, userId: string | null) {
    return normalizeVoicePreferences(userId ? profiles[userId] : null);
}
export function saveVoiceProfile(profiles: Record<string, VoicePreferences>, userId: string, value: VoicePreferences) {
    if (!/^[0-9]{17,20}$/.test(userId)) throw new Error("Conta do Discord invalida.");
    profiles[userId] = normalizeVoicePreferences(value);
}
export function isVirtualAudioDevice(label: string) {
    return /voicemeeter|vb-audio|cable (?:input|output)|virtual.*(?:audio|cable)/i.test(label);
}

