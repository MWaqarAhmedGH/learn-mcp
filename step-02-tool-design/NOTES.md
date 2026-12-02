https://learn-mcp-step-02.waqar-mcp-lab26.workers.dev/mcp

## Implementation
- Implemented `list_notes`, `get_note`, `create_note`, and `delete_note`.
- Notes are stored in Cloudflare Workers KV using the `NOTES` binding.
- Verified all four tools using MCP Inspector.
- Tested all five realistic prompts in Claude.ai. Screenshots are saved in this folder (`claude.png`, `claude-test-2.png`, `claude-test-3.png`, `claude-test-4.png`, and `claude-test-5.png`).
- ChatGPT testing (`chatgpt.png`) is still pending because custom MCP connectors are not available on the ChatGPT Free plan.

## Reflection
- **What I learned:** I learned how to design focused, single-purpose MCP tools with clear Zod input schemas, safety annotations (`readOnlyHint`, `destructiveHint`), and persistent storage using Cloudflare Workers KV.
- **What was difficult and how I solved it:** Configuring the Cloudflare KV namespace binding correctly and managing Claude's Free plan limit of one active custom connector was tricky at first. I verified the `NOTES` KV binding in `wrangler.jsonc`, tested each tool locally in MCP Inspector first, and swapped out the Step 01 connector in Claude.ai so I could test the live Step 02 server end-to-end.
- **What I want to learn next:** I want to learn how to structure richer human-readable text summaries alongside `structuredContent` and connect MCP servers with additional AI clients and workflows.
