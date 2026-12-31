import { NextResponse } from "next/server";

const GLAMA_CLAIM_PAYLOAD = {
  $schema: "https://glama.ai/mcp/schemas/connector.json",
  claim: "glama_claim_VhI1krVLK7oX1mBm368sVn-ybYvJC0tp",
};

export async function GET() {
  return NextResponse.json(GLAMA_CLAIM_PAYLOAD, {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-cache",
      "Access-Control-Allow-Origin": "*",
    },
  });
}
