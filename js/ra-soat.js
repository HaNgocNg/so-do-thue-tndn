// ra-soat.js: màn hình "Review guide". Nội dung nằm trong data/ra-soat.json.
import { hoSo, luu } from './ho-so.js'
import { boDau } from './tim-kiem.js'

export function taoRaSoat(khu, { dl, danhBa, an, moCa, locCa }) {
  const rs = dl.raSoat, tv = dl.dieuChinh
  const TAB = { buoc: 'Steps', 'so-cai': 'Ledger', 'co-so': 'Assertions', 'doi-chieu': 'Reconciliations', luat: 'Law coverage' }
  let tab = 'buoc', q = ''
  const ca = ds => ds?.length ? `<div class="the">${ds.map(i => `<button data-ca="${i}"><b>${an(tv[i].m)}</b> ${an(danhBa.get(i).n.title)}</button>`).join('')}</div>` : ''
  const ul = ds => `<ul>${ds.map(x => `<li>${an(x)}</li>`).join('')}</ul>`
  const VE = {
    buoc: () => `<p class="dan">Twelve steps, in the order a tax review is normally done. Tick a step when it is finished.</p><ol class="buoc">${rs.buoc.map((b, i) => `<li><label class="tick-b"><input type="checkbox" data-buoc="${i}"${hoSo.buoc[i] ? ' checked' : ''}><span><b>${an(b.ten)}</b><small lang="vi">${an(b.vi)}</small></span></label><p>${an(b.muc)}</p>${ul(b.lam)}<p><b>Result:</b> ${an(b.kq)}</p>${ca(b.ca)}</li>`).join('')}</ol>`,
    'so-cai': () => {
      const w = boDau(q).split(/\s+/).filter(Boolean), co = rs.soCai.filter(s => w.every(x => boDau([s.tk, s.ten, s.vi, ...s.loc, ...s.co].join(' ')).includes(x)))
      return `<p class="dan">Open the account, apply the filters, look for the red flags, then open the linked cases.</p>
      <label class="tim-tk">Account or word<input type="search" id="rs-q" value="${an(q)}" placeholder="642, stock, related party…"></label><div id="rs-ds">${dsTk(co)}</div>`
    },
    'co-so': () => `<p class="dan">Assertions are what an auditor tests. For tax, expenses are mostly at risk of being overstated (occurrence) and income of being understated (completeness).</p><div class="luoi">${rs.coSo.map(c => `<article><h3>${an(c.ten)}<small lang="vi">${an(c.vi)}</small></h3><p>${an(c.nghia)}</p><p><b>For tax:</b> ${an(c.thue)}</p><p><b>Test:</b> ${an(c.cach)}</p><button data-as="${c.ma}">${Object.values(tv).filter(d => d.as?.includes(c.ma)).length} cases</button></article>`).join('')}</div>`,
    'doi-chieu': () => `<p class="dan">Two independent numbers should agree. The gap points to the adjustment.</p>${rs.doiChieu.map(d => `<article class="dc"><h3>${an(d.ten)}</h3><div class="xy"><span>${an(d.x)}</span><b aria-label="compared with">↔</b><span>${an(d.y)}</span></div><p>Usual causes: ${an(d.giai)}</p>${ca(d.ca)}</article>`).join('')}`,
    luat: () => {
      const m = rs.phuLuat.flatMap(g => g.muc)
      return `<p class="dan">Checks that the library misses no clause. ${m.length} provisions: ${m.filter(x => x.ca.length).length} lead to at least one case and ${m.filter(x => !x.ca.length).length} need no adjustment of their own, with the reason shown. This covers the texts in the Project, not rules issued later.</p>${rs.phuLuat.map(g => `<h3>${an(g.nhom)}</h3>${g.muc.map(x => `<div class="pl"><b>${an(x.ref)}</b><div><span>${an(x.ten)}</span>${x.ly ? `<p>${an(x.ly)}</p>` : ca(x.ca)}</div></div>`).join('')}`).join('')}`
    },
  }
  const dsTk = co => co.map(s => `<details class="ca"><summary><b class="mca">${an(s.tk)}</b><span class="tca">${an(s.ten)}<small lang="vi">${an(s.vi)}</small></span></summary><div class="ruot"><h4>Filters</h4>${ul(s.loc)}<h4>Red flags</h4>${ul(s.co)}<h4>Cases</h4>${ca(s.ca)}</div></details>`).join('') || '<p>No account matches.</p>'
  function ve() {
    khu.innerHTML = `<h2>Review guide</h2><div class="tab" role="group" aria-label="Sections">${Object.entries(TAB).map(([k, t]) => `<button data-tab="${k}" aria-pressed="${k === tab}">${t}</button>`).join('')}</div><div class="nd">${VE[tab]()}</div>`
  }
  khu.addEventListener('click', e => {
    const t = e.target.closest('[data-tab]'), c = e.target.closest('[data-ca]'), a = e.target.closest('[data-as]')
    if (t) { tab = t.dataset.tab; ve(); khu.scrollTop = 0; khu.querySelector(`[data-tab="${tab}"]`).focus() } else if (c) moCa(c.dataset.ca); else if (a) locCa('as', a.dataset.as)
  })
  khu.addEventListener('change', e => { const i = e.target.dataset?.buoc; if (i != null) { hoSo.buoc[i] = e.target.checked; luu() } })
  khu.addEventListener('input', e => {
    if (e.target.id !== 'rs-q') return
    q = e.target.value
    const w = boDau(q).split(/\s+/).filter(Boolean)
    khu.querySelector('#rs-ds').innerHTML = dsTk(rs.soCai.filter(s => w.every(x => boDau([s.tk, s.ten, s.vi, ...s.loc, ...s.co].join(' ')).includes(x))))
  })
  ve()
}
