// thu-so.js: thử số theo mẫu 03/TNDN, phần hoạt động kinh doanh (chưa gồm bất động sản).
// Hàm tinh() chỉ nhận số và trả số, không đụng tới giao diện, nên dễ đọc và dễ kiểm tra.

export function tinh(v) {
  const B1 = v.B2 + v.B3 + v.B4 + v.B5 + v.B6 + v.B7
  const B8 = v.B9 + v.B10 + v.B11 + v.B12
  const B13 = v.A1 + B1 - B8
  const truocLo = B13 - v.C2
  const C3 = Math.min(v.C3, Math.max(0, truocLo))        // chỉ chuyển lỗ tới khi thu nhập về 0
  const C4 = truocLo - C3
  const tranQuy = Math.max(0, C4) * 0.2                  // Quỹ KH&CN tối đa 20% thu nhập tính thuế
  const C5 = Math.min(v.C5, tranQuy)
  const C6 = C4 - C5
  const C9 = Math.max(0, C6) * v.thueSuat / 100
  const conLai = Math.max(0, C9 - v.C10 - v.C16)
  const C15 = v.giam30 ? conLai * 0.3 : 0                // tính trên thuế còn phải nộp sau ưu đãi
  const C17 = conLai - C15
  return { B1, B8, B13, C3, C4, tranQuy, C5, C6, C9, C15, C17, I: C17 - v.G, lo: Math.max(0, -C4), loConLai: v.C3 - C3 }
}

const O_NHAP = [
  ['A1', 'Accounting profit before tax', 10000, 'r-a1'],
  ['B2', 'Increase in taxable revenue', 0, 'r-b2'],
  ['B3', 'Expenses of revenue decreased', 0, 'r-b3'],
  ['B4', 'Non-deductible expenses', 1200, 'r-b4'],
  ['B5', 'CIT paid abroad', 0, 'r-b5'],
  ['B6', 'Transfer pricing adjustments', 0, 'r-b6'],
  ['B7', 'Other increases', 0, 'r-b7'],
  ['B9', 'Revenue taxed in prior years', 0, 'r-b9'],
  ['B10', 'Expenses of revenue increased', 0, 'r-b10'],
  ['B11', 'Interest carried forward', 0, 'r-b11'],
  ['B12', 'Other decreases, incl. extra R&amp;D', 800, 'r-b12'],
  ['C2', 'Tax-exempt income', 400, 'r-c2'],
  ['C3', 'Losses available to carry forward', 2000, 'r-c3'],
  ['C5', 'Planned S&amp;T Fund appropriation', 0, 'r-c5'],
  ['C10', 'CIT incentives', 0, 'r-c10'],
  ['C16', 'Foreign tax and DTA (C14, C16)', 0, 'r-c16'],
  ['G', 'Provisional CIT paid', 1300, 'r-g'],
]
const KHOA = 'tndn-thu-so'
const so = x => Math.round(x).toLocaleString('en-US')
const doc = chuoi => Number(chuoi.replace(/[^\d-]/g, '')) || 0   // "10,000" -> 10000

export function taoThuSo(khu) {
  let luu = {}
  try { luu = JSON.parse(localStorage.getItem(KHOA)) || {} } catch {}
  khu.innerHTML = `
    <h2>From accounting profit to CIT payable</h2>
    <p>In VND million. The pre-filled figures are examples. Covers business activities only, not real estate.</p>
    <div class="hai">
      <form class="bang" id="ts-form"><h3>Inputs</h3>
        ${O_NHAP.map(([m, t, mac]) => `<div class="dong-so"><b>${m}</b><label for="ts-${m}">${t}</label><input id="ts-${m}" inputmode="numeric" value="${so(luu[m] ?? mac)}"></div>`).join('')}
        <div class="dong-so"><b>C7a</b><label for="ts-thueSuat">Tax rate</label><select id="ts-thueSuat">${[20, 17, 15, 10].map(p => `<option value="${p}"${(luu.thueSuat ?? 20) == p ? ' selected' : ''}>${p}%</option>`).join('')}</select></div>
        <div class="dong-so tick"><b>C15</b><label for="ts-giam30">30% reduction: 2026 or 2027, annual revenue up to VND 10 billion</label><input id="ts-giam30" type="checkbox"${luu.giam30 ? ' checked' : ''}></div>
      </form>
      <div class="bang"><h3>Result</h3><div id="ts-kq"></div></div>
    </div>`
  const form = khu.querySelector('#ts-form'), kq = khu.querySelector('#ts-kq')
  function capNhat() {
    const v = { thueSuat: Number(form.querySelector('#ts-thueSuat').value), giam30: form.querySelector('#ts-giam30').checked }
    for (const [m] of O_NHAP) v[m] = doc(form.querySelector('#ts-' + m).value)
    try { localStorage.setItem(KHOA, JSON.stringify(v)) } catch {}
    const r = tinh(v)
    const dong = (m, t, x, lop = '') => `<div class="dong-so ${lop}"><b>${m}</b><span>${t}</span><output>${so(x)}</output></div>`
    const nhac = []
    if (r.lo) nhac.push(`Tax loss of ${so(r.lo)}, available for up to 5 consecutive years.`)
    if (r.loConLai > 0) nhac.push(`Prior losses of ${so(r.loConLai)} remain, if still within 5 years.`)
    if (v.C5 > r.tranQuy) nhac.push(`S&amp;T Fund capped at ${so(r.tranQuy)} (20% of assessable income).`)
    if (v.G < r.C17 * .8) nhac.push(`Provisional CIT is below 80% of the final amount. Late payment interest may apply.`)
    kq.innerHTML = dong('A1', 'Accounting profit', v.A1) + dong('B1', 'Add: upward adjustments', r.B1) + dong('B8', 'Less: downward adjustments', r.B8)
      + dong('B13', 'Taxable income', r.B13, 'tong') + dong('C2', 'Less: tax-exempt income', v.C2) + dong('C3', 'Less: losses used this period', r.C3)
      + dong('C4', 'Assessable income', r.C4, 'tong') + dong('C5', 'Less: S&amp;T Fund', r.C5) + dong('C9', `CIT at ${v.thueSuat}%`, r.C9, 'tong')
      + dong('C10', 'Less: incentives', v.C10) + dong('C16', 'Less: foreign tax and DTA', v.C16) + dong('C15', 'Less: 30% reduction', r.C15)
      + dong('C17', 'CIT payable', r.C17, 'tong') + dong('G', 'Less: provisional CIT paid', v.G)
      + dong('I', r.I < 0 ? 'Overpaid' : 'Balance payable', Math.abs(r.I), 'cuoi')
      + nhac.map(n => `<p class="canh">${n}</p>`).join('')
  }
  form.addEventListener('input', capNhat)
  // Rời ô nhập thì thêm dấu phẩy ngăn cách hàng nghìn
  form.addEventListener('focusout', e => { if (e.target.inputMode === 'numeric') e.target.value = so(doc(e.target.value)) })
  form.addEventListener('submit', e => e.preventDefault())
  capNhat()
}
