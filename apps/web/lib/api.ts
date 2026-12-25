// // import { createClient } from "./supabase/client";

// // export async function apiFetch(
// //   endpoint: string,
// //   options: RequestInit = {}
// // ) {
// //   const supabase = createClient();

// //   const {
// //     data: { session },
// //     error,
// //   } = await supabase.auth.getSession();

// //   if (error || !session) {
// //     throw new Error(
// //       "You must log in to continue."
// //     );
// //   }

// //   const apiUrl = process.env.NEXT_PUBLIC_API_URL;

// //   if (!apiUrl) {
// //     throw new Error(
// //       "Backend API URL is not configured."
// //     );
// //   }

// //   const headers = new Headers(options.headers);

// //   headers.set(
// //     "Authorization",
// //     `Bearer ${session.access_token}`
// //   );

// //   const response = await fetch(
// //     `${apiUrl.replace(/\/$/, "")}/${endpoint.replace(/^\//, "")}`,
// //     {
// //       ...options,
// //       headers,
// //       cache: "no-store",
// //     }
// //   );

// //   if (response.status === 401) {
// //     throw new Error(
// //       "Your session is invalid or expired. Please log in again."
// //     );
// //   }

// //   return response;
// // }


// // import { createClient } from "./supabase/client";

// // const API_URL = process.env.NEXT_PUBLIC_API_URL;

// // export async function apiFetch(
// //   endpoint: string,
// //   options: RequestInit = {}
// // ): Promise<Response> {

// //   if (!API_URL) {
// //     throw new Error("Backend API URL is not configured.");
// //   }

// //   const supabase = createClient();

// //   const {
// //     data: { session },
// //     error,
// //   } = await supabase.auth.getSession();

// //   if (error || !session) {
// //     throw new Error("You must log in to continue.");
// //   }

// //   const headers = new Headers(options.headers);

// //   headers.set(
// //     "Authorization",
// //     `Bearer ${session.access_token}`
// //   );

// //   return fetch(
// //     `${API_URL.replace(/\/+$/, "")}/${endpoint.replace(/^\/+/, "")}`,
// //     {
// //       ...options,
// //       headers,
// //       cache: "no-store",
// //     }
// //   );
// // }


// import { createClient } from "./supabase/client";

// const API_URL =
//   process.env.NEXT_PUBLIC_API_URL ||
//   "http://localhost:8000";

// export async function authenticatedFetch(
//   endpoint: string,
//   options: RequestInit = {}
// ): Promise<Response> {
//   const supabase = createClient();

//   const {
//     data: { session },
//     error,
//   } = await supabase.auth.getSession();

//   if (error || !session?.access_token) {
//     throw new Error(
//       "Authentication required. Please log in again."
//     );
//   }

//   const headers = new Headers(options.headers);

//   headers.set(
//     "Authorization",
//     `Bearer ${session.access_token}`
//   );

//   if (
//     options.body &&
//     typeof options.body === "string" &&
//     !headers.has("Content-Type")
//   ) {
//     headers.set("Content-Type", "application/json");
//   }

//   const baseUrl = API_URL.replace(/\/+$/, "");

//   const path = endpoint.startsWith("/")
//     ? endpoint
//     : `/${endpoint}`;

//   return fetch(`${baseUrl}${path}`, {
//     ...options,
//     headers,
//     cache: "no-store",
//   });
// }

// export async function apiFetch<T>(
//   endpoint: string,
//   options: RequestInit = {}
// ): Promise<T> {
//   const response = await authenticatedFetch(
//     endpoint,
//     options
//   );

//   if (!response.ok) {
//     const data = await response
//       .json()
//       .catch(() => null);

//     throw new Error(
//       typeof data?.detail === "string"
//         ? data.detail
//         : `Request failed: ${response.status}`
//     );
//   }

//   if (response.status === 204) {
//     return undefined as T;
//   }

//   return response.json() as Promise<T>;
// }






// import { createClient } from "./supabase/client";

// const API_URL = (process.env.NEXT_PUBLIC_API_URL?.trim() || "http://localhost:8000").replace(/\/+$/, "");

// export async function authenticatedFetch(endpoint: string, options: RequestInit = {}): Promise<Response> {
//   if (!endpoint.startsWith("/") || endpoint.startsWith("//") || endpoint.includes("\\")) {
//     throw new Error("Expected a relative API endpoint");
//   }
//   const supabase = createClient();
//   const { data: { session }, error } = await supabase.auth.getSession();
//   if (error || !session?.access_token) {
//     throw new Error("Authentication required. Please log in again.");
//   }
//   const headers = new Headers(options.headers);
//   headers.set("Authorization", `Bearer ${session.access_token}`);
//   if (typeof options.body === "string" && !headers.has("Content-Type")) {
//     headers.set("Content-Type", "application/json");
//   }
//   return fetch(`${API_URL}${endpoint}`, { ...options, headers, cache: "no-store" });
// }

// // Compatibility with existing pages that call response.json().
// export const apiFetch = authenticatedFetch;

// // Use this helper when parsed JSON is preferred.
// export async function apiJson<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
//   const response = await authenticatedFetch(endpoint, options);
//   if (!response.ok) {
//     const data = await response.json().catch(() => null);
//     throw new Error(typeof data?.detail === "string" ? data.detail : `HTTP ${response.status}`);
//   }
//   return response.json() as Promise<T>;
// }


import { createClient } from "./supabase/client";

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL?.trim() ||
  "http://localhost:8000"
).replace(/\/+$/, "");

export async function authenticatedFetch(
  endpoint: string,
  options: RequestInit = {}
): Promise<Response> {
  if (
    !endpoint.startsWith("/") ||
    endpoint.startsWith("//") ||
    endpoint.includes("\\")
  ) {
    throw new Error("Expected a relative API endpoint");
  }

  const supabase = createClient();

  const {
    data: { session },
    error,
  } = await supabase.auth.getSession();

  if (error || !session?.access_token) {
    throw new Error(
      "Authentication required. Please log in again."
    );
  }

  const headers = new Headers(options.headers);

  headers.set(
    "Authorization",
    `Bearer ${session.access_token}`
  );

  if (
    typeof options.body === "string" &&
    !headers.has("Content-Type")
  ) {
    headers.set("Content-Type", "application/json");
  }

  return fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers,
    cache: "no-store",
  });
}

// Compatibility with existing pages.
export const apiFetch = authenticatedFetch;

// Returns parsed JSON directly.
export async function apiJson<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const response = await authenticatedFetch(
    endpoint,
    options
  );

  if (!response.ok) {
    const data = await response.json().catch(() => null);

    throw new Error(
      typeof data?.detail === "string"
        ? data.detail
        : `HTTP ${response.status}`
    );
  }

  return response.json() as Promise<T>;
}