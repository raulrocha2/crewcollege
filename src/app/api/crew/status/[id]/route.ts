import { NextRequest, NextResponse } from "next/server.js";

import {
  fetchCrewAi,
  getCrewAiConfig,
  messageFromUpstream,
  missingConfigResponse,
  parseUpstreamResponse,
  upstreamErrorResponse,
} from "../../crewai.ts";

const STATUS_UNAVAILABLE = "Não foi possível consultar a execução da CrewAI.";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { baseUrl, token } = getCrewAiConfig();
  const { id } = await params;

  if (!baseUrl || !token) {
    return missingConfigResponse();
  }

  if (!id?.trim()) {
    return NextResponse.json(
      { error: "Identificador da execução inválido." },
      { status: 400 },
    );
  }

  try {
    const response = await fetchCrewAi(
      `${baseUrl}/status/${encodeURIComponent(id)}`,
      {
        headers: { Authorization: `Bearer ${token}` },
      },
    );
    const result = await parseUpstreamResponse(response);

    if (!response.ok) {
      const status = response.status === 404 ? 404 : 502;
      return upstreamErrorResponse(
        messageFromUpstream(
          result,
          response.status === 404
            ? "Execução da CrewAI não encontrada."
            : STATUS_UNAVAILABLE,
        ),
        status,
      );
    }

    return NextResponse.json(result, { status: response.status });
  } catch {
    return upstreamErrorResponse(STATUS_UNAVAILABLE);
  }
}
