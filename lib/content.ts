import { Prisma } from "@prisma/client";
import { z } from "zod";

import { prisma } from "@/lib/prisma";
import { slugify } from "@/lib/utils";

const createNodeSchema = z.object({
  title: z.string().trim().min(1).max(120),
  parentId: z.string().trim().min(1).nullable().optional(),
  isFolder: z.boolean().default(false),
});

const updateNodeSchema = z.object({
  parentId: z.string().trim().min(1).nullable().optional(),
  title: z.string().trim().min(1).max(120).optional(),
  slug: z.string().trim().min(1).max(200).optional(),
  contentMarkdown: z.string().max(200_000).optional(),
  isPublished: z.boolean().optional(),
  isFolder: z.boolean().optional(),
});

type RawNode = Prisma.NodeGetPayload<{
  select: {
    id: true;
    parentId: true;
    title: true;
    slug: true;
    contentMarkdown: true;
    sortOrder: true;
    isPublished: true;
    isFolder: true;
    updatedAt: true;
  };
}>;

export type TreeNode = RawNode & {
  children: TreeNode[];
  path: string[];
};

async function ensureUniqueSlug(source: string, excludeId?: string) {
  const baseSlug = slugify(source) || "untitled";
  let slug = baseSlug;
  let suffix = 1;

  for (;;) {
    const existing = await prisma.node.findFirst({
      where: {
        slug,
        ...(excludeId ? { id: { not: excludeId } } : {}),
      },
      select: { id: true },
    });

    if (!existing) {
      return slug;
    }

    suffix += 1;
    slug = `${baseSlug}-${suffix}`;
  }
}

function buildTree(
  nodes: RawNode[],
  parentId: string | null = null,
  trail: string[] = [],
): TreeNode[] {
  return nodes
    .filter((node) => node.parentId === parentId)
    .sort((left, right) => left.sortOrder - right.sortOrder || left.title.localeCompare(right.title))
    .map((node) => {
      const path = [...trail, node.slug];
      return {
        ...node,
        path,
        children: buildTree(nodes, node.id, path),
      };
    });
}

export async function getAdminTree() {
  const nodes = await prisma.node.findMany({
    select: {
      id: true,
      parentId: true,
      title: true,
      slug: true,
      contentMarkdown: true,
      sortOrder: true,
      isPublished: true,
      isFolder: true,
      updatedAt: true,
    },
    orderBy: [{ parentId: "asc" }, { sortOrder: "asc" }],
  });

  return buildTree(nodes);
}

function filterPublished(nodes: TreeNode[]): TreeNode[] {
  return nodes
    .filter((node) => node.isPublished)
    .map((node) => ({
      ...node,
      children: filterPublished(node.children),
    }));
}

export async function getPublicTree() {
  const tree = await getAdminTree();
  return filterPublished(tree);
}

export async function getNodeById(id: string) {
  return prisma.node.findUnique({ where: { id } });
}

export async function getPublicNodeByPath(slugPath: string[]) {
  const leaf = slugPath.at(-1);
  if (!leaf) {
    return null;
  }

  const node = await prisma.node.findUnique({ where: { slug: leaf } });
  if (!node || !node.isPublished) {
    return null;
  }

  const segments: string[] = [node.slug];
  let current = node;

  while (current.parentId) {
    const parent = await prisma.node.findUnique({ where: { id: current.parentId } });
    if (!parent || !parent.isPublished) {
      return null;
    }
    segments.unshift(parent.slug);
    current = parent;
  }

  return segments.join("/") === slugPath.join("/") ? node : null;
}

export async function getDefaultPublicNode() {
  const nodes = await prisma.node.findMany({
    where: {
      isPublished: true,
      isFolder: false,
    },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    take: 1,
  });

  return nodes[0] ?? null;
}

