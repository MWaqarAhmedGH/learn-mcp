# Step 02 — Deliberately Bad Tool Design

## 1. Example of a Poorly Designed MCP Tool

The following example demonstrates an intentionally poor design. It combines several unrelated operations into one tool, uses vague descriptions, accepts loosely defined inputs, and provides no structured output or safety annotations.

```typescript
server.registerTool(
  "manage_notes",
  {
    description: "Manage notes.",
    inputSchema: {
      action: z.string().optional(),
      id: z.string().optional(),
      title: z.string().optional(),
      content: z.string().optional(),
      category: z.string().optional(),
    },
  },
  async ({ action, id, title, content, category }) => {
    // Intentionally poor design:
    // - The action is not restricted to known values.
    // - Every input is optional.
    // - There are no length limits.
    // - The tool has no clear operation-specific behavior.
    // - Errors and results are not consistently structured.

    return {
      content: [
        {
          type: "text" as const,
          text: "Request processed.",
        },
      ],
    };
  }
);
```

This is an illustrative example only. It is not used by the deployed application and should not be registered in the production MCP server.

## 2. Why This Design Is Poor

| Problem | Why it matters |
|---|---|
| Vague tool description | The AI may not understand when to select the tool. |
| One tool for everything | The AI must guess which operation the user intends. |
| Optional inputs everywhere | Requests can arrive without the information needed to complete an operation. |
| Unrestricted action string | Invalid or unsupported actions are not prevented by the schema. |
| No input limits | Extremely long or unsuitable values can be accepted. |
| No structured output | Clients cannot reliably inspect returned data. |
| No safety annotations | The client receives no read-only or destructive-operation hints. |
| Generic response | The user receives no meaningful confirmation or recovery guidance. |

## 3. Comparison With the Actual Step 02 Implementation

The actual implementation uses four focused tools:

| Actual tool | Responsibility |
|---|---|
| `list_notes` | Lists saved notes and optionally filters by category. |
| `get_note` | Retrieves one note using its exact ID. |
| `create_note` | Creates a note with validated fields and sensible defaults. |
| `delete_note` | Deletes one existing note using its exact ID. |

The actual implementation improves tool quality through:

- Clear descriptions that help the AI select the correct tool.
- Separate tools for separate user intentions.
- Zod schemas with required fields, limits, and category validation.
- Structured content for successful operations.
- Read-only annotations on retrieval tools.
- A destructive-operation annotation on `delete_note`.
- Helpful error messages when a requested note does not exist.
- Cloudflare Workers KV for persistent storage across requests.

## 4. Key Learning

Good MCP tool design is not simply about making tools work. It is about making their purpose, inputs, outputs, and risks clear enough that an AI client can select and use them reliably.

The actual Step 02 notes toolset follows this approach, while the example above demonstrates what to avoid.
