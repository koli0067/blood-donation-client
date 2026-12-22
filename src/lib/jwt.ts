export interface JwtUserPayload {
  id: string;
  email: string;
  role: "admin" | "volunteer" | "donor";
}

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";
const TOKEN_STORAGE_KEY = "bloodlink_jwt_token";

export function getJwtToken(): string | null {
  if (typeof window === "undefined") return null;
  return (
    window.localStorage.getItem(TOKEN_STORAGE_KEY) ||
    window.localStorage.getItem("token")
  );
}

export function setJwtToken(token: string) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
}

export async function issueJwtToken(user: JwtUserPayload) {
  const res = await fetch(`${API_BASE_URL}/api/auth/jwt`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    credentials: "include",
    body: JSON.stringify(user),
  });

  if (!res.ok) {
    throw new Error("Failed to issue JWT token");
  }

  const data = (await res.json()) as {
    token?: string;
    data?: { token?: string };
  };
  const token = data?.token ?? data?.data?.token;
  if (token) {
    setJwtToken(token);
  }

  return data;
}