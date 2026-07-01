import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <div className="card max-w-md p-8 text-center">
        <p className="text-4xl font-bold text-brand-600">404</p>
        <h1 className="mt-2 text-lg font-semibold text-slate-800">Page not found</h1>
        <p className="mt-1 text-sm text-slate-500">
          The page you are looking for does not exist.
        </p>
        <Link href="/" className="btn-primary mt-6">
          Go home
        </Link>
      </div>
    </main>
  );
}
