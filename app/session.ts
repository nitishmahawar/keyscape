export const intro =
  "the quiet morning light falls across the open field as a gentle breeze moves through the tall grass and the world begins to wake beneath a clear blue sky";
const pool =
  "still bright earth air water place after under early time deep write dream look near far leave home open sound slow always river stone stream wind turn mind good down while day just when more little all back work well soft city song word small every world right long learn carry grow last light silent green need space read calm again find other run cloud blue move give hope walk away along voice high stand forest road warm first rain window beyond never where things before into make night after hand north mountain pass story begin great feel clear take sea wave watch horizon stars life each easy keep think through new close between and the a on in for with from to".split(
    " ",
  );
export const quotes = [
  "The journey of a thousand miles begins with a single step.",
  "There is nothing like staying at home for real comfort.",
  "All that we see or seem is but a dream within a dream.",
  "The little boat slipped out of the harbor just as the last streetlight went dark.",
  "A quiet room, a cup of tea, and a blank page are sometimes all you need.",
];
export function words() {
  return Array.from(
    { length: 140 },
    () => pool[Math.floor(Math.random() * pool.length)],
  ).join(" ");
}
export function session(target: string, seconds = 0, endless = false) {
  return {
    target,
    seconds,
    endless,
    typed: "",
    attempts: 0,
    errors: 0,
    correct: 0,
    start: null as number | null,
    elapsed: 0,
    done: false,
    intervals: [] as number[],
  };
}
export type Session = ReturnType<typeof session>;
type Action =
  { reset: Session } | { now: number; key?: string; extra?: string };
export function update(s: Session, a: Action): Session {
  if ("reset" in a) return a.reset;
  if (s.done) return s;
  const { key, now } = a;
  if (s.start === null && (!key || key === "Backspace")) return s;
  const start = s.start ?? now;
  const limit = s.seconds * 1000;
  const elapsed = Math.max(s.elapsed, now - start);
  const next = { ...s, start, elapsed };
  if (limit && elapsed >= limit) return { ...next, elapsed: limit, done: true };
  if (!key) return next;
  if (key === "Backspace") {
    const pos = s.typed.length - 1;
    if (pos >= 0) {
      next.correct -= Number(s.typed[pos] === s.target[pos]);
      next.typed = s.typed.slice(0, pos);
    }
    return next;
  }
  next.attempts++;
  const correct = s.target[s.typed.length] === key;
  if (correct) {
    next.correct++;
    const bin = Math.floor(elapsed / 5000);
    next.intervals = s.intervals.slice();
    next.intervals[bin] = (next.intervals[bin] ?? 0) + 1;
  } else next.errors++;
  next.typed += key;
  if (a.extra) next.target += " " + a.extra;
  next.done = !s.endless && !limit && next.typed.length === next.target.length;
  return next;
}
export function stats(s: Session) {
  const full = Math.floor(s.elapsed / 5000);
  const speeds = Array.from({ length: Math.ceil(s.elapsed / 5000) }, (_, i) =>
    Math.round(
      ((s.intervals[i] ?? 0) * 12000) /
        Math.max(1, Math.min(5000, s.elapsed - i * 5000)),
    ),
  );
  const bins = speeds.slice(0, full);
  const mean = bins.reduce((v, n) => v + n, 0) / (full || 1);
  const spread = Math.sqrt(
    bins.reduce((v, n) => v + (n - mean) ** 2, 0) / (full || 1),
  );
  return {
    wpm: s.elapsed ? Math.round((s.correct * 12000) / s.elapsed) : 0,
    accuracy: s.attempts ? Math.round(100 * (1 - s.errors / s.attempts)) : 100,
    consistency:
      full < 2 || !mean
        ? "Not enough data"
        : Math.round(100 * Math.max(0, 1 - spread / mean)) + "%",
    speeds,
  };
}
