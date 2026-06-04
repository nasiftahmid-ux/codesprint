"use client";

import { useState, useEffect } from "react";
import { api } from "@/lib/api";
import type { Todo } from "@/types";

export default function TodosPage() {
  const [todos, setTodos] = useState<Todo[]>([]);
  const [loading, setLoading] = useState(true);
  const [newTodo, setNewTodo] = useState("");
  const [newPriority, setNewPriority] = useState<"low" | "medium" | "high">("medium");

  useEffect(() => {
    loadTodos();
  }, []);

  const loadTodos = async () => {
    try {
      const res = await api.tracker.getTodos();
      setTodos(res.todos);
    } catch {
      setTodos(getDemoTodos());
    } finally {
      setLoading(false);
    }
  };

  const handleAdd = async () => {
    if (!newTodo.trim()) return;
    const text = newTodo.trim();
    setNewTodo("");
    try {
      const res = await api.tracker.createTodo({ text, priority: newPriority });
      setTodos((prev) => [res.todo, ...prev]);
    } catch {
      setTodos((prev) => [
        {
          id: `demo-${Date.now()}`,
          user_id: "demo",
          text,
          completed: false,
          priority: newPriority,
          created_at: new Date().toISOString(),
        },
        ...prev,
      ]);
    }
  };

  const handleToggle = async (todo: Todo) => {
    const updated = !todo.completed;
    setTodos((prev) =>
      prev.map((t) => (t.id === todo.id ? { ...t, completed: updated } : t))
    );
    try {
      await api.tracker.updateTodo(todo.id, { completed: updated });
    } catch {
      // Local update already applied
    }
  };

  const handleDelete = async (id: string) => {
    setTodos((prev) => prev.filter((t) => t.id !== id));
    try {
      await api.tracker.deleteTodo(id);
    } catch {
      // Local update already applied
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleAdd();
    }
  };

  const activeTodos = todos.filter((t) => !t.completed);
  const completedTodos = todos.filter((t) => t.completed);

  const priorityIcon = (p: string) => {
    switch (p) {
      case "high": return "🔴";
      case "medium": return "🟡";
      case "low": return "🟢";
      default: return "⚪";
    }
  };

  return (
    <div className="animate-fade-in">
      <div className="page-header">
        <h1 className="page-header__title">✅ To-Do List</h1>
        <p className="page-header__subtitle">
          Track your career tasks and stay accountable
        </p>
      </div>

      {/* Add Todo */}
      <div
        className="flex gap-3 mb-6"
        style={{
          padding: "var(--space-4)",
          background: "var(--bg-secondary)",
          borderRadius: "var(--radius-lg)",
          border: "1px solid var(--border)",
        }}
      >
        <input
          className="input flex-1"
          placeholder="Add a new task... (e.g., Apply to 5 jobs this week)"
          value={newTodo}
          onChange={(e) => setNewTodo(e.target.value)}
          onKeyDown={handleKeyDown}
        />
        <select
          className="input"
          style={{ width: 120 }}
          value={newPriority}
          onChange={(e) => setNewPriority(e.target.value as "low" | "medium" | "high")}
        >
          <option value="high">🔴 High</option>
          <option value="medium">🟡 Medium</option>
          <option value="low">🟢 Low</option>
        </select>
        <button className="btn btn-primary" onClick={handleAdd} disabled={!newTodo.trim()}>
          Add
        </button>
      </div>

      {loading ? (
        <div className="flex flex-col gap-3">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="skeleton" style={{ height: 52, borderRadius: "var(--radius-md)" }} />
          ))}
        </div>
      ) : (
        <>
          {/* Active Todos */}
          <div className="mb-6">
            <h3 className="text-h3 mb-3" style={{ color: "var(--text-secondary)" }}>
              Active ({activeTodos.length})
            </h3>
            <div className="todo-list">
              {activeTodos.map((todo) => (
                <div key={todo.id} className="todo-item animate-fade-in">
                  <button
                    className="todo-checkbox"
                    onClick={() => handleToggle(todo)}
                  />
                  <span className="todo-item__text">
                    {priorityIcon(todo.priority)} {todo.text}
                  </span>
                  {todo.due_date && (
                    <span className="todo-item__due">
                      📅 {new Date(todo.due_date).toLocaleDateString()}
                    </span>
                  )}
                  <button
                    className="btn btn-ghost btn-sm"
                    onClick={() => handleDelete(todo.id)}
                    style={{ color: "var(--danger)", flexShrink: 0 }}
                  >
                    ✕
                  </button>
                </div>
              ))}
              {activeTodos.length === 0 && (
                <div className="empty-state" style={{ padding: "var(--space-8)" }}>
                  <div className="empty-state__icon">🎉</div>
                  <p className="empty-state__title">All caught up!</p>
                  <p className="empty-state__text">No active tasks. Add one above.</p>
                </div>
              )}
            </div>
          </div>

          {/* Completed Todos */}
          {completedTodos.length > 0 && (
            <div>
              <h3 className="text-h3 mb-3" style={{ color: "var(--text-muted)" }}>
                Completed ({completedTodos.length})
              </h3>
              <div className="todo-list">
                {completedTodos.map((todo) => (
                  <div key={todo.id} className="todo-item todo-item--completed">
                    <button
                      className="todo-checkbox todo-checkbox--checked"
                      onClick={() => handleToggle(todo)}
                    >
                      ✓
                    </button>
                    <span className="todo-item__text">{todo.text}</span>
                    <button
                      className="btn btn-ghost btn-sm"
                      onClick={() => handleDelete(todo.id)}
                      style={{ color: "var(--danger)", flexShrink: 0 }}
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

function getDemoTodos(): Todo[] {
  return [
    { id: "t1", user_id: "demo", text: "Apply to 5 jobs this week", completed: false, priority: "high", created_at: new Date().toISOString() },
    { id: "t2", user_id: "demo", text: "Finish DSA course on LeetCode", completed: false, priority: "high", due_date: new Date(Date.now() + 5 * 86400000).toISOString(), created_at: new Date().toISOString() },
    { id: "t3", user_id: "demo", text: "Update CV with latest project", completed: false, priority: "medium", created_at: new Date().toISOString() },
    { id: "t4", user_id: "demo", text: "Prepare for Pathao interview", completed: false, priority: "high", created_at: new Date().toISOString() },
    { id: "t5", user_id: "demo", text: "Read system design primer", completed: false, priority: "low", created_at: new Date().toISOString() },
    { id: "t6", user_id: "demo", text: "Set up LinkedIn profile", completed: true, priority: "medium", created_at: new Date().toISOString() },
    { id: "t7", user_id: "demo", text: "Upload CV to CareerPilot", completed: true, priority: "high", created_at: new Date().toISOString() },
  ];
}
