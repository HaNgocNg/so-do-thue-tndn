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
  ['A1', 'Lợi nhuận kế toán trước thuế', 10000, 'r-a1'],
  ['B2', 'Tăng doanh thu tính thuế', 0, 'r-b2'],
  ['B3', 'Chi phí của doanh thu giảm', 0, 'r-b3'],
  ['B4', 'Chi phí không được trừ', 1200, 'r-b4'],
  ['B5', 'Thuế đã nộp ở nước ngoài', 0, 'r-b5'],
  ['B6', 'Giao dịch liên kết', 0, 'r-b6'],
  ['B7', 'Tăng khác', 0, 'r-b7'],
  ['B9', 'Doanh thu đã tính thuế năm trước', 0, 'r-b9'],
  ['B10', 'Chi phí của doanh thu tăng', 0, 'r-b10'],
  ['B11', 'Lãi vay kỳ trước chuyển sang', 0, 'r-b11'],
  ['B12', 'Giảm khác, gồm R&D bổ sung', 800, 'r-b12'],
  ['C2', 'Thu nhập miễn thuế', 400, 'r-c2'],
  ['C3', 'Lỗ còn được chuyển', 2000, 'r-c3'],
  ['C5', 'Muốn trích Quỹ KH&CN', 0, 'r-c5'],
  ['C10', 'Thuế được ưu đãi', 0, 'r-c10'],
  ['C16', 'Thuế nước ngoài, Hiệp định (C14, C16)', 0, 'r-c16'],
  ['G', 'Thuế đã tạm nộp', 1300, 'r-g'],
]
const KHOA = 'tndn-thu-so'
const so = x => Math.round(x).toLocaleString('vi-VN')
const doc = chuoi => Number(chuoi.replace(/[^\d-]/g, '')) || 0   // "10.000" -> 10000

export function taoThuSo(khu) {
  let luu = {}
  try { luu = JSON.parse(localStorage.getItem(KHOA)) || {} } catch {}
  khu.innerHTML = `
    <h2>Thử số từ lợi nhuận kế toán đến thuế phải nộp</h2>
    <p>Đơn vị triệu đồng. Số điền sẵn là ví dụ. Bảng chỉ tính hoạt động kinh doanh, không gồm bất động sản.</p>
    <div class="hai">
      <form class="bang" id="ts-form"><h3>Số nhập</h3>
        ${O_NHAP.map(([m, t, mac]) => `<div class="dong-so"><b>${m}</b><label for="ts-${m}">${t}</label><input id="ts-${m}" inputmode="numeric" value="${so(luu[m] ?? mac)}"></div>`).join('')}
        <div class="dong-so"><b>C7a</b><label for="ts-thueSuat">Thuế suất</label><select id="ts-thueSuat">${[20, 17, 15, 10].map(p => `<option value="${p}"${(luu.thueSuat ?? 20) == p ? ' selected' : ''}>${p}%</option>`).join('')}</select></div>
        <div class="dong-so tick"><b>C15</b><label for="ts-giam30">Giảm 30%: năm 2026, 2027 và doanh thu năm không quá 10 tỷ đồng</label><input id="ts-giam30" type="checkbox"${luu.giam30 ? ' checked' : ''}></div>
      </form>
      <div class="bang"><h3>Kết quả</h3><div id="ts-kq"></div></div>
    </div>`
  const form = khu.querySelector('#ts-form'), kq = khu.querySelector('#ts-kq')
  function capNhat() {
    const v = { thueSuat: Number(form.querySelector('#ts-thueSuat').value), giam30: form.querySelector('#ts-giam30').checked }
    for (const [m] of O_NHAP) v[m] = doc(form.querySelector('#ts-' + m).value)
    try { localStorage.setItem(KHOA, JSON.stringify(v)) } catch {}
    const r = tinh(v)
    const dong = (m, t, x, lop = '') => `<div class="dong-so ${lop}"><b>${m}</b><span>${t}</span><output>${so(x)}</output></div>`
    const nhac = []
    if (r.lo) nhac.push(`Lỗ tính thuế ${so(r.lo)}, được chuyển tối đa 05 năm liên tục.`)
    if (r.loConLai > 0) nhac.push(`Lỗ cũ còn ${so(r.loConLai)} chuyển tiếp nếu chưa quá 05 năm.`)
    if (v.C5 > r.tranQuy) nhac.push(`Quỹ KH&CN bị giới hạn ở ${so(r.tranQuy)} (20% thu nhập tính thuế).`)
    if (v.G < r.C17 * .8) nhac.push(`Đã tạm nộp dưới 80% thuế quyết toán, có thể phát sinh tiền chậm nộp.`)
    kq.innerHTML = dong('A1', 'Lợi nhuận kế toán', v.A1) + dong('B1', 'Cộng điều chỉnh tăng', r.B1) + dong('B8', 'Trừ điều chỉnh giảm', r.B8)
      + dong('B13', 'Thu nhập chịu thuế', r.B13, 'tong') + dong('C2', 'Trừ thu nhập miễn thuế', v.C2) + dong('C3', 'Trừ lỗ chuyển kỳ này', r.C3)
      + dong('C4', 'Thu nhập tính thuế', r.C4, 'tong') + dong('C5', 'Trừ Quỹ KH&CN', r.C5) + dong('C9', `Thuế theo mức ${v.thueSuat}%`, r.C9, 'tong')
      + dong('C10', 'Trừ ưu đãi', v.C10) + dong('C16', 'Trừ thuế nước ngoài, Hiệp định', v.C16) + dong('C15', 'Trừ giảm 30%', r.C15)
      + dong('C17', 'Thuế phải nộp', r.C17, 'tong') + dong('G', 'Trừ thuế đã tạm nộp', v.G)
      + dong('I', r.I < 0 ? 'Nộp thừa' : 'Còn phải nộp', Math.abs(r.I), 'cuoi')
      + nhac.map(n => `<p class="canh">${n}</p>`).join('')
  }
  form.addEventListener('input', capNhat)
  // Rời ô nhập thì thêm dấu chấm ngăn cách hàng nghìn
  form.addEventListener('focusout', e => { if (e.target.inputMode === 'numeric') e.target.value = so(doc(e.target.value)) })
  form.addEventListener('submit', e => e.preventDefault())
  capNhat()
}