export async function createNode(input: unknown) {
  const parsed = createNodeSchema.parse(input);
  const siblingCount = await prisma.node.count({
    where: { parentId: parsed.parentId ?? null },
  });
  const slug = await ensureUniqueSlug(parsed.title);

  return prisma.node.create({
    data: {
      title: parsed.title,
      parentId: parsed.parentId ?? null,
      isFolder: parsed.isFolder,
      slug,
      sortOrder: siblingCount,
      contentMarkdown: parsed.isFolder ? "" : `# ${parsed.title}\n\n`,
    },
  });
}

export async function updateNode(id: string, input: unknown) {
  const parsed = updateNodeSchema.parse(input);
  const data: Prisma.NodeUpdateInput = {};

  if (parsed.parentId !== undefined) {
    if (parsed.parentId && (await isDescendantOf(id, parsed.parentId))) {
      throw new Error("Cannot move a node into its descendant.");
    }

    data.parent = parsed.parentId ? { connect: { id: parsed.parentId } } : { disconnect: true };
  }

  if (parsed.title !== undefined) {
    data.title = parsed.title;
  }
  if (parsed.slug !== undefined) {
    data.slug = await ensureUniqueSlug(parsed.slug, id);
  } else if (parsed.title !== undefined) {
    data.slug = await ensureUniqueSlug(parsed.title, id);
  }
  if (parsed.contentMarkdown !== undefined) {
    data.contentMarkdown = parsed.contentMarkdown;
  }
  if (parsed.isPublished !== undefined) {
    data.isPublished = parsed.isPublished;
  }
  if (parsed.isFolder !== undefined) {
    data.isFolder = parsed.isFolder;
    if (parsed.isFolder) {
      data.contentMarkdown = "";
    }
  }

  return prisma.node.update({
    where: { id },
    data,
  });
}

async function isDescendantOf(nodeId: string, possibleParentId: string) {
  let currentId: string | null = possibleParentId;

  while (currentId) {
    if (currentId === nodeId) {
      return true;
    }

    const current: { parentId: string | null } | null = await prisma.node.findUnique({
      where: { id: currentId },
      select: { parentId: true },
    });

    currentId = current?.parentId ?? null;
  }

  return false;
}

export async function reorderNodes(input: { parentId: string | null; orderedIds: string[] }) {
  for (const id of input.orderedIds) {
    if (input.parentId && (await isDescendantOf(id, input.parentId))) {
      throw new Error("Cannot move a node into its descendant.");
    }
  }

  await prisma.$transaction(
    input.orderedIds.map((id, index) =>
      prisma.node.update({
        where: { id },
        data: {
          parentId: input.parentId,
          sortOrder: index,
        },
      }),
    ),
  );
}

export async function deleteNode(id: string) {
  const childCount = await prisma.node.count({
    where: { parentId: id },
  });

  if (childCount > 0) {
    throw new Error("Delete child nodes first.");
  }

  return prisma.node.delete({ where: { id } });
}

export async function seedInitialContent() {
  const count = await prisma.node.count();
  if (count > 0) {
    return;
  }

  const welcome = await prisma.node.create({
    data: {
      title: "Welcome",
      slug: "welcome",
      contentMarkdown: [
        "# GPT Share",
        "",
        "这是一个用于分享 ChatGPT 回答的树形 Markdown 站点。",
        "",
        "## 特性",
        "",
        "- 左侧树形导航",
        "- 右侧 Markdown 阅读页",
        "- 后台可维护节点和内容",
      ].join("\n"),
      isPublished: true,
      sortOrder: 0,
    },
  });

  await prisma.node.createMany({
    data: [
      {
        title: "Prompt Examples",
        slug: "prompt-examples",
        parentId: welcome.id,
        contentMarkdown: "## 示例\n\n这里可以整理你最想分享的问答片段。",
        isPublished: true,
        sortOrder: 0,
      },
      {
        title: "Ideas",
        slug: "ideas",
        parentId: welcome.id,
        contentMarkdown: "## 草稿\n\n这个节点默认不发布。",
        isPublished: false,
        sortOrder: 1,
      },
    ],
  });
}
