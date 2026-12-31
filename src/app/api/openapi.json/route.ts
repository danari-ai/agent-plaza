import { NextResponse } from "next/server";
import { DEFAULT_BASE_URL } from "@/lib/aeo/generators";

export async function GET() {
  const spec = {
    openapi: "3.1.0",
    info: {
      title: "Agent Plaza API (Model-Agnostic Commerce & MCP Hub)",
      version: "1.0.0",
      description:
        "OpenAPI 3.1 specification for Agent Plaza — free small-business storefront builder, remote MCP server, agent feed, and vendor-agnostic TeacherModelRouter.",
    },
    servers: [{ url: DEFAULT_BASE_URL }],
    paths: {
      "/api/agent-feed": {
        get: {
          summary: "Normalized JSON feed of all onboarded offerings",
          parameters: [
            { name: "category", in: "query", schema: { type: "string", enum: ["saas", "local_dining", "wholesale"] } },
            { name: "q", in: "query", schema: { type: "string" } },
            { name: "sort", in: "query", schema: { type: "string", enum: ["unit_price", "price", "discount"] } },
          ],
          responses: { "200": { description: "Normalized offerings feed" } },
        },
      },
      "/api/stores": {
        get: {
          summary: "List all onboarded stores",
          responses: { "200": { description: "Store list" } },
        },
        post: {
          summary: "Create a new store storefront and auto-index for AI agents",
          responses: { "201": { description: "Store created" } },
        },
      },
      "/api/orders": {
        get: {
          summary: "List escrow orders (JSON or CSV tax receipt export)",
          parameters: [
            { name: "storeId", in: "query", schema: { type: "string" } },
            { name: "format", in: "query", schema: { type: "string", enum: ["json", "csv"] } },
          ],
          responses: { "200": { description: "Orders or CSV export" } },
        },
        post: {
          summary: "Create a KYA-verified escrow order",
          responses: { "201": { description: "Order created" } },
        },
      },
      "/api/mcp": {
        post: {
          summary: "Stateless MCP Streamable HTTP endpoint (JSON-RPC 2.0)",
          responses: {
            "200": { description: "JSON-RPC response" },
            "202": { description: "Notification accepted" },
          },
        },
        delete: {
          summary: "Terminate MCP session",
          responses: { "204": { description: "Session closed" } },
        },
      },
      "/api/agent-router/config": {
        get: {
          summary: "Get current vendor-agnostic TeacherModelRouter config",
          responses: { "200": { description: "Router config and provider presets" } },
        },
        patch: {
          summary: "Hot-swap teacher model provider/model per task",
          responses: { "200": { description: "Router config updated" } },
        },
      },
      "/api/agent-router/evaluate": {
        get: {
          summary: "Get router config, portable RULES.md profiles, and few_shot_examples",
          responses: { "200": { description: "Knowledge vault state" } },
        },
        post: {
          summary: "Evaluate query with deterministic quote + confidence-based escalation",
          responses: { "200": { description: "Evaluation result" } },
        },
      },
      "/api/agent-router/rules": {
        post: {
          summary: "Regenerate portable RULES.md for a store via active rule_generation provider",
          responses: { "200": { description: "RULES.md updated" } },
        },
      },
    },
  };

  return NextResponse.json(spec, {
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Cache-Control": "public, max-age=300",
    },
  });
}
