import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createCard, createColumn } from "@/app/actions/auth";
import { createClient } from "@/lib/supabase/server";

type BoardPageProps = {
  params: Promise<{
    boardId: string;
  }>;
  searchParams: Promise<{
    error?: string;
  }>;
};

export default async function BoardPage({ params, searchParams }: BoardPageProps) {
  const { boardId } = await params;
  const query = await searchParams;

  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/auth/login");
  }

  const { data: board } = await supabase
    .from("boards")
    .select("id, title, created_at")
    .eq("id", boardId)
    .single();

  if (!board) {
    notFound();
  }

  const { data: columns, error: columnsError } = await supabase
    .from("columns")
    .select("id, title, position, created_at")
    .eq("board_id", boardId)
    .order("position", { ascending: true });

    const { data: cards, error: cardsError } = await supabase
    .from("cards")
    .select("id, column_id, title, description, position, created_at, updated_at")
    .eq("board_id", boardId)
    .order("position", { ascending: true });

  return (
    <main className="min-h-screen bg-slate-950 text-white">
      <header className="border-b border-slate-800 bg-slate-900/80">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <div>
            <Link href="/dashboard" className="text-sm text-blue-400 hover:text-blue-300">
              ← Dashboard
            </Link>
            <h1 className="mt-2 text-2xl font-bold">{board.title}</h1>
          </div>
        </div>
      </header>

      <section className="px-6 py-8">
        <div className="mx-auto max-w-6xl">
          <div className="mb-6 grid gap-4 lg:grid-cols-[360px_1fr]">
            <aside className="rounded-2xl border border-slate-800 bg-slate-900 p-6">
              <h2 className="text-xl font-semibold">Yeni kolon ekle</h2>
              <p className="mt-2 text-sm text-slate-400">
                Örn. Yapılacak, Devam Ediyor, Tamamlandı gibi iş akışı kolonları oluştur.
              </p>

              {query.error ? (
                <div className="mt-5 rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-200">
                  {query.error}
                </div>
              ) : null}

              <form action={createColumn} className="mt-6 space-y-4">
                <input type="hidden" name="boardId" value={board.id} />

                <div>
                  <label htmlFor="title" className="text-sm font-medium text-slate-200">
                    Kolon başlığı
                  </label>
                  <input
                    id="title"
                    name="title"
                    type="text"
                    required
                    className="mt-2 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white outline-none transition focus:border-blue-500"
                    placeholder="Örn. Yapılacak"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-500"
                >
                  Kolon ekle
                </button>
              </form>
            </aside>

            <div className="rounded-2xl border border-slate-800 bg-slate-900 p-6">
              <h2 className="text-xl font-semibold">Board özeti</h2>
              <p className="mt-2 text-sm text-slate-400">
                Bu board üzerinde kolonlar ve kartlar oluşturacağız. Kart sürükle-bırak
                özelliğini sonraki adımlarda ekleyeceğiz.
              </p>

              <div className="mt-5 grid gap-3 sm:grid-cols-3">
                <div className="rounded-xl border border-slate-800 bg-slate-950 p-4">
                  <p className="text-xs text-slate-500">Kolon sayısı</p>
                  <p className="mt-2 text-2xl font-bold">{columns?.length ?? 0}</p>
                </div>

                <div className="rounded-xl border border-slate-800 bg-slate-950 p-4">
                  <p className="text-xs text-slate-500">Kart sayısı</p>
                  <p className="mt-2 text-2xl font-bold">{cards?.length ?? 0}</p>
                </div>
              </div>
            </div>
          </div>

          {columnsError ? (
            <div className="rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-200">
              {columnsError.message}
            </div>
          ) : null}

          {cardsError ? (
            <div className="mt-3 rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-200">
              {cardsError.message}
            </div>
          ) : null}

          {!columnsError && columns && columns.length > 0 ? (
            <div className="flex gap-4 overflow-x-auto pb-4">
              {columns.map((column) => (
                <section
                  key={column.id}
                  className="min-h-[360px] w-80 shrink-0 rounded-2xl border border-slate-800 bg-slate-900 p-4"
                >
                  <div className="flex items-center justify-between gap-3">
                    <h2 className="font-semibold text-slate-100">{column.title}</h2>
                    <span className="rounded-full bg-slate-800 px-2 py-1 text-xs text-slate-400">
                      {column.position}
                    </span>
                  </div>

                  <div className="mt-4 space-y-3">
          {(cards ?? [])
            .filter((card) => card.column_id === column.id)
            .map((card) => (
              <article
                key={card.id}
                className="rounded-xl border border-slate-800 bg-slate-950 p-4 shadow-sm"
              >
                <h3 className="font-medium text-slate-100">{card.title}</h3>

                {card.description ? (
                  <p className="mt-2 text-sm text-slate-400">{card.description}</p>
                ) : null}

                <p className="mt-3 text-xs text-slate-600">Position: {card.position}</p>
              </article>
            ))}

            {(cards ?? []).filter((card) => card.column_id === column.id).length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-700 bg-slate-950 p-5 text-center text-sm text-slate-500">
                Bu kolonda henüz kart yok.
              </div>
            ) : null}

            <form action={createCard} className="rounded-xl border border-slate-800 bg-slate-950 p-3">
              <input type="hidden" name="boardId" value={board.id} />
              <input type="hidden" name="columnId" value={column.id} />

              <label htmlFor={`card-title-${column.id}`} className="sr-only">
                Kart başlığı
              </label>

              <input
                id={`card-title-${column.id}`}
                name="title"
                type="text"
                required
                className="w-full rounded-lg border border-slate-800 bg-slate-900 px-3 py-2 text-sm text-white outline-none transition focus:border-blue-500"
                placeholder="Yeni kart başlığı"
              />

              <button
                type="submit"
                className="mt-3 w-full rounded-lg bg-slate-800 px-3 py-2 text-sm font-medium text-slate-200 transition hover:bg-slate-700"
              >
                Kart ekle
              </button>
            </form>
          </div>           
                </section>
              ))}
            </div>
          ) : null}

          {!columnsError && (!columns || columns.length === 0) ? (
            <div className="rounded-2xl border border-dashed border-slate-700 bg-slate-900 p-10 text-center">
              <h2 className="text-xl font-semibold text-slate-200">Henüz kolon yok</h2>
              <p className="mt-2 text-sm text-slate-500">
                İlk kolonunu ekleyerek Kanban akışını oluşturmaya başlayabilirsin.
              </p>
            </div>
          ) : null}
        </div>
      </section>
    </main>
  );
}