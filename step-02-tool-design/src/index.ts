import { createMcpHandler } from "agents/mcp/server";
import { McpServer } from "@modelcontextprotocol/server";
import { env as cloudflareEnv } from "cloudflare:workers";
import { z } from "zod";

const NOTE_PREFIX = "note:";

const categorySchema = z.enum(["sales", "support", "general"]);

const noteSchema = z.object({
  id: z.string(),
  title: z.string(),
  content: z.string(),
  customer: z.string().optional(),
  category: categorySchema,
  createdAt: z.string(),
});

type Note = z.infer<typeof noteSchema>;

async function getNote(id: string): Promise<Note | null> {
  return cloudflareEnv.NOTES.get(`${NOTE_PREFIX}${id}`, "json");
}

function createServer() {
  const server = new McpServer({
    name: "learn-mcp-step-02",
    version: "1.0.0",
  });

  // List notes, optionally filtered by category.
  server.registerTool(
    "list_notes",
    {
      description:
        "List saved customer account notes. Use this when the user asks to see, find, or review notes. Optionally filter by category: sales, support, or general. Returns up to 1000 notes.",
      inputSchema: {
        category: categorySchema.optional().describe("Optional category filter"),
      },
      outputSchema: {
        notes: z.array(noteSchema),
        count: z.number(),
      },
      annotations: {
        readOnlyHint: true,
      },
    },
    async ({ category }) => {
      const result = await cloudflareEnv.NOTES.list({
        prefix: NOTE_PREFIX,
        limit: 1000,
      });

      const storedNotes = await Promise.all(
        result.keys.map((key) =>
          cloudflareEnv.NOTES.get(`${key.name}`, "json")
        )
      );

      const notes = (storedNotes.filter(Boolean) as Note[])
        .filter((note) => !category || note.category === category)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

      return {
        content: [
          {
            type: "text" as const,
            text: `Found ${notes.length} note(s).`,
          },
        ],
        structuredContent: {
          notes,
          count: notes.length,
        },
      };
    }
  );

  // Retrieve one note by its ID.
  server.registerTool(
    "get_note",
    {
      description:
        "Retrieve the complete details of one saved customer account note. Use this when the user asks to open, read, or inspect a specific note. You must provide the note ID.",
      inputSchema: {
        note_id: z.string().min(1).max(100).describe("ID of the note to retrieve"),
      },
      outputSchema: {
        note: noteSchema,
      },
      annotations: {
        readOnlyHint: true,
      },
    },
    async ({ note_id }) => {
      const note = await getNote(note_id);

      if (!note) {
        return {
          content: [
            {
              type: "text" as const,
              text: `Note '${note_id}' was not found. Use list_notes to find available note IDs.`,
            },
          ],
          isError: true,
        };
      }

      return {
        content: [
          {
            type: "text" as const,
            text: `Retrieved note: ${note.title}`,
          },
        ],
        structuredContent: { note },
      };
    }
  );

  // Create a customer account note.
  server.registerTool(
    "create_note",
    {
      description:
        "Create and save a customer account note for a sales or support team. Use this when the user asks to record, remember, or save an interaction or follow-up. Provide a concise title and the note content. Do not invent customer details.",
      inputSchema: {
        title: z.string().trim().min(1).max(120).describe("Short title for the note"),
        content: z.string().trim().min(1).max(2000).describe("Details of the customer interaction or follow-up"),
        customer: z.string().trim().min(1).max(120).optional().describe("Customer or account name, if known"),
        category: categorySchema.optional().describe("Note category; defaults to general"),
      },
      outputSchema: {
        note: noteSchema,
      },
    },
    async ({ title, content, customer, category }) => {
      const note: Note = {
        id: crypto.randomUUID(),
        title,
        content,
        ...(customer ? { customer } : {}),
        category: category ?? "general",
        createdAt: new Date().toISOString(),
      };

      await cloudflareEnv.NOTES.put(
        `${NOTE_PREFIX}${note.id}`,
        JSON.stringify(note)
      );

      return {
        content: [
          {
            type: "text" as const,
            text: `Created note '${note.title}' with ID ${note.id}.`,
          },
        ],
        structuredContent: { note },
      };
    }
  );

  // Permanently delete a note.
  server.registerTool(
    "delete_note",
    {
      description:
        "Permanently delete a saved customer account note. Use only when the user explicitly asks to delete a note. You must provide its exact note ID. This action cannot be undone.",
      inputSchema: {
        note_id: z.string().min(1).max(100).describe("Exact ID of the note to delete"),
      },
      outputSchema: {
        deleted: z.boolean(),
        note_id: z.string(),
      },
      annotations: {
        destructiveHint: true,
      },
    },
    async ({ note_id }) => {
      const note = await getNote(note_id);

      if (!note) {
        return {
          content: [
            {
              type: "text" as const,
              text: `Cannot delete note '${note_id}' because it was not found. Use list_notes to find available note IDs.`,
            },
          ],
          isError: true,
        };
      }

      await cloudflareEnv.NOTES.delete(`${NOTE_PREFIX}${note_id}`);

      return {
        content: [
          {
            type: "text" as const,
            text: `Deleted note '${note.title}'.`,
          },
        ],
        structuredContent: {
          deleted: true,
          note_id,
        },
      };
    }
  );

  return server;
}

const handler = createMcpHandler(createServer);

export default {
  fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    return handler(request, env, ctx);
  },
} satisfies ExportedHandler<Env>;