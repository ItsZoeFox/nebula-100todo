import type { CategoryDef, LogEntry, MonthlyFocus, TodoRecord } from "@/app/data/todos";

export const BACKUP_SCHEMA_VERSION = 1;

export interface TodoStateData {
  todos: TodoRecord[];
  logs: LogEntry[];
  categories: CategoryDef[];
  monthlyFocus: MonthlyFocus | null;
  dailyId: number;
  dailyDate: string;
}

export interface TodoBackup {
  schemaVersion: number;
  exportedAt: string;
  state: TodoStateData;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === "string");
}

function isTodo(value: unknown): value is TodoRecord {
  if (!isRecord(value)) return false;
  const validStatus = ["not_started", "in_progress", "blocked", "done"].includes(String(value.status));
  const validSubTasks = value.subTasks === undefined || (
    Array.isArray(value.subTasks) && value.subTasks.every((item) =>
      isRecord(item) && typeof item.id === "string" && typeof item.text === "string" && typeof item.done === "boolean"
    )
  );
  return Number.isFinite(value.id)
    && typeof value.title === "string"
    && typeof value.cat === "string"
    && typeof value.progress === "number"
    && value.progress >= 0
    && value.progress <= 1
    && validStatus
    && validSubTasks
    && (value.archivedAt === undefined || (typeof value.archivedAt === "number" && Number.isFinite(value.archivedAt)));
}

function isLog(value: unknown): value is LogEntry {
  return isRecord(value)
    && typeof value.id === "string"
    && typeof value.text === "string"
    && typeof value.date === "string"
    && typeof value.ts === "number"
    && isStringArray(value.images)
    && (value.todoId === undefined || typeof value.todoId === "number");
}

function isCategory(value: unknown): value is CategoryDef {
  return isRecord(value) && typeof value.name === "string" && typeof value.color === "string";
}

function isMonthlyFocus(value: unknown): value is MonthlyFocus | null {
  return value === null || (
    isRecord(value)
    && typeof value.month === "string"
    && typeof value.themeCat === "string"
    && Array.isArray(value.goalIds)
    && value.goalIds.every((id) => typeof id === "number")
  );
}

export function validateStateData(value: unknown): TodoStateData | null {
  if (!isRecord(value)) return null;
  if (!Array.isArray(value.todos) || !value.todos.every(isTodo)) return null;
  if (!Array.isArray(value.logs) || !value.logs.every(isLog)) return null;
  if (!Array.isArray(value.categories) || !value.categories.every(isCategory)) return null;
  const monthlyFocus = value.monthlyFocus ?? null;
  if (!isMonthlyFocus(monthlyFocus)) return null;
  if (typeof value.dailyId !== "number" || typeof value.dailyDate !== "string") return null;

  const todoIds = new Set(value.todos.map((todo) => todo.id));
  if (todoIds.size !== value.todos.length) return null;
  const categoryNames = new Set(value.categories.map((category) => category.name));
  if (categoryNames.size !== value.categories.length || !categoryNames.has("未分类")) return null;

  return {
    todos: value.todos,
    logs: value.logs,
    categories: value.categories,
    monthlyFocus,
    dailyId: value.dailyId,
    dailyDate: value.dailyDate,
  };
}

export function parseBackup(value: unknown): TodoStateData | null {
  if (isRecord(value) && "state" in value) {
    if (value.schemaVersion !== BACKUP_SCHEMA_VERSION) return null;
    return validateStateData(value.state);
  }
  return validateStateData(value);
}

export function createBackup(state: TodoStateData): TodoBackup {
  return {
    schemaVersion: BACKUP_SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    state,
  };
}
