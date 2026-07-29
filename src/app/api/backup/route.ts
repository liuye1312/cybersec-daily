import { NextRequest, NextResponse } from 'next/server';
import path from 'path';
import fs from 'fs';

const DB_PATH = path.join(process.cwd(), 'data', 'cybersec.db');
const BACKUP_DIR = path.join(process.cwd(), 'data', 'backups');

// GET: Download database backup
export async function GET() {
  try {
    if (!fs.existsSync(DB_PATH)) {
      return NextResponse.json({ error: '数据库文件不存在' }, { status: 404 });
    }

    // Ensure backup dir exists
    if (!fs.existsSync(BACKUP_DIR)) {
      fs.mkdirSync(BACKUP_DIR, { recursive: true });
    }

    const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    const backupName = `cybersec-backup-${timestamp}.db`;
    const backupPath = path.join(BACKUP_DIR, backupName);

    // Copy db file
    fs.copyFileSync(DB_PATH, backupPath);

    // Also copy WAL and SHM files if they exist
    const walPath = DB_PATH + '-wal';
    const shmPath = DB_PATH + '-shm';
    if (fs.existsSync(walPath)) fs.copyFileSync(walPath, backupPath + '-wal');
    if (fs.existsSync(shmPath)) fs.copyFileSync(shmPath, backupPath + '-shm');

    // Clean old backups (keep last 7)
    const backups = fs.readdirSync(BACKUP_DIR)
      .filter(f => f.startsWith('cybersec-backup-') && f.endsWith('.db'))
      .sort()
      .reverse();
    if (backups.length > 7) {
      for (const old of backups.slice(7)) {
        fs.unlinkSync(path.join(BACKUP_DIR, old));
      }
    }

    // Return file as download
    const fileBuffer = fs.readFileSync(backupPath);
    return new NextResponse(fileBuffer, {
      headers: {
        'Content-Type': 'application/octet-stream',
        'Content-Disposition': `attachment; filename="${backupName}"`,
        'Content-Length': String(fileBuffer.length),
      },
    });
  } catch (error) {
    return NextResponse.json({ error: `备份失败: ${error}` }, { status: 500 });
  }
}

// POST: Restore from uploaded backup
export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('backup') as File | null;

    if (!file) {
      return NextResponse.json({ error: '未上传备份文件' }, { status: 400 });
    }

    if (!file.name.endsWith('.db')) {
      return NextResponse.json({ error: '请上传 .db 格式的备份文件' }, { status: 400 });
    }

    // Read uploaded file
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // Validate it's a SQLite database (check magic header)
    const header = buffer.slice(0, 16).toString('ascii');
    if (!header.startsWith('SQLite format 3')) {
      return NextResponse.json({ error: '无效的数据库文件' }, { status: 400 });
    }

    // Backup current db before restore
    if (fs.existsSync(DB_PATH)) {
      const preRestoreBackup = path.join(BACKUP_DIR, `pre-restore-${Date.now()}.db`);
      if (!fs.existsSync(BACKUP_DIR)) fs.mkdirSync(BACKUP_DIR, { recursive: true });
      fs.copyFileSync(DB_PATH, preRestoreBackup);
    }

    // Write new database
    fs.writeFileSync(DB_PATH, buffer);

    // Remove WAL/SHM to force fresh start
    const walPath = DB_PATH + '-wal';
    const shmPath = DB_PATH + '-shm';
    if (fs.existsSync(walPath)) fs.unlinkSync(walPath);
    if (fs.existsSync(shmPath)) fs.unlinkSync(shmPath);

    return NextResponse.json({ success: true, message: '数据库恢复成功，请刷新页面' });
  } catch (error) {
    return NextResponse.json({ error: `恢复失败: ${error}` }, { status: 500 });
  }
}
