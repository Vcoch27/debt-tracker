'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

type PlayerDraft = { name: string };

export default function CreateSessionPage() {
  const router = useRouter();
  const [title, setTitle] = useState<string>('');
  const [players, setPlayers] = useState<PlayerDraft[]>([{ name: '' }, { name: '' }]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string>('');

  const canSubmit = useMemo(() => {
    const names = players.map((p) => p.name.trim()).filter(Boolean);
    const unique = new Set(names.map((n) => n.toLowerCase()));
    return names.length >= 2 && unique.size === names.length;
  }, [players]);

  function updatePlayerName(idx: number, name: string) {
    setPlayers((prev) => prev.map((p, i) => (i === idx ? { ...p, name } : p)));
  }

  function addPlayer() {
    setPlayers((prev) => [...prev, { name: '' }]);
  }

  function removePlayer(idx: number) {
    setPlayers((prev) => prev.filter((_, i) => i !== idx));
  }

  async function createSession() {
    setError('');
    if (!canSubmit) {
      setError('Cần ít nhất 2 người chơi, tên không được trùng.');
      return;
    }
    setIsSubmitting(true);
    try {
      const res = await fetch('/api/sessions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: title.trim() || undefined,
          players: players.map((p) => p.name.trim()).filter(Boolean),
        }),
      });

      if (!res.ok) {
        const msg = await res.text();
        throw new Error(msg || 'Tạo phiên thất bại');
      }

      const data = (await res.json()) as { id: string };
      router.push(`/session/${data.id}`);
    } catch (e: any) {
      setError(e?.message ?? 'Có lỗi xảy ra');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="min-h-dvh bg-neutral-950 text-neutral-50">
      <div className="mx-auto max-w-md px-4 py-6">
        <Link
          href="/"
          className="text-sm text-neutral-400 hover:text-neutral-200 transition-colors"
        >
          ← Về trang chủ
        </Link>
        <h1 className="mt-3 text-2xl font-semibold">Tạo phiên chơi</h1>
        <p className="mt-1 text-sm text-neutral-300">
          Nhập tên người chơi. (Ít nhất 2 người, không trùng tên)
        </p>

        <div className="mt-4">
          <label className="text-sm text-neutral-300">Tên phiên (tuỳ chọn)</label>
          <input
            className="mt-1 w-full rounded-xl bg-neutral-900 px-4 py-3 text-base outline-none ring-1 ring-neutral-800 focus:ring-neutral-600"
            placeholder="Ví dụ: Xì dách tối T7"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </div>

        <div className="mt-5 space-y-3">
          {players.map((p, idx) => (
            <div key={idx} className="flex gap-2">
              <input
                className="flex-1 rounded-xl bg-neutral-900 px-4 py-3 text-base outline-none ring-1 ring-neutral-800 focus:ring-neutral-600"
                placeholder={`Người chơi ${idx + 1}`}
                value={p.name}
                onChange={(e) => updatePlayerName(idx, e.target.value)}
              />
              {players.length > 2 && (
                <button
                  className="rounded-xl bg-neutral-800 px-3 py-3 text-sm active:scale-[0.99]"
                  onClick={() => removePlayer(idx)}
                  aria-label="Xoá người chơi"
                  type="button"
                >
                  Xoá
                </button>
              )}
            </div>
          ))}
        </div>

        <button
          className="mt-4 w-full rounded-xl bg-neutral-800 px-4 py-3 text-base font-medium active:scale-[0.99]"
          onClick={addPlayer}
          type="button"
        >
          + Thêm người
        </button>

        {error && (
          <div className="mt-4 rounded-xl bg-red-950/40 px-4 py-3 text-sm text-red-200 ring-1 ring-red-900">
            {error}
          </div>
        )}

        <button
          className="mt-4 w-full rounded-xl bg-emerald-600 px-4 py-4 text-base font-semibold text-neutral-950 disabled:opacity-40 active:scale-[0.99]"
          onClick={createSession}
          disabled={!canSubmit || isSubmitting}
          type="button"
        >
          {isSubmitting ? 'Đang tạo...' : 'Tạo phiên'}
        </button>

        <div className="mt-6 text-xs text-neutral-400">
          Tip: tên nên ngắn để thao tác nhanh trên điện thoại.
        </div>
      </div>
    </main>
  );
}
