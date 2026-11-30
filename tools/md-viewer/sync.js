// 문서 보기 아티팩트 최신화용: .md 파일마다 저장할 내용을 JSON으로 만들고, 저장 목록(writes)을 출력함
// 사용: node tools/md-viewer/sync.js <출력폴더>
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = path.resolve(__dirname, '..', '..');
const SKIP = new Set(['node_modules', '.git', '.npd', '.temp', 'site', 'prototype', 'tools', '.claude']);
const OUT = path.resolve(process.argv[2] || path.join(ROOT, '.temp', 'md-sync'));
fs.mkdirSync(OUT, { recursive: true });

function walk(dir, list) {
  for (const name of fs.readdirSync(dir)) {
    if (SKIP.has(name)) continue;
    const full = path.join(dir, name);
    const st = fs.statSync(full);
    if (st.isDirectory()) walk(full, list);
    else if (name.toLowerCase().endsWith('.md')) list.push({ full, st });
  }
  return list;
}

const writes = walk(ROOT, []).map(({ full, st }) => {
  const rel = path.relative(ROOT, full).split(path.sep).join('/');
  const id = 'd-' + crypto.createHash('sha1').update(rel).digest('hex').slice(0, 16);
  const file = path.join(OUT, id + '.json');
  fs.writeFileSync(file, JSON.stringify({ path: rel, text: fs.readFileSync(full, 'utf8'), mtime: st.mtime.toISOString() }));
  return { op: 'set', collection: 'docs', doc_id: id, file_path: file };
});
console.log(JSON.stringify(writes));
