import { z } from 'zod';

export const MAX_TIPTAP_JSON_BYTES = 100 * 1024; // 100 KiB
export const MAX_TIPTAP_NODES = 2_000;
export const MAX_TIPTAP_TEXT_CHARS = 50_000;
export const MAX_LINK_HREF_LENGTH = 2_048;

const httpLinkHrefSchema = z
  .string()
  .trim()
  .min(1)
  .max(MAX_LINK_HREF_LENGTH)
  .refine(
    (value) => {
      try {
        const parsed = new URL(value);
        return parsed.protocol === 'http:' || parsed.protocol === 'https:';
      } catch {
        return false;
      }
    },
    { message: 'Links must use http:// or https://.' }
  );

const boldMarkSchema = z.object({ type: z.literal('bold') }).strict();
const italicMarkSchema = z.object({ type: z.literal('italic') }).strict();
const linkMarkSchema = z
  .object({
    type: z.literal('link'),
    attrs: z
      .object({
        href: httpLinkHrefSchema,
      })
      .strict(),
  })
  .strict();

export const tiptapMarkSchema = z.discriminatedUnion('type', [
  boldMarkSchema,
  italicMarkSchema,
  linkMarkSchema,
]);

const textNodeSchema = z
  .object({
    type: z.literal('text'),
    text: z.string(),
    marks: z.array(tiptapMarkSchema).optional(),
  })
  .strict();

const hardBreakNodeSchema = z
  .object({
    type: z.literal('hardBreak'),
  })
  .strict();

const inlineNodeSchema = z.discriminatedUnion('type', [
  textNodeSchema,
  hardBreakNodeSchema,
]);

const paragraphNodeSchema = z
  .object({
    type: z.literal('paragraph'),
    content: z.array(inlineNodeSchema).optional(),
  })
  .strict();

const headingNodeSchema = z
  .object({
    type: z.literal('heading'),
    attrs: z
      .object({
        level: z.union([z.literal(2), z.literal(3), z.literal(4)]),
      })
      .strict(),
    content: z.array(inlineNodeSchema).optional(),
  })
  .strict();

const codeBlockNodeSchema = z
  .object({
    type: z.literal('codeBlock'),
    attrs: z
      .object({
        language: z
          .string()
          .regex(/^[a-z0-9+#.-]{1,30}$/i)
          .nullable()
          .optional(),
      })
      .strict()
      .optional(),
    content: z.array(textNodeSchema).optional(),
  })
  .strict();

export interface TiptapListItemNode {
  type: 'listItem';
  content: TiptapBlockNode[];
}

export interface TiptapBulletListNode {
  type: 'bulletList';
  content: TiptapListItemNode[];
}

export interface TiptapOrderedListNode {
  type: 'orderedList';
  attrs?: { start?: number };
  content: TiptapListItemNode[];
}

export interface TiptapBlockquoteNode {
  type: 'blockquote';
  content: TiptapBlockNode[];
}

export type TiptapBlockNode =
  | z.infer<typeof paragraphNodeSchema>
  | z.infer<typeof headingNodeSchema>
  | z.infer<typeof codeBlockNodeSchema>
  | TiptapBulletListNode
  | TiptapOrderedListNode
  | TiptapBlockquoteNode;

const blockNodeSchema: z.ZodType<TiptapBlockNode> = z.lazy(() =>
  z.union([
    paragraphNodeSchema,
    headingNodeSchema,
    codeBlockNodeSchema,
    bulletListNodeSchema,
    orderedListNodeSchema,
    blockquoteNodeSchema,
  ])
);

const listItemNodeSchema: z.ZodType<TiptapListItemNode> = z.lazy(() =>
  z
    .object({
      type: z.literal('listItem'),
      content: z.array(blockNodeSchema).min(1),
    })
    .strict()
);

const bulletListNodeSchema: z.ZodType<TiptapBulletListNode> = z.lazy(() =>
  z
    .object({
      type: z.literal('bulletList'),
      content: z.array(listItemNodeSchema).min(1),
    })
    .strict()
);

const orderedListNodeSchema: z.ZodType<TiptapOrderedListNode> = z.lazy(() =>
  z
    .object({
      type: z.literal('orderedList'),
      attrs: z
        .object({
          start: z.number().int().positive().optional(),
        })
        .strict()
        .optional(),
      content: z.array(listItemNodeSchema).min(1),
    })
    .strict()
);

const blockquoteNodeSchema: z.ZodType<TiptapBlockquoteNode> = z.lazy(() =>
  z
    .object({
      type: z.literal('blockquote'),
      content: z.array(blockNodeSchema).min(1),
    })
    .strict()
);

export const tiptapDocSchema = z
  .object({
    type: z.literal('doc'),
    content: z.array(blockNodeSchema).optional(),
  })
  .strict();

export type TiptapDoc = z.infer<typeof tiptapDocSchema>;

function countNodesAndChars(node: {
  text?: string;
  content?: Array<{ text?: string; content?: unknown[] }>;
}): { nodes: number; chars: number } {
  let nodes = 1;
  let chars = typeof node.text === 'string' ? node.text.length : 0;

  if (Array.isArray(node.content)) {
    for (const child of node.content) {
      const sub = countNodesAndChars(
        child as {
          text?: string;
          content?: Array<{ text?: string; content?: unknown[] }>;
        }
      );
      nodes += sub.nodes;
      chars += sub.chars;
    }
  }

  return { nodes, chars };
}

export function validateTiptapDoc(input: unknown): TiptapDoc {
  const serialized = JSON.stringify(input);
  if (
    !serialized ||
    Buffer.byteLength(serialized, 'utf8') > MAX_TIPTAP_JSON_BYTES
  ) {
    throw new Error('Article content exceeds the 100 KiB limit.');
  }

  const doc = tiptapDocSchema.parse(input);
  const stats = countNodesAndChars(
    doc as unknown as {
      text?: string;
      content?: Array<{ text?: string; content?: unknown[] }>;
    }
  );

  if (stats.nodes > MAX_TIPTAP_NODES) {
    throw new Error('Article content has too many blocks.');
  }

  if (stats.chars > MAX_TIPTAP_TEXT_CHARS) {
    throw new Error('Article text exceeds the 50,000 character limit.');
  }

  return doc;
}

export function extractPlainText(doc: TiptapDoc): string {
  const parts: string[] = [];

  function walk(node: unknown) {
    if (!node || typeof node !== 'object') {
      return;
    }
    const record = node as {
      type?: string;
      text?: string;
      content?: unknown[];
    };
    if (record.type === 'text' && typeof record.text === 'string') {
      parts.push(record.text);
      return;
    }
    if (record.type === 'hardBreak') {
      parts.push(' ');
      return;
    }
    if (Array.isArray(record.content)) {
      for (const child of record.content) {
        walk(child);
      }
      parts.push(' ');
    }
  }

  walk(doc);
  return parts.join('').replace(/\s+/g, ' ').trim();
}

export function computeReadingTimeMinutes(doc: TiptapDoc): number {
  const text = extractPlainText(doc);
  if (!text) {
    return 1;
  }
  const wordCount = text.split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(wordCount / 200));
}

export function computeExcerpt(doc: TiptapDoc, maxChars = 160): string {
  const text = extractPlainText(doc);
  if (text.length <= maxChars) {
    return text;
  }
  const sliced = text.slice(0, maxChars).trimEnd();
  return `${sliced}...`;
}
