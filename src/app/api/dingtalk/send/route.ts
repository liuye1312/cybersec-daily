import { NextResponse } from 'next/server';
import { sendDailyArticlesToDingTalk } from '@/lib/dingtalk-scheduler';

export async function POST() {
  try {
    const result = await sendDailyArticlesToDingTalk();
    return NextResponse.json(result, {
      status: result.success ? 200 : 400,
    });
  } catch (error) {
    console.error('[DingTalk API] Error:', error);
    return NextResponse.json(
      { success: false, message: error instanceof Error ? error.message : '发送失败' },
      { status: 500 }
    );
  }
}
