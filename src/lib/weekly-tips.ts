/**
 * 每周安全小贴士数据 + 图片生成
 * 复用 SVG + sharp 方案生成精美贴士卡片
 */
import sharp from 'sharp';
import path from 'path';
import fs from 'fs';

export interface SecurityTip {
  id: number;
  category: string;
  icon: string;
  title: string;
  content: string;
  action: string;
}

// 预置安全小贴士库（每周轮换）
export const SECURITY_TIPS: SecurityTip[] = [
  {
    id: 1,
    category: '密码安全',
    icon: '🔑',
    title: '你的密码够强吗？',
    content: '使用12位以上、含大小写+数字+符号的密码。不同网站用不同密码，推荐使用密码管理器（如 Bitwarden、1Password）。',
    action: '今天就去 https://haveibeenpwned.com 检查你的邮箱是否泄露过',
  },
  {
    id: 2,
    category: '钓鱼防范',
    icon: '🎣',
    title: '识别钓鱼邮件三要素',
    content: '① 发件人地址是否伪装（如 it-support@company.com vs it-support@cornpany.com）\n② 是否制造紧迫感（"立即处理否则封号"）\n③ 链接悬停后域名是否可疑',
    action: '收到可疑邮件？截图发给 IT 部门，不要点击任何链接',
  },
  {
    id: 3,
    category: '软件更新',
    icon: '🔄',
    title: '更新不是可选的',
    content: '80% 的攻击利用的是已知漏洞。系统和软件更新往往包含关键安全补丁，延迟更新 = 给黑客留门。',
    action: '检查你的电脑：系统更新是否已开启自动更新？浏览器是否最新版？',
  },
  {
    id: 4,
    category: '双因素认证',
    icon: '🛡️',
    title: '开启 2FA，多一层保护',
    content: '即使密码泄露，没有第二因素（手机验证码/硬件密钥），黑客也无法登录你的账户。优先使用 Authenticator App 而非短信。',
    action: '为你的邮箱、公司系统、银行 App 开启双因素认证',
  },
  {
    id: 5,
    category: '公共WiFi',
    icon: '📶',
    title: '公共 WiFi 不安全',
    content: '咖啡厅、机场的免费 WiFi 可能被中间人攻击。避免在公共网络登录银行、邮箱等敏感账户。如必须使用，请开 VPN。',
    action: '手机关闭"自动连接已知网络"，避免连上伪造热点',
  },
  {
    id: 6,
    category: '数据备份',
    icon: '💾',
    title: '3-2-1 备份法则',
    content: '3 份数据副本、2 种不同介质、1 份离线/异地存储。勒索软件加密你的文件时，备份是唯一的救命稻草。',
    action: '确认你的重要文件是否有云端备份？上次恢复测试是什么时候？',
  },
  {
    id: 7,
    category: '社交工程',
    icon: '🎭',
    title: '电话里的"IT部门"可能是骗子',
    content: '黑客会冒充 IT 支持打电话要你提供密码或远程协助。真正的 IT 部门永远不会电话索要密码。',
    action: '接到自称 IT 的电话？挂断后通过内部通讯录回拨确认',
  },
  {
    id: 8,
    category: '隐私保护',
    icon: '👁️',
    title: '你的社交媒体暴露了多少？',
    content: '生日、宠物名、母校——这些常被用作密码提示问题。社交媒体上分享的信息可能帮助黑客猜出你的密码或进行定向钓鱼。',
    action: '检查你的社交媒体隐私设置，限制陌生人可见内容',
  },
  {
    id: 9,
    category: 'USB安全',
    icon: '🔌',
    title: '别捡地上的 U 盘',
    content: '攻击者会在停车场丢弃带恶意程序的 U 盘。插入电脑后自动运行，植入后门。来历不明的 USB 设备一律不要插。',
    action: '看到公司地上有 U 盘？交给 IT 部门处理，不要好奇插入',
  },
  {
    id: 10,
    category: '屏幕安全',
    icon: '🖥️',
    title: '离开座位请锁屏',
    content: 'Win+L（Windows）或 Ctrl+Cmd+Q（Mac）一键锁屏。未锁屏的电脑 = 任何人都能访问你的邮件、文件和系统。',
    action: '养成肌肉记忆：站起来 = 锁屏。设置 5 分钟自动锁屏',
  },
  {
    id: 11,
    category: '邮件附件',
    icon: '📎',
    title: '不认识的附件不要开',
    content: '.exe、.scr、.vbs、.js 等可执行附件最常见于恶意邮件。即使是 .docx/.xlsx 也可能含宏病毒。不确定？先问发件人。',
    action: '在邮件客户端设置中禁用自动下载附件',
  },
  {
    id: 12,
    category: '权限管理',
    icon: '🔐',
    title: '最小权限原则',
    content: '日常使用普通用户账户，不要一直用管理员权限。需要安装软件时再提权。这能阻止大部分恶意软件自动安装。',
    action: '检查你的电脑是否日常使用管理员账户？如是，创建普通账户切换',
  },
];

