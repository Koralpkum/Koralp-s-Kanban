"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function signUp(formData: FormData) {
  const supabase = await createClient();

  const email = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");

  if (!email || !password) {
    redirect("/auth/register?error=Email ve şifre zorunludur");
  }

  const { error } = await supabase.auth.signUp({
    email,
    password,
  });

  if (error) {
    redirect(`/auth/register?error=${encodeURIComponent(error.message)}`);
  }

  revalidatePath("/", "layout");
  redirect("/dashboard");
}

export async function signIn(formData: FormData) {
  const supabase = await createClient();

  const email = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");

  if (!email || !password) {
    redirect("/auth/login?error=Email ve şifre zorunludur");
  }

  const { error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    redirect(`/auth/login?error=${encodeURIComponent(error.message)}`);
  }

  revalidatePath("/", "layout");
  redirect("/dashboard");
}

export async function signOut() {
  const supabase = await createClient();

  await supabase.auth.signOut();

  revalidatePath("/", "layout");
  redirect("/auth/login");
}

export async function createBoard(formData: FormData) {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/auth/login");
  }

  const title = String(formData.get("title") ?? "").trim();

  if (!title) {
    redirect("/dashboard?error=Board başlığı zorunludur");
  }

  const { data, error } = await supabase
    .from("boards")
    .insert({
      title,
      owner_id: user.id,
    })
    .select("id")
    .single();

  if (error) {
    redirect(`/dashboard?error=${encodeURIComponent(error.message)}`);
  }

  revalidatePath("/dashboard");
  redirect(`/boards/${data.id}`);
}

export async function createColumn(formData: FormData) {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/auth/login");
  }

  const boardId = String(formData.get("boardId") ?? "");
  const title = String(formData.get("title") ?? "").trim();

  if (!boardId) {
    redirect("/dashboard?error=Board bulunamadı");
  }

  if (!title) {
    redirect(`/boards/${boardId}?error=${encodeURIComponent("Kolon başlığı zorunludur")}`);
  }

  const { data: existingColumns, error: columnsError } = await supabase
    .from("columns")
    .select("position")
    .eq("board_id", boardId)
    .order("position", { ascending: false })
    .limit(1);

  if (columnsError) {
    redirect(`/boards/${boardId}?error=${encodeURIComponent(columnsError.message)}`);
  }

  const nextPosition =
    existingColumns && existingColumns.length > 0
      ? existingColumns[0].position + 1000
      : 1000;

  const { error } = await supabase.from("columns").insert({
    board_id: boardId,
    title,
    position: nextPosition,
  });

  if (error) {
    redirect(`/boards/${boardId}?error=${encodeURIComponent(error.message)}`);
  }

  revalidatePath(`/boards/${boardId}`);
  redirect(`/boards/${boardId}`);
}

export async function createCard(formData: FormData) {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/auth/login");
  }

  const boardId = String(formData.get("boardId") ?? "");
  const columnId = String(formData.get("columnId") ?? "");
  const title = String(formData.get("title") ?? "").trim();

  if (!boardId || !columnId) {
    redirect("/dashboard?error=Board veya kolon bulunamadı");
  }

  if (!title) {
    redirect(`/boards/${boardId}?error=${encodeURIComponent("Kart başlığı zorunludur")}`);
  }

  const { data: existingCards, error: cardsError } = await supabase
    .from("cards")
    .select("position")
    .eq("board_id", boardId)
    .eq("column_id", columnId)
    .order("position", { ascending: false })
    .limit(1);

  if (cardsError) {
    redirect(`/boards/${boardId}?error=${encodeURIComponent(cardsError.message)}`);
  }

  const nextPosition =
    existingCards && existingCards.length > 0
      ? existingCards[0].position + 1000
      : 1000;

  const { error } = await supabase.from("cards").insert({
    board_id: boardId,
    column_id: columnId,
    title,
    position: nextPosition,
  });

  if (error) {
    redirect(`/boards/${boardId}?error=${encodeURIComponent(error.message)}`);
  }

  revalidatePath(`/boards/${boardId}`);
  redirect(`/boards/${boardId}`);
}

export async function updateCardPositions(formData: FormData) {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/auth/login");
  }

  const boardId = String(formData.get("boardId") ?? "");
  const cardsJson = String(formData.get("cards") ?? "[]");

  if (!boardId) {
    redirect("/dashboard?error=Board bulunamadı");
  }

  let cardsToUpdate: Array<{
    id: string;
    column_id: string;
    position: number;
  }> = [];

  try {
    cardsToUpdate = JSON.parse(cardsJson);
  } catch {
    redirect(`/boards/${boardId}?error=${encodeURIComponent("Kart sıralaması okunamadı")}`);
  }

  for (const card of cardsToUpdate) {
    const { error } = await supabase
      .from("cards")
      .update({
        column_id: card.column_id,
        position: card.position,
      })
      .eq("id", card.id)
      .eq("board_id", boardId);

    if (error) {
      redirect(`/boards/${boardId}?error=${encodeURIComponent(error.message)}`);
    }
  }

  revalidatePath(`/boards/${boardId}`);
}

export async function updateCardDetails(formData: FormData) {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/auth/login");
  }

  const boardId = String(formData.get("boardId") ?? "");
  const cardId = String(formData.get("cardId") ?? "");
  const title = String(formData.get("title") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();

  if (!boardId || !cardId) {
    redirect("/dashboard?error=Kart bulunamadı");
  }

  if (!title) {
    redirect(`/boards/${boardId}?error=${encodeURIComponent("Kart başlığı zorunludur")}`);
  }

  const { error } = await supabase
    .from("cards")
    .update({
      title,
      description,
    })
    .eq("id", cardId)
    .eq("board_id", boardId);

  if (error) {
    redirect(`/boards/${boardId}?error=${encodeURIComponent(error.message)}`);
  }

  revalidatePath(`/boards/${boardId}`);
  redirect(`/boards/${boardId}`);
}

export async function deleteCard(formData: FormData) {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/auth/login");
  }

  const boardId = String(formData.get("boardId") ?? "");
  const cardId = String(formData.get("cardId") ?? "");

  if (!boardId || !cardId) {
    redirect("/dashboard?error=Kart bulunamadı");
  }

  const { error } = await supabase
    .from("cards")
    .delete()
    .eq("id", cardId)
    .eq("board_id", boardId);

  if (error) {
    redirect(`/boards/${boardId}?error=${encodeURIComponent(error.message)}`);
  }

  revalidatePath(`/boards/${boardId}`);
  redirect(`/boards/${boardId}`);
}

export async function deleteColumn(formData: FormData) {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/auth/login");
  }

  const boardId = String(formData.get("boardId") ?? "");
  const columnId = String(formData.get("columnId") ?? "");

  if (!boardId || !columnId) {
    redirect("/dashboard?error=Kolon bulunamadı");
  }

  const { error } = await supabase
    .from("columns")
    .delete()
    .eq("id", columnId)
    .eq("board_id", boardId);

  if (error) {
    redirect(`/boards/${boardId}?error=${encodeURIComponent(error.message)}`);
  }

  revalidatePath(`/boards/${boardId}`);
  redirect(`/boards/${boardId}`);
}