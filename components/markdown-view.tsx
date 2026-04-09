import { renderMarkdown } from "@/lib/markdown";

export async function MarkdownView({ markdown }: { markdown: string }) {
  const html = await renderMarkdown(markdown);

  return <article className="markdown-body" dangerouslySetInnerHTML={{ __html: html }} />;
}
