import { NextRequest, NextResponse } from "next/server";
import { MCP_TOOL_DEFINITIONS, executeMcpTool } from "@/lib/mcp/tools";

const CORS_HEADERS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
  "Access-Control-Allow-Headers":
    "Content-Type, Accept, Authorization, X-Agent-KYA-Token, Mcp-Session-Id, MCP-Protocol-Version",
  "Access-Control-Expose-Headers": "Mcp-Session-Id, MCP-Protocol-Version",
};

const SERVER_INFO = {
  name: "agent-plaza-mcp",
  title: "Agent Plaza — Small Business & Solo Founder Commerce MCP Server",
  version: "1.0.0",
  websiteUrl: "https://plaza.agentagora.co.kr",
};

const SERVER_INSTRUCTIONS =
  "Official remote MCP server for Agent Plaza (plaza.agentagora.co.kr, part of Agent Agora). Commerce flow: search_plaza_offerings -> compare_unit_prices -> create_agent_order (KYA escrow FUNDS_LOCKED). Vendor-neutral Inbound Teacher-via-MCP flow: list_pending_escalations -> submit_teacher_resolution (saves neutral few-shot Q&A so future queries graduate to 0 AI calls) or upsert_store_rules (RULES.md only; prices remain locked server-side).";

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

export async function DELETE() {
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
        annotations: t.annotations,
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

  // MCP 2025-03-26 Streamable HTTP: all JSON-RPC notifications (or messages without id) return 202 Accepted
  if (method.startsWith("notifications/") || body.id === undefined) {
    return new NextResponse(null, { status: 202, headers: CORS_HEADERS });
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

  if (method === "ping") {
    return NextResponse.json(
      {
        jsonrpc: "2.0",
        id,
        result: {},
      },
      { headers: CORS_HEADERS }
    );
  }

  if (method === "prompts/list") {
    return NextResponse.json(
      {
        jsonrpc: "2.0",
        id,
        result: { prompts: [] },
      },
      { headers: CORS_HEADERS }
    );
  }

  if (method === "resources/list") {
    return NextResponse.json(
      {
        jsonrpc: "2.0",
        id,
        result: { resources: [] },
      },
      { headers: CORS_HEADERS }
    );
  }

  if (method === "resources/templates/list") {
    return NextResponse.json(
      {
        jsonrpc: "2.0",
        id,
        result: { resourceTemplates: [] },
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
    { status: 200, headers: CORS_HEADERS }
  );
}
