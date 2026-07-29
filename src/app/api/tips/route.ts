import { NextRequest, NextResponse } from 'next/server';
import { getWeeklyTip, generateWeeklyTipImage, SECURITY_TIPS } from '@/lib/weekly-tips';
import { sendWeeklyTip } from '@/lib/weekly-tip-scheduler';

export async function GET() {
  const tip = getWeeklyTip();
  return NextResponse.json({ tip, allTips: SECURITY_TIPS });
}

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => ({}));

  if (body.action === 'generate-image') {
    const result = await generateWeeklyTipImage();
    if (!result) {
      return NextResponse.json({ error: 'Image generation failed' }, { status: 500 });
    }
    return NextResponse.json({ success: true, imagePath: result.localPath, tip: result.tip });
  }

  if (body.action === 'push-now') {
    const result = await sendWeeklyTip();
    return NextResponse.json(result);
  }

  return NextResponse.json({ error: 'Unknown action' }, { status: 400 });
}
