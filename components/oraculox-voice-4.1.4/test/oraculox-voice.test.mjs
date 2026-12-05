import { strict as assert } from "node:assert";
import { test } from "node:test";

const target = process.env.VOICE_DSP_ENTRY || "../src/components/settings/tabs/voice/voiceDsp.ts";
const { DEFAULT_VOICE_SETTINGS, EQ_MAX_DB, EQ_MIN_DB, meterRms, safeEqGain } = await import(target);

test("voice level is RMS of signed amplitude and bounded", () => {
    assert.equal(meterRms([]), 0);
    assert.equal(meterRms([0.25, -0.25, 0.25, -0.25]), 0.25);
    assert.equal(meterRms([0, 1]), Math.sqrt(0.5));
    assert.equal(meterRms([5]), 1);
    assert.equal(meterRms([NaN, Infinity, -Infinity]), 0);
});

test("equalizer limits boosts and cuts, using neutral gain for invalid input", () => {
    assert.equal(safeEqGain(-20), EQ_MIN_DB);
    assert.equal(safeEqGain(20), EQ_MAX_DB);
    assert.equal(safeEqGain(2.5), 2.5);
    assert.equal(safeEqGain(Infinity), 0);
    assert.equal(safeEqGain(NaN), 0);
});

test("defaults never play microphone audio", () => {
    assert.deepEqual(DEFAULT_VOICE_SETTINGS, { preset: "natural", djBass: false, eq: { low: 0, mid: 0, high: 0 }, monitor: false });
});
