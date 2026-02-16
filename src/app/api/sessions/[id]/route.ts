import { GetCommand } from '@aws-sdk/lib-dynamodb';
import { db } from '@/lib/db';

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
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

    return Response.json(res.Item);
  } catch (err: any) {
    console.error('GET /api/sessions/[id] error:', err);
    return Response.json({ error: err.message ?? 'Lỗi server' }, { status: 500 });
  }
}
