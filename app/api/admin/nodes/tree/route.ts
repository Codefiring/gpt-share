import { NextResponse } from "next/server";

import { isAdminAuthenticated } from "@/lib/auth";
import { getAdminTree } from "@/lib/content";

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const tree = await getAdminTree();
  return NextResponse.json({ tree });
}
