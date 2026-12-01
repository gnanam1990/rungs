import { LIMITS, fee } from "@rungs/core";
import { type CSSProperties, useState } from "react";
import { usdt } from "../format";
import { useTheme } from "../theme";
import { PassportCard } from "./PassportCard";

const files = import.meta.glob("../assets/rungs/layer*.webp", { eager: true, import: "default" });
const layers = Object.entries(files)
  .sort(([a], [b]) => a.localeCompare(b))
  .map(([, url]) => String(url));
const pad = (n: number) => String(n).padStart(2, "0");

export function CreditArt({ level, holder }: { level: number; holder?: string }) {
  const theme = useTheme();
  const limit = usdt(LIMITS[level]!);
  if (theme === "passport") return <PassportCard level={level} holder={holder} />;
  return (
    <div className="credit-stage" aria-hidden="true">
      <div className="stack-object" key={level}>
        {layers.map((url, i) => (
          <img
            key={url}
            src={url}
            alt=""
            draggable={false}
            style={
              {
                "--dx": i === level && level > 0 ? "18px" : "0px",
                "--lift": i > level && level > 0 ? "-6px" : "0px",
                "--burst": `${-5 * (i + 1)}px`,
              } as CSSProperties
            }
          />
        ))}
      </div>
      <div className="stack-tag">
        <span>Base limit</span>
        <strong>{limit} USDT</strong>
      </div>
      <span className="stack-rung">Rung {pad(level)} / 06</span>
    </div>
  );
}

export function RungExplorer({ initial = 0 }: { initial?: number }) {
  const [level, setLevel] = useState(initial);
  const amount = LIMITS[level]!;
  return (
    <div className="rung-explorer">
      <CreditArt level={level} />
      <fieldset className="rung-controls">
        <legend>Explore a base limit</legend>
        {LIMITS.map((limit, i) => (
          <button
            type="button"
            key={String(limit)}
            onClick={() => setLevel(i)}
            aria-pressed={i === level}
            aria-label={`Rung ${i}, ${usdt(limit)} USDT`}
          >
            R{i}
          </button>
        ))}
      </fieldset>
      <p className="example-total" aria-live="polite">
        Rung {level} · Draw <b>{usdt(amount)} USDT</b> · Repay <b>{usdt(amount + fee(amount))} USDT</b> on
        time.
      </p>
    </div>
  );
}
