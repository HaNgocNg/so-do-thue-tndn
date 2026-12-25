// Kiểm tra dữ liệu và phép tính. Chạy: npm run kiem-tra
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { tinh } from '../js/thu-so.js'
const doc = t => JSON.parse(fs.readFileSync(new URL(`../data/${t}.json`, import.meta.url), 'utf8'))
const O = { A1: 0, B2: 0, B3: 0, B4: 0, B5: 0, B6: 0, B7: 0, B9: 0, B10: 0, B11: 0, B12: 0, C2: 0, C3: 0, C5: 0, C10: 0, C16: 0, G: 0, thueSuat: 20, giam30: false }

test('id không trùng, liên kết và mã văn bản đều có thật', () => {
  const ids = new Set(), het = [], ma = new Set(doc('van-ban').map(v => v.code))
  const di = n => { assert(!ids.has(n.id), 'trùng ' + n.id); ids.add(n.id); het.push(n); n.children?.forEach(di) }
  di(doc('xuoi')); di(doc('nguoc'))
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
