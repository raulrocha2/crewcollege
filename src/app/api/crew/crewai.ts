import { NextResponse } from "next/server.js";

export function getCrewAiConfig() {
  const baseUrl = process.env.CREWAI_API_URL?.replace(/\/$/, "");
  const token = process.env.CREWAI_API_KEY;
  return { baseUrl, token };
}

export function missingConfigResponse() {
  return NextResponse.json(
    { error: "Integração CrewAI não configurada." },
    { status: 503 },
  );
}

export function upstreamErrorResponse(message: string) {
  return NextResponse.json({ error: message }, { status: 502 });
}

export async function parseJsonBody(request: Request) {
  try {
    return { ok: true as const, body: await request.json() };
  } catch {
    return { ok: false as const };
  }
}

export async function parseUpstreamResponse(response: Response) {
  let text: string;
  try {
    text = await response.text();
  } catch {
    throw new Error("Failed to read CrewAI response body");
  }

  const contentType = response.headers.get("content-type") ?? "";
  const looksLikeJson =
    contentType.includes("application/json") || looksLikeJsonPayload(text);

  if (!text.trim()) {
    return {};
  }

  if (looksLikeJson) {
    try {
      return JSON.parse(text);
    } catch {
      throw new Error("Invalid JSON from CrewAI");
    }
  }

  return { result: text };
}

function looksLikeJsonPayload(text: string) {
  const trimmed = text.trim();
  return (
    (trimmed.startsWith("{") && trimmed.endsWith("}")) ||
    (trimmed.startsWith("[") && trimmed.endsWith("]"))
  );
}
