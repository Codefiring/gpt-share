import { NextResponse } from "next/server";
import { z } from "zod";

import { createAdminSession, verifyAdminCredentials } from "@/lib/auth";

const bodySchema = z.object({
  username: z.string().min(1),
  password: z.string().min(1),
});

export async function POST(request: Request) {
  const parsed = bodySchema.safeParse(await request.json());

  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid credentials." }, { status: 400 });
  }

  const valid = await verifyAdminCredentials(parsed.data.username, parsed.data.password);

  if (!valid) {
    return NextResponse.json({ error: "Invalid credentials." }, { status: 401 });
  }

  await createAdminSession();
  return NextResponse.json({ ok: true });
}
