// Kiểm tra dữ liệu và phép tính. Chạy: npm run kiem-tra
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { tinh, congDong, dongRaChiTieu, soat, MAY_TINH } from '../js/tinh-thue.js'
import { SO_DO } from '../js/thue.js'
import { lamKho, timCauHoi } from '../js/tim-kiem.js'
import handler, { noiDung, chonPhan } from '../api/hoi.js'
const doc = t => JSON.parse(fs.readFileSync(new URL(`../data/${t}.json`, import.meta.url), 'utf8'))
const tv = doc('dieu-chinh'), rs = doc('ra-soat')
const may = id => { const m = MAY_TINH.find(x => x.id === id); return v => m.tinh({ ...Object.fromEntries(m.o.map(o => [o[0], 0])), ...v }) }
const gan = (a, b) => assert(Math.abs(a - b) < 0.01, `${a} khác ${b}`)

test('id không trùng, liên kết và mã văn bản đều có thật', () => {
  const ids = new Set(), het = [], ma = new Set(doc('van-ban').map(v => v.code))
  const di = n => { assert(!ids.has(n.id), 'trùng ' + n.id); ids.add(n.id); het.push(n); n.children?.forEach(di) }
  for (const so in SO_DO) di(doc(so))
  for (const so in SO_DO) SO_DO[so].cong_thuc.flat().filter(Array.isArray).forEach(o => assert(ids.has(o[1]), 'công thức trỏ tới ' + o[1]))
  for (const n of het) { n.links?.forEach(l => assert(ids.has(l), `${n.id} trỏ tới ${l}`)); n.law?.forEach(l => assert(ma.has(l.doc), l.doc)) }
})
test('mỗi khoản điều chỉnh là một nhánh, đủ căn cứ và đủ hồ sơ soát xét', () => {
  const nut = new Map(), di = n => { nut.set(n.id, n); n.children?.forEach(di) }
  di(doc('nguoc'))
  const ma = new Set()
  for (const [id, d] of Object.entries(tv)) {
    const n = nut.get(id)
    assert(n, 'không có nhánh ' + id); assert(n.law?.length, id + ' thiếu căn cứ')
    for (const k of ['m', 'box', 'nat', 'why', 'calc', 'gl', 'scan', 'docs', 'as', 'risk']) assert(d[k]?.length, `${id} thiếu ${k}`)
    if (/^B/.test(d.box)) { assert(!ma.has(d.m), 'trùng mã ' + d.m); ma.add(d.m) }
    d.as.forEach(a => assert(rs.coSo.some(c => c.ma === a), `${id}: cơ sở dẫn liệu ${a}`))
  }
})
test('không sót điều khoản: mỗi điều khoản có trường hợp hoặc có lý do; mọi khoản đều nằm trong bảng', () => {
  const thay = new Set()
  for (const x of rs.phuLuat.flatMap(g => g.muc)) { assert(x.ca.length || x.ly, 'trống: ' + x.ref); x.ca.forEach(i => { assert(tv[i], i); thay.add(i) }) }
  assert.deepEqual(Object.keys(tv).filter(i => !thay.has(i)), [])
  for (const i of [...rs.buoc, ...rs.soCai, ...rs.doiChieu].flatMap(x => x.ca)) assert(tv[i], i)
  // Điều 10 Nghị định 320 có 23 khoản, phải đủ cả 23
  const k = new Set(rs.phuLuat.flatMap(g => g.muc).map(x => x.ref.match(/^10\.(\d+)/)?.[1]).filter(Boolean))
  assert.equal(k.size, 23)
})
test('ví dụ: 10.000 + 1.200 − 800 − 400 − 2.000 = 8.000, thuế 1.600', () => {
  const r = tinh({ A1: 10000, B4: 1200, B12: 800, C2: 400, loCu: 2000, G: 1300 })
  assert.deepEqual([r.B13, r.C4, r.C9, r.I], [10400, 8000, 1600, 300])
})
test('lỗ chỉ chuyển tới khi thu nhập về 0; đang lỗ thì không có thuế', () => {
  let r = tinh({ A1: 1000, loCu: 1500 })
  assert.deepEqual([r.C3a, r.C4, r.loConLai, r.C17], [1000, 0, 500, 0])
  r = tinh({ A1: -500, loCu: 300, G: 50 })
  assert.deepEqual([r.lo, r.C3a, r.C17, r.I], [500, 0, 0, -50])
})
test('quỹ KH&CN tối đa 20%; ưu đãi; giảm 30% tính sau ưu đãi', () => {
  // C6 = 800, thuế 160. Ưu đãi 200 ở 10%, giảm 50%: C11 = 20, C13 = 10. Còn 130, giảm 30% = 39.
  const r = tinh({ A1: 1000, quy: 500, tnUuDai: 200, tsUuDai: 10, mienGiam: 'giam', giam30: true })
  assert.deepEqual([r.C5, r.C9, r.C11, r.C13, r.C15, r.C17], [200, 160, 20, 10, 39, 91])
})
test('lỗ bất động sản không bù vào thu nhập ưu đãi', () => {
  // Thu nhập kinh doanh 360, trong đó 300 ưu đãi; lỗ BĐS 100: chỉ bù được 60, còn 40 chuyển sau
  const r = tinh({ A1: 260, B15: -100, tnUuDai: 300 })
  assert.deepEqual([r.B14, r.C3b, r.C4, r.C8, r.loBdsConLai, r.D8], [360, 60, 300, 300, 40, 0])
})
test('lỗ kinh doanh bù vào lãi bất động sản', () => {
  const r = tinh({ A1: 700, B15: 1000 })
  assert.deepEqual([r.B14, r.D2, r.D8, r.lo, r.E], [-300, 300, 140, 0, 140])
  assert.deepEqual([tinh({ A1: 700, B15: 1000, buLo: false }).D8, tinh({ A1: 700, B15: 1000, buLo: false }).lo], [200, 300])
})
test('kiểm tra 80% tạm nộp: thuế 1.000, đã nộp 700, chậm 60 ngày', () => {
  const r = tinh({ A1: 5000, G: 700, ngay: 60 })
  assert.equal(r.thieu80, 100); gan(r.lai, 1.8)
})
test('dòng nhập số dư: tăng vào B4 (hoặc B7), giảm vào B12, thu nhập chịu thuế không đổi', () => {
  const tang = { ca: 'r-b4-7', kieu: 'du', dau: 200, cuoi: 900 }, giam = { ca: 'r-b4-5', kieu: 'du', dau: 700, cuoi: 300 }
  assert.deepEqual(dongRaChiTieu(tang, tv['r-b4-7']), { m: 'B4', tien: 700 })
  assert.deepEqual(dongRaChiTieu(tang, tv['r-b4-7'], true), { m: 'B7', tien: 700 })
  assert.deepEqual(dongRaChiTieu(giam, tv['r-b4-5']), { m: 'B12', tien: 400 })
  const b = [false, true].map(x => tinh({ A1: 1000, ...congDong([tang, giam], tv, x) }).B13)
  assert.deepEqual(b, [1300, 1300])
  assert(soat({ B2: 5, B10: 0 }, tinh({}), []).some(n => n.ca === 'r-b10-1'))
})
test('bảng tính phụ ra đúng số', () => {
  // EBITDA 20 tỷ, trần 6, lãi vay thuần 8: loại 2 (ví dụ trong sơ đồ)
  let k = may('lai-vay')({ ln: 10000, kh: 2000, cp: 9000, tn: 1000 })
  assert.deepEqual(k.dong, [{ ca: 'r-b4-30', tien: 2000 }, 0])
  // Còn dư trần 1.500: dùng phần cũ nhất trước
  k = may('lai-vay')({ ln: 15500, cp: 4500, x5: 1000, x1: 1000 })
  assert.equal(k.dong[1].tien, 1500); assert.equal(k.kq[5][1], 500); assert.equal(k.kq[6][1], 0)
  // Ví dụ của Thông tư: 5, 15, 10 triệu, nợ phải trả 10
  k = may('no')({ a: 5, b: 15, c: 10, p: 10, so: 20 }); gan(k.kq[1][1], 1 + 5 + 14 / 3)
  assert.equal(may('dau-tu')({ von: 10000, csh: 7000, tl: 30, gt: 3000 }).kq[0][1], 900)
  gan(may('xe')({ gia: 4000, kh: 500 }).dong[0].tien, 300)
  assert.equal(may('xe')({ gia: 1500, kh: 500 }).dong[0], 0)
  assert.equal(may('von-gop')({ thieu: 5000, vay: 20000, lai: 1600 }).dong[0].tien, 400)
  assert.equal(may('phuc-loi')({ tong: 1500, luong: 12000, thang: 12 }).dong[0].tien, 500)
  gan(may('gia-cgn')({ cp: 221000, ln: -1000, tl: .53 }).dong[0].tien, 2171.3)
  k = may('lo')({ tn: 4000, x5: 500, x3: 2000, x1: 3000 }); assert.deepEqual(k.kq.map(x => x[1]), [4000, 0, 1500])
  // Bảng nào gửi dòng đi thì khoản đó phải có thật; ô trống không gây lỗi
  for (const m of MAY_TINH) for (const v of [Object.fromEntries(m.o.map(o => [o[0], o[2]])), Object.fromEntries(m.o.map(o => [o[0], 0]))]) {
    const kq = m.tinh(v); assert(tv[m.ca]); kq.kq.forEach(x => assert(Number.isFinite(x[1]), m.id)); kq.dong.filter(Boolean).forEach(d => assert(tv[d.ca], d.ca))
  }
})

