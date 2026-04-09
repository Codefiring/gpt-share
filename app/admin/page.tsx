import { AdminShell } from "@/components/admin-shell";
import { requireAdmin } from "@/lib/auth";
import { getAdminTree, seedInitialContent } from "@/lib/content";

export default async function AdminPage() {
  await requireAdmin();
  await seedInitialContent();

  const tree = await getAdminTree();
  const firstNode = tree[0] ?? null;

  return <AdminShell initialTree={tree} initialSelectedId={firstNode?.id ?? null} />;
}
