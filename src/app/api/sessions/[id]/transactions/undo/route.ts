import { QueryCommand, DeleteCommand } from '@aws-sdk/lib-dynamodb';
import { db } from '@/lib/db';

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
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
      return Response.json({ ok: true, removed: null });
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
    console.error('POST undo error:', err);
    return Response.json({ error: err.message ?? 'Lỗi server' }, { status: 500 });
  }
}
