import { c } from "@/lib/story/stageUnits";
import type { Spread } from "@/lib/story/types";

/* ---------- Original Hand-Drawn Doodles & Stickers ---------- */

function CrownDoodle() {
  return (
    <svg
      viewBox="0 0 64 46"
      fill="none"
      aria-hidden="true"
      style={{
        width: c(0.84),
        height: c(0.6),
        transform: "rotate(-12deg)",
        display: "block",
      }}
    >
      <path
        d="M8 38L5 13L21 25L33 7L45 25L59 12L55 38Z"
        stroke="#F2C029"
        strokeWidth="3.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M11 42H53"
        stroke="#F2C029"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </svg>
  );
}

function SparkTicksSvg({ color = "#F2C029" }: { color?: string }) {
  return (
    <svg
      viewBox="0 0 42 42"
      fill="none"
      aria-hidden="true"
      style={{ width: c(0.54), height: c(0.54), display: "block" }}
    >
      <path
        d="M6 18L14 5M19 25L32 14M25 35L39 32"
        stroke={color}
        strokeWidth="3.4"
        strokeLinecap="round"
      />
    </svg>
  );
}

function StarStickerSvg({ sizeC = 0.44 }: { sizeC?: number }) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      aria-hidden="true"
      className="overflow-visible"
      style={{
        width: c(sizeC),
        height: c(sizeC),
        display: "block",
      }}
    >
      <path
        d="M24 4L29.6 16.3L43 17.9L33.1 27.1L35.7 40.4L24 33.8L12.3 40.4L14.9 27.1L5 17.9L18.4 16.3Z"
        transform="translate(1.2 2)"
        fill="rgba(20, 25, 40, 0.16)"
      />
      <path
        d="M24 4L29.6 16.3L43 17.9L33.1 27.1L35.7 40.4L24 33.8L12.3 40.4L14.9 27.1L5 17.9L18.4 16.3Z"
        fill="#FFD43B"
        stroke="#B4820A"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function SmileyDoodle({ sizeC = 0.42 }: { sizeC?: number }) {
  return (
    <svg
      viewBox="0 0 44 44"
      fill="none"
      aria-hidden="true"
      style={{ width: c(sizeC), height: c(sizeC), display: "inline-block" }}
    >
      <circle cx="15" cy="15" r="2.6" fill="#154194" />
      <circle cx="29" cy="15" r="2.6" fill="#154194" />
      <path
        d="M11 24C14.5 31.5 29.5 31.5 33 24"
        stroke="#154194"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </svg>
  );
}

function CurvedGoldStroke({ widthC = 3.2 }: { widthC?: number }) {
  return (
    <svg
      viewBox="0 0 260 18"
      fill="none"
      aria-hidden="true"
      style={{ width: c(widthC), height: c(0.22), display: "block" }}
    >
      <path
        d="M4 13C76 4.5 184 3 255 9"
        stroke="#F4C530"
        strokeWidth="5"
        strokeLinecap="round"
      />
    </svg>
  );
}

