// dieu-chinh.js: màn hình "Adjustments", thư viện mọi khoản điều chỉnh từ lợi nhuận kế toán sang thu nhập tính thuế.
import { hoSo, khiDoi, themDong, datTrangThai, TRANG_THAI } from './ho-so.js'
import { boDau } from './tim-kiem.js'

export const TINH_CHAT = { P: 'Permanent', T: 'Timing', E: 'Depends' }
export const RUI_RO = { H: 'High risk', M: 'Medium risk', L: 'Low risk' }
export const CO_SO = { O: 'Occurrence', C: 'Completeness', A: 'Accuracy', CO: 'Cut-off', CL: 'Classification', E: 'Existence', R: 'Rights and obligations', V: 'Valuation', P: 'Presentation' }

// Phần "hồ sơ soát xét" của một khoản, dùng chung cho thư viện và bảng chi tiết của sơ đồ
export function veHoSo(d, an) {
  const muc = (t, x) => x ? `<dt>${t}</dt><dd>${an(x)}</dd>` : ''
  return `<dl class="hs">${muc('Why books and tax differ', d.why)}${muc('How to calculate', d.calc)}${muc('Accounts', d.gl)}${muc('How to find it in the ledger', d.scan)}${muc('Documents', d.docs)}
    ${muc('Assertions at risk', d.as?.map(a => CO_SO[a]).join(', '))}${muc('Watch out', d.trap)}${d.rev ? muc('Reverses in', d.rev) : ''}</dl>`
}

