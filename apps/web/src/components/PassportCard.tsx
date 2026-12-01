import { LIMITS, fee } from "@rungs/core";
import { Rotate3d } from "lucide-react";
import { type CSSProperties, type PointerEvent, useRef, useState } from "react";
import { usdt } from "../format";

const rest = { yaw: -23, pitch: 13 };
const edgeDepths = [-3, -2, -1, 0, 1, 2, 3];
const clampPitch = (angle: number) => Math.max(-54, Math.min(54, angle));

export function PassportCard({ level, holder }: { level: number; holder?: string }) {
  const [pose, setPose] = useState(rest);
  const [hover, setHover] = useState<typeof rest | null>(null);
  const [dragging, setDragging] = useState(false);
  const gesture = useRef<{ id: number; x: number; y: number; yaw: number; pitch: number } | null>(null);
  const suppressClick = useRef(false);
  const touchFlipped = useRef(false);
  const yaw = pose.yaw + (hover?.yaw ?? 0);
  const pitch = clampPitch(pose.pitch + (hover?.pitch ?? 0));
  const isBack = Math.cos((yaw * Math.PI) / 180) < 0;
  const amount = LIMITS[level]!;
  const limit = usdt(amount);
  const total = usdt(amount + fee(amount));
  const serial = String(level).padStart(2, "0");
  const owner = holder ?? "Sample line";
  function flip() {
    const target = rest.yaw + (isBack ? 0 : 180);
    setHover(null);
    setPose({ yaw: target + 360 * Math.round((yaw - target) / 360), pitch: rest.pitch });
  }
  function begin(e: PointerEvent<HTMLButtonElement>) {
    if (!e.isPrimary || e.button !== 0) return;
    gesture.current = { id: e.pointerId, x: e.clientX, y: e.clientY, yaw, pitch };
    suppressClick.current = false;
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function move(e: PointerEvent<HTMLButtonElement>) {
    const start = gesture.current;
    if (!start) {
      if (e.pointerType !== "mouse" || e.buttons !== 0) return;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        setHover(null);
        return;
      }
      const rect = e.currentTarget.getBoundingClientRect();
      const horizontal = (e.clientX - rect.left) / rect.width - 0.5;
      const vertical = (e.clientY - rect.top) / rect.height - 0.5;
      setHover({ yaw: horizontal * 84, pitch: -vertical * 44 });
      return;
    }
    if (start.id !== e.pointerId) return;
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    if (!suppressClick.current && Math.hypot(dx, dy) < 5) return;
    suppressClick.current = true;
    setHover(null);
    setDragging(true);
    setPose({
      yaw: start.yaw + (dx / e.currentTarget.clientWidth) * 340,
      pitch: clampPitch(start.pitch - dy * 0.42),
    });
  }
  function end(e: PointerEvent<HTMLButtonElement>) {
    if (gesture.current?.id !== e.pointerId) return;
    gesture.current = null;
    setDragging(false);
  }
  const light = Math.sin((yaw * Math.PI) / 180);
  const style = {
    "--yaw": `${yaw}deg`,
    "--pitch": `${pitch}deg`,
    "--light-x": `${48 + 42 * light}%`,
    "--gloss-angle": `${115 + 48 * light}deg`,
  } as CSSProperties;
  return (
    <div className="credit-stage passport-display" style={style}>
      <button
        type="button"
        className="passport-grip"
        data-dragging={dragging}
        data-tracking={hover !== null}
        aria-label={
          isBack
            ? `Back of ${owner} passport. Full draw ${limit} USDT, repay ${total} on time. Show front.`
            : `${owner} passport, rung ${level}, base limit ${limit} USDT. Show back.`
        }
        onPointerDown={begin}
        onPointerMove={move}
        onPointerLeave={() => setHover(null)}
        onPointerUp={end}
        onPointerCancel={end}
        onLostPointerCapture={end}
        onClick={(e) => {
          if (!suppressClick.current || e.detail === 0) flip();
          suppressClick.current = false;
        }}
        onKeyDown={(e) => {
          if (e.key === "Home") {
            e.preventDefault();
            setHover(null);
            setPose(rest);
          }
          if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
            e.preventDefault();
            setHover(null);
            const delta = e.key === "ArrowRight" ? 30 : -30;
            setPose((p) => ({ ...p, yaw: p.yaw + delta }));
          }
        }}
      >
        <span className="passport-solid" aria-hidden="true">
          {edgeDepths.map((z) => (
            <span key={z} className="passport-laminate" style={{ transform: `translateZ(${z}px)` }} />
          ))}
          <span className="passport-plate passport-front">
            <span className="passport-heading">
              <b>Rungs.</b>
              <span>Agent ID</span>
            </span>
            <span className="passport-chip" />
            <span className="passport-seal">
              <i />
              <i />
              <i />
            </span>
            <span className="passport-identity">
              <span>
                {owner}
                <strong>RUNG / {serial}</strong>
              </span>
              <span>
                Base limit<strong>{limit} USDT</strong>
              </span>
            </span>
          </span>
          <span className="passport-plate passport-back">
            <span className="passport-stripe" />
            <span className="passport-back-head">
              Credit terms <b>R / {serial}</b>
            </span>
            <span className="passport-repayment">
              <small>Full draw · repay on time</small>
              <strong>
                {total} <small>USDT</small>
              </strong>
            </span>
            <span className="passport-back-foot">
              <span>7-day term</span>
              <span>Fee {usdt(fee(amount))} USDT</span>
            </span>
          </span>
        </span>
      </button>
      <div className="passport-tools">
        <span>
          <span className="passport-mouse-hint">Move mouse to tilt · </span>Drag to rotate
        </span>
        <button
          type="button"
          onPointerDown={() => {
            touchFlipped.current = false;
          }}
          onPointerUp={(e) => {
            if (!e.isPrimary || e.pointerType !== "touch") return;
            const hit = document.elementFromPoint(e.clientX, e.clientY);
            if (!e.currentTarget.contains(hit)) return;
            touchFlipped.current = true;
            flip();
          }}
          onClick={(e) => {
            if (e.detail === 0 || !touchFlipped.current) flip();
            touchFlipped.current = false;
          }}
        >
          <Rotate3d size={15} aria-hidden="true" /> Flip card
        </button>
      </div>
    </div>
  );
}
