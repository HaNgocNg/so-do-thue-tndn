// app.js: điểm bắt đầu. Tải dữ liệu, rồi nối các phần của trang với nhau.
import { taiDuLieu } from './du-lieu.js'
import { taoSoDo, LOP_DAU } from './so-do.js'
import { taoThuSo } from './thu-so.js'
import { batDauGhiChu, veGhiChu } from './ghi-chu.js'

const $ = id => document.getElementById(id)
// Đổi ký tự đặc biệt trước khi ghép vào HTML, để dữ liệu không thể chèn code vào trang
const an = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
// Bỏ dấu để gõ "lai vay" vẫn tìm ra "lãi vay"
const boDau = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase()

// Dải công thức: [dấu, nhãn, id nhánh, là kết quả?]
const CONG_THUC = {
  xuoi: [['', 'Revenue', 'f-dt'], ['−', 'Deductible expenses', 'f-cp'], ['+', 'Other income', 'f-tnk'], ['=', 'Taxable income', 'f-tnct', 1],
    ['−', 'Exempt income', 'f-mt'], ['−', 'Losses', 'f-lo'], ['=', 'Assessable income', 'f-tntt', 1], ['−', 'S&amp;T Fund', 'f-quy'], ['×', 'Tax rate', 'f-ts'],
    ['−', 'Incentives', 'f-ud'], ['−', 'Foreign tax credit', 'f-nn'], ['−', '30% reduction', 'f-g30'], ['=', 'CIT payable', 'f-root', 1]],
  nguoc: [['', 'A1 Accounting profit', 'r-a1'], ['+', 'B1 Increases', 'r-b1'], ['−', 'B8 Decreases', 'r-b8'], ['=', 'B13 Taxable income', 'r-b13', 1],
    ['−', 'C2 Exempt income', 'r-c2'], ['−', 'C3 Losses', 'r-c3'], ['=', 'C4 Assessable income', 'r-c4', 1], ['−', 'C5 S&amp;T Fund', 'r-c5'], ['×', 'Tax rate', 'r-c9'],
    ['−', 'C10 Incentives', 'r-c10'], ['−', 'C15 30% reduction', 'r-c15'], ['−', 'C16 Foreign tax', 'r-c16'], ['=', 'C17 CIT payable', 'r-c17', 1], ['−', 'G Provisional CIT', 'r-g'], ['=', 'I Balance', 'r-i', 1]],
}

const dl = await taiDuLieu()
$('nguon').textContent = dl.nguon

// Lập danh bạ: id -> nhánh, cha, thuộc sơ đồ nào, và các nhánh trỏ tới nó
const danhBa = new Map()
const ghi = (n, so, cha) => { danhBa.set(n.id, { n, so, cha, toi: [] }); n.children?.forEach(c => ghi(c, so, n.id)) }
ghi(dl.xuoi, 'xuoi'); ghi(dl.nguoc, 'nguoc')
for (const [id, m] of danhBa) m.n.links?.forEach(l => danhBa.get(l)?.toi.push(id))
const vanBan = new Map(dl.vanBan.map(v => [v.code, v]))

const soDo = taoSoDo($('khung'), $('lop'), $('day'), id => chon(id, false))
let man = '', idHienTai = '', kieu = 'so-do'
const hep = () => matchMedia('(max-width:900px)').matches

