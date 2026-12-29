// tinh-thue.js: toàn bộ phép tính của web. Chỉ nhận số và trả số, không đụng tới giao diện.
// Vì vậy file này dễ đọc, dễ kiểm tra (xem scripts/kiem-tra.mjs). Đơn vị: triệu đồng.
const duong = x => Math.max(0, x)
export const CHI_TIEU_B = ['B2', 'B3', 'B4', 'B5', 'B6', 'B7', 'B9', 'B10', 'B11', 'B12']

// ---------- 1. Từ các dòng điều chỉnh ra chỉ tiêu B2...B12 ----------
// Dòng nhập một số tiền: vào thẳng chỉ tiêu của khoản đó.
// Dòng nhập số dư bị loại đầu kỳ và cuối kỳ: tăng thì vào chỉ tiêu chính, giảm thì vào chỉ tiêu đảo ngược.
export function dongRaChiTieu(dong, ca, tamThoiB7 = false) {
  if (!ca) return { m: '', tien: 0 }
  const chinh = tamThoiB7 && ca.nat === 'T' && ca.box === 'B4' ? 'B7' : ca.box
  if (dong.kieu !== 'du') return { m: chinh, tien: dong.tien || 0 }
  const d = (dong.cuoi || 0) - (dong.dau || 0)
  return d >= 0 ? { m: chinh, tien: d } : { m: ca.rev, tien: -d }
}
export function congDong(ds, thuVien, tamThoiB7) {
  const b = Object.fromEntries(CHI_TIEU_B.map(m => [m, 0]))
  for (const d of ds) { const { m, tien } = dongRaChiTieu(d, thuVien[d.ca], tamThoiB7); if (m in b) b[m] += tien }
  return b
}

// ---------- 2. Tờ khai 03/TNDN, từ A1 đến I ----------
export const RONG = {
  A1: 0, ...Object.fromEntries(CHI_TIEU_B.map(m => [m, 0])),
  B15: 0,                     // phần thu nhập chuyển nhượng bất động sản nằm trong B13
  C2: 0, loCu: 0, quy: 0,     // thu nhập miễn thuế, lỗ các năm trước còn hạn, dự định trích quỹ
  thueSuat: 20, tnUuDai: 0, tsUuDai: 10, mienGiam: 'khong',
  C14: 0, C16: 0, giam30: false,
  loBds: 0, buLo: true, quyBds: 0, D7: 0,
  E5: 0, G: 0, ngay: 0,
}
export function tinh(nhap) {
  const v = { ...RONG, ...nhap }
  const B1 = v.B2 + v.B3 + v.B4 + v.B5 + v.B6 + v.B7, B8 = v.B9 + v.B10 + v.B11 + v.B12
  const B13 = v.A1 + B1 - B8, B15 = v.B15, B14 = B13 - B15
  // C: hoạt động kinh doanh. Bù trừ lỗ trong năm trước, chuyển lỗ năm cũ sau.
  const C1 = B14, sauMien = C1 - v.C2
  const uuDaiTam = Math.min(v.tnUuDai, duong(sauMien))
  const C3b = Math.min(duong(-B15), duong(sauMien - uuDaiTam))   // lỗ BĐS không bù vào thu nhập ưu đãi
  const C3a = Math.min(v.loCu, duong(sauMien - C3b))
  const C4 = sauMien - C3b - C3a
  const tranQuy = duong(C4) * 0.2, C5 = Math.min(v.quy, tranQuy)
  const C6 = C4 - C5, r = v.thueSuat / 100, p = Math.min(v.tsUuDai, v.thueSuat) / 100
  const C9 = duong(C6) * r
  const C8 = Math.min(v.tnUuDai, duong(C6))                       // thu nhập được ưu đãi
  const C11 = C8 * (r - p), C12 = v.mienGiam === 'mien' ? C8 * p : 0, C13 = v.mienGiam === 'giam' ? C8 * p / 2 : 0
  const C10 = C11 + C12 + C13
  const conLai = duong(C9 - C10 - v.C14 - v.C16)
  const C15 = v.giam30 ? conLai * 0.3 : 0                          // tính trên thuế còn lại sau ưu đãi
  const C17 = conLai - C15
  // D: bất động sản, thuế suất 20%
  const D1 = duong(B15), loKd = v.buLo ? Math.min(duong(-sauMien), D1) : 0
  const D2 = loKd + Math.min(v.loBds, D1 - loKd), D3 = D1 - D2, D4 = Math.min(v.quyBds, D3 * 0.2)
  const D6 = (D3 - D4) * 0.2, D7 = Math.min(v.D7, D6), giamD = v.giam30 ? (D6 - D7) * 0.3 : 0, D8 = D6 - D7 - giamD
  // E, G, I
  const E = C17 + D8 + v.E5, I = E - v.G
  const thieu80 = duong(E * 0.8 - v.G), lai = thieu80 * 0.0003 * v.ngay
  return {
    B1, B8, B13, B14, B15, C1, C3a, C3b, C4, tranQuy, C5, C6, C8, C9, C10, C11, C12, C13, C15, C17,
    D1, D2, D3, D4, D6, D7, giamD, D8, E, I, thieu80, lai,
    lo: duong(-C4) - loKd, loConLai: v.loCu - C3a, loBdsConLai: duong(-B15) - C3b + v.loBds - (D2 - loKd),
    ets: v.A1 > 0 ? E / v.A1 : null,
  }
}

