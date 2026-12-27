// Đọc các file JSON trong data/ và tạo file SQL để nạp vào Supabase.
// Chạy: npm run seed. Chạy lại file SQL nhiều lần vẫn an toàn, ghi chú cũ được giữ.
import fs from 'node:fs'
import { SO_DO } from '../js/thue.js'
const goc = new URL('../', import.meta.url)
const doc = t => JSON.parse(fs.readFileSync(new URL(`data/${t}.json`, goc), 'utf8'))
const q = v => v == null || v === '' ? 'null' : `'${String(v).replaceAll("'", "''")}'`

const vb = doc('van-ban').map((v, i) => `(${q(v.code)},${i},${q(v.name)},${q(v.short)},${v.in_project},${q(v.summary)},${q(v.url)})`)
const nodes = [], ids = []
const di = (n, map, cha) => {
  ids.push(q(n.id))
  nodes.push(`(${q(n.id)},${q(map)},${q(cha)},${nodes.length},${q(n.sign)},${q(n.title)},${q(n.title_vi)},${q(n.formula)},${q(n.form)},${q(JSON.stringify(n.law || []))}::jsonb,${q(n.example)},${q(n.note)},${q('{' + (n.links || []).join(',') + '}')}::text[])`)
  n.children?.forEach(c => di(c, map, n.id))
}
for (const so in SO_DO) di(doc(so), so, null)

const cap = c => c.map(x => `${x}=excluded.${x}`).join(', ')
const sql = `-- File này do scripts/tao-seed.mjs tạo ra. Muốn đổi nội dung thì sửa data/*.json rồi chạy npm run seed.
begin;
insert into public.documents (code,sort,name,short,in_project,summary,url) values
${vb.join(',\n')}
on conflict (code) do update set ${cap(['sort', 'name', 'short', 'in_project', 'summary', 'url'])};

insert into public.nodes (id,map,parent_id,sort,sign,title,title_vi,formula,form,law,example,note,links) values
${nodes.join(',\n')}
on conflict (id) do update set ${cap(['map', 'parent_id', 'sort', 'sign', 'title', 'title_vi', 'formula', 'form', 'law', 'example', 'note', 'links'])};
-- Xóa nhánh cũ không còn trong dữ liệu mới
delete from public.nodes where id not in (${ids.join(',')});
commit;
`
fs.writeFileSync(new URL('supabase/02_nap_du_lieu.sql', goc), sql)
console.log(`Đã tạo supabase/02_nap_du_lieu.sql: ${nodes.length} nhánh, ${vb.length} văn bản`)
