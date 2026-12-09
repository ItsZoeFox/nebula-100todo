"use client";
import { useState } from "react";
import type { TodoRecord } from "@/app/data/todos";
import { useTodoStore } from "@/app/store/useTodoStore";
import CategoryManager from "./CategoryManager";

const STATUS_ICON: Record<string, string> = {
  done: "✓", in_progress: "◎", blocked: "✕", not_started: "·",
};

const LIST_VIEWS = [
  { id: "category", label: "按领域" },
  { id: "unfinished", label: "未完成优先" },
  { id: "completed", label: "已完成优先" },
] as const;

export type ListViewMode = (typeof LIST_VIEWS)[number]["id"];

export default function ListView({ onAddGoal, view, onViewChange }: {
  onAddGoal: () => void;
  view: ListViewMode;
  onViewChange: (view: ListViewMode) => void;
}) {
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

  const incomplete = { label: "未完成", todos: filteredActive.filter((todo) => todo.status !== "done") };
  const completed = { label: "已完成", todos: filteredActive.filter((todo) => todo.status === "done") };
  const statusGroups = view === "completed" ? [completed, incomplete] : [incomplete, completed];

  function renderTodo(todo: TodoRecord) {
    const selected = todo.id === selectedId;
    return (
      <TodoRow key={todo.id} todo={todo} selected={selected}
        color={getCatColor(todo.cat)} onClick={() => setSelected(selected ? null : todo.id)} />
    );
  }

  return (
    <div className="flex flex-col h-full overflow-hidden" style={{ fontFamily: "'Press Start 2P', monospace" }}>
      {/* Search + buttons */}
      <div className="flex gap-2 p-4 pb-2 shrink-0">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="搜索目标..."
          className="min-w-0 flex-1 px-3 py-2 text-[13px] outline-none"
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

      <div role="group" aria-label="列表视图" className="mx-4 mb-3 flex flex-wrap gap-1 shrink-0">
        {LIST_VIEWS.map(({ id, label }) => (
          <button key={id} type="button" aria-pressed={view === id} onClick={() => onViewChange(id)}
            className="px-2 py-2 text-[11px] border border-[#2a2a6a] text-[#9898c4] hover:bg-[#141432] aria-pressed:bg-[#1a1a4a] aria-pressed:text-[#e0e0ff]">
            {label}
          </button>
        ))}
      </div>

      {/* List */}
      <div className="flex-1 overflow-y-auto px-4 pb-20 md:pb-4">
        {filteredActive.length === 0 && filteredArchived.length === 0 && (
          <p className="text-[13px] mt-8 text-center" style={{ color: "#8a8ab5" }}>
            {normalizedQuery ? "没有匹配的目标" : "暂无目标"}
          </p>
        )}
        {view !== "category" ? (
          statusGroups.map(({ label, todos }) => todos.length > 0 && (
            <section key={label} className="mb-6">
              <h2 className="mb-2 text-[13px] text-[#b4b4df]">{label} · {todos.length}</h2>
              <div className="flex flex-col gap-1">{todos.map(renderTodo)}</div>
            </section>
          ))
        ) : normalizedQuery ? (
          <div className="flex flex-col gap-1">{filteredActive.map(renderTodo)}</div>
        ) : (
          categories.map((cat) => {
            const catTodos = filteredActive.filter((t) => t.cat === cat.name);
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
                <div className="flex flex-col gap-1">{catTodos.map(renderTodo)}</div>
              </div>
            );
          })
        )}
        {filteredArchived.length > 0 && (
          <ArchiveSection todos={filteredArchived} selectedId={selectedId} setSelected={setSelected} getCatColor={getCatColor} />
        )}
      </div>

      {showCatMgr && <CategoryManager onClose={() => setShowCatMgr(false)} />}
    </div>
  );
}

function ArchiveSection({ todos, selectedId, setSelected, getCatColor }: {
  todos: TodoRecord[];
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
  todo: TodoRecord;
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
      <span className="min-w-0 break-words text-[12px] leading-relaxed flex-1" style={{ color: selected ? "#e0e0ff" : archived ? "#706858" : "#9a9ac8" }}>
        #{todo.id} {todo.title}
      </span>
      <span className="text-[11px] shrink-0" style={{ color: "#3a3a6a" }}>{Math.round(todo.progress * 100)}%</span>
    </button>
  );
}
