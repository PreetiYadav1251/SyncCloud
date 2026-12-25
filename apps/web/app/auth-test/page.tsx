// "use client";

// import { useState } from "react";
// import { apiFetch } from "../../lib/api";

// export default function AuthTestPage() {
//   const [result, setResult] = useState("");
//   const [loading, setLoading] = useState(false);

//   async function testAuthentication() {
//     setLoading(true);
//     setResult("");

//     try {
//       const response = await apiFetch("/auth/me");

//       const data = await response.json();

//       setResult(
//         JSON.stringify(data, null, 2)
//       );
//     } catch (error) {
//       setResult(
//         error instanceof Error
//           ? error.message
//           : "Authentication failed"
//       );
//     } finally {
//       setLoading(false);
//     }
//   }

//   return (
//     <main
//       style={{
//         padding: "40px",
//         fontFamily: "Arial, sans-serif",
//       }}
//     >
//       <h1>SyncCloud Authentication Test</h1>

//       <p>
//         Verify the connection between Supabase Auth
//         and the FastAPI backend.
//       </p>

//       <button
//         onClick={testAuthentication}
//         disabled={loading}
//         style={{
//           background: "#1769e0",
//           color: "white",
//           border: "none",
//           padding: "12px 20px",
//           borderRadius: "8px",
//           cursor: "pointer",
//           marginTop: "20px",
//         }}
//       >
//         {loading
//           ? "Verifying..."
//           : "Test Authentication"}
//       </button>

//       <pre
//         style={{
//           marginTop: "24px",
//           padding: "20px",
//           background: "#f1f5f9",
//           color: "#172033",
//           borderRadius: "8px",
//           whiteSpace: "pre-wrap",
//         }}
//       >
//         {result}
//       </pre>
//     </main>
//   );
// }


"use client";

import { useState } from "react";
import { apiJson } from "../../lib/api";

export default function AuthTestPage() {
  const [result, setResult] = useState("");
  const [loading, setLoading] = useState(false);

  async function testAuthentication() {
    setLoading(true);
    setResult("");
    try {
      const data = await apiJson<unknown>("/auth/me");
      setResult(JSON.stringify(data, null, 2));
    } catch (error) {
      setResult(error instanceof Error ? error.message : "Authentication failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main style={{ padding: "40px", fontFamily: "Arial, sans-serif" }}>
      <h1>SyncCloud Authentication Test</h1>
      <p>Verify the connection between Supabase Auth and the FastAPI backend.</p>
      <button onClick={testAuthentication} disabled={loading} style={{
        background: "#1769e0", color: "white", border: "none",
        padding: "12px 20px", borderRadius: "8px", cursor: "pointer", marginTop: "20px",
      }}>
        {loading ? "Verifying..." : "Test Authentication"}
      </button>
      <pre aria-live="polite" style={{ marginTop: "24px", padding: "20px", background: "#f1f5f9", color: "#172033", borderRadius: "8px", whiteSpace: "pre-wrap" }}>
        {result}
      </pre>
    </main>
  );
}
