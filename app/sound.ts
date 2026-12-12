import { useEffect, useRef, useState } from "react";

type Pack = {
  buffer: AudioBuffer;
  definitions: Record<string, { timing: number[][] }>;
  name: string;
};
export function useSwitch(name: string, volume: number) {
  const context = useRef<AudioContext | null>(null);
  const pack = useRef<Pack | null>(null);
  const [status, setStatus] = useState("loading");
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    const abort = new AbortController();
    async function load() {
      setStatus("loading");
      const ctx = (context.current ??= new AudioContext({
        latencyHint: "interactive",
      }));
      const get = async (ext: string) => {
        const r = await fetch("/sounds/" + name + ext, {
          signal: abort.signal,
        });
        if (!r.ok) throw Error("Audio unavailable");
        return r;
      };
      const [config, buffer] = await Promise.all([
        get(".json").then((r) => r.json()),
        get(".ogg")
          .then((r) => r.arrayBuffer())
          .then((data) => ctx.decodeAudioData(data)),
      ]);
      if (abort.signal.aborted) return;
      pack.current = { name, buffer, definitions: config.definitions };
      setStatus("ready");
    }
    load().catch(() => {
      if (!abort.signal.aborted) setStatus("error");
    });
    return () => abort.abort();
  }, [name, retry]);
  useEffect(
    () => () => {
      void context.current?.close();
      context.current = null;
    },
    [],
  );
  function play(code: string, up = false, delay = 0) {
    const ctx = context.current;
    if (!ctx) return;
    if (ctx.state === "suspended") void ctx.resume().catch(() => {});
    const p = pack.current;
    if (!p || p.name !== name || !volume) return;
    const [from, end] = (p.definitions[code] ?? p.definitions.KeyA).timing[+up];
    const src = ctx.createBufferSource(),
      gain = ctx.createGain();
    src.buffer = p.buffer;
    const time = ctx.currentTime + delay,
      duration = (end - from) / 1000;
    gain.gain.setValueAtTime(volume / 100, time);
    gain.gain.setValueAtTime(volume / 100, time + duration * 0.93);
    gain.gain.linearRampToValueAtTime(0, time + duration);
    src.connect(gain).connect(ctx.destination);
    src.start(time, from / 1000, duration);
  }
  return { play, status, retry: () => setRetry((n) => n + 1) };
}