// ---------- Hỏi AI ----------
const goi = async (body, method = 'POST') => {
  const kq = {}
  await handler({ method, body }, { setHeader() { }, status(m) { kq.ma = m; return this }, json(d) { kq.d = d } })
  return kq
}
test('sơ đồ gửi cho AI vừa trong mức giá thấp (dưới 100.000 token)', () => {
  for (const p of ['cit', 'vat', 'ca-hai']) { const t = Math.round(noiDung(p).length / 2.5); console.log(`  ${p}: khoảng ${t} token`); assert(t < 100000, `${p}: ước tính ${t} token`) }
  assert.deepEqual([chonPhan('hoàn thuế GTGT', 'cit'), chonPhan('lãi vay', 'cit'), chonPhan('VAT và CIT'), chonPhan('hóa đơn', 'vat')], ['vat', 'cit', 'ca-hai', 'vat'])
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
  const kho = lamKho(db, vb, tv), co = (cau, id) => assert(timCauHoi(kho, cau).some(d => d.id.startsWith(id)), `${cau} -> ${timCauHoi(kho, cau).map(d => d.id)}`)
  co('Bù trừ lỗ bất động sản với hoạt động ưu đãi được không?', 'f-bt-2')
  co('trích dự phòng nợ phải thu khó đòi', 'f-dp-no')
  co('hoan thue GTGT du an dau tu', 'v-hoan-dt')
  co('chenh lech ty gia da thuc hien', 'f-fx')
  co('unrealised exchange gain on receivables', 'f-fx')
  co('khấu hao nhanh', 'f-kh-5a')
  co('lương chưa chi đến hạn nộp quyết toán', 'r-b4-8a')
})
