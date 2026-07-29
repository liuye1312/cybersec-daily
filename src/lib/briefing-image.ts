import sharp from 'sharp';
import path from 'path';
import fs from 'fs';

interface BriefingData {
  date: string;
  articleCount: number;
  executiveSummary: string;
  topThreats: { title: string; level: string; summary: string }[];
  threatLandscape: string;
  actionItems: string[];
  trends: string[];
}

// Escape XML special characters
function esc(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// Simple text wrapping for SVG (CJK chars = 1em, ASCII = 0.5em)
function wrapText(text: string, maxWidth: number, fontSize: number): string[] {
  const lines: string[] = [];
  let remaining = text;
  while (remaining.length > 0) {
    // Calculate how many characters fit
    let widthUsed = 0;
    let charCount = 0;
    for (let i = 0; i < remaining.length; i++) {
      const code = remaining.charCodeAt(i);
      // CJK characters are full-width
      const charW = (code > 0x2E80) ? fontSize : fontSize * 0.55;
      if (widthUsed + charW > maxWidth) break;
      widthUsed += charW;
      charCount++;
    }
    if (charCount >= remaining.length) {
      lines.push(remaining);
      break;
    }
    // Try to break at punctuation or space
    let breakAt = charCount;
    for (let i = charCount - 1; i >= Math.floor(charCount * 0.5); i--) {
      const c = remaining[i];
      if (' ，。；、！？,;.!?)）】》"\''.includes(c)) {
        breakAt = i + 1;
        break;
      }
    }
    lines.push(remaining.slice(0, breakAt));
    remaining = remaining.slice(breakAt);
  }
  return lines;
}

function getThreatColor(level: string): string {
  switch (level) {
    case 'high': return '#EF4444';
    case 'medium': return '#F59E0B';
    default: return '#22C55E';
  }
}

function getThreatBg(level: string): string {
  switch (level) {
    case 'high': return '#FEF2F2';
    case 'medium': return '#FFFBEB';
    default: return '#F0FDF4';
  }
}

function getThreatLabel(level: string): string {
  switch (level) {
    case 'high': return '高危';
    case 'medium': return '中危';
    default: return '低危';
  }
}

export function generateBriefingSVG(data: BriefingData): string {
  const W = 800;
  const PADDING = 40;
  const CONTENT_W = W - PADDING * 2;
  const FONT = "'Microsoft YaHei', 'PingFang SC', 'Noto Sans CJK SC', 'Helvetica Neue', sans-serif";

  // Calculate height dynamically
  let y = 0;
  const HEADER_H = 120;
  y += HEADER_H;

  // Executive Summary section
  y += 30; // section top margin
  const summaryLines = wrapText(data.executiveSummary || '暂无摘要', CONTENT_W - 20, 14);
  const summaryH = summaryLines.length * 22 + 40;
  y += summaryH;

  // Top Threats section
  y += 25;
  const threats = data.topThreats || [];
  let threatsH = 35; // title
  for (const t of threats) {
    const sLines = wrapText(t.summary || '', CONTENT_W - 80, 13);
    threatsH += 50 + sLines.length * 20;
  }
  if (threats.length === 0) threatsH += 30;
  y += threatsH;

  // Threat Landscape
  y += 25;
  const landscapeLines = wrapText(data.threatLandscape || '', CONTENT_W - 20, 14);
  const landscapeH = landscapeLines.length * 22 + 35;
  y += landscapeH;

  // Action Items
  y += 25;
  const actions = data.actionItems || [];
  let actionsH = 35;
  for (const a of actions) {
    const aLines = wrapText(a, CONTENT_W - 50, 14);
    actionsH += aLines.length * 22 + 8;
  }
  if (actions.length === 0) actionsH += 30;
  y += actionsH;

  // Trends
  y += 25;
  const trends = data.trends || [];
  let trendsH = 35;
  for (const t of trends) {
    const tLines = wrapText(t, CONTENT_W - 50, 14);
    trendsH += tLines.length * 22 + 8;
  }
  if (trends.length === 0) trendsH += 30;
  y += trendsH;

  // Footer
  y += 50;
  const H = y;

  // Build SVG
  let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">`;

  // Background
  svg += `<rect width="${W}" height="${H}" fill="#FFFFFF" rx="12"/>`;

  // Header gradient
  svg += `<defs>
    <linearGradient id="hg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:#1E3A5F"/>
      <stop offset="50%" style="stop-color:#2563EB"/>
      <stop offset="100%" style="stop-color:#7C3AED"/>
    </linearGradient>
    <linearGradient id="hg2" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" style="stop-color:rgba(255,255,255,0.1)"/>
      <stop offset="100%" style="stop-color:rgba(255,255,255,0)"/>
    </linearGradient>
  </defs>`;
  svg += `<rect width="${W}" height="${HEADER_H}" fill="url(#hg)" rx="12"/>`;
  svg += `<rect y="${HEADER_H - 12}" width="${W}" height="12" fill="url(#hg)"/>`;

  // Header decorative circles
  svg += `<circle cx="${W - 80}" cy="30" r="60" fill="rgba(255,255,255,0.05)"/>`;
  svg += `<circle cx="${W - 40}" cy="80" r="40" fill="rgba(255,255,255,0.03)"/>`;

  // Header text
  svg += `<text x="${PADDING}" y="50" font-family="${FONT}" font-size="26" font-weight="bold" fill="#FFFFFF">🛡️ 网络安全每日简报</text>`;
  svg += `<text x="${PADDING}" y="80" font-family="${FONT}" font-size="14" fill="rgba(255,255,255,0.85)">${esc(data.date)} · 共 ${data.articleCount} 篇资讯</text>`;
  svg += `<text x="${PADDING}" y="105" font-family="${FONT}" font-size="12" fill="rgba(255,255,255,0.6)">CyberSec Daily · AI 智能分析</text>`;

  let curY = HEADER_H + 30;

  // === Executive Summary ===
  svg += `<rect x="${PADDING}" y="${curY}" width="${CONTENT_W}" height="${summaryH}" fill="#F0F7FF" rx="8"/>`;
  svg += `<rect x="${PADDING}" y="${curY}" width="4" height="${summaryH}" fill="#2563EB" rx="2"/>`;
  svg += `<text x="${PADDING + 16}" y="${curY + 24}" font-family="${FONT}" font-size="15" font-weight="bold" fill="#1E40AF">📌 执行摘要</text>`;
  let textY = curY + 46;
  for (const line of summaryLines) {
    svg += `<text x="${PADDING + 16}" y="${textY}" font-family="${FONT}" font-size="14" fill="#374151">${esc(line)}</text>`;
    textY += 22;
  }
  curY += summaryH + 25;

  // === Top Threats ===
  svg += `<text x="${PADDING}" y="${curY + 20}" font-family="${FONT}" font-size="16" font-weight="bold" fill="#1F2937">🚨 重点威胁</text>`;
  curY += 35;

  if (threats.length > 0) {
    for (const t of threats) {
      const color = getThreatColor(t.level);
      const bg = getThreatBg(t.level);
      const label = getThreatLabel(t.level);
      const sLines = wrapText(t.summary || '', CONTENT_W - 80, 13);
      const cardH = 44 + sLines.length * 20;

      svg += `<rect x="${PADDING}" y="${curY}" width="${CONTENT_W}" height="${cardH}" fill="${bg}" rx="6" stroke="${color}" stroke-width="1" stroke-opacity="0.3"/>`;
      // Threat level badge
      svg += `<rect x="${PADDING + 12}" y="${curY + 10}" width="36" height="20" fill="${color}" rx="4"/>`;
      svg += `<text x="${PADDING + 30}" y="${curY + 24}" font-family="${FONT}" font-size="11" fill="#FFFFFF" text-anchor="middle">${label}</text>`;
      // Title
      svg += `<text x="${PADDING + 56}" y="${curY + 25}" font-family="${FONT}" font-size="14" font-weight="bold" fill="#1F2937">${esc(t.title)}</text>`;
      // Summary
      let sy = curY + 42;
      for (const sl of sLines) {
        svg += `<text x="${PADDING + 16}" y="${sy}" font-family="${FONT}" font-size="13" fill="#6B7280">${esc(sl)}</text>`;
        sy += 20;
      }
      curY += cardH + 8;
    }
  } else {
    svg += `<text x="${PADDING + 10}" y="${curY + 20}" font-family="${FONT}" font-size="13" fill="#9CA3AF">暂无高危威胁</text>`;
    curY += 30;
  }
  curY += 15;

  // === Threat Landscape ===
  svg += `<text x="${PADDING}" y="${curY + 20}" font-family="${FONT}" font-size="16" font-weight="bold" fill="#1F2937">🌐 威胁态势</text>`;
  curY += 35;
  for (const line of landscapeLines) {
    svg += `<text x="${PADDING + 10}" y="${curY}" font-family="${FONT}" font-size="14" fill="#4B5563">${esc(line)}</text>`;
    curY += 22;
  }
  curY += 15;

  // === Action Items ===
  svg += `<text x="${PADDING}" y="${curY + 20}" font-family="${FONT}" font-size="16" font-weight="bold" fill="#1F2937">✅ 行动建议</text>`;
  curY += 35;
  if (actions.length > 0) {
    for (let i = 0; i < actions.length; i++) {
      const aLines = wrapText(actions[i], CONTENT_W - 50, 14);
      // Number circle
      svg += `<circle cx="${PADDING + 18}" cy="${curY - 4}" r="10" fill="#DBEAFE"/>`;
      svg += `<text x="${PADDING + 18}" y="${curY}" font-family="${FONT}" font-size="11" fill="#2563EB" text-anchor="middle" font-weight="bold">${i + 1}</text>`;
      for (let j = 0; j < aLines.length; j++) {
        svg += `<text x="${PADDING + 36}" y="${curY + j * 22}" font-family="${FONT}" font-size="14" fill="#374151">${esc(aLines[j])}</text>`;
      }
      curY += aLines.length * 22 + 8;
    }
  } else {
    svg += `<text x="${PADDING + 10}" y="${curY}" font-family="${FONT}" font-size="13" fill="#9CA3AF">暂无行动建议</text>`;
    curY += 30;
  }
  curY += 10;

  // === Trends ===
  svg += `<text x="${PADDING}" y="${curY + 20}" font-family="${FONT}" font-size="16" font-weight="bold" fill="#1F2937">📈 行业趋势</text>`;
  curY += 35;
  if (trends.length > 0) {
    for (const t of trends) {
      const tLines = wrapText(t, CONTENT_W - 50, 14);
      svg += `<rect x="${PADDING + 10}" y="${curY - 10}" width="6" height="6" fill="#7C3AED" rx="3"/>`;
      for (let j = 0; j < tLines.length; j++) {
        svg += `<text x="${PADDING + 24}" y="${curY + j * 22}" font-family="${FONT}" font-size="14" fill="#374151">${esc(tLines[j])}</text>`;
      }
      curY += tLines.length * 22 + 8;
    }
  } else {
    svg += `<text x="${PADDING + 10}" y="${curY}" font-family="${FONT}" font-size="13" fill="#9CA3AF">暂无趋势数据</text>`;
    curY += 30;
  }

  // Footer
  curY += 15;
  svg += `<line x1="${PADDING}" y1="${curY}" x2="${W - PADDING}" y2="${curY}" stroke="#E5E7EB" stroke-width="1"/>`;
  curY += 25;
  svg += `<text x="${W / 2}" y="${curY}" font-family="${FONT}" font-size="12" fill="#9CA3AF" text-anchor="middle">CyberSec Daily · AI 驱动的网络安全情报平台 · 自动生成</text>`;

  svg += `</svg>`;
  return svg;
}

/**
 * Upload image buffer to sm.ms public image hosting
 */
async function uploadToSmMs(pngBuffer: Buffer): Promise<string | null> {
  try {
    const FormData = (await import('node:buffer')).Blob ? null : null;
    // Use native fetch with FormData
    const boundary = '----FormBoundary' + Math.random().toString(36).slice(2);
    const body = Buffer.concat([
      Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="smfile"; filename="briefing.png"\r\nContent-Type: image/png\r\n\r\n`),
      pngBuffer,
      Buffer.from(`\r\n--${boundary}--\r\n`),
    ]);

    const res = await fetch('https://sm.ms/api/v2/upload', {
      method: 'POST',
      headers: {
        'Content-Type': `multipart/form-data; boundary=${boundary}`,
        'User-Agent': 'CyberSecDaily/1.0',
      },
      body,
    });

    const data = await res.json() as any;
    if (data.success && data.data?.url) {
      console.log(`[BriefingImage] Uploaded to sm.ms: ${data.data.url}`);
      return data.data.url;
    }
    // If image already exists, sm.ms returns it in images field
    if (data.code === 'image_repeated' && data.images) {
      console.log(`[BriefingImage] Image already exists: ${data.images}`);
      return data.images;
    }
    console.warn('[BriefingImage] sm.ms upload failed:', data.message || data);
    return null;
  } catch (error) {
    console.error('[BriefingImage] sm.ms upload error:', error);
    return null;
  }
}

/**
 * Upload image to imgbb (free, no registration needed for anonymous uploads)
 */
async function uploadToImgbb(pngBuffer: Buffer): Promise<string | null> {
  try {
    const base64 = pngBuffer.toString('base64');
    const params = new URLSearchParams({
      key: '6d207e02198a847aa98d0a2a901485a5', // free anonymous API key
      image: base64,
    });

    const res = await fetch('https://api.imgbb.com/1/upload', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: params.toString(),
    });

    const data = await res.json() as any;
    if (data.success && data.data?.url) {
      console.log(`[BriefingImage] Uploaded to imgbb: ${data.data.url}`);
      return data.data.url;
    }
    console.warn('[BriefingImage] imgbb upload failed:', data);
    return null;
  } catch (error) {
    console.error('[BriefingImage] imgbb upload error:', error);
    return null;
  }
}

export async function generateBriefingImage(data: BriefingData): Promise<{ localPath: string; publicUrl: string | null } | null> {
  try {
    const svg = generateBriefingSVG(data);
    const svgBuffer = Buffer.from(svg);

    // Convert SVG to PNG using sharp
    const pngBuffer = await sharp(svgBuffer, { density: 150 })
      .png({ quality: 90, compressionLevel: 6 })
      .toBuffer();

    // Save locally
    const filename = `briefing-${data.date.replace(/[\s\/]/g, '-')}.png`;
    const publicDir = path.join(process.cwd(), 'public', 'briefings');
    if (!fs.existsSync(publicDir)) {
      fs.mkdirSync(publicDir, { recursive: true });
    }
    const filepath = path.join(publicDir, filename);
    fs.writeFileSync(filepath, pngBuffer);
    const localPath = `/briefings/${filename}`;

    console.log(`[BriefingImage] Generated locally: ${filepath} (${Math.round(pngBuffer.length / 1024)}KB)`);

    // Upload to public image hosting (try sm.ms first, then imgbb)
    let publicUrl = await uploadToSmMs(pngBuffer);
    if (!publicUrl) {
      publicUrl = await uploadToImgbb(pngBuffer);
    }

    return { localPath, publicUrl };
  } catch (error) {
    console.error('[BriefingImage] Generation failed:', error);
    return null;
  }
}
