// Kiểm tra dữ liệu và phép tính. Chạy: npm run kiem-tra
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { tinh } from '../js/thu-so.js'
import { SO_DO } from '../js/thue.js'
import { lamKho, timCauHoi } from '../js/tim-kiem.js'
import handler, { vietGon } from '../api/hoi.js'
const doc = t => JSON.parse(fs.readFileSync(new URL(`../data/${t}.json`, import.meta.url), 'utf8'))
const O = { A1: 0, B2: 0, B3: 0, B4: 0, B5: 0, B6: 0, B7: 0, B9: 0, B10: 0, B11: 0, B12: 0, C2: 0, C3: 0, C5: 0, C10: 0, C16: 0, G: 0, thueSuat: 20, giam30: false }

test('id không trùng, liên kết và mã văn bản đều có thật', () => {
  const ids = new Set(), het = [], ma = new Set(doc('van-ban').map(v => v.code))
  const di = n => { assert(!ids.has(n.id), 'trùng ' + n.id); ids.add(n.id); het.push(n); n.children?.forEach(di) }
  for (const so in SO_DO) di(doc(so))
  for (const so in SO_DO) SO_DO[so].cong_thuc.flat().filter(Array.isArray).forEach(o => assert(ids.has(o[1]), 'công thức trỏ tới ' + o[1]))
  for (const n of het) { n.links?.forEach(l => assert(ids.has(l), `${n.id} trỏ tới ${l}`)); n.law?.forEach(l => assert(ma.has(l.doc), l.doc)) }
})
test('ví dụ mặc định: 10.000 + 1.200 − 800 − 400 − 2.000 = 8.000, thuế 1.600', () => {
  const r = tinh({ ...O, A1: 10000, B4: 1200, B12: 800, C2: 400, C3: 2000, G: 1300 })
  assert.deepEqual([r.B13, r.C4, r.C9, r.I], [10400, 8000, 1600, 300])
})
test('lỗ chỉ chuyển tới khi thu nhập về 0', () => {
  const r = tinh({ ...O, A1: 1000, C3: 1500 })
  assert.deepEqual([r.C3, r.C4, r.loConLai, r.C17], [1000, 0, 500, 0])
})
test('đang lỗ thì không có thuế, không chuyển thêm lỗ cũ', () => {
  const r = tinh({ ...O, A1: -500, C3: 300, G: 50 })
  assert.deepEqual([r.lo, r.C3, r.C17, r.I], [500, 0, 0, -50])
})
test('quỹ KH&CN tối đa 20%; giảm 30% tính sau ưu đãi', () => {
  const r = tinh({ ...O, A1: 1000, C5: 500, C10: 60, giam30: true })
  assert.equal(r.C5, 200); assert.equal(r.C9, 160); assert.equal(r.C15, 30); assert.equal(r.C17, 70)
})

// ---------- Hỏi AI ----------
const goi = async (body, method = 'POST') => {
  const kq = {}
  await handler({ method, body }, { setHeader() { }, status(m) { kq.ma = m; return this }, json(d) { kq.d = d } })
  return kq
}
test('sơ đồ gửi cho AI vừa trong mức giá thấp (dưới 100.000 token)', () => {
  const dai = Object.keys(SO_DO).map(vietGon).join('').length
  assert(dai / 2.5 < 100000, `ước tính ${Math.round(dai / 2.5)} token`)
})
test('API hỏi AI: chưa cài thì báo, sai mã thì chặn, không gọi Claude', async () => {
  const cu = globalThis.fetch; let soLan = 0
  globalThis.fetch = async () => { soLan++; return { ok: true, status: 200, json: async () => ({ content: [{ type: 'thinking', thinking: 'x' }, { type: 'text', text: 'Có [[f-lo]]' }], stop_reason: 'end_turn' }) } }
  delete process.env.ANTHROPIC_API_KEY; delete process.env.QA_PASSCODE
  assert.equal((await goi({ question: 'a', passcode: '' })).ma, 503)
  process.env.ANTHROPIC_API_KEY = 'thu'; process.env.QA_PASSCODE = 'ma-bi-mat-123'
  assert.equal((await goi({ question: 'a', passcode: 'sai' })).ma, 401)
  assert.equal((await goi({ question: 'a' })).ma, 401)
  assert.equal((await goi({ question: 'x'.repeat(1001), passcode: 'ma-bi-mat-123' })).ma, 400)
  assert.equal((await goi({}, 'GET')).ma, 405)
  assert.equal(soLan, 0)
  const dung = await goi({ question: 'Lỗ?', passcode: 'ma-bi-mat-123', history: [{ role: 'assistant', content: 'lạc' }] })
  assert.deepEqual([dung.ma, dung.d.answer, soLan], [200, 'Có [[f-lo]]', 1])
  globalThis.fetch = cu
})
test('tìm theo câu hỏi tiếng Việt ra đúng nhánh', () => {
  const db = new Map(), vb = new Map(doc('van-ban').map(v => [v.code, v]))
  const di = (n, so) => { db.set(n.id, { n, so }); n.children?.forEach(c => di(c, so)) }
  for (const so in SO_DO) di(doc(so), so)
  const kho = lamKho(db, vb), co = (cau, id) => assert(timCauHoi(kho, cau).some(d => d.id.startsWith(id)), `${cau} -> ${timCauHoi(kho, cau).map(d => d.id)}`)
  co('Bù trừ lỗ bất động sản với hoạt động ưu đãi được không?', 'f-bt-2')
  co('trích dự phòng nợ phải thu khó đòi', 'f-dp-no')
  co('hoan thue GTGT du an dau tu', 'v-hoan-dt')
  co('khấu hao nhanh', 'f-kh-5a')
})