// ---------- 3. Soát tính hợp lý ----------
// Mỗi câu nhắc trỏ tới một trường hợp trong thư viện
export function soat(v, kq, ds) {
  const co = id => ds.some(d => d.ca === id), nhac = []
  const n = (chu, ca) => nhac.push({ chu, ca })
  if (v.B2 > 0 && !v.B10) n('B2 has an amount but B10 is empty. Is there a matching cost?', 'r-b10-1')
  if (v.B9 > 0 && !v.B3) n('B9 has an amount but B3 is empty. Was the cost deducted in the earlier year?', 'r-b3-1')
  if (co('r-b12-8') && !co('r-b7-xd')) n('Revenue was removed in B12. Remove its cost in B7 too.', 'r-b7-xd')
  if (co('r-b4-30') && co('r-b11-1')) n('Interest above the cap in B4 and prior interest used in B11 cannot normally both occur in one year.', 'r-b11-1')
  if (co('r-b4-9') && co('r-b4-30')) n('Take interest on unpaid capital out of net interest before the 30% test.', 'r-b4-9')
  if (v.B5 > 0 && !v.C16) n('Foreign tax was added back in B5 but no credit is claimed in C16.', 'r-c16-1')
  if (v.C16 > 0 && !v.B5) n('A foreign tax credit is claimed. Is the income recorded before foreign tax?', 'r-b5-1')
  if (v.quy > kq.tranQuy) n('The S&T Fund was limited to 20% of assessable income.', 'r-c5-1')
  if (v.tnUuDai > kq.C8) n('Incentivised income was limited to the income left after losses and the S&T Fund.', 'r-c10-1')
  if (kq.B15 && v.thueSuat < 20) n('Real estate income stays at 20%, whatever rate the business uses.', 'r-c9-1')
  if (kq.lo > 0) n('There is a tax loss this year. Add it to the loss schedule for the next 5 years.', 'r-c3a')
  if (kq.loConLai > 0) n('Prior losses remain unused. Check when each year expires.', 'r-c3a')
  if (kq.thieu80 > 0) n('Provisional CIT is below 80% of the final amount.', 'r-g-1')
  for (const d of ds) if ((d.tien || 0) < 0 || (d.dau || 0) < 0 || (d.cuoi || 0) < 0) { n('Enter amounts as positive numbers. The box decides the sign.', d.ca); break }
  return nhac
}

// ---------- 4. Các bảng tính phụ ----------
// o: [mã ô, nhãn, số ví dụ]. tinh(v) trả về: kq = các dòng kết quả, dong = các dòng đưa vào tờ tính, o = số đưa vào tờ khai.
const nam = i => i === 1 ? '1 year ago' : i + ' years ago'
// Dùng số dư cũ nhất trước. ds xếp từ 5 năm trước đến 1 năm trước.
function cuNhatTruoc(ds, toiDa) { let con = duong(toiDa); return ds.map(x => { const d = Math.min(x, con); con -= d; return d }) }

