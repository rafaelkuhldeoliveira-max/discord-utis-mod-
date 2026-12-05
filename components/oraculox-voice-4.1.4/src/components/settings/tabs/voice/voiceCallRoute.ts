/* SPDX-License-Identifier: GPL-3.0-or-later */
export interface DiscordAudioDevice { id: string; name: string; }
export interface RouteDependencies {
    begin(): Promise<string>;
    stop(token: string): Promise<void>;
    heartbeat(token: string): Promise<boolean>;
    inputs(): DiscordAudioDevice[];
    input(): string;
    output(): string;
    outputs(): DiscordAudioDevice[];
    select(id: string): void;
}
export const isMainVoicemeeterInput = (name: string) => /^Voicemeeter Input(?:\s*\(|$)/i.test(name);
export const isVoicemeeterB1 = (name: string) => /^Voicemeeter (?:Out B1|Output)(?:\s*\(|$)/i.test(name);
export function uniqueDevice<T>(devices: T[], matches: (device: T) => boolean, label: string): T {
    const matched = devices.filter(matches);
    if (matched.length !== 1) throw new Error(`${label}: ${matched.length ? "mais de um dispositivo encontrado" : "dispositivo nao encontrado"}. Reinicie o Discord apos instalar o Voicemeeter.`);
    return matched[0];
}
/** Configure first, start DSP second, switch Discord last. Disposal restores only our selection. */
export async function prepareCallRoute(deps: RouteDependencies, devices: MediaDeviceInfo[], signal: AbortSignal) {
    const sink = uniqueDevice(devices, d => d.kind === "audiooutput" && !["default", "communications"].includes(d.deviceId) && isMainVoicemeeterInput(d.label), "Entrada do Voicemeeter");
    const target = uniqueDevice(deps.inputs(), d => isVoicemeeterB1(d.name), "Microfone B1 do Discord");
    const output = deps.outputs().find(d => d.id === deps.output());
    if (!output || ["default", "communications"].includes(output.id) || /voicemeeter/i.test(output.name)) throw new Error("Escolha seus fones ou alto-falantes fisicos como saida do Discord antes de ativar, para nao reenviar a chamada ao microfone.");
    signal.throwIfAborted();
    const token = await deps.begin();
    const previous = deps.input();
    let selected = false;
    let closing: Promise<void> | undefined;
    function close() {
        return closing ??= (async () => {
            try { if (selected && deps.input() === target.id) deps.select(previous); }
            finally { await deps.stop(token); }
        })();
    }
    try {
        signal.throwIfAborted();
        return {
            sinkId: sink.deviceId,
            async activate() {
                signal.throwIfAborted();
                selected = true;
                deps.select(target.id);
                for (let i = 0; i < 20; i++) {
                    signal.throwIfAborted();
                    if (deps.input() === target.id) return;
                    await new Promise(resolve => setTimeout(resolve, 50));
                }
                throw new Error("O Discord nao confirmou a troca do microfone para B1.");
            },
            async healthy() {
                return !closing && deps.input() === target.id && deps.output() === output.id && await deps.heartbeat(token);
            },
            close
        };
    } catch (error) { await close(); throw error; }
}