// ---------- Chuyển màn hình ----------
function moMan(ten, id) {
  const laSoDo = ten === 'xuoi' || ten === 'nguoc'
  document.querySelectorAll('nav button').forEach(b => b.dataset.man === ten ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'))
  $('man-so-do').hidden = $('cong-thuc').hidden = !laSoDo
  $('man-thu-so').hidden = ten !== 'thu-so'
  $('man-van-ban').hidden = ten !== 'van-ban'
  if (laSoDo && man !== ten) {
    $('cong-thuc').innerHTML = CONG_THUC[ten].map(([d, t, i, kq]) => `${d ? `<span>${d}</span>` : ''}<button data-toi="${i}"${kq ? ' class="kq"' : ''}>${t}</button>`).join('')
    $('cong-thuc').scrollLeft = 0
    soDo.hien(dl[ten])
  }
  man = ten
  if (laSoDo) {
    if (id) chon(id, true)
    else { idHienTai = dl[ten].id; veChiTiet(idHienTai); $('chi-tiet').classList.remove('mo') }
    if (kieu === 'dan-y') veDanY()
  }
}

// ---------- Chọn một nhánh ----------
function chon(id, nhay = true) {
  const m = danhBa.get(id)
  if (!m) return
  if (man !== m.so) return moMan(m.so, id)
  idHienTai = id
  veChiTiet(id)
  $('chi-tiet').classList.add('mo')
  const che = hep() ? $('chi-tiet').offsetHeight : 0     // phần sơ đồ bị tấm chi tiết che
  nhay || che ? soDo.toiNhanh(id, che) : soDo.toMau(id)
  if (kieu === 'dan-y') veDanY()
  history.replaceState(null, '', '#' + id)               // để gửi link tới đúng nhánh
}

// ---------- Bảng chi tiết ----------
function duongDan(id) { const d = []; let c = danhBa.get(id).cha; while (c) { d.unshift(danhBa.get(c).n.title); c = danhBa.get(c).cha } return d.join(' › ') }
const nutToi = id => { const m = danhBa.get(id); return m ? `<button data-toi="${id}">${an(m.n.title)}</button>` : '' }

function veChiTiet(id) {
  const { n, so, toi } = danhBa.get(id), khu = $('chi-tiet')
  const khac = [...new Set([...(n.links || []), ...toi])]
  const cungSo = khac.filter(i => danhBa.get(i)?.so === so), kiaSo = khac.filter(i => danhBa.get(i) && danhBa.get(i).so !== so)
  khu.innerHTML = `
    <button class="dong" aria-label="Close">×</button>
    <p class="duong">${an(duongDan(id))}</p>
    <h2>${an(n.title)}</h2>
    ${n.title_vi ? `<p class="goc" lang="vi">${an(n.title_vi)}</p>` : ''}
    ${n.formula ? `<p class="ct">${an(n.formula)}</p>` : ''}
    ${n.form ? `<p class="ma">CIT return item: <b>${an(n.form)}</b></p>` : ''}
    ${n.law?.length ? `<h3>Legal basis</h3>${n.law.map(l => { const v = vanBan.get(l.doc); return `<div class="luat"><b>${an(v?.short)}, ${an(l.ref)}</b>${v?.in_project ? '' : `<span class="ngoai">Outside the Project, check the original</span>`}<p>${an(l.text)}</p></div>` }).join('')}` : ''}
    ${n.example ? `<h3>Example</h3><p class="kn">${an(n.example)}</p>` : ''}
    ${n.note ? `<h3>Practical note (not part of the legal text)</h3><p class="kn">${an(n.note)}</p>` : ''}
    ${kiaSo.length ? `<h3>${so === 'xuoi' ? 'Adjustments from profit' : 'Rules in the top-down map'}</h3><div class="ds">${kiaSo.map(nutToi).join('')}</div>` : ''}
    ${cungSo.length ? `<h3>Related</h3><div class="ds">${cungSo.map(nutToi).join('')}</div>` : ''}
    ${n.children?.length ? `<h3>Includes</h3><div class="ds">${n.children.map(c => nutToi(c.id)).join('')}</div>` : ''}`
  khu.scrollTop = 0
  khu.querySelector('.dong').onclick = () => khu.classList.remove('mo')
  veGhiChu(khu, id)
}

// ---------- Dàn ý ----------
const moDanY = new Set()
function veDanY() {
  let c = danhBa.get(idHienTai)?.cha
  while (c) { moDanY.add(c); c = danhBa.get(c).cha }
  moDanY.add(dl[man].id)
  const ve = n => `<li><div class="hang${n.id === idHienTai ? ' chon' : ''}">${n.children?.length ? `<button class="mui" data-mui="${n.id}" aria-expanded="${moDanY.has(n.id)}" aria-label="Expand or collapse ${an(n.title)}">${moDanY.has(n.id) ? '−' : n.children.length}</button>` : '<span class="mui"></span>'}<button class="ten" data-toi="${n.id}">${n.sign ? `<span class="dau ${LOP_DAU[n.sign]}">${n.sign}</span>` : ''}<span>${an(n.title)}</span></button></div>${moDanY.has(n.id) && n.children?.length ? `<ul>${n.children.map(ve).join('')}</ul>` : ''}</li>`
  $('dan-y').innerHTML = `<ul>${ve(dl[man])}</ul>`
}
$('dan-y').addEventListener('click', e => {
  const b = e.target.closest('[data-mui]')
  if (b) { const i = b.dataset.mui; moDanY.has(i) ? moDanY.delete(i) : moDanY.add(i); veDanY(); $('dan-y').querySelector(`[data-mui="${i}"]`)?.focus() }
})
$('nut-kieu').onclick = () => {
  kieu = kieu === 'so-do' ? 'dan-y' : 'so-do'
  const dy = kieu === 'dan-y'
  $('khung').hidden = dy; $('dan-y').hidden = !dy
  for (const i of ['nut-to', 'nut-nho']) $(i).hidden = dy
  $('nut-kieu').textContent = dy ? 'Map' : 'Outline'
  dy ? veDanY() : soDo.toiNhanh(idHienTai)
}
$('nut-mo').onclick = () => { if (kieu === 'dan-y') { danhBa.forEach((m, i) => m.so === man && moDanY.add(i)); veDanY() } else soDo.moHet() }
$('nut-gon').onclick = () => { idHienTai = dl[man].id; $('chi-tiet').classList.remove('mo'); veChiTiet(idHienTai); moDanY.clear(); kieu === 'dan-y' ? veDanY() : soDo.thuGon() }
$('nut-to').onclick = soDo.phongTo
$('nut-nho').onclick = soDo.thuNho

// ---------- Tìm kiếm ----------
const khoTim = [...danhBa].map(([id, { n, so }]) => ({ id, so, ten: boDau(n.title + ' ' + (n.title_vi || '')), het: boDau([n.title, n.title_vi, n.form, n.formula, n.note, n.example, ...(n.law || []).flatMap(l => [vanBan.get(l.doc)?.short, l.ref, l.text])].filter(Boolean).join(' ')) }))
function tim() {
  const q = boDau($('o-tim').value.trim()), kq = $('kq-tim')
  kq.hidden = !q
  if (!q) return
  const tu = q.split(/\s+/)
  // Ưu tiên: đúng cụm trong tên, rồi đúng cụm trong nội dung, rồi có đủ các từ
  const diem = d => d.ten.includes(q) ? 3 : d.het.includes(q) ? 2 : tu.every(t => d.het.includes(t)) ? 1 : 0
  const ra = khoTim.map(d => ({ ...d, p: diem(d) })).filter(d => d.p).sort((a, b) => b.p - a.p)
  kq.innerHTML = ra.slice(0, 30).map(d => `<li><button data-toi="${d.id}">${an(danhBa.get(d.id).n.title)}<small>${d.so === 'xuoi' ? 'Top-down' : 'From profit'}</small></button></li>`).join('') || '<li><p>No matching branch. Try a shorter term.</p></li>'
}
$('o-tim').addEventListener('input', tim)
$('o-tim').addEventListener('focus', tim)
document.addEventListener('keydown', e => { if (e.key === 'Escape') $('kq-tim').hidden = true })

// ---------- Văn bản ----------
const demDan = new Map()
danhBa.forEach(({ n }) => n.law?.forEach(l => demDan.set(l.doc, (demDan.get(l.doc) || 0) + 1)))
const theVb = v => `<div class="vb"><b>${an(v.name)}</b><p>${an(v.summary)} Cited ${demDan.get(v.code) || 0} times.${v.url ? ` <a href="${an(v.url)}" target="_blank" rel="noopener">View source</a>` : ''}</p></div>`
$('man-van-ban').innerHTML = `<h2>Legal sources</h2>
  <p>Reviewed on 25 December 2026. Texts are summaries translated for study and reference. The Vietnamese originals prevail.</p>
  <h3>In the Project</h3>${dl.vanBan.filter(v => v.in_project).map(theVb).join('')}
  <h3>Outside the Project, from public sources</h3>${dl.vanBan.filter(v => !v.in_project).map(theVb).join('')}
  <h3>Still missing</h3>
  <div class="vb"><b>Laws amending Law 67/2025</b><p>Laws 116, 127, 133, 141 and 143/2025/QH15, and Law 09/2026/QH16, as cited by Decree 441.</p></div>
  <div class="vb"><b>Original texts of Decree 141/2026, Decree 252/2026 and Circular 89/2026</b><p>Secondary sources are used for now.</p></div>
  <div class="vb"><b>Decree 96/2026, rules on provisions and depreciation, the Civil Code</b><p>Needed for incentivised locations, provision levels and the interest rate cap.</p></div>`

// ---------- Bấm vào bất kỳ nút nào có data-toi thì tới nhánh đó ----------
document.addEventListener('click', e => {
  const b = e.target.closest('[data-toi]')
  if (b) { $('kq-tim').hidden = true; chon(b.dataset.toi) }
  else if (!e.target.closest('.tim')) $('kq-tim').hidden = true
})
document.querySelectorAll('nav button').forEach(b => b.onclick = () => { moMan(b.dataset.man); history.replaceState(null, '', '#' + (danhBa.has(idHienTai) && /xuoi|nguoc/.test(man) ? idHienTai : man)) })

taoThuSo($('man-thu-so'))
batDauGhiChu(() => idHienTai && veChiTiet(idHienTai))

// ---------- Mở đúng chỗ theo phần # trên địa chỉ ----------
function theoDiaChi() {
  const h = location.hash.slice(1)
  if (danhBa.has(h)) moMan(danhBa.get(h).so, h)
  else moMan(['thu-so', 'van-ban', 'nguoc'].includes(h) ? h : 'xuoi')
}
addEventListener('hashchange', theoDiaChi)
await document.fonts.ready     // chờ phông chữ để đo chiều cao cho đúng
theoDiaChi()
