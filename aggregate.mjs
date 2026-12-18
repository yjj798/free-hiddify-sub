#!/usr/bin/env node
// Aggregate free subscription sources into one Hiddify-compatible subscription.
// Formats: plain node links, base64 blobs, Clash YAML. Runs daily on GitHub Actions.
import fs from 'node:fs';

const OUT = process.argv[2] || 'subscription.txt';
const REPORT = process.argv[3] || 'REPORT.md';

const SOURCES = [
  { name: 'openproxylist', url: 'https://raw.githubusercontent.com/roosterkid/openproxylist/main/V2RAY_RAW.txt' },
  { name: 'barry-vless',   url: 'https://raw.githubusercontent.com/barry-far/V2ray-config/main/Splitted-By-Protocol/vless.txt' },
  { name: 'barry-trojan',  url: 'https://raw.githubusercontent.com/barry-far/V2ray-config/main/Splitted-By-Protocol/trojan.txt' },
  { name: 'barry-ss',      url: 'https://raw.githubusercontent.com/barry-far/V2ray-config/main/Splitted-By-Protocol/ss.txt' },
  { name: 'wuqb-vless',    url: 'https://raw.githubusercontent.com/wuqb2i4f/xray-config-toolkit/refs/heads/main/output/base64/mix-protocol-vl' },
  { name: 'wuqb-trojan',   url: 'https://raw.githubusercontent.com/wuqb2i4f/xray-config-toolkit/refs/heads/main/output/base64/mix-protocol-tr' },
  { name: 'nicenvpn-yaml', url: 'https://raw.githubusercontent.com/NiceVPN123/NiceVPN/main/utils/pool/output.yaml' },
];

const LINK_RE = /(?:vless|vmess|trojan|ss|ssr):\/\/[^\s"'<>]+/g;

async function fetchText(url) {
  const r = await fetch(url, {
    signal: AbortSignal.timeout(30000),
    headers: { 'User-Agent': 'Mozilla/5.0', Accept: '*/*' },
  });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  return await r.text();
}

function tryBase64(text) {
  try {
    const t = text.split('\n').filter(l => !l.startsWith('#')).join('').replace(/\s/g, '');
    const d = Buffer.from(t, 'base64').toString('utf8');
    if (LINK_RE.test(d)) { LINK_RE.lastIndex = 0; return d; }
  } catch {}
  return '';
}

function parseClashYaml(s) {
  const out = [];
  let cur = null;
  const flush = () => {
    if (!cur) return;
    try {
      const t = (cur.type || '').toLowerCase();
      const name = encodeURIComponent(cur.name || 'node');
      if (t === 'trojan') {
        out.push(`trojan://${encodeURIComponent(cur.password||'')}@${cur.server}:${cur.port}?security=tls&sni=${cur.sni||cur.server}#${name}`);
      } else if (t === 'ss') {
        const cred = Buffer.from((cur.cipher||'aes-256-gcm')+':'+(cur.password||'')).toString('base64url');
        out.push(`ss://${cred}@${cur.server}:${cur.port}#${name}`);
      } else if (t === 'vless') {
        out.push(`vless://${cur.uuid||''}@${cur.server}:${cur.port}?encryption=none&security=${cur.tls?'tls':'none'}&type=${cur.network||'ws'}#${name}`);
      }
    } catch {}
    cur = null;
  };
  for (const line0 of s.split('\n')) {
    const l = line0.replace(/\r/g, '');
    if (/^proxies:\s*$/.test(l)) continue;
    const m = l.match(/^-\s+([\w-]+):\s*(.+)$/);
    if (m) { flush(); cur = { [m[1]]: m[2].trim().replace(/^"|"$/g,'') }; continue; }
    const m2 = l.match(/^\s{2,}([\w-]+):\s*(.+)$/);
    if (m2 && cur) cur[m2[1]] = m2[2].trim().replace(/^"|"$/g,'');
  }
  flush();
  return out;
}

function extractLinks(text, name) {
  let found = text.match(LINK_RE) || [];
  if (found.length === 0) {
    const d = tryBase64(text);
    if (d) found = d.match(LINK_RE) || [];
  }
  if (found.length === 0 && /proxies:/.test(text)) found = parseClashYaml(text);
  console.log(`  ${name}: ${found.length} links`);
  return found;
}

function dedup(links) {
  const seen = new Set(); const out = [];
  for (const l of links) {
    let key = l;
    try {
      const u = new URL(l);
      key = `${u.protocol}//${u.username}@${u.hostname}:${u.port}`;
    } catch {}
    if (!seen.has(key)) { seen.add(key); out.push(l); }
  }
  return out;
}

const all = [];
const report = [];
for (const src of SOURCES) {
  try {
    const text = await fetchText(src.url);
    const links = extractLinks(text, src.name);
    all.push(...links);
    report.push(`| ${src.name} | OK | ${links.length} |`);
  } catch (e) {
    console.log(`  ${src.name}: FAIL ${e.message}`);
    report.push(`| ${src.name} | FAIL (${e.message}) | 0 |`);
  }
}
const unique = dedup(all);
const final = unique.map((l, i) => {
  // Always replace the fragment with a clean ASCII label; sources often carry mojibake emoji.
  let proto = 'free';
  try { proto = new URL(l).protocol.replace(':', ''); } catch {}
  const h = l.indexOf('#');
  const base = h >= 0 ? l.slice(0, h) : l;
  return `${base}#${proto}-${String(i+1).padStart(4,'0')}`;
});
fs.writeFileSync(OUT, final.join('\n') + '\n');
const now = new Date().toISOString();
fs.writeFileSync(REPORT,
`# 订阅聚合报告\n\n更新时间(UTC): ${now}\n\n共聚合 **${unique.length}** 个去重节点。\n\n| 来源 | 状态 | 链接数 |\n|---|---|---|\n${report.join('\n')}\n\n> 订阅地址: \`https://raw.githubusercontent.com/yjj798ai/free-hiddify-sub/main/subscription.txt\`\n> 节点来自公开免费源，质量参差、随时失效，仅个人合法使用。\n`);
console.log(`\nTOTAL ${all.length} -> UNIQUE ${unique.length} -> ${OUT}`);
