import { randomUUID } from 'crypto';
import { PutCommand, QueryCommand, GetCommand, DeleteCommand } from '@aws-sdk/lib-dynamodb';
import { db } from '@/lib/db';

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  try {
    const res = await db.send(
      new QueryCommand({
        TableName: 'transactions',
        KeyConditionExpression: 'sessionId = :sid',
        ExpressionAttributeValues: { ':sid': id },
        ScanIndexForward: true,
      })
    );

    return Response.json(res.Items ?? []);
  } catch (err: any) {
    console.error('GET transactions error:', err);
    return Response.json({ error: err.message ?? 'Lỗi server' }, { status: 500 });
  }
}

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = await req.json();

  const { from, to, amount } = body;

  if (!from || !to || !amount || amount <= 0) {
    return new Response('Dữ liệu không hợp lệ', { status: 400 });
  }

  if (from === to) {
    return new Response('Người trả và người nhận không được trùng nhau', { status: 400 });
  }

  try {
    // Check if session is still active
    const sessionRes = await db.send(
      new GetCommand({
        TableName: 'sessions',
        Key: { id },
        ProjectionExpression: '#s',
        ExpressionAttributeNames: { '#s': 'status' },
      })
    );

    if (sessionRes.Item?.status === 'ENDED') {
      return Response.json({ error: 'Phiên đã kết thúc, không thể ghi thêm' }, { status: 400 });
    }

    const tx = {
      id: randomUUID(),
      sessionId: id,
      from,
      to,
      amount,
      createdAt: new Date().toISOString(),
    };

    await db.send(
      new PutCommand({
        TableName: 'transactions',
        Item: tx,
      })
    );

    return Response.json(tx);
  } catch (err: any) {
    console.error('POST transactions error:', err);
    return Response.json({ error: err.message ?? 'Lỗi server' }, { status: 500 });
  }
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  try {
    const res = await db.send(
      new QueryCommand({
        TableName: 'transactions',
        KeyConditionExpression: 'sessionId = :sid',
        ExpressionAttributeValues: { ':sid': id },
        ScanIndexForward: false,
        Limit: 1,
      })
    );

    const latest = res.Items?.[0];

    if (!latest) {
      return Response.json({ error: 'Không có giao dịch để xoá' }, { status: 400 });
    }

    await db.send(
      new DeleteCommand({
        TableName: 'transactions',
        Key: {
          sessionId: id,
          createdAt: latest.createdAt,
        },
      })
    );

    return Response.json({ ok: true, removed: latest });
  } catch (err: any) {
    console.error('DELETE transactions error:', err);
    return Response.json({ error: err.message ?? 'Lỗi server' }, { status: 500 });
  }
}
