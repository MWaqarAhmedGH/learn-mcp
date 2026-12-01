# Step 01 — Hello World: Remote MCP Server

**Live MCP URL:** https://learn-mcp-step-01.waqar-mcp-lab26.workers.dev/mcp

## Implementation
- Built a remote MCP server using TypeScript, Cloudflare Workers, and the MCP SDK.
- Transport: Streamable HTTP.
- Endpoint: /mcp.
- Worker: learn-mcp-step-01.
- Server handler is created at module level; a fresh MCP server and tools are registered per request.

## Available Tools
1. greet — accepts a 
ame and returns a friendly greeting.
2. get_time — returns the current time for an optional IANA 	imezone; defaults to UTC.

## Verification
- 
pm run typecheck — passed.
- 
pm test — passed; 10 tests, including 20 concurrent requests.
- Cloudflare deployment — successful.
- MCP Inspector — connected; TOOLS/LIST successful and both tools tested.
- Claude Free — custom connector successfully connected using No sign-in.
- Live Claude test — successfully called greet with Waqar and get_time with Asia/Karachi.

## Client Compatibility Note
ChatGPT custom MCP connection could not be tested because the current ChatGPT Free workspace does not expose Apps / Connectors or Developer Mode / custom MCP server settings. No plan upgrade was made.

## Deployment
- **Platform:** Cloudflare Workers
- **Worker name:** learn-mcp-step-01
- **Live endpoint:** https://learn-mcp-step-01.waqar-mcp-lab26.workers.dev/mcp
