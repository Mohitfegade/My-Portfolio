import { isTodo } from "@/lib/todo";
import { hashSeed, resolveRotation } from "./shared";

export interface MrzStripProps {
  id?: string;
  fullName?: string;
  text?: string;
  issuerCode?: string;
  nationality?: string;
  docNumber?: string;
  roleCode?: string;
  length?: number;
  color?: string;
  bgColor?: string;
  rotate?: number;
  ariaLabel?: string;
  className?: string;
}

function sanitizeMrzToken(raw: string): string {
  return raw
    .toUpperCase()
    .replace(/[^A-Z0-9\s]/g, "")
    .trim();
}

export function buildMrzLines({
  fullName,
  issuerCode = "LEG",
  nationality = "IND",
  docNumber = "MSF2026",
  roleCode = "DEV",
  length = 44,
}: {
  fullName: string;
  issuerCode?: string;
  nationality?: string;
  docNumber?: string;
  roleCode?: string;
  length?: number;
}): [string, string] {
  const safeLen = Math.max(24, Math.min(48, length));
  const issuer = sanitizeMrzToken(issuerCode).slice(0, 3).padEnd(3, "<");
  const nat = sanitizeMrzToken(nationality).slice(0, 3).padEnd(3, "<");
  const doc = sanitizeMrzToken(docNumber).replace(/\s+/g, "").slice(0, 9);
  const role = sanitizeMrzToken(roleCode).replace(/\s+/g, "").slice(0, 8);

  let nameSegment = "TODO";
  if (!isTodo(fullName)) {
    const words = sanitizeMrzToken(fullName).split(/\s+/).filter(Boolean);
    if (words.length >= 2) {
      const surname = words[words.length - 1];
      const given = words.slice(0, -1).join("<");
      nameSegment = `${surname}<<${given}`;
    } else if (words.length === 1) {
      nameSegment = words[0];
    }
  }

  const rawLine1 = `P<${issuer}<<${nameSegment}`;
  const line1 = rawLine1.slice(0, safeLen).padEnd(safeLen, "<");

  const checkDigit = String(hashSeed(`${line1}::${doc}`) % 10);
  const rawLine2Prefix = `${doc}<${nat}<<${role}`;
  const fillCount = Math.max(1, safeLen - rawLine2Prefix.length - 1);
  const line2 = `${rawLine2Prefix}${"<".repeat(fillCount)}${checkDigit}`.slice(
    0,
    safeLen,
  );

  return [line1, line2];
}

/**
 * Decorative passport machine-readable zone (MRZ) strip built from fullName.
 */
export function MrzStrip({
  id = "mrz-strip",
  fullName = "Mohit Fegade",
  text,
  issuerCode = "LEG",
  nationality = "IND",
  docNumber = "MSF2026",
  roleCode = "DEV",
  length = 44,
  color = "#14110F",
  bgColor = "transparent",
  rotate,
  ariaLabel,
  className = "",
}: MrzStripProps) {
  const sourceName = (text ?? fullName).trim() || "Mohit";
  const [line1, line2] = buildMrzLines({
    fullName: sourceName,
    issuerCode,
    nationality,
    docNumber,
    roleCode,
    length,
  });

  const deg = resolveRotation(id, 0, rotate);

  return (
    <svg
      viewBox="0 0 640 54"
      role={ariaLabel ? "img" : undefined}
      aria-label={ariaLabel}
      aria-hidden={ariaLabel ? undefined : true}
      focusable="false"
      style={deg !== 0 ? { transform: `rotate(${deg}deg)` } : undefined}
      className={`block w-full select-none overflow-visible ${className}`.trim()}
    >
      {bgColor !== "transparent" && (
        <rect x="0" y="0" width="640" height="54" rx="4" fill={bgColor} />
      )}

      {/* Subtle passport security divider above MRZ */}
      <line
        x1="4"
        y1="5"
        x2="636"
        y2="5"
        stroke={color}
        strokeWidth="0.9"
        strokeDasharray="4 3"
        opacity="0.3"
      />

      <text
        x="8"
        y="25"
        fill={color}
        fontSize="13.5"
        fontWeight="600"
        letterSpacing="0.16em"
        opacity="0.82"
        style={{ fontFamily: "var(--font-mono), monospace" }}
      >
        {line1}
      </text>
      <text
        x="8"
        y="44"
        fill={color}
        fontSize="13.5"
        fontWeight="600"
        letterSpacing="0.16em"
        opacity="0.82"
        style={{ fontFamily: "var(--font-mono), monospace" }}
      >
        {line2}
      </text>
    </svg>
  );
}

export default MrzStrip;
