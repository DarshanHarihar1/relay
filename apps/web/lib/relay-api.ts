import { getFirebaseAuth } from "./firebase";

const relayApiUrl = process.env.NEXT_PUBLIC_RELAY_API_URL ?? "";

function correlationId(): string {
  return globalThis.crypto.randomUUID();
}

export async function relayFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const user = getFirebaseAuth().currentUser;
  if (user === null) {
    throw new Error("Sign in is required");
  }

  const token = await user.getIdToken();
  const requestHeaders = new Headers(init.headers);
  const contentType = requestHeaders.get("Content-Type") ?? "application/json";
  const response = await fetch(`${relayApiUrl}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": contentType,
      "X-Correlation-ID": correlationId(),
    },
  });

  if (!response.ok) {
    throw new Error(`Relay API request failed with status ${response.status}`);
  }
  if (response.status === 204) {
    return undefined as T;
  }
  const body = await response.text();
  if (body === "") {
    return undefined as T;
  }
  return JSON.parse(body) as T;
}
