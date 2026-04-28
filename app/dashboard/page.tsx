import Link from "next/link";
import { redirect } from "next/navigation";
import { createBoard, signOut } from "@/app/actions/auth";
import { createClient } from "@/lib/supabase/server";

type DashboardPageProps = {
  searchParams: Promise<{
    error?: string;
  }>;
};

export default async function DashboardPage({ searchParams }: DashboardPageProps) {
  const params = await searchParams;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/auth/login");
  }

  const { data: boards, error: boardsError } = await supabase
    .from("boards")
    .select("id, title, created_at")
    .order("created_at", { ascending: false });

  return (
    <main className="min-h-screen bg-slate-950 text-white">
      <header className="border-b border-slate-800 bg-slate-900/80">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <div>
            <h1 className="text-xl font-bold">Hoş geldin</h1>
            <p className="text-sm text-slate-400">{user.email}</p>
          </div>

          <form action={signOut}>
            <button
              type="submit"
              className="rounded-lg border border-slate-700 px-4 py-2 text-sm font-medium text-slate-200 transition hover:bg-slate-800"
            >
              Çıkış yap
            </button>
          </form>
        </div>
      </header>

      <section className="mx-auto max-w-6xl px-6 py-10">
        <div className="grid gap-6 lg:grid-cols-[360px_1fr]">
          <aside className="rounded-2xl border border-slate-800 bg-slate-900 p-6">
            <h2 className="text-xl font-semibold">Yeni board oluştur</h2>
            <p className="mt-2 text-sm text-slate-400">
              Proje görevlerini kolonlar ve kartlar halinde yönetmek için yeni bir çalışma panosu oluştur.
            </p>

            {params.error ? (
              <div className="mt-5 rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-200">
                {params.error}
              </div>
            ) : null}

            <form action={createBoard} className="mt-6 space-y-4">
              <div>
                <label htmlFor="title" className="text-sm font-medium text-slate-200">
                  Board başlığı
                </label>
                <input
                  id="title"
                  name="title"
                  type="text"
                  required
                  className="mt-2 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white outline-none transition focus:border-blue-500"
                  placeholder="Örn. TaskFlow MVP"
                />
              </div>

              <button
                type="submit"
                className="w-full rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-500"
              >
                Board oluştur
              </button>
            </form>
          </aside>

          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-6">
            <div>
              <h2 className="text-xl font-semibold">Board’ların</h2>
              <p className="mt-1 text-sm text-slate-400">
                Oluşturduğun çalışma panoları burada listelenir.
              </p>
            </div>

            {boardsError ? (
              <div className="mt-6 rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-200">
                {boardsError.message}
              </div>
            ) : null}

            {!boardsError && boards && boards.length > 0 ? (
              <div className="mt-6 grid gap-3 sm:grid-cols-2">
                {boards.map((board) => (
                  <Link
                    key={board.id}
                    href={`/boards/${board.id}`}
                    className="rounded-xl border border-slate-800 bg-slate-950 p-5 transition hover:border-blue-500 hover:bg-slate-900"
                  >
                    <h3 className="font-semibold text-white">{board.title}</h3>
                    <p className="mt-2 text-xs text-slate-500">
                      Oluşturulma: {new Date(board.created_at).toLocaleDateString("tr-TR")}
                    </p>
                  </Link>
                ))}
              </div>
            ) : null}

            {!boardsError && (!boards || boards.length === 0) ? (
              <div className="mt-6 rounded-xl border border-dashed border-slate-700 bg-slate-950 p-8 text-center">
                <h3 className="font-semibold text-slate-200">Henüz board yok</h3>
                <p className="mt-2 text-sm text-slate-500">
                  Soldaki formdan ilk board’unu oluşturarak başlayabilirsin.
                </p>
              </div>
            ) : null}
          </div>
        </div>
      </section>
    </main>
  );
}