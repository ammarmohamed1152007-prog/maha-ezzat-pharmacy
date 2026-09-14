import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center px-4 text-center">
      <h1 className="font-display text-3xl font-extrabold text-teal-900">404</h1>
      <p className="mt-2 text-sm text-ink-500">
        This page doesn&apos;t exist. / هذه الصفحة غير موجودة.
      </p>
      <Link
        href="/"
        className="mt-6 rounded-full bg-teal-900 px-6 py-2.5 text-sm font-bold text-white hover:bg-teal-800"
      >
        Home / الرئيسية
      </Link>
    </div>
  );
}
