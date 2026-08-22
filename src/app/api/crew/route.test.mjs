import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { NextRequest } from "next/server.js";

import { GET as getCrewInputs, POST as kickoffCrew } from "./route.ts";
import { GET as getCrewStatus } from "./status/[id]/route.ts";

const originalApiUrl = process.env.CREWAI_API_URL;
const originalApiKey = process.env.CREWAI_API_KEY;
const originalFetch = globalThis.fetch;

function configureCrewApi() {
  process.env.CREWAI_API_URL = "https://crew.example.test/";
  process.env.CREWAI_API_KEY = "secret-token";
}

function restoreEnvironmentVariable(name, value) {
  if (value === undefined) {
    delete process.env[name];
  } else {
    process.env[name] = value;
  }
}

afterEach(() => {
  restoreEnvironmentVariable("CREWAI_API_URL", originalApiUrl);
  restoreEnvironmentVariable("CREWAI_API_KEY", originalApiKey);
  globalThis.fetch = originalFetch;
});

test("GET /api/crew returns 503 when CrewAI is not configured", async () => {
  delete process.env.CREWAI_API_URL;
  delete process.env.CREWAI_API_KEY;

  const response = await getCrewInputs();

  assert.equal(response.status, 503);
  assert.deepEqual(await response.json(), {
    error: "Integração CrewAI não configurada.",
  });
});

test("GET /api/crew forwards the request with authentication", async () => {
  configureCrewApi();
  let receivedUrl;
  let receivedInit;
  globalThis.fetch = async (url, init) => {
    receivedUrl = url;
    receivedInit = init;
    return Response.json({ topic: "AI agents" }, { status: 200 });
  };

  const response = await getCrewInputs();

  assert.equal(receivedUrl, "https://crew.example.test/inputs");
  assert.deepEqual(receivedInit, {
    headers: { Authorization: "Bearer secret-token" },
    cache: "no-store",
  });
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { topic: "AI agents" });
});

test("POST /api/crew wraps inputs and preserves a JSON response", async () => {
  configureCrewApi();
  let receivedBody;
  globalThis.fetch = async (_url, init) => {
    receivedBody = init?.body;
    return Response.json({ kickoff_id: "run-123" }, { status: 202 });
  };
  const request = new NextRequest("http://localhost/api/crew", {
    method: "POST",
    body: JSON.stringify({ topic: "CrewAI" }),
    headers: { "Content-Type": "application/json" },
  });

  const response = await kickoffCrew(request);

  assert.equal(receivedBody, JSON.stringify({ inputs: { topic: "CrewAI" } }));
  assert.equal(response.status, 202);
  assert.deepEqual(await response.json(), { kickoff_id: "run-123" });
});

test("POST /api/crew converts a text response to a result object", async () => {
  configureCrewApi();
  globalThis.fetch = async () =>
    new Response("queued", {
      status: 202,
      headers: { "Content-Type": "text/plain" },
    });
  const request = new NextRequest("http://localhost/api/crew", {
    method: "POST",
    body: JSON.stringify({ topic: "CrewAI" }),
    headers: { "Content-Type": "application/json" },
  });

  const response = await kickoffCrew(request);

  assert.deepEqual(await response.json(), { result: "queued" });
});

test("GET /api/crew/status/:id URL-encodes the execution id", async () => {
  configureCrewApi();
  let receivedUrl;
  globalThis.fetch = async (url) => {
    receivedUrl = url;
    return Response.json({ status: "running" });
  };
  const request = new NextRequest(
    "http://localhost/api/crew/status/run%2Fwith%20spaces",
  );

  const response = await getCrewStatus(request, {
    params: Promise.resolve({ id: "run/with spaces" }),
  });

  assert.equal(
    receivedUrl,
    "https://crew.example.test/status/run%2Fwith%20spaces",
  );
  assert.deepEqual(await response.json(), { status: "running" });
});

