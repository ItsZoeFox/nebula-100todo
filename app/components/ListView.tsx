"use client";
import { useState } from "react";
import { useTodoStore } from "@/app/store/useTodoStore";
import CategoryManager from "./CategoryManager";

const STATUS_ICON: Record<string, string> = {
  done: "✓", in_progress: "◎", blocked: "✕", not_started: "·",
};

export default function ListView({ onAddGoal }: { onAddGoal: () => void }) {
  const todos = useTodoStore((s) => s.todos);
  const categories = useTodoStore((s) => s.categories);
  const setSelected = useTodoStore((s) => s.setSelected);
  const selectedId = useTodoStore((s) => s.selectedId);
  const getCatColor = useTodoStore((s) => s.getCatColor);
  const [query, setQuery] = useState("");
  const [showCatMgr, setShowCatMgr] = useState(false);

  const activeTodos = todos.filter((todo) => !todo.archivedAt);
  const archivedTodos = todos
    .filter((todo) => Boolean(todo.archivedAt))
    .sort((a, b) => (b.archivedAt ?? 0) - (a.archivedAt ?? 0));
  const normalizedQuery = query.trim();
  const filteredActive = normalizedQuery
    ? activeTodos.filter((todo) => todo.title.includes(normalizedQuery))
    : activeTodos;
  const filteredArchived = normalizedQuery
    ? archivedTodos.filter((todo) => todo.title.includes(normalizedQuery))
    : archivedTodos;

  return (
    <div className="flex flex-col h-full overflow-hidden" style={{ fontFamily: "'Press Start 2P', monospace" }}>
      {/* Search + buttons */}
      <div className="flex gap-2 p-4 pb-2 shrink-0">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="搜索目标..."
          className="flex-1 px-3 py-2 text-[13px] outline-none"
          style={{ background: "#0a0a2a", border: "1px solid #2a2a6a", color: "#c8c8ff", fontFamily: "'Press Start 2P', monospace" }}
        />
        <button
          onClick={() => setShowCatMgr(true)}
          className="px-3 py-2 text-[12px] shrink-0 transition-opacity hover:opacity-80"
          style={{ border: "1px solid #2a2a6a", color: "#6a6aaa", fontFamily: "'Press Start 2P', monospace" }}
        >⚙</button>
        <button
          onClick={onAddGoal}
          className="px-4 py-2 text-[12px] shrink-0 transition-opacity hover:opacity-80"
          style={{ background: "#2a1a5a", border: "1px solid #6a3aaa", color: "#c084fc", fontFamily: "'Press Start 2P', monospace" }}
        >+ 目标</button>
      </div>

      {/* List */}
      <div className="flex-1 overflow-y-auto px-4 pb-20 md:pb-4">
        {normalizedQuery ? (
          <div className="flex flex-col gap-2 mt-2">
            {filteredActive.length === 0 && filteredArchived.length === 0 && (
              <div className="text-[13px] mt-8 text-center" style={{ color: "#3a3a6a" }}>没有匹配的目标</div>
            )}
            {filteredActive.map((t) => (
              <TodoRow key={t.id} todo={t} selected={t.id === selectedId}
                color={getCatColor(t.cat)} onClick={() => setSelected(t.id === selectedId ? null : t.id)} />
            ))}
            {filteredArchived.length > 0 && (
              <ArchiveSection todos={filteredArchived} selectedId={selectedId} setSelected={setSelected} getCatColor={getCatColor} />
            )}
          </div>
        ) : (
          <>
            {categories.map((cat) => {
              const catTodos = activeTodos.filter((t) => t.cat === cat.name);
              if (!catTodos.length) return null;
              const avgProgress = catTodos.reduce((s, t) => s + t.progress, 0) / catTodos.length;
              return (
                <div key={cat.name} className="mb-6">
                  <div className="flex items-center gap-3 mb-2">
                    <span className="text-[14px]" style={{ color: cat.color }}>{cat.name}</span>
                    <div className="flex-1 h-[3px]" style={{ background: "#1a1a3a" }}>
                      <div className="h-full transition-all" style={{ width: `${avgProgress * 100}%`, background: cat.color }} />
                    </div>
                    <span className="text-[11px]" style={{ color: "#3a3a6a" }}>{Math.round(avgProgress * 100)}%</span>
                  </div>
                  <div className="flex flex-col gap-1">
                    {catTodos.map((t) => (
                      <TodoRow key={t.id} todo={t} selected={t.id === selectedId}
                        color={cat.color} onClick={() => setSelected(t.id === selectedId ? null : t.id)} />
                    ))}
                  </div>
                </div>
              );
            })}
            {archivedTodos.length > 0 && (
              <ArchiveSection todos={archivedTodos} selectedId={selectedId} setSelected={setSelected} getCatColor={getCatColor} />
            )}
          </>
        )}
      </div>

      {showCatMgr && <CategoryManager onClose={() => setShowCatMgr(false)} />}
    </div>
  );
}

function ArchiveSection({ todos, selectedId, setSelected, getCatColor }: {
  todos: Array<{ id: number; title: string; cat: string; progress: number; status: string; archivedAt?: number }>;
  selectedId: number | null;
  setSelected: (id: number | null) => void;
  getCatColor: (cat: string) => string;
}) {
  const [expanded, setExpanded] = useState(true);
  return (
    <div className="mt-8 mb-6 pt-5" style={{ borderTop: "1px solid #2a241a" }}>
      <button onClick={() => setExpanded((value) => !value)}
        className="w-full flex items-center justify-between mb-3 text-left">
        <span className="text-[13px]" style={{ color: "#8a704a" }}>▣ 归档</span>
        <span className="text-[10px]" style={{ color: "#4a4030" }}>{todos.length} 项 {expanded ? "▴" : "▾"}</span>
      </button>
      {expanded && (
        <div className="flex flex-col gap-1">
          {todos.map((todo) => (
            <TodoRow key={todo.id} todo={todo} selected={todo.id === selectedId}
              color={getCatColor(todo.cat)} archived
              onClick={() => setSelected(todo.id === selectedId ? null : todo.id)} />
          ))}
        </div>
      )}
    </div>
  );
}

function TodoRow({ todo, selected, color, archived = false, onClick }: {
  todo: { id: number; title: string; progress: number; status: string };
  selected: boolean; color: string; archived?: boolean; onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className="w-full flex items-center gap-3 px-3 py-2 text-left transition-colors"
      style={{
        background: selected ? `${color}15` : "transparent",
        border: `1px solid ${selected ? color + "55" : "#1a1a3a"}`,
        fontFamily: "'Press Start 2P', monospace",
      }}
    >
      <span className="text-[14px] shrink-0" style={{ color: archived ? "#6a5840" : todo.status === "done" ? color : "#3a3a6a" }}>
        {archived ? "Ⅱ" : STATUS_ICON[todo.status]}
      </span>
      <span className="text-[12px] leading-relaxed flex-1" style={{ color: selected ? "#e0e0ff" : archived ? "#706858" : "#9a9ac8" }}>
        #{todo.id} {todo.title}
      </span>
      <span className="text-[11px] shrink-0" style={{ color: "#3a3a6a" }}>{Math.round(todo.progress * 100)}%</span>
    </button>
  );
}
