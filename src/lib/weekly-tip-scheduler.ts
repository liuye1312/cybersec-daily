/**
 * 每周安全小贴士推送调度器
 * 纯文本 markdown 推送到所有通知渠道
 */
import { getWeeklyTip } from './weekly-tips';
import { sendToAllChannels } from './notify';

export async function sendWeeklyTip(): Promise<{ success: boolean; message: string }> {
  try {
    const tip = getWeeklyTip();

    const now = new Date();
    const weekNum = Math.ceil((now.getTime() - new Date(now.getFullYear(), 0, 1).getTime()) / (7 * 24 * 60 * 60 * 1000));
    const title = `🛡️ 每周安全小贴士 · 第${weekNum}周`;

    let markdown = `# ${title}\n\n`;
    markdown += `## ${tip.icon} ${tip.title}\n\n`;
    markdown += `**分类：** ${tip.category}\n\n`;
    markdown += `${tip.content}\n\n`;
    markdown += `---\n\n`;
    markdown += `✅ **本周行动：** ${tip.action}\n\n`;
    markdown += `> 💡 安全意识，人人有责。每周一个小习惯，安全一大步。`;

    const pushResult = await sendToAllChannels(title, markdown);

    const successCount = pushResult.filter(r => r.success).length;
    const msg = `每周贴士推送完成: ${successCount}/${pushResult.length} 渠道成功`;
    console.log(`[WeeklyTip] ${msg}`);

    return { success: successCount > 0, message: msg };
  } catch (error) {
    const msg = `每周贴士推送失败: ${error}`;
    console.error(`[WeeklyTip] ${msg}`);
    return { success: false, message: msg };
  }
}
