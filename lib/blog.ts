import fs from "fs";
import path from "path";
import matter from "gray-matter";

export type BlogPost = {
  slug: string;
  title: string;
  description: string;
  date: string;
  updatedAt?: string;
  author: string;
  category: string;
  tags: string[];
  image?: string;
  lang: "en" | "ar";
  content: string;
  readingTime: number;
};

export type BlogPostMeta = Omit<BlogPost, "content">;

const CONTENT_DIR = path.join(process.cwd(), "content/blog");

function calculateReadingTime(content: string): number {
  const wordsPerMinute = 200;
  const words = content.trim().split(/\s+/).length;
  return Math.max(1, Math.ceil(words / wordsPerMinute));
}

function parseMdxFile(filePath: string, lang: "en" | "ar"): BlogPost | null {
  try {
    const fileContent = fs.readFileSync(filePath, "utf-8");
    const { data, content } = matter(fileContent);

    if (
      data.title === null ||
      data.title === undefined ||
      data.date === null ||
      data.date === undefined ||
      data.slug === null ||
      data.slug === undefined
    ) {
      return null;
    }

    return {
      slug: data.slug as string,
      title: data.title as string,
      description: (data.description as string) || "",
      date: data.date as string,
      updatedAt: data.updatedAt as string | undefined,
      author: (data.author as string) || "NNH AI Studio",
      category: (data.category as string) || "general",
      tags: Array.isArray(data.tags) ? (data.tags as string[]) : [],
      image: data.image as string | undefined,
      lang,
      content,
      readingTime: calculateReadingTime(content),
    };
  } catch {
    return null;
  }
}

export function getAllPosts(lang: "en" | "ar" = "en"): BlogPostMeta[] {
  const dir = path.join(CONTENT_DIR, lang);

  if (!fs.existsSync(dir)) {
    return [];
  }

  const files = fs.readdirSync(dir).filter((f) => f.endsWith(".mdx"));

  const posts = files
    .map((file) => {
      const filePath = path.join(dir, file);
      const post = parseMdxFile(filePath, lang);
      if (!post) return null;

      const { content: _content, ...meta } = post;
      return meta;
    })
    .filter((post): post is BlogPostMeta => post !== null);

  return posts.sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
  );
}

export function getPostBySlug(
  slug: string,
  lang: "en" | "ar" = "en",
): BlogPost | null {
  const dir = path.join(CONTENT_DIR, lang);

  if (!fs.existsSync(dir)) {
    return null;
  }

  const files = fs.readdirSync(dir).filter((f) => f.endsWith(".mdx"));

  for (const file of files) {
    const filePath = path.join(dir, file);
    const post = parseMdxFile(filePath, lang);
    if (post && post.slug === slug) {
      return post;
    }
  }

  return null;
}

export function getPostsByCategory(
  category: string,
  lang: "en" | "ar" = "en",
): BlogPostMeta[] {
  return getAllPosts(lang).filter((post) => post.category === category);
}

export function getAllCategories(lang: "en" | "ar" = "en"): string[] {
  const posts = getAllPosts(lang);
  return [...new Set(posts.map((post) => post.category))];
}

export function extractHeadings(
  content: string,
): { id: string; text: string }[] {
  const headingRegex = /^##\s+(.+)$/gm;
  const headings: { id: string; text: string }[] = [];
  let match;

  while ((match = headingRegex.exec(content)) !== null) {
    const text = match[1].trim();
    const id = text
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");
    headings.push({ id, text });
  }

  return headings;
}
