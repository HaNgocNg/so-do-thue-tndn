// app.js: điểm bắt đầu. Tải dữ liệu, rồi nối các phần của trang với nhau.
import { taiDuLieu } from './du-lieu.js'
import { taoSoDo, LOP_DAU } from './so-do.js'
import { taoThuSo } from './thu-so.js'
import { taoHoiDap } from './hoi-dap.js'
import { lamKho, timCum } from './tim-kiem.js'
import { THUE, SO_DO } from './thue.js'
import { batDauGhiChu, veGhiChu } from './ghi-chu.js'

const $ = id => document.getElementById(id)
// Đổi ký tự đặc biệt trước khi ghép vào HTML, để dữ liệu không thể chèn code vào trang
const an = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))

const dl = await taiDuLieu()
$('nguon').textContent = dl.nguon

// Lập danh bạ: id -> nhánh, cha, thuộc sơ đồ nào, và các nhánh trỏ tới nó
const danhBa = new Map()
const ghi = (n, so, cha) => { danhBa.set(n.id, { n, so, cha, toi: [] }); n.children?.forEach(c => ghi(c, so, n.id)) }
for (const so in SO_DO) ghi(dl[so], so)
for (const [id, m] of danhBa) m.n.links?.forEach(l => danhBa.get(l)?.toi.push(id))
const vanBan = new Map(dl.vanBan.map(v => [v.code, v]))

const soDo = taoSoDo($('khung'), $('lop'), $('day'), id => chon(id, false))
let man = '', thue = 'cit', idHienTai = '', kieu = 'so-do'
const hep = () => matchMedia('(max-width:900px)').matches

// ---------- Công thức ----------
const NHAN_MAN = { 'thu-so': 'Calculator', 'hoi-dap': 'Ask AI', 'van-ban': 'Sources' }
const nhanMan = m => SO_DO[m]?.nhan || NHAN_MAN[m]
function veCongThuc(ten) {
  const { cong_thuc, kieu } = SO_DO[ten], khu = $('cong-thuc')
  const o = x => typeof x === 'string' ? `<span>${an(x)}</span>` : `<button data-toi="${x[1]}"${x[2] ? ' class="kq"' : ''}>${an(x[0])}</button>`
  khu.className = kieu
  khu.innerHTML = (kieu === 'xep' ? '<button id="nut-ct" aria-expanded="true">Hide formula</button>' : '') + cong_thuc.map(d => `<div class="dong-ct">${d.map(o).join('')}</div>`).join('')
  khu.scrollLeft = 0
  if ($('nut-ct')) $('nut-ct').onclick = () => gapCongThuc(!khu.classList.contains('gon'))
}
function gapCongThuc(gon) {
  $('cong-thuc').classList.toggle('gon', gon)
  $('nut-ct').textContent = gon ? 'Show full formula' : 'Hide formula'
  $('nut-ct').setAttribute('aria-expanded', !gon)
}
const toCongThuc = () => $('cong-thuc').querySelectorAll('[data-toi]').forEach(b => b.classList.toggle('dang', b.dataset.toi === idHienTai))

// ---------- Chuyển màn hình ----------
function veMenu() {
  $('chon-thue').innerHTML = Object.entries(THUE).map(([k, t]) => `<button data-thue="${k}" title="${an(t.day_du)}" aria-pressed="${k === thue}">${t.ten}</button>`).join('')
  $('menu').innerHTML = [...THUE[thue].man, 'hoi-dap', 'van-ban'].map(m => `<button data-man="${m}"${m === man ? ' aria-current="page"' : ''}>${nhanMan(m)}</button>`).join('')
}
function moMan(ten, id) {
  const laSoDo = ten in SO_DO, doi = man !== ten
  if (laSoDo) thue = SO_DO[ten].thue
  else if (ten === 'thu-so') thue = 'cit'
  man = ten
  veMenu()
  $('man-so-do').hidden = $('cong-thuc').hidden = !laSoDo
  for (const m of ['thu-so', 'hoi-dap', 'van-ban']) $('man-' + m).hidden = ten !== m
  if (!laSoDo) return
  if (doi) { veCongThuc(ten); soDo.hien(dl[ten]) }
  if (id) chon(id, true)
  else { idHienTai = dl[ten].id; veChiTiet(idHienTai); $('chi-tiet').classList.remove('mo'); toCongThuc() }
  if (kieu === 'dan-y') veDanY()
}

// ---------- Chọn một nhánh ----------
function chon(id, nhay = true) {
  const m = danhBa.get(id)
  if (!m) return
  if (man !== m.so) return moMan(m.so, id)
  idHienTai = id
  if (hep() && $('nut-ct')) gapCongThuc(true)           // màn hình nhỏ: nhường chỗ cho sơ đồ
  toCongThuc()
  veChiTiet(id)
  $('chi-tiet').classList.add('mo')
  const che = hep() ? $('chi-tiet').offsetHeight : 0     // phần sơ đồ bị tấm chi tiết che
  nhay || che ? soDo.toiNhanh(id, che) : soDo.toMau(id)
  if (kieu === 'dan-y') veDanY()
  history.replaceState(null, '', '#' + id)               // để gửi link tới đúng nhánh
}

