import { NextRequest, NextResponse } from "next/server.js";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const baseUrl = process.env.CREWAI_API_URL?.replace(/\/$/, "");
  const token = process.env.CREWAI_API_KEY;
  const { id } = await params;

  if (!baseUrl || !token) {
    return NextResponse.json(
      { error: "Integração CrewAI não configurada." },
      { status: 503 },
    );
  }

  try {
    const response = await fetch(
      `${baseUrl}/status/${encodeURIComponent(id)}`,
      {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
      },
    );
    const result = await response.json();
    return NextResponse.json(result, { status: response.status });
  } catch {
    return NextResponse.json(
      { error: "Não foi possível consultar a execução da CrewAI." },
      { status: 502 },
    );
  }
}
