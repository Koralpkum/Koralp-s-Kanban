import Link from "next/link";

export default function HomePage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-950 px-4 text-white">
      <div className="max-w-xl text-center">
        <p className="mb-3 text-sm font-medium uppercase tracking-[0.3em] text-blue-400">
          Kanban Project Management
        </p>

        <h1 className="text-5xl font-bold tracking-tight">Koralp's Kanban</h1>

        <p className="mt-5 text-lg text-slate-300">
          Küçük ekipler için sade, hızlı ve sürükle-bırak destekli görev yönetim tahtası.
        </p>

        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <Link
            href="/auth/register"
            className="rounded-lg bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-500"
          >
            Hesap oluştur
          </Link>

          <Link
            href="/auth/login"
            className="rounded-lg border border-slate-700 px-5 py-3 text-sm font-semibold text-slate-200 transition hover:bg-slate-900"
          >
            Giriş yap
          </Link>
        </div>
      </div>
    </main>
  );
}