"use client";

import { useEffect } from "react";

function getErrorDigest(error: unknown): string | undefined {
  if (
    error instanceof Error &&
    "digest" in error &&
    typeof (error as { digest?: unknown }).digest === "string"
  ) {
    return (error as { digest: string }).digest;
  }
  return undefined;
}

export default function GlobalError({
  error,
  reset,
}: {
  error: unknown;
  reset: () => void;
}) {
  const digest = getErrorDigest(error);

  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html lang="en">
      <head>
        <title>Something went wrong</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <style>{`
          .ge-btn-primary:hover { opacity: 0.9; }
          .ge-btn-secondary:hover { background-color: rgba(20, 17, 15, 0.05); }
          .ge-btn-primary:focus-visible,
          .ge-btn-secondary:focus-visible {
            outline: 2px solid #FF6A13;
            outline-offset: 2px;
          }
        `}</style>
      </head>
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "48px 24px",
          backgroundColor: "#FAF7F2",
          color: "#14110F",
          fontFamily:
            'ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
          WebkitFontSmoothing: "antialiased",
          boxSizing: "border-box",
        }}
      >
        <main
          role="alert"
          style={{
            width: "100%",
            maxWidth: "32rem",
            borderRadius: "16px",
            border: "1px solid rgba(20, 17, 15, 0.12)",
            backgroundColor: "#fefdfd",
            padding: "40px 32px",
            boxShadow: "0 1px 2px rgba(20, 17, 15, 0.05)",
            boxSizing: "border-box",
          }}
        >
          <p
            style={{
              margin: 0,
              fontFamily:
                'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
              fontSize: "12px",
              fontWeight: 500,
              letterSpacing: "0.18em",
              textTransform: "uppercase",
              color: "#FF6A13",
            }}
          >
            Error · Root Fallback
          </p>

          <h1
            style={{
              margin: "16px 0 0",
              fontSize: "2.25rem",
              lineHeight: 1.05,
              fontWeight: 800,
              letterSpacing: "-0.02em",
              color: "#14110F",
            }}
          >
            Something went wrong.
          </h1>

          <p
            style={{
              margin: "16px 0 0",
              fontSize: "1rem",
              lineHeight: 1.6,
              color: "rgba(20, 17, 15, 0.75)",
            }}
          >
            The application hit an unexpected error before the page could
            finish rendering. Try again or return to the home page.
          </p>

          {digest ? (
            <p
              style={{
                margin: "20px 0 0",
                padding: "8px 12px",
                borderRadius: "6px",
                border: "1px solid rgba(20, 17, 15, 0.1)",
                backgroundColor: "#FAF7F2",
                fontFamily:
                  'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
                fontSize: "12px",
                color: "rgba(20, 17, 15, 0.7)",
              }}
            >
              Reference ID:{" "}
              <span style={{ color: "#14110F" }}>{digest}</span>
            </p>
          ) : null}

          <div
            style={{
              marginTop: "32px",
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              gap: "12px",
            }}
          >
            <button
              type="button"
              onClick={() => reset()}
              className="ge-btn-primary"
              style={{
                cursor: "pointer",
                border: "none",
                borderRadius: "9999px",
                backgroundColor: "#FF6A13",
                color: "#14110F",
                padding: "10px 20px",
                fontSize: "14px",
                fontWeight: 600,
                lineHeight: 1.4,
              }}
            >
              Try again
            </button>

            {/* Plain anchor ensures clean full-page recovery when root layout/router fails */}
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <a
              href="/"
              className="ge-btn-secondary"
              style={{
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                borderRadius: "9999px",
                border: "1px solid rgba(20, 17, 15, 0.2)",
                backgroundColor: "transparent",
                color: "#14110F",
                padding: "10px 20px",
                fontSize: "14px",
                fontWeight: 500,
                lineHeight: 1.4,
                textDecoration: "none",
              }}
            >
              Back to home
            </a>
          </div>
        </main>
      </body>
    </html>
  );
}
