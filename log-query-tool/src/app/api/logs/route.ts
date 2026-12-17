import { NextRequest } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import { Log, LogLevel } from '@/lib/models/Log';

const LEVEL_COLORS: Record<LogLevel, string> = {
  all: '',
  debug: '',
  info: '',
  warn: '',
  error: '',
  fatal: '',
};

function buildQuery(searchParams: URLSearchParams) {
  const query: Record<string, any> = {};

  const sessionId = searchParams.get('sessionId')?.trim();
  if (sessionId) query.sessionId = { $regex: sessionId, $options: 'i' };

  const userId = searchParams.get('userId')?.trim();
  if (userId) query.userId = { $regex: userId, $options: 'i' };

  const level = searchParams.get('level');
  // "all" 不进过滤条件
  if (level && level !== 'all') {
    query.level = level;
  }

  const keyword = searchParams.get('keyword')?.trim();
  if (keyword) {
    query.$or = [
      { logContent: { $regex: keyword, $options: 'i' } },
      { sessionId: { $regex: keyword, $options: 'i' } },
      { userId: { $regex: keyword, $options: 'i' } },
    ];
  }

  const startDate = searchParams.get('startDate');
  const endDate = searchParams.get('endDate');
  if (startDate || endDate) {
    query.logTime = {};
    if (startDate) query.logTime.$gte = new Date(startDate);
    if (endDate) {
      const d = new Date(endDate);
      d.setHours(23, 59, 59, 999);
      query.logTime.$lte = d;
    }
  }

  return query;
}

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;

  try {
    await connectToDatabase();
  } catch (err: any) {
    return Response.json(
      { isSuccess: false, message: `数据库连接失败: ${err.message}` },
      { status: 500, headers: corsHeaders() }
    );
  }

  const query = buildQuery(searchParams);
  const isExport = searchParams.get('export') === '1';
  const exportFormat = searchParams.get('format') || 'json';

  if (isExport) {
    return exportLogs(query, exportFormat);
  }

  // 分页
  const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10));
  const pageSize = Math.min(
    500,
    Math.max(1, parseInt(searchParams.get('pageSize') || '20', 10))
  );
  const sortDir = searchParams.get('sortDir') === 'asc' ? 1 : -1;
  const sortField = searchParams.get('sortField') === 'logTime' ? 'logTime' : 'logTime';

  const [list, total] = await Promise.all([
    Log.find(query)
      .sort({ [sortField]: sortDir })
      .skip((page - 1) * pageSize)
      .limit(pageSize)
      .lean(),
    Log.countDocuments(query),
  ]);

  return Response.json(
    {
      isSuccess: true,
      data: {
        list: list.map((doc: any) => ({
          _id: doc._id.toString(),
          sessionId: doc.sessionId,
          userId: doc.userId,
          level: doc.level,
          logContent: doc.logContent,
          logTime: doc.logTime,
        })),
        total,
        page,
        pageSize,
      },
    },
    { headers: corsHeaders() }
  );
}

async function exportLogs(query: Record<string, any>, format: string) {
  await connectToDatabase();
  const list = await Log.find(query).sort({ logTime: -1 }).limit(50000).lean();

  if (format === 'csv') {
    const header = ['logTime', 'level', 'sessionId', 'userId', 'logContent'];
    const rows = list.map((doc: any) =>
      [
        new Date(doc.logTime).toISOString(),
        doc.level,
        doc.sessionId || '',
        doc.userId || '',
        (doc.logContent || '').replace(/"/g, '""'),
      ]
        .map((v) => `"${v}"`)
        .join(',')
    );
    const csv = [header.join(','), ...rows].join('\n');
    return new Response('\uFEFF' + csv, {
      headers: {
        ...corsHeaders(),
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': 'attachment; filename="logs.csv"',
      },
    });
  }

  // 默认 JSON
  return Response.json(
    {
      isSuccess: true,
      data: list.map((doc: any) => ({
        _id: doc._id.toString(),
        ...doc,
        logTime: doc.logTime,
      })),
    },
    { headers: corsHeaders() }
  );
}

function corsHeaders() {
  return {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  };
}

export async function OPTIONS() {
  return new Response(null, { headers: corsHeaders() });
}
