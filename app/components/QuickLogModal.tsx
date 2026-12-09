"use client";
import { useState, useRef, useEffect } from "react";
import { useTodoStore } from "@/app/store/useTodoStore";
import LogAttachments, { useLogAttachments } from "./LogAttachments";

export default function QuickLogModal({ onClose, defaultTodoId }: { onClose: () => void; defaultTodoId?: number }) {
  const todos = useTodoStore((s) => s.todos);
  const categories = useTodoStore((s) => s.categories);
  const getCatColor = useTodoStore((s) => s.getCatColor);
  const addLog = useTodoStore((s) => s.addLog);

  const [text, setText] = useState("");
  const attachments = useLogAttachments();
  const [todoId, setTodoId] = useState<number | "">(defaultTodoId ?? "");
  const [catFilter, setCatFilter] = useState("");
  const textRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => { textRef.current?.focus(); }, []);

  const canSave = !attachments.busy && Boolean(text.trim() || attachments.images.length);

  function handleSave() {
    if (!canSave) return;
    addLog(text.trim(), attachments.images, todoId === "" ? undefined : todoId);
    onClose();
  }

  const activeTodos = todos.filter((todo) => !todo.archivedAt);
  const filteredTodos = catFilter ? activeTodos.filter((t) => t.cat === catFilter) : activeTodos;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4" style={{ background: "rgba(0,0,10,0.85)" }}
      onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div onPaste={attachments.onPaste} className="w-full max-h-full overflow-y-auto flex flex-col gap-4 p-5" style={{ maxWidth: 520, background: "#06061e", border: "1px solid #2a2a6a", fontFamily: "'Press Start 2P', monospace" }}>
        <div className="flex items-center justify-between">
          <span className="text-[14px]" style={{ color: "#6a6aaa" }}>✦ 新记录</span>
          <button onClick={onClose} className="text-[14px]" style={{ color: "#4a4a8a" }}>[×]</button>
        </div>

        <textarea ref={textRef} value={text} onChange={(e) => setText(e.target.value)}
          placeholder="写下进展、卡点或任何想法... (可直接粘贴截图)" rows={5}
          className="w-full p-3 text-[13px] resize-none outline-none leading-relaxed"
          style={{ background: "#0a0a2a", border: "1px solid #2a2a6a", color: "#c8c8ff", fontFamily: "'Press Start 2P', monospace" }} />

        <LogAttachments {...attachments} />

        <div>
          <div className="text-[11px] mb-2" style={{ color: "#4a4a8a" }}>关联目标（可选）</div>
          <div className="flex flex-wrap gap-1 mb-2">
            <button onClick={() => setCatFilter("")}
              className="text-[10px] px-2 py-1"
              style={{ border: `1px solid ${!catFilter ? "#6a3aaa" : "#2a2a6a"}`, color: !catFilter ? "#c084fc" : "#4a4a8a" }}>
              全部
            </button>
            {categories.map((c) => (
              <button key={c.name} onClick={() => setCatFilter(c.name === catFilter ? "" : c.name)}
                className="text-[10px] px-2 py-1"
                style={{ border: `1px solid ${catFilter === c.name ? c.color : "#2a2a6a"}`, color: catFilter === c.name ? c.color : "#4a4a8a" }}>
                {c.name}
              </button>
            ))}
          </div>
          <select value={todoId} onChange={(e) => setTodoId(e.target.value === "" ? "" : Number(e.target.value))}
            className="w-full px-3 py-2 text-[12px] outline-none"
            style={{ background: "#0a0a2a", border: "1px solid #2a2a6a", color: "#c8c8ff", fontFamily: "'Press Start 2P', monospace" }}>
            <option value="">未关联</option>
            {filteredTodos.map((t) => (
              <option key={t.id} value={t.id} style={{ color: getCatColor(t.cat) }}>
                #{t.id} {t.title.slice(0, 24)}{t.title.length > 24 ? "…" : ""}
              </option>
            ))}
          </select>
        </div>

        <button onClick={handleSave} disabled={!canSave}
          className="w-full py-3 text-[13px] transition-opacity hover:opacity-80 disabled:opacity-30"
          style={{ background: "#2a1a5a", border: "1px solid #6a3aaa", color: "#c084fc", fontFamily: "'Press Start 2P', monospace" }}>
          [ 保存记录 ]
        </button>
      </div>
    </div>
  );
}
