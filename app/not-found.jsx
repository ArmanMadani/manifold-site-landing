import Link from "next/link";

export default function NotFound() {
  return (
    <section className="placeholder">
      <h1 className="placeholder__title">Page not found</h1>
      <p className="placeholder__body">
        <Link href="/">Back to home</Link>
      </p>
    </section>
  );
}