/**
 * 根据周数获取本周贴士
 */
export function getWeeklyTip(): SecurityTip {
  const now = new Date();
  const startOfYear = new Date(now.getFullYear(), 0, 1);
  const weekNumber = Math.floor((now.getTime() - startOfYear.getTime()) / (7 * 24 * 60 * 60 * 1000));
  return SECURITY_TIPS[weekNumber % SECURITY_TIPS.length];
}

/**
 * 生成安全小贴士 SVG 图片
 */
function generateTipSVG(tip: SecurityTip, weekLabel: string): string {
  const W = 800;
  const H = 480;
  const FONT = 'system-ui, -apple-system, sans-serif';

  // Word wrap helper for CJK
  function wrapText(text: string, maxWidth: number, fontSize: number): string[] {
    const lines: string[] = [];
    const paragraphs = text.split('\n');
    for (const para of paragraphs) {
      let line = '';
      let lineWidth = 0;
      for (const char of para) {
        const charWidth = char.charCodeAt(0) > 127 ? fontSize : fontSize * 0.55;
        if (lineWidth + charWidth > maxWidth && line) {
          lines.push(line);
          line = char;
          lineWidth = charWidth;
        } else {
          line += char;
          lineWidth += charWidth;
        }
      }
      if (line) lines.push(line);
    }
    return lines;
  }

  function escapeXml(s: string): string {
    return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">`;

  // Background gradient
  svg += `<defs>
    <linearGradient id="bgGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:#667eea"/>
      <stop offset="100%" style="stop-color:#764ba2"/>
    </linearGradient>
    <linearGradient id="cardGrad" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" style="stop-color:#ffffff"/>
      <stop offset="100%" style="stop-color:#f8fafc"/>
    </linearGradient>
  </defs>`;

  // Full background
  svg += `<rect width="${W}" height="${H}" fill="url(#bgGrad)"/>`;

  // Decorative circles
  svg += `<circle cx="680" cy="80" r="120" fill="rgba(255,255,255,0.05)"/>`;
  svg += `<circle cx="100" cy="400" r="80" fill="rgba(255,255,255,0.03)"/>`;

  // Header area
  svg += `<text x="40" y="50" font-family="${FONT}" font-size="14" fill="rgba(255,255,255,0.8)">🛡️ CyberSec Daily · 每周安全小贴士</text>`;
  svg += `<text x="${W - 40}" y="50" font-family="${FONT}" font-size="13" fill="rgba(255,255,255,0.6)" text-anchor="end">${escapeXml(weekLabel)}</text>`;

  // Main card
  const cardX = 40, cardY = 70, cardW = W - 80, cardH = H - 110;
  svg += `<rect x="${cardX}" y="${cardY}" width="${cardW}" height="${cardH}" rx="16" fill="url(#cardGrad)" filter="drop-shadow(0 4px 12px rgba(0,0,0,0.15))"/>`;

  // Icon + Category
  svg += `<text x="${cardX + 30}" y="${cardY + 50}" font-size="36">${tip.icon}</text>`;
  svg += `<text x="${cardX + 80}" y="${cardY + 42}" font-family="${FONT}" font-size="13" fill="#6366f1" font-weight="600">${escapeXml(tip.category)}</text>`;
  svg += `<text x="${cardX + 80}" y="${cardY + 65}" font-family="${FONT}" font-size="22" fill="#1e293b" font-weight="700">${escapeXml(tip.title)}</text>`;

  // Divider
  svg += `<line x1="${cardX + 30}" y1="${cardY + 85}" x2="${cardX + cardW - 30}" y2="${cardY + 85}" stroke="#e2e8f0" stroke-width="1"/>`;

  // Content
  const contentLines = wrapText(tip.content, cardW - 80, 15);
  let curY = cardY + 115;
  for (const line of contentLines) {
    svg += `<text x="${cardX + 40}" y="${curY}" font-family="${FONT}" font-size="15" fill="#475569">${escapeXml(line)}</text>`;
    curY += 26;
  }

  // Action box
  const actionY = cardY + cardH - 90;
  svg += `<rect x="${cardX + 30}" y="${actionY}" width="${cardW - 60}" height="65" rx="10" fill="#f0fdf4" stroke="#86efac" stroke-width="1"/>`;
  svg += `<text x="${cardX + 50}" y="${actionY + 25}" font-family="${FONT}" font-size="13" fill="#16a34a" font-weight="600">✅ 本周行动</text>`;

  const actionLines = wrapText(tip.action, cardW - 120, 13);
  let actionTextY = actionY + 47;
  for (const line of actionLines.slice(0, 2)) {
    svg += `<text x="${cardX + 50}" y="${actionTextY}" font-family="${FONT}" font-size="13" fill="#15803d">${escapeXml(line)}</text>`;
    actionTextY += 20;
  }

  // Footer
  svg += `<text x="${W / 2}" y="${H - 15}" font-family="${FONT}" font-size="11" fill="rgba(255,255,255,0.5)" text-anchor="middle">安全意识，人人有责 · 每周一个小习惯，安全一大步</text>`;

  svg += `</svg>`;
  return svg;
}

/**
 * 生成本周安全小贴士图片并保存
 */
export async function generateWeeklyTipImage(): Promise<{ localPath: string; tip: SecurityTip } | null> {
  try {
    const tip = getWeeklyTip();
    const now = new Date();
    const weekLabel = `${now.getFullYear()}年 第${Math.ceil((now.getTime() - new Date(now.getFullYear(), 0, 1).getTime()) / (7 * 24 * 60 * 60 * 1000))}周`;

    const svg = generateTipSVG(tip, weekLabel);
    const svgBuffer = Buffer.from(svg);

    const pngBuffer = await sharp(svgBuffer, { density: 150 })
      .png({ quality: 90, compressionLevel: 6 })
      .toBuffer();

    const filename = `tip-week-${Math.ceil((now.getTime() - new Date(now.getFullYear(), 0, 1).getTime()) / (7 * 24 * 60 * 60 * 1000))}.png`;
    const publicDir = path.join(process.cwd(), 'public', 'briefings');
    if (!fs.existsSync(publicDir)) {
      fs.mkdirSync(publicDir, { recursive: true });
    }
    fs.writeFileSync(path.join(publicDir, filename), pngBuffer);

    console.log(`[WeeklyTip] Generated: ${filename} (${Math.round(pngBuffer.length / 1024)}KB)`);
    return { localPath: `/briefings/${filename}`, tip };
  } catch (error) {
    console.error('[WeeklyTip] Generation failed:', error);
    return null;
  }
}
