import React, { type ReactNode } from 'react';
import type {
  TiptapBlockNode,
  TiptapDoc,
} from '@/features/writing/tiptap-validation';

interface InlineNode {
  type?: string;
  text?: string;
  marks?: Array<{ type?: string; attrs?: { href?: string } }>;
}

function isSafeHttpUrl(href: string | undefined): href is string {
  if (!href) {
    return false;
  }
  try {
    const parsed = new URL(href);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function renderInlineNodes(nodes: InlineNode[] | undefined): ReactNode {
  if (!nodes || nodes.length === 0) {
    return null;
  }

  return nodes.map((node, index) => {
    if (node.type === 'hardBreak') {
      return <br key={index} />;
    }

    if (node.type !== 'text' || typeof node.text !== 'string') {
      return null;
    }

    let content: ReactNode = node.text;
    for (const mark of node.marks ?? []) {
      if (mark.type === 'bold') {
        content = <strong>{content}</strong>;
      } else if (mark.type === 'italic') {
        content = <em>{content}</em>;
      } else if (mark.type === 'link' && isSafeHttpUrl(mark.attrs?.href)) {
        content = (
          <a
            href={mark.attrs.href}
            target="_blank"
            rel="noopener noreferrer nofollow ugc"
            className="text-accent hover:text-accent-hover underline underline-offset-4"
          >
            {content}
          </a>
        );
      }
    }

    return <React.Fragment key={index}>{content}</React.Fragment>;
  });
}

function renderBlockNode(node: TiptapBlockNode, index: number): ReactNode {
  switch (node.type) {
    case 'paragraph':
      return (
        <p key={index} className="text-text leading-[1.75]">
          {renderInlineNodes(node.content as InlineNode[] | undefined)}
        </p>
      );
    case 'heading': {
      const children = renderInlineNodes(
        node.content as InlineNode[] | undefined
      );
      if (node.attrs.level === 2) {
        return (
          <h2
            key={index}
            className="text-text mt-8 mb-3 font-serif text-2xl font-semibold"
          >
            {children}
          </h2>
        );
      }
      if (node.attrs.level === 3) {
        return (
          <h3 key={index} className="text-text mt-6 mb-2 text-xl font-semibold">
            {children}
          </h3>
        );
      }
      return (
        <h4 key={index} className="text-text mt-5 mb-2 text-lg font-semibold">
          {children}
        </h4>
      );
    }
    case 'bulletList':
      return (
        <ul key={index} className="text-text list-disc space-y-2 pl-6">
          {node.content.map((item, idx) => (
            <li key={idx}>
              {item.content.map((child, childIdx) =>
                renderBlockNode(child, childIdx)
              )}
            </li>
          ))}
        </ul>
      );
    case 'orderedList':
      return (
        <ol
          key={index}
          start={node.attrs?.start}
          className="text-text list-decimal space-y-2 pl-6"
        >
          {node.content.map((item, idx) => (
            <li key={idx}>
              {item.content.map((child, childIdx) =>
                renderBlockNode(child, childIdx)
              )}
            </li>
          ))}
        </ol>
      );
    case 'blockquote':
      return (
        <blockquote
          key={index}
          className="border-accent text-text-secondary border-l-2 pl-4 italic"
        >
          {node.content.map((child, childIdx) =>
            renderBlockNode(child, childIdx)
          )}
        </blockquote>
      );
    case 'codeBlock': {
      const code = (node.content ?? []).map((t) => t.text).join('');
      return (
        <pre
          key={index}
          className="border-border bg-sidebar text-sidebar-text overflow-x-auto rounded-[var(--radius-control)] border p-4 text-sm"
        >
          <code>{code}</code>
        </pre>
      );
    }
    default:
      return null;
  }
}

export function ArticleProse({ doc }: { doc: TiptapDoc }) {
  const blocks = doc.content ?? [];
  return (
    <div className="max-w-[68ch] space-y-5 text-[1.125rem] leading-[1.75]">
      {blocks.map((block, index) => renderBlockNode(block, index))}
    </div>
  );
}
