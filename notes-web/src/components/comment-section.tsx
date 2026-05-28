"use client";
import { useState } from "react";
import Link from "next/link";
import { API_BASE } from "@/lib/api-client";
import { useAuth } from "@/components/auth-provider";
import type { Comment } from "@/lib/types";

type CommentNode = Comment & { replies: Comment[] };

export function CommentSection({ noteId, initialComments }: { noteId: string; initialComments: Comment[] }) {
  const { token, user } = useAuth();
  const [list, setList] = useState(initialComments);
  const [newText, setNewText] = useState("");
  const [replyText, setReplyText] = useState("");
  const [activeReplyId, setActiveReplyId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [pendingDelete, setPendingDelete] = useState<Comment | null>(null);

  const roots = list.filter((c) => !c.parentId);
  const replyMap = new Map<string, Comment[]>();
  for (const c of list) {
    if (!c.parentId) continue;
    const arr = replyMap.get(c.parentId) ?? [];
    arr.push(c);
    replyMap.set(c.parentId, arr);
  }
  const threads: CommentNode[] = roots.map((c) => ({
    ...c,
    replies: replyMap.get(c.id) ?? [],
  }));

  function formatTime(iso: string) {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "";
    return d.toLocaleString("zh-CN", {
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  function avatarChar(name: string) {
    const s = (name || "U").trim();
    return s ? s[0].toUpperCase() : "U";
  }

  function canDeleteComment(c: Comment) {
    if (!user) return false;
    if (user.role === "admin") return true;
    const myName = (user.name || "").trim();
    const myEmailPrefix = (user.email || "").split("@")[0];
    return c.userName === myName || c.userName === myEmailPrefix;
  }

  async function submitComment(content: string, parentId: string | null) {
    if (!token || !content.trim()) return false;
    setError("");
    const res = await fetch(`${API_BASE}/api/comments`, { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` }, body: JSON.stringify({ noteId, content: content.trim(), parentId }) });
    const d = await res.json();
    if (!res.ok) {
      setError(d?.error || "发送失败，请重试");
      return false;
    }
    setList((p) => [...p, d]);
    return true;
  }

  async function submitRoot(e: React.FormEvent) {
    e.preventDefault();
    const ok = await submitComment(newText, null);
    if (ok) setNewText("");
  }

  async function submitReply(e: React.FormEvent, parentId: string) {
    e.preventDefault();
    const ok = await submitComment(replyText, parentId);
    if (ok) {
      setReplyText("");
      setActiveReplyId(null);
    }
  }

  async function deleteComment(comment: Comment) {
    if (!token) return;
    setError("");
    const res = await fetch(`${API_BASE}/api/comments/${comment.id}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` },
    });
    const d = await res.json();
    if (!res.ok) {
      setError(d?.error || "删除失败，请重试");
      return;
    }
    setList((prev) => prev.filter((x) => x.id !== comment.id && x.parentId !== comment.id));
    if (activeReplyId === comment.id) {
      setActiveReplyId(null);
      setReplyText("");
    }
    setPendingDelete(null);
  }

  return (
    <section className="mt-10">
      <h2 className="text-lg font-semibold text-zinc-900">留言 ({list.length})</h2>
      <ul className="mt-3 space-y-3">
        {threads.map((c) => (
          <li key={c.id} className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm">
            <div className="flex items-start gap-3">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-xs font-semibold text-emerald-700">
                {avatarChar(c.userName)}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-semibold text-zinc-800">{c.userName}</p>
                  <span className="text-xs text-zinc-400">{formatTime(c.createdAt)}</span>
                </div>
                <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-zinc-700">{c.content}</p>
              </div>
            </div>
            {user ? (
              <div className="mt-2 flex items-center gap-2">
                <button
                  type="button"
                  className="rounded px-2 py-1 text-xs text-zinc-500 hover:bg-zinc-100 hover:text-zinc-700"
                  onClick={() => {
                    setActiveReplyId(c.id);
                    setReplyText("");
                  }}
                >
                  回复
                </button>
                {canDeleteComment(c) ? (
                  <button
                    type="button"
                    className="rounded px-2 py-1 text-xs text-red-500 hover:bg-red-50 hover:text-red-600"
                    onClick={() => setPendingDelete(c)}
                  >
                    删除
                  </button>
                ) : null}
              </div>
            ) : null}

            {user && activeReplyId === c.id ? (
              <form onSubmit={(e) => submitReply(e, c.id)} className="mt-2 rounded-lg border border-zinc-200 bg-zinc-50 p-2">
                <div className="mb-1 text-xs text-zinc-500">回复 @{c.userName}</div>
                <textarea
                  className="w-full rounded border border-zinc-300 bg-white p-2 text-sm leading-6 outline-none transition focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100"
                  rows={2}
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder="写下你的回复..."
                />
                <div className="mt-2 flex items-center gap-2">
                  <button className="rounded bg-zinc-900 px-3 py-1.5 text-xs text-white hover:bg-black">发送回复</button>
                  <button type="button" className="text-xs text-zinc-500 underline" onClick={() => setActiveReplyId(null)}>取消</button>
                </div>
              </form>
            ) : null}

            {c.replies.length > 0 ? (
              <ul className="mt-3 space-y-2 border-l border-zinc-200 pl-3">
                {c.replies.map((r) => (
                  <li key={r.id} className="rounded-xl border border-emerald-100 bg-emerald-50/45 p-3 shadow-[inset_0_0_0_1px_rgba(16,185,129,0.04)]">
                    <div className="flex items-start gap-2">
                      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-zinc-200 text-[11px] font-semibold text-zinc-600">
                        {avatarChar(r.userName)}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="truncate text-sm font-medium text-zinc-800">
                            {r.userName}
                            {r.replyToUserName ? (
                              <span className="ml-2 rounded bg-white/80 px-1.5 py-0.5 text-xs font-normal text-zinc-500">
                                回复 @{r.replyToUserName}
                              </span>
                            ) : null}
                          </p>
                          <span className="shrink-0 text-xs text-zinc-400">{formatTime(r.createdAt)}</span>
                        </div>
                        <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-zinc-700">{r.content}</p>
                        {canDeleteComment(r) ? (
                          <button
                            type="button"
                            className="mt-1 rounded px-1.5 py-0.5 text-xs text-red-500 hover:bg-red-50 hover:text-red-600"
                            onClick={() => setPendingDelete(r)}
                          >
                            删除
                          </button>
                        ) : null}
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            ) : null}
          </li>
        ))}
      </ul>
      {!user ? <Link href="/login" className="mt-3 inline-block text-sm underline">登录后留言</Link> : (
        <form onSubmit={submitRoot} className="mt-3">
          {error ? <p className="mb-2 text-sm text-red-600">{error}</p> : null}
          <textarea
            className="w-full rounded-lg border border-zinc-300 p-3 text-sm leading-6 outline-none transition focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100"
            rows={3}
            value={newText}
            onChange={(e)=>setNewText(e.target.value)}
            placeholder="写下你的想法..."
          />
          <button className="mt-2 rounded-lg bg-zinc-900 px-4 py-2 text-sm text-white hover:bg-black">发表留言</button>
        </form>
      )}

      {pendingDelete ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4">
          <div className="w-full max-w-sm rounded-xl bg-white p-4 shadow-xl">
            <h3 className="text-base font-semibold text-zinc-900">确认删除留言</h3>
            <p className="mt-2 text-sm text-zinc-600">删除后不可恢复，是否继续？</p>
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                className="rounded-lg border border-zinc-300 px-3 py-1.5 text-sm text-zinc-700 hover:bg-zinc-50"
                onClick={() => setPendingDelete(null)}
              >
                取消
              </button>
              <button
                type="button"
                className="rounded-lg bg-red-600 px-3 py-1.5 text-sm text-white hover:bg-red-700"
                onClick={() => deleteComment(pendingDelete)}
              >
                确认删除
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}
