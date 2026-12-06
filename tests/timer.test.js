// Run: node tests/timer.test.js
const assert = require("node:assert");
const { buildPhases, totalSec, locate, focusSec } = require("../timer.js");

const ph = buildPhases({ focus: 25, brk: 5 });
assert.deepStrictEqual(ph.map((p) => p.kind), ["focus", "break", "focus"]);
assert.strictEqual(totalSec(ph), 55 * 60);

assert.deepStrictEqual(locate(ph, 0), { index: 0, kind: "focus", start: 0, into: 0, left: 1500, done: false });
assert.strictEqual(locate(ph, 1499).left, 1);
assert.strictEqual(locate(ph, 1500).kind, "break"); // exact boundary belongs to the next phase
assert.strictEqual(locate(ph, 1800).index, 2);
assert.strictEqual(locate(ph, 3300).done, true);

assert.strictEqual(focusSec(ph, 600), 600);
assert.strictEqual(focusSec(ph, 1700), 1500); // break time is not study time
assert.strictEqual(focusSec(ph, 1900), 1600);
assert.strictEqual(focusSec(ph, 99999), 3000);

console.log("timer tests passed");
