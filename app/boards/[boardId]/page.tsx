import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { KanbanBoard } from "./kanban-board";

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
    <KanbanBoard
      key={board.id}
      board={board}
      columns={columns ?? []}
      cards={cards ?? []}
      error={query.error ?? columnsError?.message ?? cardsError?.message}
    />
  );
}