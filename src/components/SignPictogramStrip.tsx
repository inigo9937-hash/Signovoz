import type { TimelineStep } from "./SignAvatarCanvas";
import { REST_LEFT_ARM, type SignDefinition } from "../data/signPoses";

interface SignPictogramStripProps {
  timeline: TimelineStep[];
  activeStepIndex: number | null;
  onSelectStep: (index: number) => void;
}

type MotionHint = "static" | "forward" | "wave" | "up" | "down" | "circle";

function inferMotionHint(sign: SignDefinition): MotionHint {
  if (sign.oscillate) {
    const yawDiff = Math.abs(
      sign.end.rightArm.wrist[1] - sign.start.rightArm.wrist[1]
    );
    if (yawDiff > 0.2) return "wave";
    return "circle";
  }
  const pitchDelta =
    sign.end.rightArm.shoulder[0] - sign.start.rightArm.shoulder[0];
  const elbowDelta =
    sign.end.rightArm.elbow[0] - sign.start.rightArm.elbow[0];
  if (pitchDelta < -0.18) return "up";
  if (pitchDelta > 0.16 && elbowDelta > 0.3) return "forward";
  if (pitchDelta > 0.15) return "down";
  return "static";
}

function isTwoHandedSign(sign: SignDefinition): boolean {
  const s = sign.start.leftArm.shoulder[0];
  const e = sign.end.leftArm.shoulder[0];
  return (
    Math.abs(s - REST_LEFT_ARM.shoulder[0]) > 0.12 ||
    Math.abs(e - REST_LEFT_ARM.shoulder[0]) > 0.12
  );
}

