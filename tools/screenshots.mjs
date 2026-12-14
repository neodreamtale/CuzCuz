/** 用本机无头 Edge 对预览页截图（桌面 + 移动），用于人工核对视觉与响应式。 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';

const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const root = resolve('.preview');
const profile = resolve('.preview/.edge-profile');
mkdirSync(profile, { recursive: true });

const shots = [
  { name: 'debate-ai-desktop.png', page: 'debate-ai.html', w: 1440, h: 2400 },
  { name: 'debate-ai-mobile.png', page: 'debate-ai.html', w: 390, h: 1400 },
  { name: 'home-mobile.png', page: 'home.html', w: 390, h: 1500 },
  { name: 'library.png', page: 'library.html', w: 1440, h: 1500 },
  { name: 'fallacy.png', page: 'fallacy-slippery.html', w: 1440, h: 1400 },
  { name: 'guide.png', page: 'guide.html', w: 1440, h: 1600 },
];

for (const s of shots) {
  const pagePath = resolve(root, s.page);
  if (!existsSync(pagePath)) {
    console.log(`skip ${s.page} (missing)`);
    continue;
  }
  const uri = `file:///${pagePath.replace(/\\/g, '/')}`;
  const out = resolve(root, s.name);
  const args = [
    '--headless=new',
    '--disable-gpu',
    '--disable-crash-reporter',
    '--no-first-run',
    '--no-default-browser-check',
    '--hide-scrollbars',
    `--user-data-dir=${profile}`,
    `--window-size=${s.w},${s.h}`,
    `--screenshot=${out}`,
    uri,
  ];
  try {
    execFileSync(EDGE, args, { stdio: 'ignore', timeout: 60_000 });
    console.log(`✓ ${s.name} (${s.w}×${s.h})`);
  } catch (error) {
    console.log(`✗ ${s.name}: ${error.message}`);
  }
}
