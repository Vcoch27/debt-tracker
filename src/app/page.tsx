'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';

interface Session {
  id: string;
  title?: string;
  players: Array<{ name: string }>;
  status: 'ACTIVE' | 'ENDED';
  createdAt: string;
}

export default function LobbyPage() {
  const [sessions, setSessions] = useState<Session[]>([]);
  const [tab, setTab] = useState<'ACTIVE' | 'ENDED'>('ACTIVE');

  function loadSessions() {
    fetch('/api/sessions')
      .then((r) => (r.ok ? r.json() : []))
      .then((data) => {
        if (Array.isArray(data)) setSessions(data);
      })
      .catch(() => {});
  }

  useEffect(() => {
    loadSessions();
  }, []);

  const filtered = sessions.filter((s) => s.status === tab);

  return (
    <main className="min-h-dvh bg-neutral-950 text-neutral-50">
      <div className="mx-auto max-w-md px-4 py-6">
        <h1 className="text-2xl font-semibold">Sổ nợ Xì dách</h1>
        <p className="text-sm text-neutral-400">5 = 5k &bull; Nhập nhanh &bull; Không rối nợ</p>

        <Link
          href="/create"
          className="mt-4 block w-full rounded-xl bg-emerald-600 px-4 py-4 text-center text-base font-semibold text-black active:scale-[0.99]"
        >
          + Tạo phiên mới
        </Link>

        {/* Tabs */}
        <div className="mt-6 flex gap-2">
          <button
            className={`flex-1 rounded-xl px-4 py-2.5 text-sm font-medium transition-colors ${
              tab === 'ACTIVE'
                ? 'bg-emerald-600/20 text-emerald-400 ring-1 ring-emerald-600/40'
                : 'bg-neutral-900 text-neutral-400'
            }`}
            onClick={() => setTab('ACTIVE')}
          >
            ● Đang chơi ({sessions.filter((s) => s.status === 'ACTIVE').length})
          </button>
          <button
            className={`flex-1 rounded-xl px-4 py-2.5 text-sm font-medium transition-colors ${
              tab === 'ENDED'
                ? 'bg-neutral-700/30 text-neutral-200 ring-1 ring-neutral-600/40'
                : 'bg-neutral-900 text-neutral-400'
            }`}
            onClick={() => setTab('ENDED')}
          >
            ✓ Đã kết thúc ({sessions.filter((s) => s.status === 'ENDED').length})
          </button>
        </div>

        {/* Session list */}
        <div className="mt-4 space-y-3">
          {!filtered.length && (
            <div className="py-8 text-center text-sm text-neutral-500">
              {tab === 'ACTIVE' ? 'Chưa có phiên nào đang chơi' : 'Chưa có phiên nào kết thúc'}
            </div>
          )}

          {filtered.map((session) => (
            <Link
              key={session.id}
              href={`/session/${session.id}`}
              className="block rounded-xl bg-neutral-900 p-4 ring-1 ring-neutral-800 active:scale-[0.99] transition-transform"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="font-medium truncate">{session.title ?? 'Phiên chơi'}</div>
                  <div className="mt-1 text-xs text-neutral-400">
                    {session.players.map((p) => p.name).join(', ')}
                  </div>
                  <div className="mt-1 text-xs text-neutral-500">
                    {new Date(session.createdAt).toLocaleDateString('vi-VN', {
                      day: '2-digit',
                      month: '2-digit',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </div>
                </div>

                <div className="shrink-0 text-xs">
                  {session.status === 'ACTIVE' ? (
                    <span className="text-emerald-400">● Đang chơi</span>
                  ) : (
                    <span className="text-neutral-500">✓ Kết thúc</span>
                  )}
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </main>
  );
}
