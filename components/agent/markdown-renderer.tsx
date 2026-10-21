"use client";

import React, { Component, type ReactNode } from "react";
import ReactMarkdown from "react-markdown";
import Link from "next/link";
import { logError } from "@/lib/logger";
import { resolveMarkdownHref } from "@/lib/agent/markdown-links";

interface MarkdownRendererProps {
  content: string;
  /** Base path for relative links (e.g., /dashboard/locations/123) */
  basePath?: string;
}

/**
 * Fallback component when markdown parsing fails
 */
function FallbackRenderer({ content }: { content: string }): React.JSX.Element {
  return (
    <p dir="auto" className="text-sm whitespace-pre-wrap">
      {content}
    </p>
  );
}

/**
 * Error boundary specifically for markdown rendering
 */
interface MarkdownErrorBoundaryProps {
  children: ReactNode;
  fallbackContent: string;
}

interface MarkdownErrorBoundaryState {
  hasError: boolean;
}

class MarkdownErrorBoundary extends Component<
  MarkdownErrorBoundaryProps,
  MarkdownErrorBoundaryState
> {
  constructor(props: MarkdownErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): MarkdownErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo): void {
    logError("[MarkdownRenderer] Error:", error, {
      componentStack: errorInfo.componentStack,
    });
  }

  render(): ReactNode {
    if (this.state.hasError) {
      return <FallbackRenderer content={this.props.fallbackContent} />;
    }
    return this.props.children;
  }
}

export function MarkdownRenderer({
  content,
  basePath,
}: MarkdownRendererProps): React.JSX.Element {
  return (
    <MarkdownErrorBoundary fallbackContent={content}>
      <ReactMarkdown
        components={{
          p: ({ children }) => (
            <p dir="auto" className="mb-3 last:mb-0">
              {children}
            </p>
          ),
          strong: ({ children }) => (
            <strong className="font-semibold text-foreground">
              {children}
            </strong>
          ),
          ul: ({ children }) => (
            <ul className="list-disc ps-5 space-y-1 mb-3 last:mb-0">{children}</ul>
          ),
          ol: ({ children }) => (
            <ol className="list-decimal ps-5 space-y-1 mb-3 last:mb-0">{children}</ol>
          ),
          li: ({ children }) => (
            <li dir="auto">
              {children}
            </li>
          ),
          code: ({ children, className }) => {
            const isInline = className === undefined || className === "";
            if (isInline) {
              return (
                <code className="bg-zinc-800/60 px-1.5 py-0.5 rounded text-xs font-mono text-zinc-200">
                  {children}
                </code>
              );
            }
            return (
              <code className="block bg-zinc-900/80 p-3 rounded-md text-xs font-mono text-zinc-200 overflow-x-auto mb-2 border border-zinc-800/50 whitespace-pre-wrap break-words">
                {children}
              </code>
            );
          },
          pre: ({ children }) => (
            <pre className="mb-2 overflow-hidden">{children}</pre>
          ),
          a: ({ href, children }) => {
            const resolvedLink = resolveMarkdownHref(href, basePath);
            if (resolvedLink === null) {
              return <span className="text-muted-foreground">{children}</span>;
            }

            if (resolvedLink.isInternal) {
              return (
                <Link
                  href={resolvedLink.href}
                  className={
                    resolvedLink.isTabLink
                      ? "inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-zinc-800 text-zinc-100 hover:bg-zinc-700 transition-colors text-sm font-medium"
                      : "text-zinc-100 underline underline-offset-4 decoration-zinc-500 hover:decoration-zinc-300"
                  }
                >
                  {children}
                </Link>
              );
            }

            return (
              <a
                href={resolvedLink.href}
                target="_blank"
                rel="noopener noreferrer"
                className="text-zinc-100 underline underline-offset-4 decoration-zinc-500 hover:decoration-zinc-300"
              >
                {children}
              </a>
            );
          },
          h1: ({ children }) => (
            <h1
              dir="auto"
              className="text-lg font-semibold mb-2 text-foreground"
            >
              {children}
            </h1>
          ),
          h2: ({ children }) => (
            <h2
              dir="auto"
              className="text-base font-semibold mb-2 text-foreground"
            >
              {children}
            </h2>
          ),
          h3: ({ children }) => (
            <h3
              dir="auto"
              className="text-sm font-semibold mb-1 text-foreground"
            >
              {children}
            </h3>
          ),
          blockquote: ({ children }) => (
            <blockquote
              dir="auto"
              className="border-s-2 border-zinc-700 ps-3 text-zinc-400 mb-3"
            >
              {children}
            </blockquote>
          ),
        }}
      >
        {content}
      </ReactMarkdown>
    </MarkdownErrorBoundary>
  );
}
