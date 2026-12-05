#!/usr/bin/env node
// Builds source.json (AltStore format) for the one app published through this repo's Releases.
// The IPAs arrive from the app repo's build workflow (or by hand with `gh release create`).
//   GH_TOKEN            token used by `gh`
//   GITHUB_REPOSITORY   owner/name of this repo
//   DRY_RUN=1           print what would be written, write nothing
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dryRun = process.env.DRY_RUN === '1';
const config = JSON.parse(fs.readFileSync(path.join(root, 'app.json'), 'utf8'));
const slug = process.env.GITHUB_REPOSITORY || 'Somno-25/eroast-source';
const base = `https://raw.githubusercontent.com/${slug}/main/`;
const esc = (text) => String(text ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function gh(args) {
  return execFileSync('gh', args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe'] });
}
function parseVersion(release) {
  const match = (release.tag_name || '').match(/(\d+)\.(\d+)\.(\d+)(?:\.(\d+))?$/);
  if (!match) return { version: release.tag_name || release.name || '0.0.0', build: '0' };
  return { version: `${match[1]}.${match[2]}.${match[3]}`, build: match[4] || '0' };
}

const releases = JSON.parse(gh(['api', `repos/${slug}/releases?per_page=30`]))
  .filter((release) => !release.draft && (release.assets || []).some((a) => a.name.toLowerCase().endsWith('.ipa')));

const versions = releases.slice(0, config.keep).map((release) => {
  const asset = release.assets.find((a) => a.name.toLowerCase().endsWith('.ipa'));
  const parsed = parseVersion(release);
  return {
    version: parsed.version,
    buildVersion: parsed.build,
    date: release.published_at,
    localizedDescription: (release.body || '').split('\n').map((l) => l.trim()).find(Boolean) || release.name,
    downloadURL: asset.browser_download_url,
    size: asset.size,
  };
});

const app = config.app;
const source = {
  name: config.name,
  identifier: config.identifier,
  sourceURL: `${base}source.json`,
  iconURL: `${base}icon.png`,
  apps: versions.length === 0 ? [] : [{
    name: app.name,
    bundleIdentifier: app.bundleIdentifier,
    developerName: app.developerName,
    subtitle: app.subtitle,
    localizedDescription: app.localizedDescription,
    iconURL: `${base}icon.png`,
    tintColor: app.tintColor,
    version: versions[0].version,
    versionDate: versions[0].date,
    versionDescription: versions[0].localizedDescription,
    downloadURL: versions[0].downloadURL,
    size: versions[0].size,
    versions,
  }],
  news: [],
};

const list = versions.map((v) => `      <li><a href="${esc(v.downloadURL)}">v${esc(v.version)}（build ${esc(v.buildVersion)}）· ${(v.size / 1024).toFixed(0)} KB</a></li>`).join('\n');
const html = `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(config.name)}</title>
<style>
  body { margin: 0; padding: 32px 20px 48px; background: #fafafa; color: #171717; font: 15px/1.6 -apple-system, "PingFang SC", sans-serif; }
  main { max-width: 560px; margin: 0 auto; }
  h1 { font-size: 26px; margin: 0 0 6px; }
  p.note { color: #8f8f8f; font-size: 13px; }
  code { display: block; margin: 12px 0 24px; padding: 12px 14px; background: #f2f2f2; border-radius: 8px; font-size: 13px; word-break: break-all; }
  ul { margin: 0; padding-left: 20px; font-size: 14px; }
  li { margin: 6px 0; }
</style>
</head>
<body>
<main>
  <h1>${esc(app.name)}</h1>
  <p class="note">${esc(app.subtitle)}。在签名 app 里「添加软件源」，粘贴下面的地址。</p>
  <code id="source-url">${esc(source.sourceURL)}</code>
  ${versions.length === 0 ? '  <p class="note">还没有可下载的版本。</p>' : `  <ul>\n${list}\n  </ul>`}
</main>
</body>
</html>
`;

if (!dryRun) {
  fs.writeFileSync(path.join(root, 'source.json'), JSON.stringify(source, null, 2) + '\n');
  fs.writeFileSync(path.join(root, 'index.html'), html);
}
console.log(dryRun ? '（试运行，没有写入文件）' : '已写入 source.json、index.html');
for (const v of versions) console.log(`  v${v.version}（build ${v.buildVersion}）· ${v.downloadURL.split('/').pop()}`);
if (versions.length === 0) console.log('  还没有带安装包的 Release');