export const MAY_TINH = [
  {
    id: 'lai-vay', ten: 'Interest cap: 30% of EBITDA', ca: 'r-b4-30',
    mo: 'For enterprises with related-party transactions. Unused room absorbs excess interest of the last 5 years, oldest first.',
    o: [['ln', 'Operating profit, before other income', 6000], ['kh', 'Depreciation and amortisation', 4000], ['cp', 'Interest expense', 9500], ['tn', 'Deposit and loan interest income', 500], ['loai', 'Interest already disallowed elsewhere', 0], ...[5, 4, 3, 2, 1].map(i => ['x' + i, `Excess from ${nam(i)}`, 0])],
    tinh(v) {
      const rong = v.cp - v.tn, ebitda = v.ln + v.kh + rong, tran = duong(ebitda) * 0.3, xet = duong(rong - v.loai), vuot = duong(xet - tran)
      const cu = [5, 4, 3, 2, 1].map(i => v['x' + i]), dung = cuNhatTruoc(cu, tran - xet), tong = dung.reduce((a, b) => a + b, 0)
      return {
        kq: [['EBITDA', ebitda], ['Cap at 30%', tran], ['Net interest tested', xet], ['Not deductible this year', vuot, 1], ['Prior excess used now', tong, 1], ['Carried to next year', cu.slice(1).reduce((a, b) => a + b, 0) - dung.slice(1).reduce((a, b) => a + b, 0) + vuot], ['Expired this year', cu[0] - dung[0]]],
        dong: [vuot && { ca: 'r-b4-30', tien: vuot }, tong && { ca: 'r-b11-1', tien: tong }],
      }
    },
  },
  {
    id: 'von-gop', ten: 'Interest on uncontributed capital', ca: 'r-b4-9', mo: 'Use the simple method when several loans run through the year.',
    o: [['thieu', 'Capital not yet contributed', 5000], ['vay', 'Average loans', 20000], ['lai', 'Interest for the period', 1600]],
    tinh(v) { const x = v.vay <= v.thieu ? v.lai : v.lai * v.thieu / v.vay; return { kq: [['Share of loans', v.vay ? Math.min(1, v.thieu / v.vay) * 100 : 0, 0, '%'], ['Not deductible', x, 1]], dong: [x && { ca: 'r-b4-9', tien: x }] } },
  },
  {
    id: 'no', ten: 'Doubtful debts', ca: 'r-b4-5n', mo: 'One debtor at a time if there is also a payable to the same party. Overdue time runs from the original due date.',
    o: [['a', 'Overdue 6 months to under 1 year', 5], ['b', '1 to under 2 years', 15], ['c', '2 to under 3 years', 10], ['d', 'From 3 years', 0], ['p', 'Payable to the same debtor', 10], ['so', 'Provision in the books, closing', 20], ['dau', 'Disallowed balance, opening', 0]],
    tinh(v) {
      const tong = v.a + v.b + v.c + v.d, tl = tong ? duong(tong - v.p) / tong : 0, t = (v.a * .3 + v.b * .5 + v.c * .7 + v.d) * tl, cuoi = duong(v.so - t)
      return { kq: [['Net receivable', tong * tl], ['Provision allowed for tax', t], ['Disallowed balance, closing', cuoi, 1]], dong: [(cuoi || v.dau) && { ca: 'r-b4-5n', kieu: 'du', dau: v.dau, cuoi }] }
    },
  },
  {
    id: 'no-le', ten: 'Retail debts of individuals', ca: 'r-b4-5n', mo: 'Telecom, IT, pay television, instalment retail, cybersecurity and bank fees.',
    o: [['a', 'Overdue 3 to under 6 months', 100], ['b', '6 to under 9 months', 80], ['c', '9 to under 12 months', 60], ['d', 'From 12 months', 40], ['so', 'Provision in the books, closing', 200], ['dau', 'Disallowed balance, opening', 0]],
    tinh(v) { const t = v.a * .3 + v.b * .5 + v.c * .7 + v.d, cuoi = duong(v.so - t); return { kq: [['Provision allowed for tax', t], ['Disallowed balance, closing', cuoi, 1]], dong: [(cuoi || v.dau) && { ca: 'r-b4-5n', kieu: 'du', dau: v.dau, cuoi }] } },
  },
  {
    id: 'ton-kho', ten: 'Inventory provision', ca: 'r-b4-5', mo: 'Per item. Amounts in VND million, so enter unit cost in million too.',
    o: [['sl', 'Quantity', 1000], ['gia', 'Unit cost', 5], ['nrv', 'Unit net realisable value', 4.2], ['so', 'Provision in the books, closing', 1500], ['dau', 'Disallowed balance, opening', 300]],
    tinh(v) { const t = v.sl * duong(v.gia - v.nrv), cuoi = duong(v.so - t); return { kq: [['Provision allowed for tax', t], ['Disallowed balance, closing', cuoi, 1]], dong: [(cuoi || v.dau) && { ca: 'r-b4-5', kieu: 'du', dau: v.dau, cuoi }] } },
  },
  {
    id: 'dau-tu', ten: 'Provision for other investments', ca: 'r-b4-5d', mo: 'Uses the investee\'s separate financial statements at the same date.',
    o: [['von', 'Owners\' invested capital of the investee', 10000], ['csh', 'Owners\' equity of the investee', 7000], ['tl', 'Ownership, %', 30], ['gt', 'Book value of the investment', 3000], ['so', 'Provision in the books, closing', 1200], ['dau', 'Disallowed balance, opening', 0]],
    tinh(v) { const t = Math.min(v.gt, duong(v.von - v.csh) * v.tl / 100), cuoi = duong(v.so - t); return { kq: [['Provision allowed for tax', t], ['Disallowed balance, closing', cuoi, 1]], dong: [(cuoi || v.dau) && { ca: 'r-b4-5d', kieu: 'du', dau: v.dau, cuoi }] } },
  },
  {
    id: 'bao-hanh', ten: 'Warranty provision', ca: 'r-b4-5bh', mo: 'The ceiling is 5% of revenue sold with a warranty. Expected cost still needs evidence.',
    o: [['dt', 'Revenue with warranty', 40000], ['dk', 'Expected warranty cost', 1800], ['so', 'Provision in the books, closing', 2600], ['dau', 'Disallowed balance, opening', 0]],
    tinh(v) { const t = Math.min(v.dk, v.dt * .05), cuoi = duong(v.so - t); return { kq: [['Ceiling at 5%', v.dt * .05], ['Provision allowed for tax', t], ['Disallowed balance, closing', cuoi, 1]], dong: [(cuoi || v.dau) && { ca: 'r-b4-5bh', kieu: 'du', dau: v.dau, cuoi }] } },
  },
  {
    id: 'phuc-loi', ten: 'Staff welfare: one month\'s average salary', ca: 'r-b4-4d', mo: 'Add up all welfare items first, whichever account they are in.',
    o: [['tong', 'Total welfare expense', 1500], ['luong', 'Actual salary fund for the year', 12000], ['thang', 'Months of operation', 12]],
    tinh(v) { const t = v.thang ? v.luong / v.thang : 0, x = duong(v.tong - t); return { kq: [['Ceiling', t], ['Not deductible', x, 1]], dong: [x && { ca: 'r-b4-4d', tien: x }] } },
  },
  {
    id: 'du-phong-luong', ten: 'Salary reserve: 17%', ca: 'r-b4-8c', mo: 'The reserve is up to 17% of the salary fund actually paid and must not cause a loss.',
    o: [['luong', 'Salary fund paid by the filing date', 10000], ['dp', 'Reserve in the books', 2000], ['ln', 'Taxable income before the reserve', 5000]],
    tinh(v) { const t = Math.min(v.luong * .17, duong(v.ln)), x = duong(v.dp - t); return { kq: [['Reserve allowed', Math.min(t, v.dp)], ['Not deductible', x, 1]], dong: [x && { ca: 'r-b4-8c', tien: x }] } },
  },
  {
    id: 'xe', ten: 'Car above VND 1.6 billion', ca: 'r-b4-6e1', mo: 'Passenger cars up to 9 seats. Not for transport, tourism, hotels, test drives or driver training.',
    o: [['gia', 'Cost', 4000], ['kh', 'Depreciation this year', 500]],
    tinh(v) { const x = v.gia > 1600 ? v.kh * (v.gia - 1600) / v.gia : 0; return { kq: [['Deductible depreciation', v.kh - x], ['Not deductible', x, 1]], dong: [x && { ca: 'r-b4-6e1', tien: x }] } },
  },
  {
    id: 'khau-hao', ten: 'Depreciation: books against tax', ca: 'r-b4-6', mo: 'Enter one asset or a total. A reversal in B12 is limited to what was disallowed before.',
    o: [['so', 'Book depreciation this year', 1200], ['thue', 'Tax depreciation this year', 900], ['dau', 'Disallowed to date, opening', 0]],
    tinh(v) { const d = v.so - v.thue, len = duong(d), xuong = Math.min(duong(-d), v.dau); return { kq: [['Add back', len, 1], ['Deduct now', xuong, 1], ['Disallowed to date, closing', v.dau + len - xuong]], dong: [len && { ca: 'r-b4-6', tien: len }, xuong && { ca: 'r-b12-7', tien: xuong }] } },
  },
  {
    id: 'ty-gia', ten: 'Unrealised exchange differences', ca: 'r-b4-16', mo: 'Only cash, deposits, money in transit and receivables. Differences on payables stay in taxable income.',
    o: [['lo', 'Unrealised loss, closing', 300], ['loDau', 'Unrealised loss excluded last year', 100], ['lai', 'Unrealised gain, closing', 450], ['laiDau', 'Unrealised gain excluded last year', 200]],
    tinh(v) { return { kq: [['Loss: add back this year', v.lo, 1], ['Loss of last year now realised: deduct', v.loDau, 1], ['Gain: remove this year', v.lai, 1], ['Gain of last year now realised: add', v.laiDau, 1]], dong: [v.lo && { ca: 'r-b4-16', tien: v.lo }, v.loDau && { ca: 'r-b12-3', tien: v.loDau }, v.lai && { ca: 'r-b12-1', tien: v.lai }, v.laiDau && { ca: 'r-b7-3', tien: v.laiDau }] } },
  },
  {
    id: 'gia-cgn', ten: 'Transfer pricing adjustment', ca: 'r-b6-1', mo: 'Net cost plus as an example. Use the profit indicator and point in the range from your own study.',
    o: [['cp', 'Total cost', 221000], ['ln', 'Operating profit (negative if loss)', -1000], ['tl', 'Target margin on total cost, %', 0.53]],
    tinh(v) { const can = v.cp * v.tl / 100, x = duong(can - v.ln); return { kq: [['Actual margin', v.cp ? v.ln / v.cp * 100 : 0, 0, '%'], ['Target profit', can], ['Adjustment', x, 1]], dong: [x && { ca: 'r-b6-1', tien: x }] } },
  },
  {
    id: 'lo', ten: 'Loss schedule', ca: 'r-c3a', mo: 'Tax losses per filed returns, not accounting losses. The oldest year is used first.',
    o: [['tn', 'Income after exempt income and same-year offsets', 4000], ...[5, 4, 3, 2, 1].map(i => ['x' + i, `Unused loss from ${nam(i)}`, { 5: 500, 3: 2000, 1: 3000 }[i] || 0])],
    tinh(v) {
      const cu = [5, 4, 3, 2, 1].map(i => v['x' + i]), dung = cuNhatTruoc(cu, v.tn), tong = cu.reduce((a, b) => a + b, 0), da = dung.reduce((a, b) => a + b, 0), het = cu[0] - dung[0]
      return { kq: [['Used this year', da, 1], ['Expired this year', het], ['Carried to next year', tong - da - het]], dong: [], o: { loCu: tong } }
    },
  },
]
