"use client";

import React, { Component, type ReactNode } from "react";
import ReactMarkdown from "react-markdown";
import Link from "next/link";
import { logError } from "@/lib/logger";
import { Button } from "@/components/ui/button";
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
            <ul className="list-disc ps-5 space-y-1 mb-3 last:mb-0">
              {children}
            </ul>
          ),
          ol: ({ children }) => (
            <ol className="list-decimal ps-5 space-y-1 mb-3 last:mb-0">
              {children}
            </ol>
          ),
          li: ({ children }) => <li dir="auto">{children}</li>,
          code: ({ children, className }) => {
            const isInline = className === undefined || className === "";
            if (isInline) {
              return (
                <code className="bg-ui-3/60 px-1.5 py-0.5 rounded text-xs font-mono text-ui-9">
                  {children}
                </code>
              );
            }
            return (
              <code className="block bg-ui-2/80 p-3 rounded-lg text-xs font-mono text-ui-9 overflow-x-auto mb-2 border border-ui-3/50 whitespace-pre-wrap break-words">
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
              return resolvedLink.isTabLink ? (
                <Button
                  asChild
                  variant="outline"
                  size="auto"
                  className="px-2 py-0.5"
                >
                  <Link href={resolvedLink.href}>{children}</Link>
                </Button>
              ) : (
                <Link
                  href={resolvedLink.href}
                  className="text-ui-10 underline underline-offset-4 decoration-ui-6 hover:decoration-ui-8"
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
                className="text-ui-10 underline underline-offset-4 decoration-ui-6 hover:decoration-ui-8"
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
          th: ({ children }) => <th dir="auto">{children}</th>,
          td: ({ children }) => <td dir="auto">{children}</td>,
          blockquote: ({ children }) => (
            <blockquote
              dir="auto"
              className="border-s-2 border-ui-4 ps-3 text-ui-7 mb-3"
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
