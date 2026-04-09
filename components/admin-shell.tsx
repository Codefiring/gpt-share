"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";

type AdminNode = {
  id: string;
  parentId: string | null;
  title: string;
  slug: string;
  contentMarkdown: string;
  sortOrder: number;
  isPublished: boolean;
  isFolder: boolean;
  updatedAt: string | Date;
  children: AdminNode[];
  path: string[];
};

type NodeDetail = {
  id: string;
  parentId: string | null;
  title: string;
  slug: string;
  contentMarkdown: string;
  sortOrder: number;
  isPublished: boolean;
  isFolder: boolean;
};

function flattenTree(nodes: AdminNode[], depth = 0): Array<AdminNode & { depth: number }> {
  return nodes.flatMap((node) => [{ ...node, depth }, ...flattenTree(node.children, depth + 1)]);
}

function collectDescendantIds(node: AdminNode): Set<string> {
  const ids = new Set<string>();

  function walk(current: AdminNode) {
    ids.add(current.id);
    current.children.forEach(walk);
  }

  walk(node);
  return ids;
}

function findChildren(nodes: AdminNode[], parentId: string | null): AdminNode[] {
  if (parentId === null) {
    return nodes;
  }

  const queue = [...nodes];

  while (queue.length > 0) {
    const current = queue.shift();
    if (!current) {
      break;
    }

    if (current.id === parentId) {
      return current.children;
    }

    queue.push(...current.children);
  }

  return [];
}

