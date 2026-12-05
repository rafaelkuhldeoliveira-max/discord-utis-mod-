import { strict as assert } from "node:assert";
import { test } from "node:test";
import { prepareCallRoute, isMainVoicemeeterInput, isVoicemeeterB1 } from "../src/components/settings/tabs/voice/voiceCallRoute.ts";
import { safeDjAmount } from "../src/components/settings/tabs/voice/voiceDsp.ts";

function environment() {
    const events = [];
    let input = "physical", output = "headphones";
    const deps = {
        async begin() { events.push("configure"); return "session"; },
        async stop(token) { assert.equal(token, "session"); events.push("restore"); },
        async heartbeat() { return true; },
        inputs: () => [{ id: "physical", name: "Microphone" }, { id: "native-b1", name: "Voicemeeter Out B1 (VB-Audio Voicemeeter VAIO)" }],
        outputs: () => [{ id: "headphones", name: "Headphones" }],
        input: () => input, output: () => output,
        select(id) { events.push("select:" + id); input = id; }
    };
    const devices = [{ kind: "audiooutput", label: "Voicemeeter Input (VB-Audio Voicemeeter VAIO)", deviceId: "web-main" }];
    return { deps, events, devices, setInput: id => { input = id; }, setOutput: id => { output = id; } };
}
test("routing uses separate native and browser IDs and restores on stop", async () => {
    const e = environment();
    const route = await prepareCallRoute(e.deps, e.devices, new AbortController().signal);
    assert.equal(route.sinkId, "web-main");
    assert.deepEqual(e.events, ["configure"]);
    await route.activate();
    assert.equal(await route.healthy(), true);
    await route.close(); await route.close();
    assert.deepEqual(e.events, ["configure", "select:native-b1", "select:physical", "restore"]);
});
test("manual input change is preserved; output change invalidates the route", async () => {
    const e = environment();
    const route = await prepareCallRoute(e.deps, e.devices, new AbortController().signal);
    await route.activate();
    e.setOutput("other"); assert.equal(await route.healthy(), false);
    e.setInput("manual"); await route.close();
    assert.equal(e.deps.input(), "manual");
    assert.equal(e.events.filter(x => x === "restore").length, 1);
});
test("cancellation during native startup restores without switching Discord", async () => {
    const e = environment(), abort = new AbortController();
    e.deps.begin = async () => { abort.abort(); return "session"; };
    await assert.rejects(prepareCallRoute(e.deps, e.devices, abort.signal), { name: "AbortError" });
    assert.deepEqual(e.events, ["restore"]);
});
test("missing or duplicate endpoints never start native configuration", async () => {
    const e = environment();
    await assert.rejects(prepareCallRoute(e.deps, [], new AbortController().signal), /nao encontrado/);
    await assert.rejects(prepareCallRoute(e.deps, [...e.devices, ...e.devices], new AbortController().signal), /mais de um/);
    assert.deepEqual(e.events, []);
});
test("virtual output of Discord is refused to prevent feeding a call back into itself", async () => {
    const e = environment();
    e.deps.outputs = () => [{ id: "headphones", name: "Voicemeeter Input" }];
    await assert.rejects(prepareCallRoute(e.deps, e.devices, new AbortController().signal), /fisicos/);
    assert.deepEqual(e.events, []);
});
test("endpoint matching excludes AUX, VAIO3, defaults and hardware strips", () => {
    assert.equal(isMainVoicemeeterInput("Voicemeeter Input (VB-Audio)"), true);
    for (const name of ["Voicemeeter AUX Input", "Voicemeeter VAIO3 Input", "Voicemeeter In 1", "Default - Voicemeeter Input"]) assert.equal(isMainVoicemeeterInput(name), false);
    assert.equal(isVoicemeeterB1("Voicemeeter Output (VB-Audio)"), true);
    assert.equal(isVoicemeeterB1("Voicemeeter Out B2 (VB-Audio)"), false);
});
test("DJ intensity rejects nonfinite and out-of-range persisted values", () => {
    assert.equal(safeDjAmount(undefined), 70); assert.equal(safeDjAmount(NaN), 70);
    assert.equal(safeDjAmount(Infinity), 70); assert.equal(safeDjAmount(-10), 0);
    assert.equal(safeDjAmount(200), 100); assert.equal(safeDjAmount(43), 43);
});
