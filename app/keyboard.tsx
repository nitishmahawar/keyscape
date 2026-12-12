import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ArrowDown,
  Delete,
  CornerDownLeft,
  Command,
  ChevronUp,
} from "lucide-react";
import type { CSSProperties } from "react";
const symbols: Record<string, string> = {
  Backquote: "`~",
  Minus: "-_",
  Equal: "=+",
  BracketLeft: "[{",
  BracketRight: "]}",
  Backslash: "\\|",
  Semicolon: ";:",
  Quote: "'\"",
  Comma: ",<",
  Period: ".>",
  Slash: "/?",
  Space: "  ",
};
"0123456789"
  .split("")
  .forEach((n, i) => (symbols["Digit" + n] = n + ")!@#$%^&*("[i]));
const labels: Record<string, string> = {
  Escape: "Esc",
  CapsLock: "Caps",
  ControlLeft: "Ctrl",
  ControlRight: "Ctrl",
  AltLeft: "Alt",
  AltRight: "Alt",
  ShiftLeft: "Shift",
  ShiftRight: "Shift",
  Delete: "Del",
  Insert: "Ins",
  PageUp: "PgUp",
  PageDown: "PgDn",
  PrintScreen: "PrtSc",
  ScrollLock: "ScrLk",
  Pause: "Pause",
  ContextMenu: "Menu",
};
const icons: Partial<Record<string, typeof Command>> = {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ArrowDown,
  Backspace: Delete,
  Enter: CornerDownLeft,
  MetaLeft: Command,
  MetaRight: Command,
  ShiftLeft: ChevronUp,
  ShiftRight: ChevronUp,
};
export function character(code: string, shift: boolean, caps: boolean) {
  if (code.startsWith("Key"))
    return shift !== caps ? code.slice(3) : code.slice(3).toLowerCase();
  if (code === "Backspace") return code;
  return symbols[code]?.[+shift];
}
function rows(layout: string) {
  const compact = layout === "60%",
    wide = layout === "TKL",
    mid = !wide && !compact;
  const letters = (s: string) => s.split("").map((c) => "Key" + c);
  const extras = (side: string, group: string) =>
    wide ? ["gap:0.5", ...group.split(" ")] : mid ? [side] : [];
  const top = [
    "Escape",
    ...Array.from({ length: 12 }, (_, i) => "F" + (i + 1)),
  ];
  for (const index of [13, 9, 5, 1])
    top.splice(index, 0, wide ? "gap:0.5" : "gap:0.25");
  return [
    ...(compact
      ? []
      : [
          [
            ...top,
            ...(wide
              ? ["gap:0.5", "PrintScreen", "ScrollLock", "Pause"]
              : ["Delete", "dial"]),
          ],
        ]),
    [
      compact ? "Escape" : "Backquote",
      ..."1234567890".split("").map((c) => "Digit" + c),
      "Minus",
      "Equal",
      "Backspace:2",
      ...extras("Home", "Insert Home PageUp"),
    ],
    [
      "Tab:1.5",
      ...letters("QWERTYUIOP"),
      "BracketLeft",
      "BracketRight",
      "Backslash:1.5",
      ...extras("PgUp", "Delete End PageDown"),
    ],
    [
      "CapsLock:1.75",
      ...letters("ASDFGHJKL"),
      "Semicolon",
      "Quote",
      "Enter:2.25",
      ...extras("PgDn", "lights:3"),
    ],
    [
      "ShiftLeft:2.25",
      ...letters("ZXCVBNM"),
      "Comma",
      "Period",
      "Slash",
      ...(mid
        ? ["ShiftRight:1.75", "ArrowUp", "End"]
        : ["ShiftRight:2.75", ...extras("", "gap ArrowUp gap")]),
    ],
    [
      "ControlLeft:1.25",
      "MetaLeft:1.25",
      "AltLeft:1.25",
      "Space:6.25",
      ...(mid
        ? [
            "AltRight",
            "Fn",
            "ControlRight",
            "ArrowLeft",
            "ArrowDown",
            "ArrowRight",
          ]
        : [
            "AltRight:1.25",
            "MetaRight:1.25",
            "Fn:1.25",
            "ControlRight:1.25",
            ...extras("", "ArrowLeft ArrowDown ArrowRight"),
          ]),
    ],
  ];
}
type Props = {
  layout: string;
  held: Set<string>;
  caps: boolean;
  mute: () => void;
  muted: boolean;
  press: (code: string) => void;
  release: (code: string) => void;
};
export function Keyboard({
  layout,
  held,
  caps,
  mute,
  muted,
  press,
  release,
}: Props) {
  return (
    <div className="stage" data-nosnippet="">
      <div
        className="board"
        data-layout={layout}
        style={
          {
            "--units": layout === "60%" ? 15 : layout === "TKL" ? 18.5 : 16,
          } as CSSProperties
        }
      >
        {rows(layout).map((row, i) => (
          <div key={i} className="row">
            {row.map((token, j) => {
              const [raw, size = "1"] = token.split(":");
              const code =
                raw === "PgUp" ? "PageUp" : raw === "PgDn" ? "PageDown" : raw;
              const style = { flex: Number(size) };
              if (code === "gap" || code === "lights")
                return <span key={j} style={style} className={code} />;
              if (code === "dial")
                return (
                  <button
                    type="button"
                    key={j}
                    style={style}
                    tabIndex={-1}
                    className="dial"
                    title={muted ? "Unmute" : "Mute"}
                    onClick={mute}
                  />
                );
              const Icon = icons[code],
                pair = symbols[code];
              const label =
                labels[code] ?? (pair ? pair[0] : code.replace(/^Key/, ""));
              const tone = ["Enter", "Escape"].includes(code)
                ? "accent"
                : pair || code.startsWith("Key")
                  ? "alpha"
                  : "mod";
              const down = held.has(code) || (code === "CapsLock" && caps);
              return (
                <div key={code} style={style} className="slot">
                  <button
                    type="button"
                    aria-label={code}
                    tabIndex={-1}
                    className={"cap " + tone + (down ? " down" : "")}
                    data-code={code}
                    onPointerDown={(e) => {
                      if (e.button !== 0) return;
                      e.preventDefault();
                      e.currentTarget.setPointerCapture(e.pointerId);
                      press(code);
                    }}
                    onLostPointerCapture={() => release(code)}
                    onContextMenu={(e) => e.preventDefault()}
                  >
                    <span>
                      {Icon && <Icon />}
                      {code === "Space" ? (
                        <i />
                      ) : Icon && !code.startsWith("Shift") ? null : (
                        label
                      )}
                    </span>
                  </button>
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
