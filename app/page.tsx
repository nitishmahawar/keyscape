"use client";
import {
  useEffect,
  useLayoutEffect,
  useReducer,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  AudioLines,
  ChevronDown,
  Keyboard as Board,
  Leaf,
  Maximize,
  Minimize,
  Palette,
  Play,
  RotateCcw,
  Settings2,
  Timer,
  Volume2,
  VolumeX,
  WholeWord,
  Quote,
  TextCursorInput,
  X,
  Check,
} from "lucide-react";
import { Keyboard, character } from "./keyboard";
import { useSwitch } from "./sound";
import {
  intro,
  quotes,
  session,
  stats,
  update,
  words,
  type Session,
} from "./session";

const themes = ["Midnight", "Retro", "Matcha", "Sakura", "Carbon", "Arctic"];
const switches = ["brown", "blue", "red"];
const layouts = ["60%", "75%", "TKL"];
const contents = ["Words", "Quotes", "Custom"];
const defaults = {
  theme: "Midnight",
  layout: "75%",
  sound: "brown",
  volume: 65,
  muted: false,
  mode: "Zen",
  duration: 30,
};
type Preferences = typeof defaults;
const soundName = (s: string) => "Cherry MX " + s[0].toUpperCase() + s.slice(1);
function saved() {
  try {
    const p = JSON.parse(localStorage.getItem("keyscape") || "{}");
    const prefs = { ...defaults };
    if (themes.includes(p.theme)) prefs.theme = p.theme;
    if (layouts.includes(p.layout)) prefs.layout = p.layout;
    if (switches.includes(p.sound)) prefs.sound = p.sound;
    if ([15, 30, 60, 120].includes(p.duration)) prefs.duration = p.duration;
    if (p.mode === "Speed test") prefs.mode = p.mode;
    if (typeof p.muted === "boolean") prefs.muted = p.muted;
    if (typeof p.volume === "number" && p.volume >= 0 && p.volume <= 100)
      prefs.volume = p.volume;
    return prefs;
  } catch {
    return defaults;
  }
}
function Prompt({ s }: { s: Session }) {
  const box = useRef<HTMLDivElement>(null);
  const pos = s.typed.length;
  // Keep existing line breaks stable as the caret crosses words.
  const start = Math.max(0, Math.floor(pos / 800) * 800 - 240);
  useLayoutEffect(() => {
    const wrap = box.current!;
    function track() {
      const caret = wrap.querySelector<HTMLElement>(".caret");
      if (caret) {
        const line = parseFloat(getComputedStyle(wrap).lineHeight);
        wrap.scrollTop = Math.max(
          0,
          Math.round(caret.offsetTop / line - 1) * line,
        );
      }
    }
    track();
    const observer = new ResizeObserver(track);
    observer.observe(wrap);
    return () => observer.disconnect();
  }, [pos, s.target]);
  return (
    <div
      className="prompt"
      ref={box}
      aria-label="Text to type"
      data-nosnippet=""
    >
      {s.target
        .slice(start, pos + 380)
        .split("")
        .map((c, i) => {
          const n = start + i;
          return (
            <span
              key={n}
              className={
                pos === n
                  ? "caret"
                  : n >= pos
                    ? ""
                    : s.typed[n] === c
                      ? "correct"
                      : "wrong"
              }
            >
              {c}
            </span>
          );
        })}
    </div>
  );
}
function Results({ s }: { s: Session }) {
  const { wpm, accuracy, consistency, speeds } = stats(s);
  const high = Math.max(1, ...speeds);
  const points = [0, ...speeds]
    .map((v, i) =>
      [(i * 500) / Math.max(1, speeds.length), 86 - (v / high) * 80].join(","),
    )
    .join(" ");
  return (
    <>
      <h2>Test results</h2>
      <div className="metrics">
        {[
          [wpm, "WPM"],
          [accuracy + "%", "Accuracy"],
          [s.errors, "Errors"],
          [consistency, "Consistency"],
        ].map(([v, k]) => (
          <div key={k}>
            <strong>{v}</strong>
            {k}
          </div>
        ))}
      </div>
      <svg
        className="chart"
        viewBox="0 0 500 90"
        role="img"
        aria-label={"Speed in WPM: " + speeds.join(", ")}
      >
        <polygon
          points={"0,90 " + points + " 500,90"}
          fill="currentColor"
          opacity=".09"
        />
        <polyline
          points={points}
          stroke="currentColor"
          strokeWidth="2"
          fill="none"
        />
      </svg>
      <small>Typing speed · {(s.elapsed / 1000).toFixed(1)} seconds</small>
    </>
  );
}
export default function Home() {
  const [prefs, setPrefs] = useState(defaults);
  const { theme, layout, sound, mode, duration, volume, muted } = prefs;
  const [content, setContent] = useState("Words");
  const [s, dispatch] = useReducer(update, session(intro, 0, true));
  const [menu, setMenu] = useState("");
  const [custom, setCustom] = useState("");
  const [draft, setDraft] = useState("");
  const [held, setHeld] = useState(new Set<string>());
  const [caps, setCaps] = useState(false);
  const [sticky, setSticky] = useState(false);
  const [full, setFull] = useState(false);
  const [ready, setReady] = useState(false);
  const modal = useRef<HTMLDialogElement>(null);
  const pressed = useRef(new Set<string>());
  const zen = mode === "Zen",
    timed = !zen && content === "Words";
  const audio = useSwitch(sound, muted ? 0 : volume);
  const result = s.done;
  const dialog = result || menu === "Settings" || menu === "Custom";
  const mute = () =>
    setPrefs((p) => ({ ...p, muted: !p.muted, volume: p.volume || 65 }));
  function reset(type = content, next = prefs, target?: string) {
    const text =
      target ??
      (type === "Words"
        ? words()
        : type === "Custom"
          ? custom.trim().replace(/\s+/g, " ")
          : quotes[(quotes.indexOf(s.target) + 1) % quotes.length]);
    dispatch({
      reset: session(
        text,
        type === "Words" && next.mode !== "Zen" ? next.duration : 0,
        type === "Words",
      ),
    });
    setContent(type);
    setMenu("");
    setSticky(false);
    setCaps(false);
  }
  function change(p: Partial<Preferences>) {
    const next = { ...prefs, ...p };
    setPrefs(next);
    if (p.mode || p.duration) reset(content, next, s.target);
  }
  useEffect(() => {
    const p = saved();
    queueMicrotask(() => {
      setPrefs(p);
      setReady(true);
      dispatch({
        reset: session(intro, p.mode === "Zen" ? 0 : p.duration, true),
      });
    });
    const resize = () => setFull(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", resize);
    return () => document.removeEventListener("fullscreenchange", resize);
  }, []);
  useEffect(() => {
    if (ready)
      try {
        localStorage.setItem("keyscape", JSON.stringify(prefs));
      } catch {}
  }, [prefs, ready]);
  useEffect(() => {
    if (dialog) {
      modal.current?.showModal();
      if (menu === "Custom" && !result)
        modal.current?.querySelector("textarea")?.focus();
    } else modal.current?.close();
  }, [dialog, menu, result]);
  useEffect(() => {
    if (!timed || s.start === null || s.done) return;
    const id = setInterval(() => dispatch({ now: performance.now() }), 100);
    return () => clearInterval(id);
  }, [timed, s.start, s.done]);
  // Use one repeat clock for physical keys and pointers. Only the initial
  // press and final release should trigger the switch sound and animation.
  const deleting = held.has("Backspace") && !dialog && s.typed.length > 0;
  useEffect(() => {
    if (!deleting) return;
    function repeat() {
      if (!pressed.current.has("Backspace")) return;
      dispatch({ key: "Backspace", now: performance.now() });
      timer = window.setTimeout(repeat, 45);
    }
    let timer = window.setTimeout(repeat, 350);
    return () => window.clearTimeout(timer);
  }, [deleting]);
  function press(code: string, key?: string) {
    if (dialog || pressed.current.has(code)) return;
    setMenu("");
    pressed.current.add(code);
    setHeld(new Set(pressed.current));
    audio.play(code);
    if (code === "Enter" || code === "NumpadEnter") {
      reset(content, prefs, s.target);
      return;
    }
    if (key === undefined) {
      if (code === "CapsLock") setCaps((c) => !c);
      if (code.startsWith("Shift")) setSticky((v) => !v);
      key = character(
        code,
        sticky ||
          pressed.current.has("ShiftLeft") ||
          pressed.current.has("ShiftRight"),
        caps,
      );
      if (key) setSticky(false);
    }
    if (key && (key.length === 1 || key === "Backspace")) {
      const extra =
        key !== "Backspace" &&
        s.endless &&
        s.target.length - s.typed.length < 340
          ? words()
          : undefined;
      dispatch({ key, now: performance.now(), extra });
    }
  }
  function release(code: string) {
    if (!pressed.current.delete(code)) return;
    setHeld(new Set(pressed.current));
    audio.play(code, true);
  }
  useEffect(() => {
    function down(e: KeyboardEvent) {
      if (dialog || e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return;
      if (e.key === "Escape") setMenu("");
      if (e.key === "Tab") return;
      if (e.target instanceof HTMLInputElement && e.key.startsWith("Arrow"))
        return;
      if (
        e.target instanceof HTMLButtonElement &&
        ["Enter", " "].includes(e.key)
      )
        return;
      if (e.key === "Enter") e.preventDefault();
      if (e.key.length === 1 || e.key === "Backspace") e.preventDefault();
      if (!e.repeat) press(e.code, e.key);
    }
    function up(e: KeyboardEvent) {
      release(e.code);
    }
    function clear() {
      pressed.current.clear();
      setHeld(new Set());
      setSticky(false);
    }
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", clear);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", clear);
    };
  });
  const preview = () => {
    audio.play("KeyA");
    audio.play("KeyA", true, 0.1);
  };
  const slider = (
    <input
      type="range"
      min="0"
      max="100"
      aria-label="Volume"
      value={muted ? 0 : volume}
      style={{
        background:
          "linear-gradient(to right,var(--accent) " +
          (muted ? 0 : volume) +
          "%,var(--edge) 0)",
      }}
      onChange={(e) => change({ volume: +e.target.value, muted: false })}
    />
  );
  const volumeControl = (
    <div className="volume">
      <button title={muted || !volume ? "Unmute" : "Mute"} onClick={mute}>
        {muted || !volume ? <VolumeX /> : <Volume2 />}
      </button>
      {slider}
    </div>
  );
  function dropdown(
    title: string,
    icon: ReactNode,
    value: string,
    items: string[],
    select: (v: string) => void,
  ) {
    const open = menu === title;
    return (
      <div className="drop">
        <button
          title={title}
          aria-expanded={open}
          onClick={() => setMenu(open ? "" : title)}
        >
          {icon}
          {value}
          <ChevronDown className="chevron" />
        </button>
        {open && (
          <div className="options">
            {items.map((v) => (
              <button
                key={v}
                className={value === v ? "selected" : ""}
                onClick={() => {
                  setMenu("");
                  select(v);
                }}
              >
                {title === "Theme" && <i data-theme={v} />}
                {v}
                {v === value && <Check />}
              </button>
            ))}
            {title === "Switch" && (
              <button
                onClick={preview}
                disabled={audio.status !== "ready" || muted || !volume}
              >
                <Play />
                Preview sound
              </button>
            )}
          </div>
        )}
      </div>
    );
  }
  const { wpm, accuracy } = stats(s);
  return (
    <main
      data-theme={theme}
      onPointerDown={(e) => {
        if (!dialog && !(e.target as HTMLElement).closest(".drop")) setMenu("");
        if ((e.target as HTMLElement).closest("button") && !dialog) {
          e.preventDefault();
          (document.activeElement as HTMLElement)?.blur();
        }
      }}
    >
      <header>
        <h1>Keyscape</h1>
        <div className="actions">
          {volumeControl}
          <b />
          <button
            title={full ? "Exit fullscreen" : "Fullscreen"}
            onClick={() =>
              full
                ? document.exitFullscreen()
                : document.documentElement.requestFullscreen()
            }
          >
            {full ? <Minimize /> : <Maximize />}
          </button>
          <button title="Settings" onClick={() => setMenu("Settings")}>
            <Settings2 />
          </button>
        </div>
      </header>
      <section
        className="workspace"
        aria-label="Typing practice and speed test"
      >
        <div className="toolbar">
          {["Zen", "Speed test"].map((v, i) => (
            <button
              key={v}
              aria-pressed={mode === v}
              onClick={() => {
                if (v !== mode) change({ mode: v });
              }}
            >
              {i ? <Timer /> : <Leaf />}
              {v}
            </button>
          ))}
          <b />
          {dropdown(
            "Content",
            content === "Words" ? (
              <WholeWord />
            ) : content === "Quotes" ? (
              <Quote />
            ) : (
              <TextCursorInput />
            ),
            content,
            contents,
            (v) => {
              if (v === "Custom") {
                setDraft(custom);
                setMenu("Custom");
              } else reset(v);
            },
          )}
          {timed &&
            dropdown(
              "Duration",
              null,
              duration + "s",
              ["15s", "30s", "60s", "120s"],
              (v) => change({ duration: parseInt(v) }),
            )}
        </div>
        <div className="reading">
          {!zen && (
            <div className="live">
              {timed && <span>{Math.ceil(duration - s.elapsed / 1000)}s</span>}
              <span>{wpm} wpm</span>
              <span>{accuracy}% accuracy</span>
            </div>
          )}
          <Prompt s={s} />
        </div>
        <button
          className="restart"
          onClick={() => reset(content, prefs, s.target)}
          title="Restart session"
        >
          <RotateCcw />
          Restart<kbd>Enter</kbd>
        </button>
        <Keyboard
          layout={layout}
          held={sticky ? new Set([...held, "ShiftLeft"]) : held}
          caps={caps}
          press={press}
          release={release}
          mute={mute}
          muted={muted}
        />
        <footer>
          {dropdown("Keyboard layout", <Board />, layout, layouts, (v) =>
            change({ layout: v }),
          )}
          <b />
          {dropdown(
            "Switch",
            <AudioLines />,
            soundName(sound),
            switches.map(soundName),
            (v) =>
              change({ sound: switches[switches.map(soundName).indexOf(v)] }),
          )}
          <b />
          {dropdown("Theme", <Palette />, theme, themes, (v) =>
            change({ theme: v }),
          )}
        </footer>
        {audio.status === "error" && (
          <button className="retry" onClick={audio.retry}>
            Sound unavailable · Retry
          </button>
        )}
      </section>
      <dialog
        ref={modal}
        onCancel={(e) => {
          e.preventDefault();
          if (result) reset(content, prefs, s.target);
          else setMenu("");
        }}
      >
        {!result && (
          <button className="close" title="Close" onClick={() => setMenu("")}>
            <X />
          </button>
        )}
        {result ? (
          <>
            {zen ? <h2>Passage complete</h2> : <Results s={s} />}
            <div className="buttons">
              <button onClick={() => reset(content, prefs, s.target)}>
                Retry
              </button>
              <button
                className="primary"
                onClick={() => {
                  reset();
                  if (content === "Custom") {
                    setDraft(custom);
                    setMenu("Custom");
                  }
                }}
              >
                {content === "Custom"
                  ? "Change text"
                  : zen
                    ? "Next passage"
                    : "New test"}
              </button>
            </div>
          </>
        ) : menu === "Custom" ? (
          <>
            <h2>Custom text</h2>
            <textarea
              aria-label="Custom text"
              value={draft}
              placeholder="Paste a passage to practice…"
              onChange={(e) => setDraft(e.target.value)}
            />
            <button
              className="primary"
              onClick={() => {
                setCustom(draft);
                reset("Custom", prefs, draft.trim().replace(/\s+/g, " "));
              }}
              disabled={!draft.trim()}
            >
              Use text
            </button>
          </>
        ) : (
          <>
            <h2>Settings</h2>
            <div className="setting">Volume{volumeControl}</div>
            <div className="setting">
              {soundName(sound)}
              <button
                onClick={preview}
                disabled={audio.status !== "ready" || muted || !volume}
              >
                <Play />
                Preview
              </button>
            </div>
            <div className="setting">
              Restart session<kbd>Enter</kbd>
            </div>
            <small>
              Keyboard sounds from{" "}
              <a href="https://mechvibes.com" target="_blank" rel="noreferrer">
                Mechvibes
              </a>{" "}
              © Hai Nguyen ·{" "}
              <a href="/sounds/LICENSE.txt" target="_blank">
                CC BY 4.0
              </a>
            </small>
          </>
        )}
      </dialog>
    </main>
  );
}
