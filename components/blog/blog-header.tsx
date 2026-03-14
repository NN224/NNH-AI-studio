import type React from "react";

export function BlogHeader(): React.ReactElement {
  return (
    <div className="mb-12 text-center">
      <h1 className="mb-4 text-4xl font-bold tracking-tight text-white md:text-5xl">
        Blog
      </h1>
      <p className="mx-auto max-w-2xl text-lg text-zinc-400">
        Expert guides on Google Business Profile management, local SEO, AI
        review responses, and multi-location optimization.
      </p>
    </div>
  );
}
