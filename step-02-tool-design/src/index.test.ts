import { beforeEach, describe, it, expect } from "vitest";
import { createExecutionContext, env } from "cloudflare:test";
import worker from "./index";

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

interface ToolResult {
  content: Array<{ type: string; text: string }>;
  structuredContent?: Record<string, any>;
  isError?: boolean;
}

function isJsonRpcSuccess<T>(
  response: JsonRpcResponse<T>
): response is JsonRpcSuccess<T> {
  return "result" in response;
}

async function callTool(
  toolName: string,
  args: Record<string, unknown>
): Promise<JsonRpcResponse<ToolResult>> {
  const ctx = createExecutionContext();

  const response = await worker.fetch(
    new Request("http://localhost/mcp", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json, text/event-stream",
        Host: "localhost",
      },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: "test",
        method: "tools/call",
        params: { name: toolName, arguments: args },
      }),
    }),
    env,
    ctx
  );

  const responseText = await response.text();
  const message = responseText
    .split("\n")
    .find((line) => line.startsWith("data: "));

  if (!message) {
    throw new Error(`No SSE data message received: ${responseText}`);
  }

  const body = JSON.parse(message.slice(6));

  return body as JsonRpcResponse<ToolResult>;
}

async function createTestNote(title = "Test note") {
  const result = await callTool("create_note", {
    title,
    content: "Customer requested a price list on Friday.",
    customer: "Karachi Foods",
    category: "sales",
  });

  if (!isJsonRpcSuccess(result)) {
    throw new Error("Could not create test note");
  }

  return result.result.structuredContent!.note;
}

beforeEach(async () => {
  const existing = await env.NOTES.list({ prefix: "note:" });

  await Promise.all(
    existing.keys.map((key) => env.NOTES.delete(key.name))
  );
});

describe("Step 02 notes tools", () => {
  it("creates a note and returns structured content", async () => {
    const result = await callTool("create_note", {
      title: "Price list follow-up",
      content: "Called Ali. He wants a price list on Friday.",
      customer: "Karachi Foods",
      category: "sales",
    });

    expect(isJsonRpcSuccess(result)).toBe(true);

    if (isJsonRpcSuccess(result)) {
      const note = result.result.structuredContent!.note;

      expect(note.title).toBe("Price list follow-up");
      expect(note.customer).toBe("Karachi Foods");
      expect(note.category).toBe("sales");
      expect(note.id).toBeTruthy();
      expect(note.createdAt).toBeTruthy();
      expect(result.result.content[0].text).toContain("Created note");
    }
  });

  it("uses general as the default category", async () => {
    const result = await callTool("create_note", {
      title: "General reminder",
      content: "Call the customer next week.",
    });

    expect(isJsonRpcSuccess(result)).toBe(true);

    if (isJsonRpcSuccess(result)) {
      expect(result.result.structuredContent!.note.category).toBe("general");
    }
  });

  it("lists saved notes", async () => {
    await createTestNote("First note");
    await createTestNote("Second note");

    const result = await callTool("list_notes", {});

    expect(isJsonRpcSuccess(result)).toBe(true);

    if (isJsonRpcSuccess(result)) {
      expect(result.result.structuredContent!.count).toBe(2);
      expect(result.result.structuredContent!.notes).toHaveLength(2);
    }
  });

  it("filters notes by category", async () => {
    await createTestNote("Sales note");

    await callTool("create_note", {
      title: "Support note",
      content: "Customer reported a delivery issue.",
      category: "support",
    });

    const result = await callTool("list_notes", {
      category: "support",
    });

    expect(isJsonRpcSuccess(result)).toBe(true);

    if (isJsonRpcSuccess(result)) {
      expect(result.result.structuredContent!.count).toBe(1);
      expect(
        result.result.structuredContent!.notes[0].category
      ).toBe("support");
    }
  });

  it("retrieves a note by ID", async () => {
    const created = await createTestNote();

    const result = await callTool("get_note", {
      note_id: created.id,
    });

    expect(isJsonRpcSuccess(result)).toBe(true);

    if (isJsonRpcSuccess(result)) {
      expect(result.result.structuredContent!.note.id).toBe(created.id);
      expect(result.result.structuredContent!.note.title).toBe("Test note");
    }
  });

  it("returns a recoverable error when a note does not exist", async () => {
    const result = await callTool("get_note", {
      note_id: "missing-note-id",
    });

    expect(isJsonRpcSuccess(result)).toBe(true);

    if (isJsonRpcSuccess(result)) {
      expect(result.result.isError).toBe(true);
      expect(result.result.content[0].text).toContain("was not found");
      expect(result.result.content[0].text).toContain("list_notes");
    }
  });

  it("deletes an existing note", async () => {
    const created = await createTestNote();

    const result = await callTool("delete_note", {
      note_id: created.id,
    });

    expect(isJsonRpcSuccess(result)).toBe(true);

    if (isJsonRpcSuccess(result)) {
      expect(result.result.structuredContent!.deleted).toBe(true);
      expect(result.result.structuredContent!.note_id).toBe(created.id);
    }

    const retrieved = await callTool("get_note", {
      note_id: created.id,
    });

    expect(isJsonRpcSuccess(retrieved)).toBe(true);

    if (isJsonRpcSuccess(retrieved)) {
      expect(retrieved.result.isError).toBe(true);
    }
  });

  it("returns a recoverable error when deleting a missing note", async () => {
    const result = await callTool("delete_note", {
      note_id: "missing-note-id",
    });

    expect(isJsonRpcSuccess(result)).toBe(true);

    if (isJsonRpcSuccess(result)) {
      expect(result.result.isError).toBe(true);
      expect(result.result.content[0].text).toContain("was not found");
    }
  });

  it("keeps notes available across separate requests", async () => {
    const created = await createTestNote("Persistent note");

    const result = await callTool("get_note", {
      note_id: created.id,
    });

    expect(isJsonRpcSuccess(result)).toBe(true);

    if (isJsonRpcSuccess(result)) {
      expect(result.result.structuredContent!.note.title).toBe(
        "Persistent note"
      );
    }
  });
});