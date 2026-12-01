import { describe, it, expect } from "vitest";
import { createExecutionContext, env } from "cloudflare:test";
import worker from "./index";

/**
- JSON-RPC 2.0 response types for type-safe handling of MCP responses.
 */
interface JsonRpcSuccess<T> {
  jsonrpc: "2.0";
  id: string | number;
  result: T;
}

interface JsonRpcError {
  jsonrpc: "2.0";
  id: string | number;
  error: {
    code: number;
    message: string;
    data?: unknown;
  };
}

type JsonRpcResponse<T> = JsonRpcSuccess<T> | JsonRpcError;

/**
- Type guard to check if a JSON-RPC response is a success.
 */
function isJsonRpcSuccess<T>(response: JsonRpcResponse<T>): response is JsonRpcSuccess<T> {
  return "result" in response;
}

/**
- Helper to call a tool through the actual Worker's fetch handler.
 */
async function callTool(
  toolName: string,
  args: Record<string, unknown>
): Promise<JsonRpcResponse<{ content: Array<{ type: string; text: string }>; isError?: boolean }>> {
  const ctx = createExecutionContext();
  const response = await worker.fetch(
    new Request("http://localhost/mcp", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Accept": "application/json, text/event-stream",
        "Host": "localhost",
      },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: "test",
        method: "tools/call",
        params: { name: toolName, arguments: args },
      }),
    }),
    env as unknown as Record<string, string>,
    ctx
  );
  const text = await response.text();

  const message = text
    .split("\n")
    .find((line) => line.startsWith("data: "));

  if (!message) {
    throw new Error(`No SSE data message received: ${text}`);
  }

  const body = JSON.parse(message.slice(6));

  if ("error" in body) {
    throw new Error(`MCP error: ${JSON.stringify(body.error)}`);
  }

  return body as JsonRpcResponse<{
    content: Array<{ type: string; text: string }>;
    isError?: boolean;
  }>;
}

describe("MCP Server Tools", () => {
  describe("greet", () => {
    it("returns a greeting for a valid name", async () => {
      const result = await callTool("greet", { name: "Alice" });
      expect(isJsonRpcSuccess(result)).toBe(true);
      if (isJsonRpcSuccess(result)) {
        expect(result.result.content[0].type).toBe("text");
        expect(result.result.content[0].text).toBe("Hello, Alice!");
      }
    });

    it("returns a greeting for a different name", async () => {
      const result = await callTool("greet", { name: "Bob" });
      expect(isJsonRpcSuccess(result)).toBe(true);
      if (isJsonRpcSuccess(result)) {
        expect(result.result.content[0].text).toBe("Hello, Bob!");
      }
    });

    it("handles special characters in name", async () => {
      const result = await callTool("greet", { name: "Alice-Bob" });
      expect(isJsonRpcSuccess(result)).toBe(true);
      if (isJsonRpcSuccess(result)) {
        expect(result.result.content[0].text).toBe("Hello, Alice-Bob!");
      }
    });
  });

  describe("get_time", () => {
    it("returns current time in UTC by default", async () => {
      const result = await callTool("get_time", {});
      expect(isJsonRpcSuccess(result)).toBe(true);
      if (isJsonRpcSuccess(result)) {
        expect(result.result.content[0].type).toBe("text");
        expect(result.result.content[0].text).toMatch(/^Current time in UTC: /);
      }
    });

    it("returns current time in Asia/Karachi", async () => {
      const result = await callTool("get_time", { timezone: "Asia/Karachi" });
      expect(isJsonRpcSuccess(result)).toBe(true);
      if (isJsonRpcSuccess(result)) {
        expect(result.result.content[0].type).toBe("text");
        expect(result.result.content[0].text).toMatch(/^Current time in Asia\/Karachi: /);
      }
    });

    it("returns current time in America/New_York", async () => {
      const result = await callTool("get_time", { timezone: "America/New_York" });
      expect(isJsonRpcSuccess(result)).toBe(true);
      if (isJsonRpcSuccess(result)) {
        expect(result.result.content[0].type).toBe("text");
        expect(result.result.content[0].text).toMatch(/^Current time in America\/New_York: /);
      }
    });

    it("returns current time in Europe/London", async () => {
      const result = await callTool("get_time", { timezone: "Europe/London" });
      expect(isJsonRpcSuccess(result)).toBe(true);
      if (isJsonRpcSuccess(result)) {
        expect(result.result.content[0].type).toBe("text");
        expect(result.result.content[0].text).toMatch(/^Current time in Europe\/London: /);
      }
    });

    it("returns an error for invalid timezone", async () => {
      const result = await callTool("get_time", { timezone: "Invalid/Timezone" });
      expect(isJsonRpcSuccess(result)).toBe(true);
      if (isJsonRpcSuccess(result)) {
        expect(result.result.isError).toBe(true);
        expect(result.result.content[0].text).toMatch(/^Error: 'Invalid\/Timezone' is not a valid IANA timezone/);
      }
    });

    it("returns an error for empty string timezone", async () => {
      const result = await callTool("get_time", { timezone: "" });
      expect(isJsonRpcSuccess(result)).toBe(true);
      if (isJsonRpcSuccess(result)) {
        expect(result.result.isError).toBe(true);
        expect(result.result.content[0].text).toMatch(/^Error: '' is not a valid IANA timezone/);
      }
    });
  });

  describe("concurrency: no state leakage between requests", () => {
    it("handles 20 concurrent greet requests with different names correctly", async () => {
      const names = Array.from({ length: 20 }, (_, i) => `User${i + 1}`);

      const promises = names.map((name) =>
        callTool("greet", { name })
      );

      const results = await Promise.all(promises);

      // Verify each response matches its own name
      for (let i = 0; i < names.length; i++) {
        const result = results[i];
        expect(isJsonRpcSuccess(result)).toBe(true);
        if (isJsonRpcSuccess(result)) {
          expect(result.result.content[0].text).toBe(`Hello, ${names[i]}!`);
        }
      }
    });
  });
});
