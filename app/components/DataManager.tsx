"use client";
import { useRef, useState } from "react";
import { useTodoStore } from "@/app/store/useTodoStore";
import { createBackup } from "@/app/lib/backup";

export default function DataManager() {
  const restoreBackup = useTodoStore((s) => s.restoreBackup);
  const fileRef = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState("");
  const [pendingData, setPendingData] = useState<unknown>(null);

  function exportData() {
    const { todos, logs, categories, monthlyFocus, dailyId, dailyDate } = useTodoStore.getState();
    const backup = createBackup({ todos, logs, categories, monthlyFocus, dailyId, dailyDate });
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `nebula-100todo-backup-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
    setMessage(`已导出 ${todos.length} 个目标和 ${logs.length} 条记录`);
  }

  async function selectFile(file?: File) {
    if (!file) return;
    try {
      const data = JSON.parse(await file.text()) as unknown;
      setPendingData(data);
      setMessage("");
    } catch {
      setPendingData(null);
      setMessage("文件无法读取，请选择有效的 JSON 备份");
    } finally {
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  function confirmRestore() {
    if (!pendingData) return;
    const restored = restoreBackup(pendingData);
    setPendingData(null);
    setMessage(restored ? "恢复成功，数据将自动同步到云端" : "备份格式不正确，当前数据没有改变");
  }

  return (
    <div className="px-5 py-4 border-t flex flex-col gap-3" style={{ borderColor: "#1a1a4a" }}>
      <div className="flex items-center justify-between gap-3">
        <span className="text-[12px]" style={{ color: "#4a4a8a" }}>数据备份</span>
        <span className="text-[9px]" style={{ color: "#2a2a5a" }}>目标 · 记录 · 图片</span>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <button onClick={exportData} className="py-2 text-[11px] transition-opacity hover:opacity-80"
          style={{ border: "1px solid #2a5a4a", color: "#5aaa8a" }}>
          ↓ 导出全部
        </button>
        <button onClick={() => fileRef.current?.click()} className="py-2 text-[11px] transition-opacity hover:opacity-80"
          style={{ border: "1px solid #4a3a6a", color: "#8a7aaa" }}>
          ↑ 从文件恢复
        </button>
      </div>
      <input ref={fileRef} type="file" accept="application/json,.json" className="hidden"
        onChange={(event) => selectFile(event.target.files?.[0])} />
      {message && <div className="text-[10px] leading-relaxed" style={{ color: "#6a6a9a" }}>{message}</div>}

      {pendingData !== null && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center p-4" style={{ background: "rgba(0,0,10,0.9)" }}>
          <div className="w-full p-5 flex flex-col gap-4" style={{ maxWidth: 380, background: "#06061e", border: "1px solid #f59e0b66" }}>
            <p className="text-[12px] leading-relaxed" style={{ color: "#c8c8ff" }}>
              从备份恢复会替换当前全部目标与记录。请确认当前数据已经导出。
            </p>
            <div className="flex gap-3">
              <button onClick={confirmRestore} className="flex-1 py-2 text-[11px]"
                style={{ background: "#3a2a0a", border: "1px solid #f59e0b", color: "#fbbf24" }}>
                确认恢复
              </button>
              <button onClick={() => setPendingData(null)} className="flex-1 py-2 text-[11px]"
                style={{ border: "1px solid #2a2a6a", color: "#6a6aaa" }}>
                取消
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
