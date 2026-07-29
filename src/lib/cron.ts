import cron, { ScheduledTask } from 'node-cron';
import { runCollection } from './collector';
import { getSetting } from './db';
import { sendDailyBriefingToChannels, autoGenerateBriefing } from './dingtalk-scheduler';
import { sendWeeklyTip } from './weekly-tip-scheduler';

let scheduledTask: ScheduledTask | null = null;
let dingTalkTask: ScheduledTask | null = null;
let weeklyTipTask: ScheduledTask | null = null;

export function initCron() {
  // Prevent multiple instances
  if (scheduledTask) {
    scheduledTask.stop();
  }
  if (dingTalkTask) {
    dingTalkTask.stop();
  }

  const schedule = getSetting('cron_schedule') || '0 9 * * *';
  const enabled = getSetting('collection_enabled') !== 'false';

  if (!cron.validate(schedule)) {
    console.error(`[Cron] Invalid schedule: ${schedule}`);
    return;
  }

  if (enabled) {
    scheduledTask = cron.schedule(schedule, async () => {
      console.log(`[Cron] Triggering collection at ${new Date().toISOString()}`);
      try {
        const result = await runCollection();
        console.log(`[Cron] Collection result:`, result);

        // After collection, auto-generate AI daily briefing
        console.log('[Cron] Auto-generating daily briefing...');
        const briefingResult = await autoGenerateBriefing();
        console.log('[Cron] Briefing result:', briefingResult.message);
      } catch (error) {
        console.error('[Cron] Collection error:', error);
      }
    }, {
      timezone: 'Asia/Shanghai',
    });
    console.log(`[Cron] Collection scheduled with expression: ${schedule} (Asia/Shanghai)`);
  } else {
    console.log('[Cron] Collection is disabled');
  }

  // DingTalk daily push at 09:30 - sends AI-generated briefing
  const dingTalkEnabled = getSetting('dingtalk_enabled') === 'true';
  if (dingTalkEnabled) {
    dingTalkTask = cron.schedule('30 9 * * *', async () => {
      console.log(`[Cron] Triggering briefing push at ${new Date().toISOString()}`);
      try {
        const result = await sendDailyBriefingToChannels();
        console.log(`[Cron] Briefing push result:`, result);
      } catch (error) {
        console.error('[Cron] Briefing push error:', error);
      }
    }, {
      timezone: 'Asia/Shanghai',
    });
    console.log('[Cron] Briefing push scheduled with expression: 30 9 * * * (Asia/Shanghai)');
  }

  // Weekly security tip push every Monday at 10:00
  const dingTalkEnabledForTips = getSetting('dingtalk_enabled') === 'true';
  if (dingTalkEnabledForTips) {
    weeklyTipTask = cron.schedule('0 10 * * 1', async () => {
      console.log(`[Cron] Triggering weekly tip push at ${new Date().toISOString()}`);
      try {
        const result = await sendWeeklyTip();
        console.log(`[Cron] Weekly tip push result:`, result);
      } catch (error) {
        console.error('[Cron] Weekly tip push error:', error);
      }
    }, {
      timezone: 'Asia/Shanghai',
    });
    console.log('[Cron] Weekly tip push scheduled: every Monday 10:00 (Asia/Shanghai)');
  }
}

export function restartCron() {
  initCron();
}

export function stopCron() {
  if (scheduledTask) {
    scheduledTask.stop();
    scheduledTask = null;
  }
  if (dingTalkTask) {
    dingTalkTask.stop();
    dingTalkTask = null;
  }
  if (weeklyTipTask) {
    weeklyTipTask.stop();
    weeklyTipTask = null;
  }
  console.log('[Cron] Stopped');
}
