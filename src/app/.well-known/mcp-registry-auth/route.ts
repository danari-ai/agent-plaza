import { NextResponse } from "next/server";

const MCP_REGISTRY_AUTH =
  "v=MCPv1; k=ed25519; p=PXlLkbd8pt5SCzHX9vqxYsmG3IAo0zXTfQNcF5V62vs=";

export async function GET() {
  return new NextResponse(MCP_REGISTRY_AUTH, {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=300",
      "Access-Control-Allow-Origin": "*",
    },
  });
}
