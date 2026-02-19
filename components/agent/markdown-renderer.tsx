"use client";

import React, { Component, type ReactNode } from "react";
import ReactMarkdown from "react-markdown";
import Link from "next/link";
import { logError } from "@/lib/logger";

interface MarkdownRendererProps {
  content: string;
  /** Base path for relative links (e.g., /dashboard/locations/123) */
  basePath?: string;
}

/**
 * Fallback component when markdown parsing fails
 */
function FallbackRenderer({ content }: { content: string }): React.JSX.Element {
  return <p className="text-sm whitespace-pre-wrap">{content}</p>;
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
            <p className="mb-2 leading-relaxed text-sm last:mb-0">{children}</p>
          ),
          strong: ({ children }) => (
            <strong className="font-semibold text-foreground">
              {children}
            </strong>
          ),
          ul: ({ children }) => (
            <ul className="list-disc pl-4 space-y-1 mb-2">{children}</ul>
          ),
          ol: ({ children }) => (
            <ol className="list-decimal pl-4 space-y-1 mb-2">{children}</ol>
          ),
          li: ({ children }) => (
            <li className="text-sm leading-relaxed">{children}</li>
          ),
          code: ({ children, className }) => {
            const isInline = className === undefined || className === "";
            if (isInline) {
              return (
                <code className="bg-zinc-800/60 px-1.5 py-0.5 rounded text-xs font-mono text-orange-300 border border-zinc-700/50">
                  {children}
                </code>
              );
            }
            return (
              <code className="block bg-zinc-900/80 p-3 rounded-md text-xs font-mono text-orange-200 overflow-x-auto mb-2 border border-zinc-800/50 whitespace-pre-wrap break-words">
                {children}
              </code>
            );
          },
          pre: ({ children }) => (
            <pre className="mb-2 overflow-hidden">{children}</pre>
          ),
          a: ({ href, children }) => {
            // Check if it's a relative tab link (e.g., /reviews, /posts)
            const isTabLink =
              href?.startsWith("/") === true &&
              href?.startsWith("//") !== true &&
              href?.includes(".") !== true;

            if (
              isTabLink === true &&
              basePath !== undefined &&
              basePath !== ""
            ) {
              // Convert /reviews to /dashboard/locations/123/reviews
              const fullPath = `${basePath}${href}`;
              return (
                <Link
                  href={fullPath}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-primary/10 text-primary hover:bg-primary/20 transition-colors text-xs font-medium"
                >
                  {children}
                </Link>
              );
            }

            // External links open in new tab
            return (
              <a
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary underline underline-offset-2 hover:text-primary/80"
              >
                {children}
              </a>
            );
          },
          h1: ({ children }) => (
            <h1 className="text-lg font-semibold mb-2 text-foreground">
              {children}
            </h1>
          ),
          h2: ({ children }) => (
            <h2 className="text-base font-semibold mb-2 text-foreground">
              {children}
            </h2>
          ),
          h3: ({ children }) => (
            <h3 className="text-sm font-semibold mb-1 text-foreground">
              {children}
            </h3>
          ),
          blockquote: ({ children }) => (
            <blockquote className="border-l-2 border-primary/50 pl-3 italic text-muted-foreground mb-2">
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