function CodingLaptopDoodle() {
  return (
    <svg
      viewBox="0 0 156 112"
      fill="none"
      aria-hidden="true"
      style={{
        width: c(1.85),
        height: c(1.32),
        transform: "rotate(-6deg)",
        display: "block",
      }}
    >
      {/* Top-right spark lines */}
      <path
        d="M118 14L124 4M131 21L143 13M138 34L150 32"
        stroke="#154194"
        strokeWidth="2.8"
        strokeLinecap="round"
      />
      {/* Laptop lid */}
      <rect
        x="24"
        y="16"
        width="86"
        height="54"
        rx="6"
        fill="#FFFFFF"
        stroke="#154194"
        strokeWidth="3"
      />
      {/* Dark code screen */}
      <rect x="30" y="22" width="74" height="42" rx="3" fill="#1E4188" />
      {/* </> text */}
      <path
        d="M54 36L45 43L54 50M69 34L62 52M78 36L87 43L78 50"
        stroke="#FFFFFF"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Keyboard base */}
      <path
        d="M24 70L8 92H112L110 70Z"
        fill="#F8FAFC"
        stroke="#154194"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path
        d="M27 77H98M22 83H101M44 87H72"
        stroke="#154194"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

function RedPushpinSvg() {
  return (
    <svg
      viewBox="0 0 40 48"
      fill="none"
      aria-hidden="true"
      className="overflow-visible"
      style={{
        width: c(0.46),
        height: c(0.54),
        display: "block",
      }}
    >
      <ellipse cx="22.5" cy="27" rx="10.5" ry="6" fill="rgba(0,0,0,0.2)" />
      <path d="M21 31L18 45L23 32Z" fill="#64748B" stroke="#334155" strokeWidth="1" />
      <ellipse cx="21" cy="24" rx="11" ry="6.5" fill="#DC2626" stroke="#7F1D1D" strokeWidth="1.4" />
      <path d="M14 23L16 12H26L28 23Z" fill="#EF4444" stroke="#7F1D1D" strokeWidth="1.4" />
      <ellipse cx="21" cy="11.5" rx="9" ry="5" fill="#F87171" stroke="#7F1D1D" strokeWidth="1.4" />
      <ellipse cx="18.5" cy="10.5" rx="3" ry="1.3" fill="#FCA5A5" />
    </svg>
  );
}

function RocketStickerSvg() {
  return (
    <svg
      viewBox="0 0 88 100"
      fill="none"
      aria-hidden="true"
      className="overflow-visible"
      style={{
        width: c(0.95),
        height: c(1.08),
        transform: "rotate(26deg)",
        display: "block",
      }}
    >
      {/* Static crisp offset shadow behind die-cut backing */}
      <path
        d="M44 8C57 20 62 42 58 60L69 72L56 71L52 80L44 94L36 80L32 71L19 72L30 60C26 42 31 20 44 8Z"
        transform="translate(2 3)"
        fill="rgba(15,23,42,0.16)"
        stroke="rgba(15,23,42,0.16)"
        strokeWidth="12"
        strokeLinejoin="round"
      />
      {/* Die-cut white sticker backing */}
      <path
        d="M44 8C57 20 62 42 58 60L69 72L56 71L52 80L44 94L36 80L32 71L19 72L30 60C26 42 31 20 44 8Z"
        fill="#FFFFFF"
        stroke="#FFFFFF"
        strokeWidth="12"
        strokeLinejoin="round"
      />
      {/* Flame */}
      <path
        d="M37 72C36 82 44 92 44 92C44 92 52 82 51 72Z"
        fill="#F97316"
        stroke="#1E293B"
        strokeWidth="2"
      />
      <path d="M40 72C40 79 44 85 44 85C44 85 48 79 48 72Z" fill="#FACC15" />
      {/* Fins */}
      <path
        d="M31 54L19 69L33 67Z"
        fill="#E11D48"
        stroke="#1E293B"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <path
        d="M57 54L69 69L55 67Z"
        fill="#E11D48"
        stroke="#1E293B"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      {/* Body */}
      <path
        d="M44 10C56 23 60 44 55 66H33C28 44 32 23 44 10Z"
        fill="#F8FAFC"
        stroke="#1E293B"
        strokeWidth="2.4"
      />
      {/* Nose cone */}
      <path
        d="M44 10C50.5 17 54 25 55.5 31H32.5C34 25 37.5 17 44 10Z"
        fill="#E11D48"
        stroke="#1E293B"
        strokeWidth="2.2"
      />
      {/* Porthole */}
      <circle cx="44" cy="45" r="7.5" fill="#60A5FA" stroke="#1E293B" strokeWidth="2.2" />
      <circle cx="42" cy="43" r="2.2" fill="#E0F2FE" />
    </svg>
  );
}

function ChibiDevLaptopStickerSvg() {
  return (
    <svg
      viewBox="0 0 280 265"
      fill="none"
      aria-hidden="true"
      className="overflow-visible"
      style={{
        width: c(3.45),
        height: c(3.25),
        display: "block",
      }}
    >
      {/* Static crisp offset shadow behind die-cut border */}
      <path
        d="M145 24C178 24 202 45 204 75C216 90 220 112 204 128C215 144 218 172 212 192L242 200L234 224L52 212L48 186L68 183L64 134C56 122 60 100 78 90C80 54 108 24 145 24Z"
        transform="translate(2.5 4.5)"
        fill="rgba(15,23,42,0.14)"
        stroke="rgba(15,23,42,0.14)"
        strokeWidth="18"
        strokeLinejoin="round"
      />
      {/* Die-cut outer sticker white border silhouette */}
      <path
        d="M145 24C178 24 202 45 204 75C216 90 220 112 204 128C215 144 218 172 212 192L242 200L234 224L52 212L48 186L68 183L64 134C56 122 60 100 78 90C80 54 108 24 145 24Z"
        fill="#FFFFFF"
        stroke="#FFFFFF"
        strokeWidth="18"
        strokeLinejoin="round"
      />

      {/* Desk surface */}
      <path
        d="M28 190L248 205L242 222L24 206Z"
        fill="#6B442A"
        stroke="#1F1815"
        strokeWidth="3"
        strokeLinejoin="round"
      />

      {/* Chair back */}
      <path
        d="M188 122C200 124 208 140 202 186L178 184L188 122Z"
        fill="#9A5B2C"
        stroke="#1F1815"
        strokeWidth="3"
        strokeLinejoin="round"
      />

      {/* Hoodie arms raised behind head */}
      <path
        d="M90 125C74 114 73 96 92 86L114 96L104 130Z"
        fill="#27272A"
        stroke="#111113"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path
        d="M186 128C204 115 205 97 186 86L164 96L174 132Z"
        fill="#27272A"
        stroke="#111113"
        strokeWidth="3"
        strokeLinejoin="round"
      />

      {/* Hoodie torso */}
      <path
        d="M96 124C112 114 166 114 182 126L190 185L86 178Z"
        fill="#27272A"
        stroke="#111113"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      {/* Hoodie collar / strings */}
      <path
        d="M116 120C128 134 152 134 164 120"
        stroke="#3F3F46"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path
        d="M126 129L122 152M152 129L156 152"
        stroke="#A1A1AA"
        strokeWidth="2.4"
        strokeLinecap="round"
      />

      {/* Hands behind hair */}
      <circle cx="96" cy="87" r="9" fill="#FAD2B8" stroke="#1F1815" strokeWidth="2.5" />
      <circle cx="182" cy="87" r="9" fill="#FAD2B8" stroke="#1F1815" strokeWidth="2.5" />

      {/* Face */}
      <ellipse
        cx="139"
        cy="88"
        rx="35"
        ry="31"
        fill="#FAD2B8"
        stroke="#1F1815"
        strokeWidth="3"
      />
      {/* Blush cheeks */}
      <ellipse cx="116" cy="96" rx="6" ry="3.5" fill="#F4A29E" opacity="0.65" />
      <ellipse cx="162" cy="96" rx="6" ry="3.5" fill="#F4A29E" opacity="0.65" />
      {/* Peaceful closed happy eyes + smile */}
      <path
        d="M117 85C121 80 128 80 131 85M147 85C151 80 158 80 161 85"
        stroke="#1F1815"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path
        d="M133 98C136 102 142 102 145 98"
        stroke="#1F1815"
        strokeWidth="2.8"
        strokeLinecap="round"
      />

      {/* Fluffy messy dark hair */}
      <path
        d="M96 86C88 64 102 36 130 34C138 22 156 24 162 34C186 35 196 58 184 84C175 68 164 64 156 72C150 61 137 60 130 70C120 62 106 66 96 86Z"
        fill="#231F20"
        stroke="#111113"
        strokeWidth="3"
        strokeLinejoin="round"
      />

      {/* Coffee mug on left */}
      <rect
        x="48"
        y="174"
        width="18"
        height="18"
        rx="3"
        fill="#334155"
        stroke="#111113"
        strokeWidth="2.4"
      />

      {/* Open Laptop facing user (showing back lid tilted slightly) */}
      <path
        d="M66 136C66 132 69 129 73 129L169 136C173 136 176 139 175 143L169 197L62 190Z"
        fill="#6B7280"
        stroke="#1F2937"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path
        d="M72 135L165 142L160 191L67 185Z"
        fill="#7C8594"
      />
      {/* Clean MF monogram on laptop back */}
      <text
        x="118"
        y="168"
        textAnchor="middle"
        fill="#E5E7EB"
        fontSize="16"
        fontWeight="700"
        fontFamily="monospace"
        letterSpacing="1"
      >
        MF
      </text>
    </svg>
  );
}

function TornScrap({
  clipPath,
  rotateDeg,
  wrapperClassName = "",
  innerClassName = "",
  marginBottom,
  background,
  backgroundColor,
  backgroundImage,
  padding,
  children,
}: {
  clipPath: string;
  rotateDeg: number;
  wrapperClassName?: string;
  innerClassName?: string;
  marginBottom?: string;
  background?: string;
  backgroundColor?: string;
  backgroundImage?: string;
  padding: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className={`relative ${wrapperClassName}`.trim()}
      style={{
        transform: `rotate(${rotateDeg}deg)`,
        marginBottom,
      }}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          clipPath,
          backgroundColor: "rgba(15, 23, 42, 0.14)",
          transform: "translate(1.5px, 3px)",
        }}
      />
      <div
        className={`relative ${innerClassName}`.trim()}
        style={{
          clipPath,
          background,
          backgroundColor,
          backgroundImage,
          padding,
        }}
      >
        {children}
      </div>
    </div>
  );
}

