"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import {
  closestCorners,
  DndContext,
  DragEndEvent,
  DragOverEvent,
  DragOverlay,
  DragStartEvent,
  PointerSensor,
  TouchSensor,
  useDroppable,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  createCard,
  createColumn,
  deleteCard,
  deleteColumn,
  updateCardDetails,
  updateCardPositions,
} from "@/app/actions/auth";

type Board = {
  id: string;
  title: string;
  created_at: string;
};

type Column = {
  id: string;
  title: string;
  position: number;
  created_at: string;
};

type Card = {
  id: string;
  column_id: string;
  title: string;
  description: string;
  position: number;
  created_at: string;
  updated_at: string;
};

type KanbanBoardProps = {
  board: Board;
  columns: Column[];
  cards: Card[];
  error?: string;
};

function normalizeCards(cards: Card[]) {
  return cards.map((card, index) => ({
    ...card,
    position: (index + 1) * 1000,
  }));
}

function groupCardsByColumn(columns: Column[], cards: Card[]) {
  const grouped: Record<string, Card[]> = {};

  for (const column of columns) {
    grouped[column.id] = [];
  }

  for (const card of cards) {
    if (!grouped[card.column_id]) {
      grouped[card.column_id] = [];
    }

    grouped[card.column_id].push(card);
  }

  for (const columnId of Object.keys(grouped)) {
    grouped[columnId].sort((a, b) => a.position - b.position);
  }

  return grouped;
}

function findColumnIdByCardId(groupedCards: Record<string, Card[]>, cardId: string) {
  return Object.keys(groupedCards).find((columnId) =>
    groupedCards[columnId].some((card) => card.id === cardId),
  );
}

function DeleteCardForm({
  boardId,
  cardId,
}: {
  boardId: string;
  cardId: string;
}) {
  const formRef = useRef<HTMLFormElement>(null);

  function handleDelete() {
    const confirmed = window.confirm(
      "Bu kartı silmek istediğine emin misin? Bu işlem geri alınamaz.",
    );

    if (confirmed) {
      formRef.current?.requestSubmit();
    }
  }

  return (
    <form ref={formRef} action={deleteCard}>
      <input type="hidden" name="boardId" value={boardId} />
      <input type="hidden" name="cardId" value={cardId} />

      <button
        type="button"
        onClick={handleDelete}
        className="rounded-lg border border-red-500/30 px-3 py-1.5 text-xs font-medium text-red-300 transition hover:border-red-400 hover:bg-red-500/10"
      >
        Sil
      </button>
    </form>
  );
}

function DeleteColumnForm({
  boardId,
  columnId,
  cardCount,
}: {
  boardId: string;
  columnId: string;
  cardCount: number;
}) {
  const formRef = useRef<HTMLFormElement>(null);

  function handleDelete() {
    const message =
      cardCount > 0
        ? `Bu kolonu ve içindeki ${cardCount} kartı silmek istediğine emin misin? Bu işlem geri alınamaz.`
        : "Bu kolonu silmek istediğine emin misin? Bu işlem geri alınamaz.";

    const confirmed = window.confirm(message);

    if (confirmed) {
      formRef.current?.requestSubmit();
    }
  }

  return (
    <form ref={formRef} action={deleteColumn}>
      <input type="hidden" name="boardId" value={boardId} />
      <input type="hidden" name="columnId" value={columnId} />

      <button
        type="button"
        onClick={handleDelete}
        className="rounded-lg border border-red-500/30 px-2 py-1 text-xs font-medium text-red-300 transition hover:border-red-400 hover:bg-red-500/10"
        title="Kolonu sil"
      >
        Sil
      </button>
    </form>
  );
}

function SortableCard({
  boardId,
  card,
  onEdit,
}: {
  boardId: string;
  card: Card;
  onEdit: (card: Card) => void;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: card.id,
    data: {
      type: "card",
      card,
    },
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <article
      ref={setNodeRef}
      style={style}
      className={`rounded-xl border border-slate-800 bg-slate-950 p-4 shadow-sm transition ${
        isDragging ? "opacity-50 ring-2 ring-blue-500" : ""
      }`}
    >
      <div className="flex items-start gap-3">
        <button
            type="button"
            suppressHydrationWarning
            {...attributes}
            {...listeners}
            className="mt-0.5 touch-none cursor-grab rounded-md border border-slate-700 bg-slate-900 px-2 py-1 text-xs text-slate-300 transition hover:border-blue-500 hover:text-blue-300 active:cursor-grabbing"
            aria-label={`${card.title} kartını sürükle`}
        >
            ⋮⋮
        </button>

        <div className="min-w-0 flex-1">
          <h3 className="font-medium text-slate-100">{card.title}</h3>

          {card.description ? (
            <p className="mt-2 text-sm text-slate-400">{card.description}</p>
          ) : null}

          <p className="mt-3 text-xs text-slate-600">Position: {card.position}</p>

          <div className="mt-3 flex gap-2">

            <button
              type="button"
              onClick={() => onEdit(card)}
              className="rounded-lg border border-slate-800 px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:border-blue-500 hover:text-blue-300"
            >
              Düzenle
            </button>

            <DeleteCardForm boardId={boardId} cardId={card.id} />
          </div>
        </div>
      </div>
    </article>
  );
}

