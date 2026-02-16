import { randomUUID } from 'crypto';
import { PutCommand, ScanCommand } from '@aws-sdk/lib-dynamodb';
import { db } from '@/lib/db';

export async function GET() {
  try {
    const res = await db.send(
      new ScanCommand({
        TableName: 'sessions',
      })
    );

    const items = (res.Items ?? []).sort((a, b) =>
      (b.createdAt as string).localeCompare(a.createdAt as string)
    );

    return Response.json(items);
  } catch (err: any) {
    console.error('GET /api/sessions error:', err);
    return Response.json({ error: err.message ?? 'Lỗi server' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as null | {
    title?: string;
    players?: string[];
  };

  const names = (body?.players ?? []).map((s) => (s ?? '').trim()).filter(Boolean);
  const unique = new Set(names.map((n) => n.toLowerCase()));

  if (names.length < 2 || unique.size !== names.length) {
    return new Response('Cần ít nhất 2 người, tên không được trùng.', { status: 400 });
  }

  const sessionId = randomUUID();

  const session = {
    id: sessionId,
    title: body?.title?.trim() || 'Phiên chơi',
    status: 'ACTIVE',
    createdAt: new Date().toISOString(),
    players: names.map((name) => ({
      id: randomUUID(),
      name,
    })),
  };

  try {
    await db.send(
      new PutCommand({
        TableName: 'sessions',
        Item: session,
      })
    );

    return Response.json({ id: sessionId });
  } catch (err: any) {
    console.error('POST /api/sessions error:', err);
    return Response.json({ error: err.message ?? 'Lỗi server' }, { status: 500 });
  }
}