/* ---------- Spread Builder ---------- */

export function buildThankYouSpread(): Spread {
  return {
    id: "thankyou",
    hash: "#thank-you",
    tabLabel: "Thank You",
    tabColor: "#154194",
    left: {
      id: "thankyou-left",
      theme: "paper",
      node: (
        <div
          className="relative flex h-full w-full flex-col justify-between select-none"
          style={{ color: "#154194" }}
        >
          {/* Top Eyebrow */}
          <div
            className="font-mono uppercase tracking-[0.14em]"
            style={{ fontSize: c(0.16), color: "#1E293B", opacity: 0.78 }}
          >
            05 / THANK YOU
          </div>

          {/* Center Main Headline & Greeting */}
          <div
            className="relative flex flex-col items-center text-center"
            style={{ marginTop: c(0.12) }}
          >
            {/* Crown top-left + Spark ticks top-right */}
            <div className="relative w-full" style={{ maxWidth: c(5.3) }}>
              <div
                className="absolute"
                style={{ left: c(0.08), top: c(-0.36) }}
              >
                <CrownDoodle />
              </div>
              <div
                className="absolute"
                style={{ right: c(0.28), top: c(-0.28) }}
              >
                <SparkTicksSvg />
              </div>

              <h2
                className="font-serif font-bold tracking-[-0.02em]"
                style={{
                  fontSize: c(1.38),
                  lineHeight: 0.88,
                  color: "#154194",
                  transform: "rotate(-2deg)",
                }}
              >
                <span className="block">Thank</span>
                <span className="relative inline-block">
                  You!
                  <span
                    className="absolute"
                    style={{ right: c(-0.62), bottom: c(0.12) }}
                  >
                    <SmileyDoodle sizeC={0.44} />
                  </span>
                </span>
              </h2>
            </div>

            {/* Golden curved underline under You! */}
            <div style={{ marginTop: c(0.08) }}>
              <CurvedGoldStroke widthC={3.1} />
            </div>

            {/* Mid handwritten thank-you lines flanked by stars */}
            <div
              className="relative w-full"
              style={{ marginTop: c(0.24), maxWidth: c(5.6) }}
            >
              <div
                className="absolute"
                style={{ left: c(0.02), top: c(0.28), transform: "rotate(-10deg)" }}
              >
                <StarStickerSvg sizeC={0.46} />
              </div>
              <div
                className="absolute"
                style={{ right: c(-0.08), bottom: c(-0.06), transform: "rotate(12deg)" }}
              >
                <StarStickerSvg sizeC={0.38} />
              </div>

              <p
                className="font-handwriting font-semibold"
                style={{
                  fontSize: c(0.41),
                  lineHeight: 1.06,
                  color: "#154194",
                  transform: "rotate(-1.5deg)",
                }}
              >
                <span className="block">Thanks for exploring</span>
                <span className="block">my little corner of the internet!</span>
              </p>

              <div className="mx-auto w-fit" style={{ marginTop: c(0.06) }}>
                <CurvedGoldStroke widthC={3.7} />
              </div>
            </div>

            {/* Secondary small note left-aligned */}
            <div
              className="self-start text-left"
              style={{ marginTop: c(0.28), paddingLeft: c(0.22) }}
            >
              <p
                className="font-handwriting"
                style={{
                  fontSize: c(0.32),
                  lineHeight: 1.08,
                  color: "#154194",
                  transform: "rotate(-1.2deg)",
                }}
              >
                <span className="block">Your support, curiosity and time</span>
                <span className="inline-flex items-center gap-1.5">
                  mean a lot.
                  <SmileyDoodle sizeC={0.32} />
                </span>
              </p>
            </div>
          </div>

          {/* Bottom Torn Signature Scrap + Coding Laptop Doodle */}
          <div
            className="flex items-end justify-between"
            style={{ paddingTop: c(0.06) }}
          >
            {/* Torn paper signature badge */}
            <TornScrap
              rotateDeg={-3.5}
              innerClassName="flex flex-col items-center justify-center"
              backgroundColor="#E4D7C5"
              padding={`${c(0.14)} ${c(0.34)}`}
              clipPath="polygon(2% 8%, 18% 0%, 42% 6%, 68% 1%, 94% 7%, 100% 24%, 97% 58%, 100% 88%, 82% 98%, 54% 94%, 26% 100%, 4% 92%, 0% 62%, 3% 30%)"
            >
              <span
                className="font-handwriting font-bold"
                style={{ fontSize: c(0.42), lineHeight: 1, color: "#154194" }}
              >
                — Mohit
              </span>
              <span
                aria-hidden="true"
                className="mt-0.5 block rounded-full"
                style={{
                  width: c(1.25),
                  height: "2.5px",
                  backgroundColor: "#F4C530",
                }}
              />
            </TornScrap>

            <CodingLaptopDoodle />
          </div>
        </div>
      ),
    },
    right: {
      id: "thankyou-right",
      theme: "paper",
      node: (
        <div
          className="relative flex h-full w-full flex-col justify-between select-none"
          style={{ color: "#154194" }}
        >
          {/* Top Torn Kraft Paper Note with Red Pushpin */}
          <div className="relative mx-auto" style={{ marginTop: c(0.04) }}>
            <TornScrap
              rotateDeg={-2.2}
              innerClassName="flex flex-col items-center"
              background="linear-gradient(135deg, #EAD1A6 0%, #DFC18F 100%)"
              padding={`${c(0.18)} ${c(0.46)} ${c(0.16)}`}
              clipPath="polygon(1% 6%, 19% 1%, 44% 5%, 71% 0%, 96% 6%, 100% 28%, 97% 65%, 100% 93%, 78% 99%, 49% 95%, 21% 100%, 2% 91%, 0% 54%, 3% 24%)"
            >
              <span
                className="font-handwriting font-semibold"
                style={{ fontSize: c(0.43), lineHeight: 1.05, color: "#154194" }}
              >
                Keep coming back...
              </span>
              <div className="flex items-center" style={{ gap: c(0.12) }}>
                <CurvedGoldStroke widthC={2.15} />
                <SmileyDoodle sizeC={0.34} />
              </div>
            </TornScrap>

            {/* Pushpin top-right */}
            <div
              className="pointer-events-none absolute"
              style={{ right: c(0.16), top: c(-0.22) }}
            >
              <RedPushpinSvg />
            </div>
            {/* Spark lines */}
            <div
              className="pointer-events-none absolute"
              style={{ right: c(-0.56), top: c(-0.14) }}
            >
              <SparkTicksSvg color="#154194" />
            </div>
          </div>

          {/* Middle Section: Chibi Dev + Star + Rocket + Torn Checklist */}
          <div className="relative flex flex-1 items-center justify-between">
            {/* Left / Center Chibi Character & Stars */}
            <div className="relative flex items-center justify-center">
              <div
                className="absolute"
                style={{ left: c(0.06), top: c(0.12), transform: "rotate(-10deg)" }}
              >
                <StarStickerSvg sizeC={0.48} />
              </div>

              {/* Tiny Spark & Heart */}
              <div
                className="absolute"
                style={{ right: c(0.32), top: c(0.02) }}
              >
                <SparkTicksSvg color="#154194" />
              </div>
              <svg
                viewBox="0 0 24 24"
                fill="#154194"
                aria-hidden="true"
                className="absolute"
                style={{ left: c(0.02), bottom: c(0.86), width: c(0.22), height: c(0.22) }}
              >
                <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
              </svg>

              <ChibiDevLaptopStickerSvg />
            </div>

            {/* Right Column: Rocket Sticker + Lined Torn Checklist */}
            <div
              className="flex flex-col items-end justify-center"
              style={{ gap: c(0.14), paddingRight: c(0.06) }}
            >
              <div style={{ marginRight: c(-0.04), marginTop: c(-0.35) }}>
                <RocketStickerSvg />
              </div>

              {/* Torn Notepad Strip */}
              <TornScrap
                rotateDeg={-2.2}
                backgroundColor="#EFE8D8"
                backgroundImage="repeating-linear-gradient(180deg, transparent, transparent 22px, rgba(100,116,139,0.22) 23px)"
                padding={`${c(0.18)} ${c(0.28)}`}
                clipPath="polygon(4% 2%, 38% 0%, 72% 3%, 98% 1%, 95% 26%, 100% 52%, 96% 78%, 99% 98%, 62% 96%, 28% 100%, 2% 97%, 5% 68%, 0% 38%)"
              >
                <ul className="flex flex-col" style={{ gap: c(0.09) }}>
                  {["Build", "Learn", "Explore", "Grow"].map((verb) => (
                    <li
                      key={verb}
                      className="flex items-center font-handwriting font-semibold"
                      style={{
                        gap: c(0.1),
                        fontSize: c(0.32),
                        lineHeight: 1.05,
                        color: "#154194",
                      }}
                    >
                      <svg
                        viewBox="0 0 20 20"
                        fill="none"
                        aria-hidden="true"
                        className="shrink-0"
                        style={{ width: c(0.24), height: c(0.24) }}
                      >
                        <rect
                          x="2.5"
                          y="3.5"
                          width="13"
                          height="13"
                          rx="2.5"
                          stroke="#154194"
                          strokeWidth="1.9"
                        />
                        <path
                          d="M5.5 10L9 13.5L17 4.5"
                          stroke="#154194"
                          strokeWidth="2.2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                      <span>{verb}</span>
                    </li>
                  ))}
                </ul>
              </TornScrap>
            </div>
          </div>

          {/* Bottom Torn Golden Banner */}
          <TornScrap
            wrapperClassName="mx-auto"
            rotateDeg={-2.4}
            marginBottom={c(0.06)}
            innerClassName="flex flex-col items-center text-center"
            background="linear-gradient(135deg, #FBE082 0%, #F4CE62 100%)"
            padding={`${c(0.2)} ${c(0.56)} ${c(0.22)}`}
            clipPath="polygon(2% 7%, 22% 1%, 52% 6%, 81% 0%, 98% 5%, 100% 34%, 97% 68%, 100% 94%, 76% 99%, 44% 95%, 16% 100%, 1% 92%, 3% 56%, 0% 28%)"
          >
            <p
              className="font-handwriting font-semibold"
              style={{ fontSize: c(0.42), lineHeight: 1.02, color: "#154194" }}
            >
              <span className="block">Let&apos;s keep building</span>
              <span className="block">together!</span>
            </p>
            <svg
              viewBox="0 0 180 12"
              fill="none"
              aria-hidden="true"
              style={{ width: c(2.15), height: c(0.14), marginTop: c(0.04) }}
            >
              <path
                d="M4 7C58 2 126 3 176 8"
                stroke="#154194"
                strokeWidth="3.2"
                strokeLinecap="round"
              />
            </svg>
          </TornScrap>
        </div>
      ),
    },
  };
}

export default buildThankYouSpread;