export function taoDieuChinh(khu, { dl, danhBa, vanBan, an, moMan }) {
  const tv = dl.dieuChinh, loc = { hop: '', tc: '', tt: '', rr: '', as: '', q: '' }
  const nhom = new Map()
  for (const id in tv) { const g = tv[id].g; nhom.has(g) || nhom.set(g, []); nhom.get(g).push(id) }
  const hop = id => tv[id].box.match(/^[A-Z]\d*/)[0], HOP = ['B2', 'B3', 'B4', 'B5', 'B6', 'B7', 'B9', 'B10', 'B11', 'B12']
  const chu = new Map(Object.keys(tv).map(id => { const n = danhBa.get(id).n, d = tv[id]; return [id, boDau([d.m, n.title, n.title_vi, d.why, d.gl, d.scan, d.docs, d.calc].join(' '))] }))
  const chon = (k, nhan, ds) => `<label>${nhan}<select data-loc="${k}"><option value="">All</option>${ds.map(([v, t]) => `<option value="${v}">${t}</option>`).join('')}</select></label>`
  khu.innerHTML = `
    <h2>Adjustment library</h2>
    <p>Every known difference between accounting profit and taxable income, with the rule, the ledger screen and the evidence. Mark each one so nothing is left unchecked. Codes such as B4.12 are this library's own numbering inside box B4.</p>
    <div class="tien-do"><div><b id="dc-dem"></b><span id="dc-con"></span></div><progress id="dc-thanh" max="${Object.keys(tv).length}" aria-label="Cases checked"></progress></div>
    <div class="loc">
      <label class="rong">Search<input type="search" data-loc="q" placeholder="car, 335, lãi vay…"></label>
      ${chon('hop', 'Return box', [...HOP.map(h => [h, h]), ['sau', 'C to G']])}
      ${chon('tc', 'Nature', Object.entries(TINH_CHAT))}
      ${chon('rr', 'Risk', Object.entries(RUI_RO).map(([k, t]) => [k, t.replace(' risk', '')]))}
      ${chon('as', 'Assertion', Object.entries(CO_SO))}
      ${chon('tt', 'Status', [['chua', TRANG_THAI['']], ...Object.entries(TRANG_THAI).slice(1)])}
    </div>
    <div id="dc-ds"></div>`
  const $ = s => khu.querySelector(s), ds = $('#dc-ds')

  const hopLe = id => {
    const d = tv[id], t = hoSo.tt[id] || 'chua'
    return (!loc.hop || (loc.hop === 'sau' ? d.box[0] !== 'B' : hop(id) === loc.hop)) && (!loc.tc || d.nat === loc.tc) && (!loc.rr || d.risk === loc.rr)
      && (!loc.as || d.as?.includes(loc.as)) && (!loc.tt || t === loc.tt) && (!loc.q || boDau(loc.q).split(/\s+/).every(w => chu.get(id).includes(w)))
  }
  const nhanTt = id => { const t = hoSo.tt[id] || ''; return `<span class="tt tt-${t || 'chua'}">${TRANG_THAI[t]}</span>` }
  function ve(moId) {
    let ra = '', dem = 0
    for (const [g, ids] of nhom) {
      const co = ids.filter(hopLe)
      if (!co.length) continue
      dem += co.length
      const p = danhBa.get(g), cha = /^r-g\d$/.test(g) ? 'B4. ' : ''
      ra += `<h3>${an(cha + p.n.title)}</h3>` + co.map(id => {
        const n = danhBa.get(id).n, d = tv[id]
        return `<details class="ca" id="ca-${id}" data-id="${id}"><summary><b class="mca">${an(d.m)}</b><span class="tca">${an(n.title)}<small lang="vi">${an(n.title_vi)}</small></span><span class="nh"><span class="ct-${d.nat}">${TINH_CHAT[d.nat]}</span>${d.risk === 'H' ? '<span class="rr">High risk</span>' : ''}${nhanTt(id)}</span></summary></details>`
      }).join('')
    }
    ds.innerHTML = ra || '<p>No case matches. Clear a filter or try another word.</p>'
    if (moId) { const e = $('#ca-' + moId); if (e) { e.open = true; requestAnimationFrame(() => e.scrollIntoView({ block: 'start' })) } }
  }
  // Chỉ vẽ phần ruột khi mở ra, để trang nhẹ
  function veRuot(e) {
    const id = e.dataset.id, n = danhBa.get(id).n, d = tv[id]
    e.querySelector('.ruot')?.remove()
    const r = document.createElement('div'); r.className = 'ruot'
    r.innerHTML = `<div class="hanh">${/^B/.test(d.box) ? `<button class="chinh" data-them="${id}">Add to workpaper</button>` : ''}
        <label>Status<select data-tt="${id}">${Object.entries(TRANG_THAI).map(([k, t]) => `<option value="${k}"${(hoSo.tt[id] || '') === k ? ' selected' : ''}>${t}</option>`).join('')}</select></label>
        <button data-toi="${id}">Show on map</button></div>
      ${veHoSo(d, an)}
      ${n.example ? `<h4>Example</h4><p class="kn">${an(n.example)}</p>` : ''}
      ${n.law?.length ? `<h4>Legal basis</h4>${n.law.map(l => { const v = vanBan.get(l.doc); return `<div class="luat"><b>${an(v?.short)}, ${an(l.ref)}</b><p>${an(l.text)}</p>${v?.in_project ? '' : '<span class="ngoai">Outside the Project, check the original</span>'}</div>` }).join('')}` : ''}
      ${n.note ? `<h4>Practical note</h4><p>${an(n.note)}</p>` : ''}`
    e.append(r)
  }
  function demTienDo() {
    const tong = Object.keys(tv).length, xong = Object.keys(tv).filter(i => hoSo.tt[i]).length, rr = Object.keys(tv).filter(i => tv[i].risk === 'H' && !hoSo.tt[i]).length
    $('#dc-dem').textContent = `${xong} of ${tong} checked`
    $('#dc-con').textContent = rr ? `${rr} high-risk cases still open` : 'No high-risk case is open'
    $('#dc-thanh').value = xong
  }
  ds.addEventListener('toggle', e => { if (e.target.matches?.('.ca') && e.target.open) veRuot(e.target) }, true)
  khu.addEventListener('input', e => { const k = e.target.dataset?.loc; if (k) { loc[k] = e.target.value; ve() } })
  khu.addEventListener('change', e => { const id = e.target.dataset?.tt; if (id) datTrangThai(id, e.target.value) })
  khu.addEventListener('click', e => { const b = e.target.closest('[data-them]'); if (b) { themDong([{ ca: b.dataset.them, kieu: tv[b.dataset.them].nat === 'T' && /^B/.test(tv[b.dataset.them].rev || '') ? 'du' : 'tien' }]); moMan('to-tinh') } })
  khiDoi(() => { demTienDo(); ds.querySelectorAll('.ca').forEach(e => { e.querySelector('.tt').outerHTML = nhanTt(e.dataset.id); const s = e.querySelector('[data-tt]'); if (s) s.value = hoSo.tt[e.dataset.id] || '' }) })
  demTienDo(); ve()
  return {
    mo(id) { Object.keys(loc).forEach(k => loc[k] = ''); khu.querySelectorAll('[data-loc]').forEach(o => o.value = ''); ve(id) },
    locTheo(k, v) { Object.keys(loc).forEach(x => loc[x] = ''); khu.querySelectorAll('[data-loc]').forEach(o => o.value = ''); loc[k] = v; khu.querySelector(`[data-loc="${k}"]`).value = v; ve(); khu.scrollTop = 0 },
  }
}
