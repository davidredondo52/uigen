"use client";

export type ClaudeRequest = {
  prompt?: string;
  messages?: { role: "user" | "assistant" | "system"; content: string }[];
  max_tokens?: number;
};

export async function fetchClaude(body: ClaudeRequest) {
  const res = await fetch("/api/claude-chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Claude proxy error: ${res.status} ${text}`);
  }

  return res.json();
}
