import Link from "next/link";

export default function NotFound() {
  return (
    <main className="landing-shell">
      <div className="landing-card">
        <p className="tree-kicker">404</p>
        <h1>Page not found.</h1>
        <p>The requested markdown page does not exist or is not published.</p>
        <Link href="/" className="primary-button">
          Back home
        </Link>
      </div>
    </main>
  );
}
