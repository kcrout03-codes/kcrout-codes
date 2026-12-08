import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-3 px-4 text-center">
      <p className="text-sm font-semibold text-violet">404</p>
      <h1 className="text-xl font-bold text-ink">This page isn&apos;t on the operating plan.</h1>
      <Link href="/" className="text-sm font-semibold text-violet hover:underline">Back to Gabbi Ops Command</Link>
    </div>
  );
}
