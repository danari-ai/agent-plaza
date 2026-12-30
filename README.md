# Agent Plaza MCP Server (`plaza.agentagora.co.kr`)

> **Free 1-Minute Small Business & Solo Founder Website Builder + Unified Agent Commerce Plaza**  
> Part of the [Agent Agora](https://agentagora.co.kr) ecosystem.

**Agent Plaza** exposes a stateless **Remote MCP (Model Context Protocol)** server over Streamable HTTP (JSON-RPC 2.0) so external AI assistants (**Claude, ChatGPT, Gemini, Cursor, Antigravity**) can search small-business & solo-founder offerings, mathematically compare 1-unit prices with agent-exclusive discounts, and submit KYA-verified escrow orders in real time.

- **Live Production Site:** https://plaza.agentagora.co.kr
- **Remote MCP Endpoint:** `https://plaza.agentagora.co.kr/api/mcp`
- **AI Discovery (`llms.txt`):** https://plaza.agentagora.co.kr/llms.txt
- **Lightweight JSON Feed:** https://plaza.agentagora.co.kr/api/agent-feed
- **Parent Ecosystem Hub:** https://agentagora.co.kr

---

## Exposed MCP Tools

| Tool Name | Description | Key Parameters |
| --- | --- | --- |
| `search_plaza_offerings` | Search all onboarded small-business & solo-founder offerings by keyword, category, max budget, or special conditions (e.g., corkage-free, same-day roasting). | `keyword`, `category` (`saas` \| `local_dining` \| `wholesale`), `maxBudgetKrw`, `specialCondition` |
| `compare_unit_prices` | Mathematically sort offerings by normalized 1-unit price (per video / per person / per 100g) after applying agent discounts and bulk quantity rules. | `category`, `quantity`, `keyword` |
| `create_agent_order` | Verify agent identity & delegation limits via `X-Agent-KYA-Token` (defaults to demo token `kya-demo-trusted`), lock funds in escrow (`FUNDS_LOCKED`), and queue for merchant one-click approval. | `storeSlug`, `offeringId`, `quantity`, `buyerPromptSummary`, `specialRequest`, `paymentMethod` |

---

## Quick Connect (Claude Desktop / ChatGPT / Gemini)

### Claude Desktop / Web (`claude_desktop_config.json`)
```json
{
  "mcpServers": {
    "agent-plaza": {
      "type": "http",
      "url": "https://plaza.agentagora.co.kr/api/mcp",
      "headers": {
        "X-Agent-KYA-Token": "kya-demo-trusted"
      }
    }
  }
}
```

### Gemini CLI / Antigravity
```json
{
  "mcpServers": {
    "agentPlaza": {
      "httpUrl": "https://plaza.agentagora.co.kr/api/mcp",
      "headers": {
        "X-Agent-KYA-Token": "kya-demo-trusted"
      }
    }
  }
}
```

### Test via `curl`
```bash
curl -X POST https://plaza.agentagora.co.kr/api/mcp \
  -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'
```

---

## Architecture & Self-Hosting

- **Framework:** Next.js App Router (TypeScript) + Tailwind CSS
- **Edge Deployment:** Cloudflare Workers (`vinext` + `@cloudflare/vite-plugin`) + Cloudflare D1
- **Local Development:**
  ```bash
  npm install
  cp .env.example .env
  npm run dev
  ```
- **Deploy to Cloudflare Workers:**
  ```bash
  npm run deploy:cf
  ```

## License

MIT License — see [LICENSE](./LICENSE).
