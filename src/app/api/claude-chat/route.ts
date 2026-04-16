import { NextResponse } from "next/server";

type Message = { role: "user" | "assistant" | "system"; content: string };

async function callAnthropic(prompt: string, max_tokens = 400) {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  const model = process.env.ANTHROPIC_MODEL || "claude-2";

  if (!apiKey) {
    return new Response(JSON.stringify({ error: "Missing ANTHROPIC_API_KEY" }), { status: 500 });
  }

  const payload = {
    model,
    prompt,
    max_tokens_to_sample: max_tokens,
  } as any;

  const resp = await fetch("https://api.anthropic.com/v1/complete", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify(payload),
  });

  if (!resp.ok) {
    const t = await resp.text();
    return new Response(JSON.stringify({ error: t }), { status: resp.status });
  }

  const json = await resp.json();
  return new Response(JSON.stringify(json), { status: 200 });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();

    let prompt = "";
    if (body.prompt) {
      prompt = body.prompt;
    } else if (Array.isArray(body.messages)) {
      // Simple conversion of messages to a single prompt — adjust as needed
      prompt = body.messages
        .map((m: Message) => {
          return `${m.role.toUpperCase()}: ${m.content}`;
        })
        .join("\n\n");
    } else {
      return NextResponse.json({ error: "No prompt or messages provided" }, { status: 400 });
    }

    const max_tokens = body.max_tokens ?? 400;
    return await callAnthropic(prompt, max_tokens);
  } catch (err: any) {
    return NextResponse.json({ error: err.message ?? String(err) }, { status: 500 });
  }
}
