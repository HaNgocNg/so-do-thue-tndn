// ho-so.js: hồ sơ đang làm (số liệu, trạng thái từng khoản). Chỉ nằm trong trình duyệt của bạn, không gửi đi đâu.
import { RONG } from './tinh-thue.js'
const KHOA = 'cit-ho-so', NHAP = Object.keys(RONG).filter(k => !/^B\d+$/.test(k) || k === 'B15')
export const nhapRong = () => Object.fromEntries(NHAP.map(k => [k, RONG[k]]))
const moi = () => ({ nhap: nhapRong(), dong: [], tt: {}, b7: false, buoc: {} })

export let hoSo = moi()
try {
  const luu = JSON.parse(localStorage.getItem(KHOA))
  if (luu && Array.isArray(luu.dong)) hoSo = { ...moi(), ...luu, nhap: { ...nhapRong(), ...luu.nhap } }
} catch { }

const nghe = new Set()
export const khiDoi = f => nghe.add(f)
export function luu() {
  try { localStorage.setItem(KHOA, JSON.stringify(hoSo)) } catch { }
  nghe.forEach(f => f())
}
export function thayHoSo(h) { hoSo = { ...moi(), ...h, nhap: { ...nhapRong(), ...h?.nhap } }; luu() }
export function themDong(ds) {
  for (const d of ds.filter(Boolean)) { hoSo.dong.push({ kieu: 'tien', tien: 0, dau: 0, cuoi: 0, ghi: '', ...d }); hoSo.tt[d.ca] = 'adj' }
  luu()
}
// Trạng thái soát xét của một khoản
export const TRANG_THAI = { '': 'To check', ok: 'No issue', adj: 'Adjusted', na: 'Not applicable' }
export function datTrangThai(id, t) { if (t) hoSo.tt[id] = t; else delete hoSo.tt[id]; luu() }

export const so = x => (Math.round(x * 100) / 100 || 0).toLocaleString('en-US', { maximumFractionDigits: Math.abs(x) < 100 ? 2 : 0 })
export const docSo = chuoi => { const n = Number(String(chuoi).replace(/[^\d.-]/g, '')); return Number.isFinite(n) ? n : 0 }