test("route handlers return 502 when CrewAI cannot be reached", async () => {
  configureCrewApi();
  globalThis.fetch = async () => {
    throw new Error("network unavailable");
  };
  const request = new NextRequest("http://localhost/api/crew/status/run-123");

  const [inputsResponse, statusResponse] = await Promise.all([
    getCrewInputs(),
    getCrewStatus(request, {
      params: Promise.resolve({ id: "run-123" }),
    }),
  ]);

  assert.equal(inputsResponse.status, 502);
  assert.equal(statusResponse.status, 502);
});

test("GET /api/crew returns 502 when the upstream body is invalid JSON", async () => {
  configureCrewApi();
  globalThis.fetch = async () =>
    new Response("{not-json", {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });

  const response = await getCrewInputs();

  assert.equal(response.status, 502);
  assert.deepEqual(await response.json(), {
    error: "Não foi possível consultar os inputs da CrewAI.",
  });
});

test("GET /api/crew wraps a non-JSON upstream body", async () => {
  configureCrewApi();
  globalThis.fetch = async () =>
    new Response("<html>unavailable</html>", {
      status: 503,
      headers: { "Content-Type": "text/html" },
    });

  const response = await getCrewInputs();

  assert.equal(response.status, 503);
  assert.deepEqual(await response.json(), {
    result: "<html>unavailable</html>",
  });
});

test("POST /api/crew returns 400 when the request body is not JSON", async () => {
  configureCrewApi();
  const request = new NextRequest("http://localhost/api/crew", {
    method: "POST",
    body: "not-json",
    headers: { "Content-Type": "text/plain" },
  });

  const response = await kickoffCrew(request);

  assert.equal(response.status, 400);
  assert.deepEqual(await response.json(), {
    error: "Corpo da requisição inválido.",
  });
});

test("GET /api/crew/status/:id returns 400 when the execution id is empty", async () => {
  configureCrewApi();
  const request = new NextRequest("http://localhost/api/crew/status/");

  const response = await getCrewStatus(request, {
    params: Promise.resolve({ id: "  " }),
  });

  assert.equal(response.status, 400);
  assert.deepEqual(await response.json(), {
    error: "Identificador da execução inválido.",
  });
});

test("GET /api/crew/status/:id returns 404 when the execution is missing", async () => {
  configureCrewApi();
  globalThis.fetch = async () =>
    Response.json({ message: "Kickoff not found" }, { status: 404 });
  const request = new NextRequest("http://localhost/api/crew/status/missing");

  const response = await getCrewStatus(request, {
    params: Promise.resolve({ id: "missing" }),
  });

  assert.equal(response.status, 404);
  assert.deepEqual(await response.json(), {
    error: "Kickoff not found",
  });
});

test("GET /api/crew/status/:id returns 502 when CrewAI reports an error", async () => {
  configureCrewApi();
  globalThis.fetch = async () =>
    new Response("internal error", {
      status: 500,
      headers: { "Content-Type": "text/plain" },
    });
  const request = new NextRequest("http://localhost/api/crew/status/run-123");

  const response = await getCrewStatus(request, {
    params: Promise.resolve({ id: "run-123" }),
  });

  assert.equal(response.status, 502);
  assert.deepEqual(await response.json(), {
    error: "Não foi possível consultar a execução da CrewAI.",
  });
});

test("POST /api/crew returns 502 when kickoff JSON cannot be parsed", async () => {
  configureCrewApi();
  globalThis.fetch = async () =>
    new Response("ok{", {
      status: 202,
      headers: { "Content-Type": "application/json" },
    });
  const request = new NextRequest("http://localhost/api/crew", {
    method: "POST",
    body: JSON.stringify({ topic: "CrewAI" }),
    headers: { "Content-Type": "application/json" },
  });

  const response = await kickoffCrew(request);

  assert.equal(response.status, 502);
  assert.deepEqual(await response.json(), {
    error: "Não foi possível conectar à API da CrewAI.",
  });
});
