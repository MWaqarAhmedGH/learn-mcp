import { createMcpHandler } from "agents/mcp/server";
import { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";

/**
 * Factory function that creates a fresh McpServer instance for each request.
 * This ensures the server is completely stateless - no request data is kept in module scope.
 * The handler calls this factory on every incoming MCP request.
 */
function createServer() {
  const server = new McpServer({
    name: "learn-mcp-step-01",
    version: "1.0.0",
  });

  // Tool 1: greet - takes a required name and returns a friendly greeting
  server.registerTool(
    "greet",
    {
      description: "Return a friendly greeting for the given name",
      inputSchema: z.object({
        name: z.string().min(1).describe("The name to greet"),
      }),
    },
    async ({ name }) => {
      return {
        content: [{ type: "text", text: `Hello, ${name}!` }],
      };
    }
  );

  // Tool 2: get_time - takes an optional IANA timezone and returns the current time
  server.registerTool(
    "get_time",
    {
      description: "Return the current time in the specified IANA timezone (defaults to UTC)",
      inputSchema: z.object({
        timezone: z
          .string()
          .optional()
          .default("UTC")
          .describe("IANA timezone identifier, e.g., 'America/New_York', 'Europe/London', 'Asia/Tokyo'"),
      }),
    },
    async ({ timezone }) => {
      try {
        const now = new Date();
        const formatter = new Intl.DateTimeFormat("en-US", {
          timeZone: timezone,
          year: "numeric",
          month: "long",
          day: "numeric",
          hour: "numeric",
          minute: "2-digit",
          second: "2-digit",
          hour12: true,
        });
        const formatted = formatter.format(now);
        return {
          content: [{ type: "text", text: `Current time in ${timezone}: ${formatted}` }],
        };
      } catch {
        return {
          content: [
            {
              type: "text",
              text: `Error: '${timezone}' is not a valid IANA timezone. Examples: 'UTC', 'America/New_York', 'Europe/London', 'Asia/Tokyo'.`,
            },
          ],
          isError: true,
        };
      }
    }
  );

  return server;
}

/**
 * Module-level handler created ONCE when the Worker starts.
 * It receives the factory function and internally calls it on every request.
 * This is the stateless pattern: handler is singleton, factory runs per-request.
 */
const handler = createMcpHandler(createServer);

/**
 * Cloudflare Workers fetch handler.
 * Delegates to the MCP handler which serves /mcp over Streamable HTTP.
 */
export default {
  fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    return handler(request, env, ctx);
  },
} satisfies ExportedHandler<Env>;