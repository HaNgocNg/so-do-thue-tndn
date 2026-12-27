// du-lieu.js: lấy nội dung sơ đồ.
// Ưu tiên đọc từ Supabase. Nếu chưa cài hoặc Supabase đang nghỉ thì đọc các file trong thư mục data/.
import { SO_DO } from './thue.js'

export let supabase = null          // các file khác dùng chung kết nối này

async function ketNoiSupabase() {
  // Hỏi máy chủ Vercel (file api/config.js) xem địa chỉ Supabase là gì
  const tra = await fetch('api/config')
  if (!tra.ok) return null
  const { url, key } = await tra.json()
  if (!url || !key) return null
  // Chỉ tải thư viện Supabase khi thật sự cần
  const { createClient } = await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.119.2/+esm')
  return createClient(url, key)
}

// Bảng nodes lưu mỗi nhánh một dòng, có cột parent_id. Hàm này ghép các dòng lại thành cây.
export function ghepCay(dong) {
  const theoId = new Map(dong.map(d => [d.id, { ...d, children: [] }]))
  let goc = null
  for (const d of [...dong].sort((a, b) => a.sort - b.sort)) {
    const nut = theoId.get(d.id)
    if (d.parent_id) theoId.get(d.parent_id).children.push(nut)
    else goc = nut
  }
  return goc
}

async function docSupabase() {
  const [nodes, docs] = await Promise.all([
    supabase.from('nodes').select('*').order('sort'),
    supabase.from('documents').select('*').order('sort'),
  ])
  if (nodes.error) throw nodes.error
  if (docs.error) throw docs.error
  if (!nodes.data.length) throw new Error('Bảng nodes chưa có dữ liệu')
  const kq = { vanBan: docs.data, nguon: 'Data: Supabase' }
  for (const so in SO_DO) {
    kq[so] = ghepCay(nodes.data.filter(d => d.map === so))
    // Supabase còn dữ liệu bản cũ thì thiếu sơ đồ mới: báo lỗi để dùng file JSON
    if (!kq[so]) throw new Error(`Supabase chưa có sơ đồ "${so}". Chạy lại 2 file trong thư mục supabase/.`)
  }
  return kq
}

async function docFile() {
  const doc = ten => fetch(`data/${ten}.json`).then(r => { if (!r.ok) throw new Error(`Thiếu file data/${ten}.json`); return r.json() })
  const ten = Object.keys(SO_DO)
  const [vanBan, ...cay] = await Promise.all([doc('van-ban'), ...ten.map(doc)])
  return { vanBan, nguon: 'Data: JSON files in the data folder', ...Object.fromEntries(ten.map((t, i) => [t, cay[i]])) }
}

export async function taiDuLieu() {
  try {
    supabase = await ketNoiSupabase()
    if (supabase) return await docSupabase()
  } catch (loi) {
    console.warn('Không đọc được Supabase, chuyển sang file JSON.', loi)
  }
  return docFile()
}
