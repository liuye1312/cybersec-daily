import cron, { ScheduledTask } from 'node-cron';
import { runCollection } from './collector';
import { getSetting } from './db';

let scheduledTask: ScheduledTask | null = null;

export function initCron() {
  // Prevent multiple instances
  if (scheduledTask) {
    scheduledTask.stop();
  }

  const schedule = getSetting('cron_schedule') || '0 9 * * *';
  const enabled = getSetting('collection_enabled') !== 'false';

  if (!enabled) {
    console.log('[Cron] Collection is disabled');
    return;
  }

  if (!cron.validate(schedule)) {
    console.error(`[Cron] Invalid schedule: ${schedule}`);
    return;
  }

  scheduledTask = cron.schedule(schedule, async () => {
    console.log(`[Cron] Triggering collection at ${new Date().toISOString()}`);
    try {
      const result = await runCollection();
      console.log(`[Cron] Collection result:`, result);
    } catch (error) {
      console.error('[Cron] Collection error:', error);
    }
  }, {
    timezone: 'Asia/Shanghai',
  });

  console.log(`[Cron] Scheduled task with expression: ${schedule} (Asia/Shanghai)`);
}

export function restartCron() {
  initCron();
}

export function stopCron() {
  if (scheduledTask) {
    scheduledTask.stop();
    scheduledTask = null;
    console.log('[Cron] Stopped');
  }
}
