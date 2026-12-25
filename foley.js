// Non-musical sound effects, timed to picture cuts. Deterministic noise
// through two low-pass filters gives the air rush a moving bandwidth.
export function foley(ctx, seconds, cuts) {
  const rate = 48000,
    buffer = ctx.createBuffer(1, rate * seconds, rate);
  const out = buffer.getChannelData(0);
  let seed = 311;
  for (let j = 0; j < cuts.length - 1; j++) {
    const final = j === cuts.length - 2;
    const at = Math.round(rate * cuts[j] * seconds);
    const span = j === 0 ? 0.85 : final ? 0.58 : 0.24 + (j % 3) * 0.075;
    let low = 0,
      air = 0;
    for (let i = -Math.floor(rate * span); i < rate * 1.6; i++) {
      const t = i / rate,
        k = i + at;
      if (k < 0 || k >= out.length) continue;
      const x =
        (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2147483648 - 1;
      const env = t < 0 ? (1 + t / span) ** 3 : Math.exp(-t * (final ? 5 : 10));
      low += 0.032 * (x - low);
      air += (0.05 + 0.43 * env) * (x - air);
      out[k] += env * (low * 1.22 + (air - low) * 0.26);
      if (t >= 0) {
        const body = Math.sin(
          2 * Math.PI * (43 * t + 2.7 * (1 - Math.exp(-45 * t))),
        );
        out[k] +=
          (final ? 0.64 : 0.43) * body * Math.exp(-t * (final ? 4 : 9)) +
          x * 0.2 * Math.exp(-t * 170);
      }
    }
  }
  return buffer;
}