function DroppableColumn({
  column,
  children,
}: {
  column: Column;
  children: React.ReactNode;
}) {
  const { setNodeRef, isOver } = useDroppable({
    id: column.id,
    data: {
      type: "column",
      column,
    },
  });

  return (
    <section
      ref={setNodeRef}
      className={`min-h-[360px] w-80 shrink-0 rounded-2xl border bg-slate-900 p-4 transition ${
        isOver ? "border-blue-500 ring-2 ring-blue-500/40" : "border-slate-800"
      }`}
    >
      {children}
    </section>
  );
}

function EditCardModal({
  boardId,
  card,
  onClose,
}: {
  boardId: string;
  card: Card;
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4">
      <div className="w-full max-w-lg rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-xl font-semibold text-white">Kartı düzenle</h2>
            <p className="mt-1 text-sm text-slate-400">
              Kart başlığını ve açıklamasını güncelle.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-700 px-3 py-1.5 text-sm text-slate-300 transition hover:bg-slate-800"
          >
            Kapat
          </button>
        </div>

        <form action={updateCardDetails} className="mt-6 space-y-4">
          <input type="hidden" name="boardId" value={boardId} />
          <input type="hidden" name="cardId" value={card.id} />

          <div>
            <label htmlFor="edit-card-title" className="text-sm font-medium text-slate-200">
              Başlık
            </label>
            <input
              id="edit-card-title"
              name="title"
              type="text"
              required
              defaultValue={card.title}
              className="mt-2 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white outline-none transition focus:border-blue-500"
            />
          </div>

          <div>
            <label htmlFor="edit-card-description" className="text-sm font-medium text-slate-200">
              Açıklama
            </label>
            <textarea
              id="edit-card-description"
              name="description"
              rows={5}
              defaultValue={card.description}
              className="mt-2 w-full resize-none rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white outline-none transition focus:border-blue-500"
              placeholder="Kart açıklaması"
            />
          </div>

          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-700 px-4 py-2 text-sm font-medium text-slate-300 transition hover:bg-slate-800"
            >
              Vazgeç
            </button>

            <button
              type="submit"
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-500"
            >
              Kaydet
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function KanbanBoard({ board, columns, cards, error }: KanbanBoardProps) {
    const [groupedCards, setGroupedCards] = useState(() =>
      groupCardsByColumn(columns, cards),
    );
    const [activeCard, setActiveCard] = useState<Card | null>(null);
    const [editingCard, setEditingCard] = useState<Card | null>(null);
    const [isPending, startTransition] = useTransition();

    useEffect(() => {
      setGroupedCards(groupCardsByColumn(columns, cards));
    }, [columns, cards]);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    }),
    useSensor(TouchSensor, {
      activationConstraint: {
        delay: 200,
        tolerance: 8,
      },
    }),
  );

  const totalCards = useMemo(
    () => Object.values(groupedCards).reduce((total, list) => total + list.length, 0),
    [groupedCards],
  );

  function persistCards(nextGroupedCards: Record<string, Card[]>) {
    const payload = Object.entries(nextGroupedCards).flatMap(([columnId, columnCards]) =>
      normalizeCards(columnCards).map((card) => ({
        id: card.id,
        column_id: columnId,
        position: card.position,
      })),
    );

    const formData = new FormData();
    formData.set("boardId", board.id);
    formData.set("cards", JSON.stringify(payload));

    startTransition(() => {
      updateCardPositions(formData);
    });
  }

  function handleDragStart(event: DragStartEvent) {
    const card = event.active.data.current?.card as Card | undefined;

    if (card) {
      setActiveCard(card);
    }
  }

  function handleDragOver(event: DragOverEvent) {
    const { active, over } = event;

    if (!over) {
      return;
    }

    const activeId = String(active.id);
    const overId = String(over.id);

    const activeColumnId = findColumnIdByCardId(groupedCards, activeId);
    const overColumnId =
      findColumnIdByCardId(groupedCards, overId) ??
      (columns.some((column) => column.id === overId) ? overId : undefined);

    if (!activeColumnId || !overColumnId || activeColumnId === overColumnId) {
      return;
    }

    setGroupedCards((current) => {
      const activeCards = [...current[activeColumnId]];
      const overCards = [...current[overColumnId]];
      const activeIndex = activeCards.findIndex((card) => card.id === activeId);

      if (activeIndex === -1) {
        return current;
      }

      const [movingCard] = activeCards.splice(activeIndex, 1);
      const overIndex = overCards.findIndex((card) => card.id === overId);

      const insertIndex = overIndex >= 0 ? overIndex : overCards.length;

      overCards.splice(insertIndex, 0, {
        ...movingCard,
        column_id: overColumnId,
      });

      return {
        ...current,
        [activeColumnId]: activeCards,
        [overColumnId]: overCards,
      };
    });
  }

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;

    setActiveCard(null);

    if (!over) {
      return;
    }

    const activeId = String(active.id);
    const overId = String(over.id);

    setGroupedCards((current) => {
      const activeColumnId = findColumnIdByCardId(current, activeId);
      const overColumnId =
        findColumnIdByCardId(current, overId) ??
        (columns.some((column) => column.id === overId) ? overId : undefined);

      if (!activeColumnId || !overColumnId) {
        return current;
      }

      const activeCards = [...current[activeColumnId]];
      const overCards =
        activeColumnId === overColumnId
          ? activeCards
          : [...current[overColumnId]];

      const activeIndex = activeCards.findIndex((card) => card.id === activeId);
      const overIndex = overCards.findIndex((card) => card.id === overId);

      if (activeIndex === -1) {
        return current;
      }

      const [movingCard] = activeCards.splice(activeIndex, 1);
      const targetIndex = overIndex >= 0 ? overIndex : overCards.length;

      if (activeColumnId === overColumnId) {
        activeCards.splice(targetIndex, 0, movingCard);

        const next = {
          ...current,
          [activeColumnId]: normalizeCards(activeCards),
        };

        persistCards(next);
        return next;
      }

      overCards.splice(targetIndex, 0, {
        ...movingCard,
        column_id: overColumnId,
      });

      const next = {
        ...current,
        [activeColumnId]: normalizeCards(activeCards),
        [overColumnId]: normalizeCards(overCards),
      };

      persistCards(next);
      return next;
    });
  }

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

          {isPending ? (
            <span className="rounded-full border border-blue-500/30 bg-blue-500/10 px-3 py-1 text-xs text-blue-200">
              Sıralama kaydediliyor...
            </span>
          ) : null}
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

              {error ? (
                <div className="mt-5 rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-200">
                  {error}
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
                Kartları sürükle-bırak ile aynı kolon içinde veya farklı kolonlara taşıyabilirsin.
              </p>

              <div className="mt-5 grid gap-3 sm:grid-cols-3">
                <div className="rounded-xl border border-slate-800 bg-slate-950 p-4">
                  <p className="text-xs text-slate-500">Kolon sayısı</p>
                  <p className="mt-2 text-2xl font-bold">{columns.length}</p>
                </div>

                <div className="rounded-xl border border-slate-800 bg-slate-950 p-4">
                  <p className="text-xs text-slate-500">Kart sayısı</p>
                  <p className="mt-2 text-2xl font-bold">{totalCards}</p>
                </div>
              </div>
            </div>
          </div>

          {columns.length > 0 ? (
            <DndContext
              sensors={sensors}
              collisionDetection={closestCorners}
              onDragStart={handleDragStart}
              onDragOver={handleDragOver}
              onDragEnd={handleDragEnd}
            >
              <div className="flex gap-4 overflow-x-auto pb-4">
                {columns.map((column) => {
                  const columnCards = groupedCards[column.id] ?? [];

                  return (
                    <DroppableColumn key={column.id} column={column}>
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <h2 className="font-semibold text-slate-100">{column.title}</h2>
                          <p className="mt-1 text-xs text-slate-500">{columnCards.length} kart</p>
                        </div>

                        <DeleteColumnForm
                          boardId={board.id}
                          columnId={column.id}
                          cardCount={columnCards.length}
                        />
                      </div>

                      <SortableContext
                        id={column.id}
                        items={columnCards.map((card) => card.id)}
                        strategy={verticalListSortingStrategy}
                      >
                        <div className="mt-4 min-h-24 space-y-3 rounded-xl">
                          {columnCards.map((card) => (
                            <SortableCard
                              key={card.id}
                              boardId={board.id}
                              card={card}
                              onEdit={setEditingCard}
                            />
                          ))}

                          {columnCards.length === 0 ? (
                            <div className="rounded-xl border border-dashed border-slate-700 bg-slate-950 p-5 text-center text-sm text-slate-500">
                              Bu kolonda henüz kart yok.
                            </div>
                          ) : null}
                        </div>
                      </SortableContext>

                      <p className="mt-3 text-xs text-slate-500">
                        Kartları ⋮⋮ tutamacından sürükleyerek taşıyabilirsin.
                      </p>

                      <form action={createCard} className="mt-4 rounded-xl border border-slate-800 bg-slate-950 p-3">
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
                    </DroppableColumn>
                  );
                })}
              </div>

              <DragOverlay>
                {activeCard ? (
                  <article className="w-72 rounded-xl border border-blue-500 bg-slate-950 p-4 shadow-2xl">
                    <h3 className="font-medium text-slate-100">{activeCard.title}</h3>
                  </article>
                ) : null}
              </DragOverlay>
            </DndContext>
          ) : (
            <div className="rounded-2xl border border-dashed border-slate-700 bg-slate-900 p-10 text-center">
              <h2 className="text-xl font-semibold text-slate-200">Henüz kolon yok</h2>
              <p className="mt-2 text-sm text-slate-500">
                İlk kolonunu ekleyerek Kanban akışını oluşturmaya başlayabilirsin.
              </p>
            </div>
          )}
        </div>
      </section>

      {editingCard ? (
        <EditCardModal
            boardId={board.id}
            card={editingCard}
            onClose={() => setEditingCard(null)}
        />
        ) : null}
    </main>
  );
}