export function AdminShell({
  initialTree,
  initialSelectedId,
}: {
  initialTree: AdminNode[];
  initialSelectedId: string | null;
}) {
  const router = useRouter();
  const [tree, setTree] = useState(initialTree);
  const [selectedId, setSelectedId] = useState<string | null>(initialSelectedId);
  const [draft, setDraft] = useState<NodeDetail | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const [creating, setCreating] = useState(false);

  const flatNodes = useMemo(() => flattenTree(tree), [tree]);
  const selectedNode = flatNodes.find((node) => node.id === selectedId) ?? null;
  const blockedParentIds = useMemo(
    () => (selectedNode ? collectDescendantIds(selectedNode) : new Set<string>()),
    [selectedNode],
  );
  const parentOptions = flatNodes.filter((node) => !blockedParentIds.has(node.id));

  useEffect(() => {
    if (!selectedNode) {
      setDraft(null);
      return;
    }

    setDraft({
      id: selectedNode.id,
      parentId: selectedNode.parentId,
      title: selectedNode.title,
      slug: selectedNode.slug,
      contentMarkdown: selectedNode.contentMarkdown,
      sortOrder: selectedNode.sortOrder,
      isPublished: selectedNode.isPublished,
      isFolder: selectedNode.isFolder,
    });
  }, [selectedNode]);

  async function refreshTree(nextSelectedId?: string | null) {
    const response = await fetch("/api/admin/nodes/tree", { cache: "no-store" });
    if (!response.ok) {
      throw new Error("Failed to reload tree.");
    }

    const data = (await response.json()) as { tree: AdminNode[] };
    setTree(data.tree);
    if (nextSelectedId !== undefined) {
      setSelectedId(nextSelectedId);
    }
    router.refresh();
  }

  async function loadNode(id: string) {
    const response = await fetch(`/api/admin/nodes/${id}`, { cache: "no-store" });
    if (!response.ok) {
      throw new Error("Failed to load node.");
    }

    const data = (await response.json()) as { node: NodeDetail };
    setSelectedId(id);
    setDraft(data.node);
  }

  async function createNode(parentId: string | null, isFolder: boolean) {
    setCreating(true);
    setMessage(null);
    try {
      const response = await fetch("/api/admin/nodes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: isFolder ? "New Folder" : "New Note",
          parentId,
          isFolder,
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to create node.");
      }

      const data = (await response.json()) as { node: NodeDetail };
      await refreshTree(data.node.id);
      await loadNode(data.node.id);
      setMessage("Node created.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Failed to create node.");
    } finally {
      setCreating(false);
    }
  }

  async function saveNode() {
    if (!draft) {
      return;
    }

    setMessage(null);
    startTransition(async () => {
      try {
        const response = await fetch(`/api/admin/nodes/${draft.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            parentId: draft.parentId,
            title: draft.title,
            slug: draft.slug,
            contentMarkdown: draft.contentMarkdown,
            isPublished: draft.isPublished,
            isFolder: draft.isFolder,
          }),
        });

        if (!response.ok) {
          const data = (await response.json().catch(() => null)) as { error?: string } | null;
          throw new Error(data?.error ?? "Failed to save node.");
        }

        await refreshTree(draft.id);
        await loadNode(draft.id);
        setMessage("Saved.");
      } catch (error) {
        setMessage(error instanceof Error ? error.message : "Failed to save node.");
      }
    });
  }

  async function deleteSelectedNode() {
    if (!selectedId) {
      return;
    }

    if (!window.confirm("Delete this node? Child nodes must be removed first.")) {
      return;
    }

    setMessage(null);
    try {
      const response = await fetch(`/api/admin/nodes/${selectedId}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        const data = (await response.json().catch(() => null)) as { error?: string } | null;
        throw new Error(data?.error ?? "Failed to delete node.");
      }

      await refreshTree(null);
      setDraft(null);
      setMessage("Deleted.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Failed to delete node.");
    }
  }

  async function moveSelected(direction: "up" | "down") {
    if (!selectedNode) {
      return;
    }

    const siblings = findChildren(tree, selectedNode.parentId);
    const orderedIds = siblings.map((node) => node.id);
    const currentIndex = orderedIds.findIndex((id) => id === selectedNode.id);
    const nextIndex = direction === "up" ? currentIndex - 1 : currentIndex + 1;

    if (currentIndex < 0 || nextIndex < 0 || nextIndex >= orderedIds.length) {
      return;
    }

    [orderedIds[currentIndex], orderedIds[nextIndex]] = [orderedIds[nextIndex], orderedIds[currentIndex]];

    try {
      const response = await fetch("/api/admin/nodes/reorder", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          parentId: selectedNode.parentId,
          orderedIds,
        }),
      });

      if (!response.ok) {
        const data = (await response.json().catch(() => null)) as { error?: string } | null;
        throw new Error(data?.error ?? "Failed to reorder nodes.");
      }

      await refreshTree(selectedNode.id);
      setMessage("Order updated.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Failed to reorder nodes.");
    }
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  }

  return (
    <div className="admin-layout">
      <aside className="admin-sidebar">
        <div className="admin-sidebar-head">
          <div>
            <p className="tree-kicker">Admin</p>
            <h1>Content Tree</h1>
          </div>
          <button type="button" className="ghost-button" onClick={logout}>
            Log out
          </button>
        </div>
        <div className="admin-toolbar">
          <button type="button" className="toolbar-button" onClick={() => void createNode(null, false)} disabled={creating}>
            + Root Note
          </button>
          <button type="button" className="toolbar-button" onClick={() => void createNode(selectedId, true)} disabled={!selectedId || creating}>
            + Child Folder
          </button>
          <button type="button" className="toolbar-button" onClick={() => void createNode(selectedId, false)} disabled={!selectedId || creating}>
            + Child Note
          </button>
        </div>
        <ul className="admin-tree">
          {flatNodes.map((node) => (
            <li key={node.id}>
              <button
                type="button"
                className={node.id === selectedId ? "admin-tree-node active" : "admin-tree-node"}
                style={{ paddingLeft: `${node.depth * 18 + 16}px` }}
                onClick={() => void loadNode(node.id)}
              >
                <span className="tree-bullet">{node.isFolder ? "▸" : "•"}</span>
                <span className="tree-label">{node.title}</span>
                {!node.isPublished ? <span className="node-badge">Draft</span> : null}
              </button>
            </li>
          ))}
        </ul>
      </aside>
      <section className="editor-panel">
        {draft ? (
          <>
            <div className="editor-header">
              <div>
                <p className="tree-kicker">Editing</p>
                <h2>{draft.title || "Untitled"}</h2>
              </div>
              <div className="editor-actions">
                <button type="button" className="ghost-button" onClick={() => void moveSelected("up")}>
                  Move Up
                </button>
                <button type="button" className="ghost-button" onClick={() => void moveSelected("down")}>
                  Move Down
                </button>
                <button type="button" className="danger-button" onClick={deleteSelectedNode}>
                  Delete
                </button>
                <button type="button" className="primary-button" onClick={() => void saveNode()} disabled={isPending}>
                  {isPending ? "Saving..." : "Save"}
                </button>
              </div>
            </div>
            <div className="editor-meta-grid">
              <label className="field">
                <span>Parent</span>
                <select
                  value={draft.parentId ?? ""}
                  onChange={(event) =>
                    setDraft((current) =>
                      current
                        ? {
                            ...current,
                            parentId: event.target.value || null,
                          }
                        : current,
                    )
                  }
                >
                  <option value="">Root</option>
                  {parentOptions.map((node) => (
                    <option key={node.id} value={node.id}>
                      {"— ".repeat(node.depth)}
                      {node.title}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span>Title</span>
                <input
                  value={draft.title}
                  onChange={(event) => setDraft((current) => (current ? { ...current, title: event.target.value } : current))}
                />
              </label>
              <label className="field">
                <span>Slug</span>
                <input
                  value={draft.slug}
                  onChange={(event) => setDraft((current) => (current ? { ...current, slug: event.target.value } : current))}
                />
              </label>
            </div>
            <div className="editor-toggle-row">
              <label className="checkbox-field">
                <input
                  type="checkbox"
                  checked={draft.isPublished}
                  onChange={(event) => setDraft((current) => (current ? { ...current, isPublished: event.target.checked } : current))}
                />
                Published
              </label>
              <label className="checkbox-field">
                <input
                  type="checkbox"
                  checked={draft.isFolder}
                  onChange={(event) => setDraft((current) => (current ? { ...current, isFolder: event.target.checked } : current))}
                />
                Folder node
              </label>
            </div>
            {!draft.isFolder ? (
              <label className="field field-area">
                <span>Markdown</span>
                <textarea
                  value={draft.contentMarkdown}
                  onChange={(event) => setDraft((current) => (current ? { ...current, contentMarkdown: event.target.value } : current))}
                />
              </label>
            ) : (
              <div className="folder-placeholder">Folder nodes keep structure only and do not render page content.</div>
            )}
            {message ? <p className="editor-message">{message}</p> : null}
          </>
        ) : (
          <div className="empty-editor">
            <p className="tree-kicker">No Selection</p>
            <h2>Create a node to start building your tree.</h2>
          </div>
        )}
      </section>
    </div>
  );
}
