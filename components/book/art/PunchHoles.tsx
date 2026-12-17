import { c } from "@/lib/story/stageUnits";

export interface PunchHolesProps {
  visible?: boolean;
  className?: string;
}

/**
 * Two semicircular passport notch punches on the right page edge.
 */
export function PunchHoles({ visible = true, className = "" }: PunchHolesProps) {
  if (!visible) return null;

  const rC = 0.15;
  const topOffsetsC = [3.65, 5.25];

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-y-0 right-0 z-[22] hidden md:block ${className}`.trim()}
      style={{ width: c(rC + 0.08) }}
    >
      {topOffsetsC.map((topC, idx) => (
        <div
          key={idx}
          className="absolute right-0"
          style={{
            top: c(topC),
            width: c(rC),
            height: c(rC * 2),
            borderTopLeftRadius: c(rC * 2),
            borderBottomLeftRadius: c(rC * 2),
            background: "#4C8E5E",
            boxShadow:
              "inset 2px 2px 4px rgba(0, 0, 0, 0.34), inset 1px 0 0 rgba(20, 17, 15, 0.18)",
          }}
        />
      ))}
    </div>
  );
}

export default PunchHoles;
