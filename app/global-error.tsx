"use client";

export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, background: "#f5f7f5", color: "#123f36", fontFamily: "Arial, sans-serif" }}>
        <main style={{ display: "grid", minHeight: "100vh", placeItems: "center", padding: "24px" }}>
          <section style={{ width: "100%", maxWidth: "480px", borderRadius: "24px", background: "#ffffff", padding: "32px", textAlign: "center" }}>
            <p style={{ fontSize: "12px", fontWeight: 700, letterSpacing: "0.16em", textTransform: "uppercase" }}>Member portal</p>
            <h1 style={{ margin: "12px 0 0", fontSize: "32px" }}>Something went wrong</h1>
            <p style={{ margin: "12px 0 0", color: "#65736e", lineHeight: 1.6 }}>We couldn&apos;t load the portal. Please try again.</p>
            <button type="button" onClick={() => reset()} style={{ marginTop: "28px", border: 0, borderRadius: "14px", background: "#123f36", color: "#ffffff", cursor: "pointer", fontWeight: 700, padding: "12px 20px" }}>
              Try again
            </button>
          </section>
        </main>
      </body>
    </html>
  );
}