function HandPictogramSvg({
  fingers,
  thumbSpread,
  motion,
  twoHanded,
  active,
}: {
  fingers: [number, number, number, number, number];
  thumbSpread: number;
  motion: MotionHint;
  twoHanded: boolean;
  active: boolean;
}) {
  // Finger geometry coordinates in a 96x96 viewBox (right hand facing viewer)
  // Order: thumb (0), index (1), middle (2), ring (3), pinky (4)
  const fingerSpecs = [
    { x: 26, baseY: 56, maxLen: 22, angle: -34 - thumbSpread * 18, width: 7.5 },
    { x: 35, baseY: 44, maxLen: 28, angle: -5, width: 6.5 },
    { x: 47, baseY: 42, maxLen: 31, angle: 0, width: 6.8 },
    { x: 59, baseY: 44, maxLen: 27, angle: 5, width: 6.4 },
    { x: 70, baseY: 48, maxLen: 21, angle: 12, width: 5.8 },
  ];

  const strokeColor = active ? "#0f172a" : "#1e293b";
  const extendedFill = active ? "#fde0c6" : "#f5cba7";
  const curledFill = active ? "#d99b72" : "#ca8e67";
  const palmFill = active ? "#fbd4b4" : "#efc09a";
  const arrowColor = active ? "#2563eb" : "#1d4ed8";

  return (
    <svg
      viewBox="0 0 96 96"
      className="w-20 h-20 mx-auto"
      aria-hidden="true"
    >
      {/* Subtle dark contrast backdrop circle so the hand silhouette pops */}
      <rect
        x="4"
        y="4"
        width="88"
        height="88"
        rx="14"
        fill={active ? "#0f172a" : "#1e293b"}
      />

      {/* Secondary hand ghost silhouette when sign uses both hands */}
      {twoHanded && (
        <g opacity="0.52" transform="translate(-10, 4) scale(0.76)">
          <rect
            x="30"
            y="46"
            width="36"
            height="30"
            rx="10"
            fill="#94a3b8"
            stroke="#cbd5e1"
            strokeWidth="2"
          />
          <rect x="31" y="22" width="6" height="24" rx="3" fill="#94a3b8" />
          <rect x="40" y="19" width="6" height="27" rx="3" fill="#94a3b8" />
          <rect x="49" y="21" width="6" height="25" rx="3" fill="#94a3b8" />
          <rect x="58" y="26" width="5.5" height="20" rx="2.8" fill="#94a3b8" />
        </g>
      )}

      {/* Main Palm */}
      <rect
        x="31"
        y="44"
        width="43"
        height="32"
        rx="12"
        fill={palmFill}
        stroke={strokeColor}
        strokeWidth="2.2"
      />
      {/* Wrist base */}
      <rect
        x="39"
        y="72"
        width="27"
        height="12"
        rx="4"
        fill={palmFill}
        stroke={strokeColor}
        strokeWidth="2"
      />

      {/* 5 Articulated Fingers drawn dynamically from actual 3D curl values */}
      {fingerSpecs.map((spec, idx) => {
        const curl = fingers[idx] ?? 0;
        const isCurled = curl > 0.55;
        const isHalf = curl > 0.28 && curl <= 0.55;

        if (isCurled) {
          // Folded finger knuckle resting clearly on upper palm
          const foldOffsetY = idx === 0 ? 2 : 5;
          const foldOffsetX = idx === 0 ? 8 : 0;
          return (
            <g key={idx}>
              <rect
                x={spec.x - spec.width * 0.6 + foldOffsetX}
                y={spec.baseY + foldOffsetY - 4}
                width={spec.width * 1.2}
                height={11}
                rx={4}
                fill={curledFill}
                stroke={strokeColor}
                strokeWidth="2"
              />
              <line
                x1={spec.x - spec.width * 0.4 + foldOffsetX}
                y1={spec.baseY + foldOffsetY + 1}
                x2={spec.x + spec.width * 0.4 + foldOffsetX}
                y2={spec.baseY + foldOffsetY + 1}
                stroke={strokeColor}
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            </g>
          );
        }

        const len = isHalf ? spec.maxLen * 0.68 : spec.maxLen;
        return (
          <g
            key={idx}
            transform={`translate(${spec.x}, ${spec.baseY}) rotate(${spec.angle})`}
          >
            <rect
              x={-spec.width / 2}
              y={-len}
              width={spec.width}
              height={len + 4}
              rx={spec.width / 2}
              fill={extendedFill}
              stroke={strokeColor}
              strokeWidth="2"
            />
            {/* Bright fingertip/nail indicator */}
            <circle
              cx={0}
              cy={-len + spec.width * 0.48}
              r={spec.width * 0.28}
              fill="#ffffff"
              opacity="0.9"
            />
          </g>
        );
      })}

      {/* Motion Direction Arrow Overlay */}
      {motion === "wave" && (
        <path
          d="M 16 20 Q 25 13 34 20 M 14 20 L 18 16 M 34 20 L 30 16"
          fill="none"
          stroke={arrowColor}
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
      {motion === "up" && (
        <path
          d="M 80 34 L 80 14 M 75 19 L 80 14 L 85 19"
          fill="none"
          stroke={arrowColor}
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
      {motion === "down" && (
        <path
          d="M 80 14 L 80 34 M 75 29 L 80 34 L 85 29"
          fill="none"
          stroke={arrowColor}
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
      {motion === "forward" && (
        <path
          d="M 70 18 L 84 18 M 79 13 L 84 18 L 79 23"
          fill="none"
          stroke={arrowColor}
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
      {motion === "circle" && (
        <path
          d="M 78 24 A 7 7 0 1 1 83 18 M 80 14 L 84 18 L 79 20"
          fill="none"
          stroke={arrowColor}
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
    </svg>
  );
}

function summarizeActiveFingers(fingers: [number, number, number, number, number]): string {
  const names = ["Pulgar", "Índice", "Corazón", "Anular", "Meñique"];
  const extended = names.filter((_, i) => (fingers[i] ?? 0) <= 0.45);
  if (extended.length === 5) return "Mano abierta";
  if (extended.length === 0) return "Puño cerrado";
  return extended.join(" + ");
}

export default function SignPictogramStrip({
  timeline,
  activeStepIndex,
  onSelectStep,
}: SignPictogramStripProps) {
  if (timeline.length === 0) return null;

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-5">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div>
          <h3 className="text-base font-semibold text-slate-900">
            Secuencia visual de pictogramas (dedos y movimiento)
          </h3>
          <p className="text-xs text-slate-600 mt-0.5">
            Pulsa cualquier pictograma para enfocar ese signo o letra en el avatar 3D.
          </p>
        </div>
        <span className="text-xs font-mono text-slate-500 tabular-nums">
          {timeline.length} {timeline.length === 1 ? "paso" : "pasos"}
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
        {timeline.map((step, idx) => {
          const isActive = activeStepIndex === idx;
          const pose = step.sign.end.rightArm;
          const motion = inferMotionHint(step.sign);
          const twoHanded = isTwoHandedSign(step.sign);
          const fingerSummary = summarizeActiveFingers(pose.fingers);

          return (
            <button
              key={`${step.sign.gloss}-${idx}`}
              type="button"
              onClick={() => onSelectStep(idx)}
              aria-current={isActive ? "step" : undefined}
              className={`group flex flex-col items-center text-center p-3 rounded-xl border transition-colors cursor-pointer ${
                isActive
                  ? "bg-blue-50 border-blue-700 ring-1 ring-blue-700"
                  : "bg-slate-50 border-slate-200 hover:bg-white hover:border-slate-300"
              }`}
            >
              <div className="w-full flex items-center justify-between text-[11px] font-mono text-slate-500 mb-1.5">
                <span className="tabular-nums">
                  {String(idx + 1).padStart(2, "0")}
                </span>
                <span>{twoHanded ? "2 manos" : "1 mano"}</span>
              </div>

              <HandPictogramSvg
                fingers={pose.fingers}
                thumbSpread={pose.thumbSpread ?? 0.35}
                motion={motion}
                twoHanded={twoHanded}
                active={isActive}
              />

              <p className="mt-2 text-xs font-bold text-slate-900 truncate w-full">
                {step.subLabel}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-600 leading-tight line-clamp-2">
                {fingerSummary}
              </p>
            </button>
          );
        })}
      </div>
    </div>
  );
}
