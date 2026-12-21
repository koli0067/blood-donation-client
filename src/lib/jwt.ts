export interface JwtUserPayload {
  id: string;
  email: string;
  role: "admin" | "volunteer" | "donor";
}

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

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

  return res.json();
}