import { NextRequest, NextResponse } from "next/server.js";

import {
  getCrewAiConfig,
  missingConfigResponse,
  parseJsonBody,
  parseUpstreamResponse,
  upstreamErrorResponse,
} from "./crewai.ts";

export async function GET() {
  const { baseUrl, token } = getCrewAiConfig();

  if (!baseUrl || !token) {
    return missingConfigResponse();
  }

  try {
    const response = await fetch(`${baseUrl}/inputs`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });
    const result = await parseUpstreamResponse(response);
    return NextResponse.json(result, { status: response.status });
  } catch {
    return upstreamErrorResponse(
      "Não foi possível consultar os inputs da CrewAI.",
    );
  }
}

export async function POST(request: NextRequest) {
  const parsed = await parseJsonBody(request);
  if (!parsed.ok) {
    return NextResponse.json(
      { error: "Corpo da requisição inválido." },
      { status: 400 },
    );
  }

  const { baseUrl, token } = getCrewAiConfig();

  if (!baseUrl || !token) {
    return missingConfigResponse();
  }

  try {
    const response = await fetch(`${baseUrl}/kickoff`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ inputs: parsed.body }),
      cache: "no-store",
    });
    const result = await parseUpstreamResponse(response);
    return NextResponse.json(result, { status: response.status });
  } catch {
    return upstreamErrorResponse(
      "Não foi possível conectar à API da CrewAI.",
    );
  }
}
