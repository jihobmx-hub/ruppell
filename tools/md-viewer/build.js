// RUPPELL 문서 보기: 폴더 안 .md 파일을 모아 보기 편한 한 장짜리 화면(문서보기.html)을 만듦
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');
const SKIP = new Set(['node_modules', '.git', '.npd', '.temp', 'site', 'prototype', 'tools', '.claude']);
const OUT = path.join(ROOT, '문서보기.html');

function walk(dir, list) {
  for (const name of fs.readdirSync(dir)) {
    if (SKIP.has(name)) continue;
    const full = path.join(dir, name);
    const st = fs.statSync(full);
    if (st.isDirectory()) walk(full, list);
    else if (name.toLowerCase().endsWith('.md')) {
      list.push({ path: path.relative(ROOT, full).split(path.sep).join('/'),
        text: fs.readFileSync(full, 'utf8'), mtime: st.mtime.toISOString() });
    }
  }
  return list;
}

const docs = walk(ROOT, []).sort((a, b) => a.path.localeCompare(b.path, 'ko'));
const data = JSON.stringify(docs).replace(/</g, '\\u003c');
const html = fs.readFileSync(path.join(__dirname, 'template.html'), 'utf8')
  .replace('/*__DOCS__*/[]', data)
  .replace('__BUILT__', new Date().toLocaleString('ko-KR'));
fs.writeFileSync(OUT, html);
console.log('문서 ' + docs.length + '개로 문서보기.html 만듦');
if (process.argv.includes('--open')) {
  require('child_process').spawn('cmd', ['/c', 'start', '""', OUT], { detached: true, stdio: 'ignore', windowsVerbatimArguments: false }).unref();
}
