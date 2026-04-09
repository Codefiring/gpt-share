import Link from "next/link";
import { redirect } from "next/navigation";

import { isAdminAuthenticated } from "@/lib/auth";

import { LoginForm } from "./login-form";

export default async function AdminLoginPage() {
  if (await isAdminAuthenticated()) {
    redirect("/admin");
  }

  return (
    <main className="landing-shell">
      <div className="landing-card login-card">
        <p className="tree-kicker">Admin Access</p>
        <h1>Sign in to manage notes.</h1>
        <p>Use the credentials defined in your environment variables.</p>
        <LoginForm />
        <Link href="/" className="ghost-button">
          Back to public site
        </Link>
      </div>
    </main>
  );
}
