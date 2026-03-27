"use client";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            minHeight: "100vh",
            gap: "1rem",
            fontFamily: "system-ui, sans-serif",
            backgroundColor: "#F5F7FA",
            color: "#111827",
          }}
        >
          <p style={{ fontSize: "0.875rem", fontWeight: 500, color: "#EF4444" }}>
            Something went wrong
          </p>
          <p
            style={{
              fontSize: "0.75rem",
              color: "#9CA3AF",
              maxWidth: "28rem",
              textAlign: "center",
            }}
          >
            {error.message || "A critical error occurred."}
          </p>
          <button
            onClick={reset}
            style={{
              fontSize: "0.8125rem",
              fontWeight: 500,
              padding: "0.375rem 0.75rem",
              border: "1px solid #D1D5DB",
              borderRadius: "7px",
              backgroundColor: "#FFFFFF",
              cursor: "pointer",
              color: "#111827",
            }}
          >
            Try again
          </button>
        </div>
      </body>
    </html>
  );
}
