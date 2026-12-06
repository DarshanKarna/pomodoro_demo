// Pure session math: the whole session is one timeline, so a hidden tab never drifts.
function buildPhases(s) {
  return [
    { kind: "focus", sec: s.focus * 60 },
    { kind: "break", sec: s.brk * 60 },
    { kind: "focus", sec: s.focus * 60 },
  ];
}

function totalSec(phases) {
  return phases.reduce((t, p) => t + p.sec, 0);
}

// Where is `elapsed` seconds on the timeline?
function locate(phases, elapsed) {
  let start = 0;
  for (let i = 0; i < phases.length; i++) {
    const p = phases[i];
    if (elapsed < start + p.sec) {
      return { index: i, kind: p.kind, start, into: elapsed - start, left: start + p.sec - elapsed, done: false };
    }
    start += p.sec;
  }
  return { index: phases.length, kind: "done", start, into: 0, left: 0, done: true };
}

// Seconds spent in focus phases up to `elapsed`.
function focusSec(phases, elapsed) {
  let start = 0, sum = 0;
  for (const p of phases) {
    if (p.kind === "focus") sum += Math.min(Math.max(elapsed - start, 0), p.sec);
    start += p.sec;
  }
  return sum;
}

if (typeof module !== "undefined") module.exports = { buildPhases, totalSec, locate, focusSec };
