import { NextRequest, NextResponse } from "next/server";
import { MCP_TOOL_DEFINITIONS, executeMcpTool } from "@/lib/mcp/tools";

const CORS_HEADERS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers":
    "Content-Type, Authorization, X-Agent-KYA-Token, Mcp-Session-Id",
};

const SERVER_INFO = {
  name: "agent-plaza-mcp",
  version: "1.0.0",
};

const SERVER_INSTRUCTIONS =
  "에이전트 광장(Agent Plaza) 공식 원격 MCP 서버입니다. 소상공인·1인 기업 입점사의 실시간 상품·서비스를 search_plaza_offerings로 검색하고, compare_unit_prices로 1단위 환산 단가 및 에이전트 할인가를 수학적으로 비교한 뒤, create_agent_order로 KYA 한도 검증 및 에스크로 안전 주문을 접수하세요. 모든 단가와 할인율은 실시간 DB 기준으로 검증됩니다.";

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

export async function GET() {
  return NextResponse.json(
    {
      protocol: "MCP Streamable HTTP (JSON-RPC 2.0)",
      serverInfo: SERVER_INFO,
      instructions: SERVER_INSTRUCTIONS,
      tools: MCP_TOOL_DEFINITIONS.map((t) => ({
        name: t.name,
        description: t.description,
      })),
    },
    { headers: CORS_HEADERS }
  );
}

interface JsonRpcRequest {
  jsonrpc?: string;
  id?: string | number | null;
  method?: string;
  params?: Record<string, unknown>;
}

export async function POST(req: NextRequest) {
  let body: JsonRpcRequest;
  try {
    body = (await req.json()) as JsonRpcRequest;
  } catch {
    return NextResponse.json(
      {
        jsonrpc: "2.0",
        id: null,
        error: { code: -32700, message: "Parse error: invalid JSON payload" },
      },
      { status: 400, headers: CORS_HEADERS }
    );
  }

  const id = body.id ?? null;
  const method = body.method;

  if (!method || body.jsonrpc !== "2.0") {
    return NextResponse.json(
      {
        jsonrpc: "2.0",
        id,
        error: { code: -32600, message: "Invalid JSON-RPC 2.0 request" },
      },
      { status: 400, headers: CORS_HEADERS }
    );
  }

  if (method === "initialize") {
    return NextResponse.json(
      {
        jsonrpc: "2.0",
        id,
        result: {
          protocolVersion: "2025-03-26",
          capabilities: {
            tools: { listChanged: false },
          },
          serverInfo: SERVER_INFO,
          instructions: SERVER_INSTRUCTIONS,
        },
      },
      { headers: CORS_HEADERS }
    );
  }

  if (method === "notifications/initialized" || method === "ping") {
    return NextResponse.json(
      {
        jsonrpc: "2.0",
        id,
        result: {},
      },
      { headers: CORS_HEADERS }
    );
  }

  if (method === "tools/list") {
    return NextResponse.json(
      {
        jsonrpc: "2.0",
        id,
        result: {
          tools: MCP_TOOL_DEFINITIONS,
        },
      },
      { headers: CORS_HEADERS }
    );
  }

  if (method === "tools/call") {
    const params = body.params ?? {};
    const toolName = typeof params.name === "string" ? params.name : "";
    const args = params.arguments ?? {};
    const kyaToken = req.headers.get("x-agent-kya-token");

    if (!toolName) {
      return NextResponse.json(
        {
          jsonrpc: "2.0",
          id,
          error: { code: -32602, message: "Missing required parameter: name" },
        },
        { status: 400, headers: CORS_HEADERS }
      );
    }

    const execution = await executeMcpTool(toolName, args, kyaToken);

    return NextResponse.json(
      {
        jsonrpc: "2.0",
        id,
        result: {
          isError: Boolean(execution.isError),
          content: [
            {
              type: "text",
              text: JSON.stringify(execution.data, null, 2),
            },
          ],
          structuredContent: execution.data,
        },
      },
      { headers: CORS_HEADERS }
    );
  }

  return NextResponse.json(
    {
      jsonrpc: "2.0",
      id,
      error: { code: -32601, message: `Method not found: ${method}` },
    },
    { status: 404, headers: CORS_HEADERS }
  );
}
