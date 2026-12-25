import { ImageResponse } from "next/og";
import { siteData } from "@/data/site";

const showLocationInMeta =
  (siteData as { showLocationInMeta?: boolean }).showLocationInMeta === true;
const ogRoleLine = showLocationInMeta
  ? "Full-Stack Developer · Pune"
  : "Full-Stack Developer · Open to internships";

export const alt = `Mohit Fegade — ${ogRoleLine}`;
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#FAF7F2",
          color: "#14110F",
          padding: "56px 68px",
          position: "relative",
          fontFamily: "sans-serif",
        }}
      >
        {/* Subtle inset frame */}
        <div
          style={{
            position: "absolute",
            top: 24,
            left: 24,
            right: 24,
            bottom: 24,
            border: "2px solid rgba(20, 17, 15, 0.14)",
            borderRadius: 20,
            display: "flex",
          }}
        />

        {/* Top row: monogram badge & accent pill */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            width: "100%",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: 88,
              height: 88,
              borderRadius: 20,
              backgroundColor: "#14110F",
              color: "#FAF7F2",
              fontSize: 48,
              fontWeight: 800,
              letterSpacing: "-0.04em",
            }}
          >
            <span>M</span>
            <span style={{ color: "#FF6A13" }}>.</span>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 10,
              padding: "10px 20px",
              borderRadius: 999,
              border: "2px solid rgba(20, 17, 15, 0.16)",
              fontSize: 20,
              fontWeight: 600,
              letterSpacing: "0.08em",
              textTransform: "uppercase",
              color: "#14110F",
            }}
          >
            <div
              style={{
                width: 10,
                height: 10,
                borderRadius: 999,
                backgroundColor: "#FF6A13",
              }}
            />
            <span>Portfolio</span>
          </div>
        </div>

        {/* Center main identity */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 18,
          }}
        >
          <div
            style={{
              fontSize: 104,
              fontWeight: 800,
              lineHeight: 0.96,
              letterSpacing: "-0.04em",
              color: "#14110F",
              display: "flex",
            }}
          >
            <span>Mohit Fegade</span>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 18,
            }}
          >
            <div
              style={{
                width: 56,
                height: 6,
                borderRadius: 999,
                backgroundColor: "#FF6A13",
              }}
            />
            <div
              style={{
                fontSize: 38,
                fontWeight: 500,
                letterSpacing: "-0.01em",
                color: "rgba(20, 17, 15, 0.78)",
              }}
            >
              {ogRoleLine}
            </div>
          </div>
        </div>

        {/* Bottom accent bar */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            width: "100%",
            fontSize: 22,
            color: "rgba(20, 17, 15, 0.56)",
            letterSpacing: "0.04em",
          }}
        >
          <span>Building web apps · B.Tech CSE</span>
          <span
            style={{
              color: "#FF6A13",
              fontWeight: 700,
            }}
          >
            M.
          </span>
        </div>
      </div>
    ),
    { ...size },
  );
}
