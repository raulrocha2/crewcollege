import { NextRequest, NextResponse } from "next/server.js";

function getConfig() {
  const baseUrl = process.env.CREWAI_API_URL?.replace(/\/$/, "");
  const token = process.env.CREWAI_API_KEY;
  return { baseUrl, token };
}

export async function GET() {
  const { baseUrl, token } = getConfig();

  if (!baseUrl || !token) {
    return NextResponse.json(
      { error: "Integração CrewAI não configurada." },
      { status: 503 },
    );
  }

  try {
    const response = await fetch(`${baseUrl}/inputs`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });
    const result = await response.json();
    return NextResponse.json(result, { status: response.status });
  } catch {
    return NextResponse.json(
      { error: "Não foi possível consultar os inputs da CrewAI." },
      { status: 502 },
    );
  }
}

export async function POST(request: NextRequest) {
  const body = await request.json();
  const { baseUrl, token } = getConfig();

  if (!baseUrl || !token) {
    return NextResponse.json(
      { error: "Integração CrewAI não configurada." },
      { status: 503 },
    );
  }

  try {
    const response = await fetch(`${baseUrl}/kickoff`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ inputs: body }),
      cache: "no-store",
    });

    const contentType = response.headers.get("content-type") ?? "";
    const result = contentType.includes("application/json")
      ? await response.json()
      : { result: await response.text() };

    return NextResponse.json(result, { status: response.status });
  } catch {
    return NextResponse.json(
      { error: "Não foi possível conectar à API da CrewAI." },
      { status: 502 },
    );
  }
}
