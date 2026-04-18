import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

// Получение списка задач пользователя
export async function GET(req: NextRequest) {
  const userId = req.headers.get('remote-user') || 'anonymous';
  console.log('GET /internal-api/tasks, userId:', userId);
  
  try {    const db = await getDb();
    const tasks = await db.all(
      'SELECT * FROM tasks WHERE user_id = ? ORDER BY timestamp DESC',
      [userId]
    );
    return NextResponse.json({ tasks });
  } catch (error) {
    console.error('DB Error:', error);
    return NextResponse.json({ error: 'Failed to fetch tasks' }, { status: 500 });
  }
}

// Сохранение новой задачи
export async function POST(req: NextRequest) {
  const userId = req.headers.get('remote-user') || 'anonymous';
  const { id, filename } = await req.json();
  console.log('POST /internal-api/tasks, userId:', userId, 'taskId:', id);

  if (!id) {    return NextResponse.json({ error: 'Task ID is required' }, { status: 400 });
  }

  try {
    const db = await getDb();
    await db.run(
      'INSERT INTO tasks (id, user_id, filename, timestamp, status) VALUES (?, ?, ?, ?, ?)',
      [id, userId, filename || 'Unnamed Task', Date.now(), 'pending']
    );
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('DB Error:', error);
    return NextResponse.json({ error: 'Failed to save task' }, { status: 500 });
  }
}
