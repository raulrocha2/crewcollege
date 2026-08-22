import { NextRequest, NextResponse } from "next/server.js";

import {
  getCrewAiConfig,
  missingConfigResponse,
  parseUpstreamResponse,
  upstreamErrorResponse,
} from "../../crewai.ts";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { baseUrl, token } = getCrewAiConfig();
  const { id } = await params;

  if (!baseUrl || !token) {
    return missingConfigResponse();
  }

  try {
    const response = await fetch(
      `${baseUrl}/status/${encodeURIComponent(id)}`,
      {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
      },
    );
    const result = await parseUpstreamResponse(response);
    return NextResponse.json(result, { status: response.status });
  } catch {
    return upstreamErrorResponse(
      "Não foi possível consultar a execução da CrewAI.",
    );
  }
}
