// Google Sheet 的「併用規則」「答客問」「搭配秘方」三個分頁 ↔ 手冊資料。
// parse*：讀表格（第一列是標題）→ 檢查 → 回傳資料；有錯就丟出中文訊息，網站維持舊版。
// rows*：把程式裡的預設內容轉成表格（建立分頁、離線測試用）。
const TOPICS = { '啟動方式': 'activate', '使用順序': 'order', '使用方式': 'usage', '保存方式': 'storage' };
const col = (rows, tab, names) => { const head = rows[0].map(h => String(h).trim()); return names.map(n => { const i = head.indexOf(n); if (i < 0) throw new Error(`「${tab}」分頁找不到「${n}」欄（欄位標題請不要改名）。`); return i; }); };
const cell = (r, i) => String(r[i] ?? '').replace(/\r/g, '').trim();
const fail = (tab, errs) => { if (errs.length) throw new Error(`「${tab}」分頁有 ${errs.length} 個地方要修正：\n` + errs.map(e => '  ・' + e).join('\n')); };

function parseRules(rows, RULE_ROWS) {
  const [ck, ct] = col(rows, '併用規則', ['代號', '手冊上的文字']);
  const def = Object.fromEntries(RULE_ROWS.map(r => [r[1], r[3]])), out = {}, errs = [];
  rows.slice(1).forEach((r, n) => {
    const k = cell(r, ck), t = cell(r, ct), at = `第 ${n + 2} 列`;
    if (!k && !t) return;
    if (!(k in def)) return errs.push(`${at}：代號「${k}」不認得（代號不能改；要新增規則請告訴 Claude）`);
    if (k in out) return errs.push(`${at}：代號「${k}」重複了`);
    if (!t) return errs.push(`${at}「${k}」：文字是空的`);
    const need = def[k].match(/\{[^{}]+\}/g) || [];
    need.forEach(p => { if (!t.includes(p)) errs.push(`${at}「${k}」：文字裡要保留 ${p}（手冊會自動代入）`); });
    (t.match(/\{[^{}]+\}/g) || []).forEach(p => { if (!need.includes(p)) errs.push(`${at}「${k}」：${p} 不能用在這一條`); });
    out[k] = t;
  });
  Object.keys(def).forEach(k => { if (!(k in out)) errs.push(`少了代號「${k}」這一列（列不能刪；不想顯示請告訴 Claude）`); });
  fail('併用規則', errs); return out;
}
function parseQA(rows) {
  const [ct, cq, ca] = col(rows, '答客問', ['主題', '問題', '回答']);
  const out = { activate: [], order: [], usage: [], storage: [] }, errs = [];
  rows.slice(1).forEach((r, n) => {
    const t = cell(r, ct), q = cell(r, cq), a = cell(r, ca), at = `第 ${n + 2} 列`;
    if (!t && !q && !a) return;
    if (!TOPICS[t]) return errs.push(`${at}：主題「${t}」不認得（可用：${Object.keys(TOPICS).join('、')}）`);
    if (!q || !a) return errs.push(`${at}：問題和回答都要填`);
    out[TOPICS[t]].push([q, a]);
  });
  fail('答客問', errs); return out;
}
function parseRecipes(rows, products) {
  const [ci, cn, cg, cp, cl, cs, co, cr] = col(rows, '搭配秘方', ['代號', '名稱', '情境標籤', '使用產品代號', '替代產品代號', '步驟', '注意', '出處']);
  const ids = new Set(products.map(p => p.id)), byName = {};
  products.forEach(p => { byName[p.name] = p.id; byName[p.name.split('．')[0]] = p.id; });
  const list = v => v.split(/[、，,\n]/).map(s => s.trim()).filter(Boolean), out = [], errs = [], seen = new Set();
  rows.slice(1).forEach((r, n) => {
    const id = cell(r, ci), at = `第 ${n + 2} 列`;
    if (!r.some(c => String(c ?? '').trim())) return;
    if (!/^r-[a-z0-9-]+$/.test(id)) return errs.push(`${at}：代號要用「r-」開頭的英文小寫，例如 r-wealth`);
    if (seen.has(id)) return errs.push(`${at}：代號「${id}」重複了`); seen.add(id);
    const prod = f => list(cell(r, f)).map(x => { const p = ids.has(x) ? x : byName[x]; if (!p) errs.push(`${at}「${id}」：找不到產品「${x}」`); return p; }).filter(Boolean);
    const o = { id, name: cell(r, cn), tags: list(cell(r, cg)), products: prod(cp), steps: cell(r, cs).split('\n').map(s => s.trim()).filter(Boolean), src: cell(r, cr) };
    const alt = prod(cl), note = cell(r, co); if (alt.length) o.alt = alt; if (note) o.note = note;
    if (!o.name) errs.push(`${at}「${id}」：名稱是空的`);
    if (!o.tags.length) errs.push(`${at}「${id}」：至少要一個情境標籤`);
    if (o.products.length < 2) errs.push(`${at}「${id}」：使用產品至少要兩個`);
    if (!o.steps.length) errs.push(`${at}「${id}」：步驟是空的`);
    out.push(o);
  });
  fail('搭配秘方', errs); return out;
}
const rowsRules = RULE_ROWS => [['主題', '代號', '出現在哪裡', '手冊上的文字'], ...RULE_ROWS.map(r => [...r])];
const rowsQA = QA => { const zh = Object.fromEntries(Object.entries(TOPICS).map(([a, b]) => [b, a])); return [['主題', '問題', '回答'], ...Object.entries(QA).flatMap(([k, v]) => v.map(([q, a]) => [zh[k], q, a]))]; };
const rowsRecipes = R => [['代號', '名稱', '情境標籤', '使用產品代號', '替代產品代號', '步驟', '注意', '出處'], ...R.map(r => [r.id, r.name, r.tags.join('、'), r.products.join('、'), (r.alt || []).join('、'), r.steps.join('\n'), r.note || '', r.src || ''])];
module.exports = { parseRules, parseQA, parseRecipes, rowsRules, rowsQA, rowsRecipes };
