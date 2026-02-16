import { GetCommand, UpdateCommand } from '@aws-sdk/lib-dynamodb';
import { db } from '@/lib/db';

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  try {
    const res = await db.send(
      new GetCommand({
        TableName: 'sessions',
        Key: { id },
      })
    );

    if (!res.Item) {
      return Response.json({ error: 'Không tìm thấy phiên' }, { status: 404 });
    }

    if (res.Item.status === 'ENDED') {
      return Response.json({ error: 'Phiên đã kết thúc rồi' }, { status: 400 });
    }

    const updated = await db.send(
      new UpdateCommand({
        TableName: 'sessions',
        Key: { id },
        UpdateExpression: 'SET #s = :ended',
        ExpressionAttributeNames: { '#s': 'status' },
        ExpressionAttributeValues: { ':ended': 'ENDED' },
        ReturnValues: 'ALL_NEW',
      })
    );

    return Response.json(updated.Attributes);
  } catch (err: any) {
    console.error('POST /api/sessions/[id]/end error:', err);
    return Response.json({ error: err.message ?? 'Lỗi server' }, { status: 500 });
  }
}
