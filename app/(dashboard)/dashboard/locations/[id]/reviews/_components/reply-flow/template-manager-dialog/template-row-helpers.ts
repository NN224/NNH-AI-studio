import type { TemplateContent } from "@/lib/db/schema";

export function getContentPreview(content: TemplateContent): string {
  if (content.en !== undefined && content.en.length > 0) {
    return content.en[0];
  }
  if (content.ar !== undefined && content.ar.length > 0) {
    return content.ar[0];
  }
  if (content.ru !== undefined && content.ru.length > 0) {
    return content.ru[0];
  }
  return "";
}

export function countSpintax(content: TemplateContent): number {
  let count = 0;
  const check = (text: string): number => {
    const matches = text.match(/\{[^{}]+\|[^{}]+\}/g);
    return matches ? matches.length : 0;
  };

  if (content.en) count += content.en.reduce((sum, v) => sum + check(v), 0);
  if (content.ar) count += content.ar.reduce((sum, v) => sum + check(v), 0);
  if (content.ru) count += content.ru.reduce((sum, v) => sum + check(v), 0);

  return count;
}
