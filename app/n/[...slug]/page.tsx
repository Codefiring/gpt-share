import Link from "next/link";
import { notFound } from "next/navigation";

import { MarkdownView } from "@/components/markdown-view";
import { TreeNav } from "@/components/tree-nav";
import { getPublicNodeByPath, getPublicTree, seedInitialContent } from "@/lib/content";

export default async function NotePage({
  params,
}: {
  params: Promise<{ slug: string[] }>;
}) {
  await seedInitialContent();

  const { slug } = await params;
  const [tree, node] = await Promise.all([getPublicTree(), getPublicNodeByPath(slug)]);

  if (!node) {
    notFound();
  }

  return (
    <main className="workspace-shell">
      <TreeNav tree={tree} activePath={slug} />
      <section className="workspace-page">
        <header className="page-header">
          <div>
            <p className="tree-kicker">Published Page</p>
            <h1>{node.title}</h1>
          </div>
          <Link href="/admin" className="ghost-button">
            Admin
          </Link>
        </header>
        {node.contentMarkdown ? (
          <MarkdownView markdown={node.contentMarkdown} />
        ) : (
          <div className="empty-page">
            <h2>This folder has no page content.</h2>
            <p>Use the left tree to continue browsing.</p>
          </div>
        )}
      </section>
    </main>
  );
}
