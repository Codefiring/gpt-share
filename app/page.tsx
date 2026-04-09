import { redirect } from "next/navigation";

import { getDefaultPublicNode, seedInitialContent } from "@/lib/content";

export default async function HomePage() {
  await seedInitialContent();
  const node = await getDefaultPublicNode();

  if (!node) {
    return (
      <main className="landing-shell">
        <div className="landing-card">
          <p className="tree-kicker">GPT Share</p>
          <h1>No published notes yet.</h1>
          <p>Log in at `/admin` and publish your first markdown page.</p>
        </div>
      </main>
    );
  }

  redirect(`/n/${node.slug}`);
}
