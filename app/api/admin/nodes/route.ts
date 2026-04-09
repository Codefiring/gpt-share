import { NextResponse } from "next/server";

import { isAdminAuthenticated } from "@/lib/auth";
import { createNode } from "@/lib/content";

export async function POST(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  try {
    const payload = await request.json();
    const node = await createNode(payload);
    return NextResponse.json({ node });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to create node." },
      { status: 400 },
    );
  }
}
