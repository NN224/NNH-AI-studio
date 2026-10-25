import type React from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Card } from "@/components/ui/card";
import Image from "next/image";
import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import type { MDXComponents } from "mdx/types";

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export const mdxComponents: MDXComponents = {
  h1: ({ children, ...props }: React.HTMLAttributes<HTMLHeadingElement>) => (
    <h1
      className="mt-10 mb-4 text-3xl font-bold tracking-tight text-ui-12 md:text-4xl"
      {...props}
    >
      {children}
    </h1>
  ),

  h2: ({ children, ...props }: React.HTMLAttributes<HTMLHeadingElement>) => {
    const text = typeof children === "string" ? children : "";
    const id = slugify(text);
    return (
      <h2
        id={id}
        className="mt-10 mb-4 scroll-mt-24 text-2xl font-semibold tracking-tight text-ui-12 md:text-3xl"
        {...props}
      >
        <a href={`#${id}`} className="no-underline hover:text-brand-400">
          {children}
        </a>
      </h2>
    );
  },

  h3: ({ children, ...props }: React.HTMLAttributes<HTMLHeadingElement>) => (
    <h3
      className="mt-8 mb-3 text-xl font-semibold tracking-tight text-ui-12"
      {...props}
    >
      {children}
    </h3>
  ),

  p: ({ children, ...props }: React.HTMLAttributes<HTMLParagraphElement>) => (
    <p
      className="mb-5 leading-7 text-ui-8 [&:not(:first-child)]:mt-4"
      {...props}
    >
      {children}
    </p>
  ),

  a: ({
    href,
    children,
    ...props
  }: React.AnchorHTMLAttributes<HTMLAnchorElement>) => {
    const isExternal = href?.startsWith("http");
    if (isExternal === true) {
      return (
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className="font-medium text-brand-400 underline underline-offset-4 transition-colors hover:text-brand-300"
          {...props}
        >
          {children}
        </a>
      );
    }
    return (
      <Link
        href={href ?? "#"}
        className="font-medium text-brand-400 underline underline-offset-4 transition-colors hover:text-brand-300"
        {...props}
      >
        {children}
      </Link>
    );
  },

  ul: ({ children, ...props }: React.HTMLAttributes<HTMLUListElement>) => (
    <ul className="my-5 ml-6 list-disc space-y-2 text-ui-8" {...props}>
      {children}
    </ul>
  ),

  ol: ({ children, ...props }: React.HTMLAttributes<HTMLOListElement>) => (
    <ol className="my-5 ml-6 list-decimal space-y-2 text-ui-8" {...props}>
      {children}
    </ol>
  ),

  li: ({ children, ...props }: React.HTMLAttributes<HTMLLIElement>) => (
    <li className="leading-7" {...props}>
      {children}
    </li>
  ),

  blockquote: ({
    children,
    ...props
  }: React.HTMLAttributes<HTMLQuoteElement>) => (
    <blockquote
      className="my-6 rounded-lg border border-border bg-muted/30 py-3 px-4 italic text-foreground"
      {...props}
    >
      {children}
    </blockquote>
  ),

  code: ({
    children,
    className,
    ...props
  }: React.HTMLAttributes<HTMLElement>) => {
    const isBlock = className?.includes("language-");
    if (isBlock === true) {
      return (
        <code className={className} {...props}>
          {children}
        </code>
      );
    }
    return (
      <code
        className="rounded-md bg-ui-3 px-1.5 py-0.5 text-sm font-medium text-brand-300"
        {...props}
      >
        {children}
      </code>
    );
  },

  pre: ({ children, ...props }: React.HTMLAttributes<HTMLPreElement>) => (
    <pre
      className="my-6 overflow-x-auto rounded-lg border border-border bg-ui-1 p-4 text-sm"
      {...props}
    >
      {children}
    </pre>
  ),

  img: (props: React.ImgHTMLAttributes<HTMLImageElement>) => (
    <Image
      src={String(props.src ?? "")}
      alt={props.alt ?? ""}
      width={800}
      height={450}
      className="my-6 rounded-lg border border-ui-3"
      unoptimized
    />
  ),

  hr: () => <hr className="my-8 border-ui-3" />,

  table: ({ children, ...props }: React.HTMLAttributes<HTMLTableElement>) => (
    <Card size="compact" className="my-6 overflow-hidden p-0">
      <Table className="text-ui-8" {...props}>
        {children}
      </Table>
    </Card>
  ),

  thead: ({
    children,
    ...props
  }: React.HTMLAttributes<HTMLTableSectionElement>) => (
    <TableHeader {...props}>{children}</TableHeader>
  ),

  tbody: ({
    children,
    ...props
  }: React.HTMLAttributes<HTMLTableSectionElement>) => (
    <TableBody {...props}>{children}</TableBody>
  ),

  tr: ({ children, ...props }: React.HTMLAttributes<HTMLTableRowElement>) => (
    <TableRow {...props}>{children}</TableRow>
  ),

  th: ({ children, ...props }: React.HTMLAttributes<HTMLTableCellElement>) => (
    <TableHead
      className="bg-ui-2 px-4 py-3 text-sm font-semibold text-foreground"
      {...props}
    >
      {children}
    </TableHead>
  ),

  td: ({ children, ...props }: React.HTMLAttributes<HTMLTableCellElement>) => (
    <TableCell className="px-4 py-3" {...props}>
      {children}
    </TableCell>
  ),

  strong: ({ children, ...props }: React.HTMLAttributes<HTMLElement>) => (
    <strong className="font-semibold text-ui-12" {...props}>
      {children}
    </strong>
  ),
};
