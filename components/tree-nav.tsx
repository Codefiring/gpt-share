import Link from "next/link";

import type { TreeNode } from "@/lib/content";
import { cn } from "@/lib/utils";

function TreeItem({
  node,
  activePath,
  depth = 0,
}: {
  node: TreeNode;
  activePath: string[];
  depth?: number;
}) {
  const href = `/n/${node.path.join("/")}`;
  const isActive = node.path.join("/") === activePath.join("/");

  return (
    <li>
      <Link
        href={href}
        className={cn("tree-link", isActive && "tree-link-active", node.isFolder && "tree-link-folder")}
        style={{ paddingLeft: `${depth * 14 + 14}px` }}
      >
        <span className="tree-bullet">{node.isFolder ? "▸" : "•"}</span>
        <span className="tree-label">{node.title}</span>
      </Link>
      {node.children.length > 0 ? (
        <ul className="tree-list">
          {node.children.map((child) => (
            <TreeItem key={child.id} node={child} activePath={activePath} depth={depth + 1} />
          ))}
        </ul>
      ) : null}
    </li>
  );
}

export function TreeNav({
  tree,
  activePath,
}: {
  tree: TreeNode[];
  activePath: string[];
}) {
  return (
    <nav className="tree-shell" aria-label="Content navigation">
      <div className="tree-header">
        <div>
          <p className="tree-kicker">GPT Share</p>
          <h2>Notes</h2>
        </div>
      </div>
      <ul className="tree-list">
        {tree.map((node) => (
          <TreeItem key={node.id} node={node} activePath={activePath} />
        ))}
      </ul>
    </nav>
  );
}
