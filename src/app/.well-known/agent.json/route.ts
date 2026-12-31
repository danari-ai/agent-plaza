import { NextResponse } from "next/server";
import { DEFAULT_BASE_URL, PARENT_HUB_URL } from "@/lib/aeo/generators";

export async function GET() {
  const agentCard = {
    name: "Agent Plaza",
    description:
      "Vendor-neutral A2A/MCP commerce hub for Korean small businesses & solo founders. Uses Inbound Teacher-via-MCP (zero server LLM API keys) with 4 anti-lock-in shields: stateless teacher separation, deterministic pricing/escrow core isolation, multi-teacher neutrality/injection guards, and HITL draft approval with 1-click RULES.md rollback.",
    url: DEFAULT_BASE_URL,
    version: "1.1.0",
    provider: {
      organization: "Agent Agora",
      url: PARENT_HUB_URL,
    },
    capabilities: {
      streaming: false,
      pushNotifications: false,
      stateTransitionHistory: true,
      inboundTeacherMcp: true,
    },
    defaultInputModes: ["text/plain", "application/json"],
    defaultOutputModes: ["application/json", "text/markdown"],
    endpoints: {
      mcp: `${DEFAULT_BASE_URL}/api/mcp`,
      documentation: `${DEFAULT_BASE_URL}/connect`,
      privacyPolicy: `${DEFAULT_BASE_URL}/privacy`,
      trustCenter: `${DEFAULT_BASE_URL}/trust`,
      openapi: `${DEFAULT_BASE_URL}/api/openapi.json`,
      llmsTxt: `${DEFAULT_BASE_URL}/llms.txt`,
      llmsFullTxt: `${DEFAULT_BASE_URL}/llms-full.txt`,
      agentFeed: `${DEFAULT_BASE_URL}/api/agent-feed`,
      routerConfig: `${DEFAULT_BASE_URL}/api/agent-router/config`,
      routerEvaluate: `${DEFAULT_BASE_URL}/api/agent-router/evaluate`,
      knowledgeExport: `${DEFAULT_BASE_URL}/api/agent-router/export`,
    },
    skills: [
      {
        id: "search_plaza_offerings",
        name: "Search Plaza Offerings",
        description:
          "Search onboarded Korean small-business and solo-founder offerings by keyword, category, max budget, or special condition.",
        tags: ["commerce", "search", "korea", "small-business"],
      },
      {
        id: "compare_unit_prices",
        name: "Compare Normalized 1-Unit Prices",
        description:
          "Mathematically rank offerings by normalized 1-unit price with agent-exclusive and bulk discounts applied.",
        tags: ["pricing", "comparison", "deterministic"],
      },
      {
        id: "create_agent_order",
        name: "Create KYA-Verified Escrow Order",
        description:
          "Verify X-Agent-KYA-Token spending limits and submit an escrow-locked order awaiting merchant approval.",
        tags: ["order", "escrow", "kya", "a2a"],
      },
      {
        id: "list_pending_escalations",
        name: "List Pending Inbound Teacher Escalations",
        description:
          "Fetch low-confidence policy/negotiation tickets queued for resolution by any external Teacher AI via MCP.",
        tags: ["inbound-teacher", "escalation", "vendor-neutral"],
      },
      {
        id: "submit_teacher_resolution",
        name: "Submit Inbound Teacher Resolution",
        description:
          "Submit a neutral grounded resolution into the portable few_shot_examples vault so future queries graduate to 0 external AI calls.",
        tags: ["inbound-teacher", "knowledge", "anti-lock-in"],
      },
      {
        id: "upsert_store_rules",
        name: "Submit Portable Store RULES.md Draft",
        description:
          "Stage a plain Markdown RULES.md draft for operator HITL approval with 1-click rollback (never overwrites live rules directly), keeping deterministic pricing and escrow rules locked server-side.",
        tags: ["rules-md", "hitl", "rollback", "portable", "knowledge-sovereignty"],
      },
    ],
  };

  return NextResponse.json(agentCard, {
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Cache-Control": "public, max-age=300",
    },
  });
}
