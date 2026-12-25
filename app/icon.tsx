import { ImageResponse } from "next/og";

export const size = {
  width: 32,
  height: 32,
};
export const contentType = "image/png";

export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#14110F",
          color: "#FAF7F2",
          borderRadius: 7,
          fontSize: 20,
          fontWeight: 800,
          letterSpacing: "-0.05em",
          fontFamily: "sans-serif",
        }}
      >
        <span>M</span>
        <span style={{ color: "#FF6A13" }}>.</span>
      </div>
    ),
    { ...size },
  );
}