// ---------- Bảng chi tiết ----------
function duongDan(id) { const d = []; let c = danhBa.get(id).cha; while (c) { d.unshift(danhBa.get(c).n.title); c = danhBa.get(c).cha } return d.join(' › ') }
const nhanSo = so => so === 'vat' ? 'VAT' : 'CIT, ' + SO_DO[so].nhan.toLowerCase()
const nutToi = (id, ghiSo) => { const m = danhBa.get(id); return m ? `<button data-toi="${id}">${an(m.n.title)}${ghiSo ? `<small>${nhanSo(m.so)}</small>` : ''}</button>` : '' }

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
    ${n.form ? `<p class="ma">${SO_DO[so].goc}: <b>${an(n.form)}</b></p>` : ''}
    ${n.law?.length ? `<h3>Legal basis</h3>${n.law.map(l => { const v = vanBan.get(l.doc); return `<div class="luat"><b>${an(v?.short)}, ${an(l.ref)}</b>${v?.in_project ? '' : `<span class="ngoai">Outside the Project, check the original</span>`}<p>${an(l.text)}</p></div>` }).join('')}` : ''}
    ${n.example ? `<h3>Example</h3><p class="kn">${an(n.example)}</p>` : ''}
    ${n.note ? `<h3>Practical note (not part of the legal text)</h3><p class="kn">${an(n.note)}</p>` : ''}
    ${kiaSo.length ? `<h3>In other maps</h3><div class="ds">${kiaSo.map(i => nutToi(i, true)).join('')}</div>` : ''}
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
const khoTim = lamKho(danhBa, vanBan)
function tim() {
  const cau = $('o-tim').value.trim(), kq = $('kq-tim')
  kq.hidden = !cau
  if (!cau) return
  kq.innerHTML = timCum(khoTim, cau).slice(0, 30).map(d => `<li><button data-toi="${d.id}">${an(danhBa.get(d.id).n.title)}<small>${nhanSo(d.so)}</small></button></li>`).join('') || '<li><p>No matching branch. Try a shorter term, or use Ask AI.</p></li>'
}
$('o-tim').addEventListener('input', tim)
$('o-tim').addEventListener('focus', tim)
document.addEventListener('keydown', e => { if (e.key === 'Escape') $('kq-tim').hidden = true })

// ---------- Văn bản ----------
const demDan = new Map()
danhBa.forEach(({ n }) => n.law?.forEach(l => demDan.set(l.doc, (demDan.get(l.doc) || 0) + 1)))
const theVb = v => `<div class="vb"><b>${an(v.name)}</b><p>${an(v.summary)} Cited ${demDan.get(v.code) || 0} times.${v.url ? ` <a href="${an(v.url)}" target="_blank" rel="noopener">View source</a>` : ''}</p></div>`
$('man-van-ban').innerHTML = `<h2>Legal sources</h2>
  <p>Reviewed on 27 December 2026. Texts are summaries translated for study and reference. The Vietnamese originals prevail.</p>
  <h3>In the Project</h3>${dl.vanBan.filter(v => v.in_project).map(theVb).join('')}
  <h3>Outside the Project, from public sources</h3>${dl.vanBan.filter(v => !v.in_project).map(theVb).join('')}
  <h3>Still missing</h3>
  <div class="vb"><b>Laws amending Law 67/2025</b><p>Laws 116, 127, 133, 141 and 143/2025/QH15, and Law 09/2026/QH16, as cited by Decree 441.</p></div>
  <div class="vb"><b>Law 149/2025 and Decree 359/2025 on VAT</b><p>In force since 1 January 2026. Secondary sources are used for now.</p></div>
  <div class="vb"><b>Original texts of Decree 141/2026, Decree 252/2026, Circular 91/2026 and Form 03/TNDN</b><p>Secondary sources are used for now, or only mentioned.</p></div>
  <div class="vb"><b>Decree 96/2026 and the Civil Code</b><p>Needed for incentivised locations and the interest rate cap.</p></div>`

// ---------- Bấm vào bất kỳ nút nào có data-toi thì tới nhánh đó ----------
document.addEventListener('click', e => {
  const b = e.target.closest('[data-toi]')
  if (b) { $('kq-tim').hidden = true; chon(b.dataset.toi) }
  else if (!e.target.closest('.tim')) $('kq-tim').hidden = true
})
const ghiDiaChi = () => history.replaceState(null, '', '#' + (man in SO_DO ? idHienTai : man))
$('menu').addEventListener('click', e => { const b = e.target.closest('[data-man]'); if (b) { moMan(b.dataset.man); ghiDiaChi() } })
// Đổi sắc thuế: mở sơ đồ đầu tiên của sắc thuế đó
$('chon-thue').addEventListener('click', e => { const b = e.target.closest('[data-thue]'); if (b) { moMan(THUE[b.dataset.thue].man[0]); ghiDiaChi() } })

taoThuSo($('man-thu-so'))
taoHoiDap($('man-hoi-dap'), { kho: khoTim, danhBa, an, nhan: nhanSo })
batDauGhiChu(() => idHienTai && veChiTiet(idHienTai))

// ---------- Mở đúng chỗ theo phần # trên địa chỉ ----------
function theoDiaChi() {
  const h = location.hash.slice(1)
  if (danhBa.has(h)) moMan(danhBa.get(h).so, h)
  else moMan(h in SO_DO || h in NHAN_MAN ? h : 'xuoi')
}
addEventListener('hashchange', theoDiaChi)
await document.fonts.ready     // chờ phông chữ để đo chiều cao cho đúng
theoDiaChi()
