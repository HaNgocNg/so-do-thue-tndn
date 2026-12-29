// to-tinh.js: màn hình "Workpaper". Lợi nhuận kế toán + từng dòng điều chỉnh -> tờ khai 03/TNDN.
import { hoSo, luu, khiDoi, themDong, thayHoSo, so, docSo } from './ho-so.js'
import { tinh, congDong, dongRaChiTieu, soat, MAY_TINH } from './tinh-thue.js'

// Các ô nhập sau phần điều chỉnh: [mã, chỉ tiêu, nhãn, khoản liên quan]
const O_SAU = [
  ['B15', 'B15', 'Real estate part of taxable income (negative if loss)', 'r-d-1'],
  ['C2', 'C2', 'Tax-exempt income', 'r-c2-1'],
  ['loCu', 'C3a', 'Prior losses still within 5 years', 'r-c3a'],
  ['quy', 'C5', 'Planned S&T Fund appropriation', 'r-c5-1'],
  ['thueSuat', 'C7a', 'Tax rate', 'r-c9-1', [[20, '20%'], [17, '17%'], [15, '15%']]],
  ['tnUuDai', 'C10', 'Income enjoying incentives', 'r-c10-1'],
  ['tsUuDai', 'C11', 'Preferential rate', 'r-c10-1', [[10, '10%'], [15, '15%'], [17, '17%'], [20, 'None']]],
  ['mienGiam', 'C12, C13', 'Exemption or reduction this year', 'r-c10-1', [['khong', 'None'], ['mien', 'Exempt'], ['giam', '50% reduction']]],
  ['C14', 'C14', 'Tax reduced under a treaty', 'r-c16-1'],
  ['C16', 'C16', 'Creditable foreign tax', 'r-c16-1'],
  ['giam30', 'C15', '30% reduction: revenue up to VND 10 billion', 'r-c15-1', 'tick'],
  ['loBds', 'D2', 'Prior real estate losses', 'r-c3b'],
  ['quyBds', 'D4', 'S&T Fund from real estate income', 'r-c5-1'],
  ['buLo', 'D2', 'Set business loss against real estate profit', 'r-c3b', 'tick'],
  ['D7', 'D7', 'Real estate tax incentive (social housing)', 'r-d-1'],
  ['E5', 'E5', 'CIT recovered from the S&T Fund', 'r-e5-1'],
  ['G', 'G', 'Provisional CIT paid', 'r-g-1'],
  ['ngay', '', 'Days late, for the 80% test', 'r-g-1'],
]
const VI_DU = {
  nhap: { A1: 10000, C2: 400, loCu: 2000, G: 1300, ngay: 60 },
  dong: [
    { ca: 'r-b4-2', kieu: 'tien', tien: 150, ghi: 'Late payment interest, 811' },
    { ca: 'r-b4-5', kieu: 'du', dau: 700, cuoi: 300, ghi: 'Stock provision without NRV evidence' },
    { ca: 'r-b4-7', kieu: 'du', dau: 200, cuoi: 900, ghi: 'Accruals without support' },
    { ca: 'r-b4-6e1', kieu: 'tien', tien: 300, ghi: 'One car, cost 4,000' },
    { ca: 'r-b2-1', kieu: 'tien', tien: 500, ghi: 'Delivered 30 December' },
    { ca: 'r-b10-1', kieu: 'tien', tien: 350, ghi: 'Cost still in 157' },
  ],
  tt: { 'r-b4-2': 'adj', 'r-b4-5': 'adj', 'r-b4-7': 'adj', 'r-b4-6e1': 'adj', 'r-b2-1': 'adj', 'r-b10-1': 'adj' },
}

export function taoToTinh(khu, { dl, danhBa, an, moCa }) {
  const tv = dl.dieuChinh, ten = id => danhBa.get(id)?.n.title || id, coDu = id => /^B/.test(tv[id]?.rev || '')
  const HOP = ['B2', 'B3', 'B4', 'B5', 'B6', 'B7', 'B9', 'B10', 'B11', 'B12']
  const dsCa = HOP.map(h => `<optgroup label="${h}">${Object.keys(tv).filter(i => tv[i].box === h).map(i => `<option value="${i}">${an(tv[i].m)} ${an(ten(i))}</option>`).join('')}</optgroup>`).join('')
  khu.innerHTML = `
    <h2>Workpaper: from accounting profit to CIT payable</h2>
    <p>VND million. Figures stay in this browser only and are never sent anywhere.</p>
    <div class="hanh"><button id="tt-vd">Load example</button><button id="tt-csv">Export CSV</button><button id="tt-xoa">Clear all</button><span id="tt-bao" role="status"></span></div>
    <div class="hai to">
      <div>
        <section class="bang"><h3>1. Profit and adjustments</h3>
          <div class="dong-so"><b>A1</b><label for="tt-A1">Accounting profit before tax</label><input id="tt-A1" data-nhap="A1" inputmode="decimal"></div>
          <div id="tt-dong"></div>
          <div class="them"><label for="tt-ca">Add an adjustment</label><select id="tt-ca"><option value="">Choose a case…</option>${dsCa}</select></div>
          <label class="tick-b"><input type="checkbox" id="tt-b7"><span>Put timing items in B7 instead of B4<small>Taxable income is the same. Firms and tax offices differ on this, so stay with one approach each year.</small></span></label>
        </section>
        <section class="bang"><h3>2. After taxable income</h3><div id="tt-sau">${O_SAU.map(([k, m, t, , ds]) => `<div class="dong-so${ds === 'tick' ? ' tick' : ''}"><b>${m}</b><label for="tt-${k}">${an(t)}</label>${ds === 'tick' ? `<input type="checkbox" id="tt-${k}" data-nhap="${k}">` : ds ? `<select id="tt-${k}" data-nhap="${k}">${ds.map(([v, n]) => `<option value="${v}">${n}</option>`).join('')}</select>` : `<input id="tt-${k}" data-nhap="${k}" inputmode="decimal">`}</div>`).join('')}</div></section>
      </div>
      <section class="bang dinh"><h3>Return 03/TNDN</h3><div id="tt-kq"></div></section>
    </div>
    <h3>Helper calculators</h3>
    <p class="dan">Work out a capped or scheduled item, then send the result to the workpaper.</p>
    <div id="tt-may">${MAY_TINH.map(m => `<details class="ca" data-may="${m.id}"><summary><b class="mca">${an(tv[m.ca].m)}</b><span class="tca">${an(m.ten)}</span></summary></details>`).join('')}</div>`
  const $ = s => khu.querySelector(s), kqO = $('#tt-kq')

  // ---------- Các dòng điều chỉnh ----------
  function veDong() {
    $('#tt-dong').innerHTML = hoSo.dong.map((d, i) => `<div class="dong-dc" data-i="${i}">
      <div class="dau-dc"><button class="ten-dc" data-ca="${d.ca}"><b>${an(tv[d.ca]?.m)}</b> ${an(ten(d.ca))}</button><button class="xoa" data-xoa="${i}" aria-label="Remove ${an(ten(d.ca))}">×</button></div>
      <div class="so-dc">${d.kieu === 'du'
        ? `<label>Disallowed, opening<input data-o="dau" inputmode="decimal" value="${so(d.dau)}"></label><label>Disallowed, closing<input data-o="cuoi" inputmode="decimal" value="${so(d.cuoi)}"></label>`
        : `<label>Amount<input data-o="tien" inputmode="decimal" value="${so(d.tien)}"></label>`}
        <output></output></div>
      <div class="so-dc"><label class="rong">Note<input data-o="ghi" maxlength="120" value="${an(d.ghi)}"></label>${coDu(d.ca) ? `<button data-doi="${i}">${d.kieu === 'du' ? 'Use one amount' : 'Use opening and closing'}</button>` : ''}</div></div>`).join('') || '<p class="trong">No adjustment yet. Pick a case below, or open the Adjustments library.</p>'
  }
  function veNhap() {
    khu.querySelectorAll('[data-nhap]').forEach(o => { const v = hoSo.nhap[o.dataset.nhap]; if (o.type === 'checkbox') o.checked = !!v; else o.value = o.tagName === 'SELECT' ? v : so(v) })
    $('#tt-b7').checked = hoSo.b7
  }
  const gomB = () => ({ ...hoSo.nhap, ...congDong(hoSo.dong, tv, hoSo.b7) })

  // ---------- Kết quả ----------
  const HANG = (v, r) => [
    ['A1', 'Accounting profit before tax', v.A1], ...['B2', 'B3', 'B4', 'B5', 'B6', 'B7'].map(m => [m, ({ B2: 'Taxable revenue increased', B3: 'Expenses of revenue decreased', B4: 'Non-deductible expenses', B5: 'CIT paid abroad', B6: 'Transfer pricing', B7: 'Other increases' })[m], v[m], 'phu']),
    ['B1', 'Total increases', r.B1], ...['B9', 'B10', 'B11', 'B12'].map(m => [m, ({ B9: 'Revenue taxed in prior years', B10: 'Expenses of revenue increased', B11: 'Interest brought forward', B12: 'Other decreases' })[m], v[m], 'phu']),
    ['B8', 'Total decreases', r.B8], ['B13', 'Taxable income', r.B13, 'tong'], ['B14', 'Business', r.B14, 'phu'], ['B15', 'Real estate', r.B15, 'phu'],
    ['C2', 'Tax-exempt income', v.C2], ['C3a', 'Prior losses used', r.C3a], ['C3b', 'Real estate loss offset', r.C3b, 'phu'], ['C4', 'Assessable income', r.C4, 'tong'], ['C5', 'S&T Fund', r.C5],
    ['C9', `CIT at ${v.thueSuat}%`, r.C9], ['C11', 'Preferential rate', r.C11, 'phu'], ['C12', 'Exemption', r.C12, 'phu'], ['C13', 'Reduction', r.C13, 'phu'], ['C10', 'Total incentives', r.C10], ['C14', 'Treaty relief', v.C14, 'phu'], ['C15', '30% reduction', r.C15, 'phu'], ['C16', 'Foreign tax credit', v.C16, 'phu'],
    ['C17', 'CIT on business activities', r.C17, 'tong'], ['D1', 'Real estate income', r.D1, 'phu'], ['D2', 'Losses set off', r.D2, 'phu'], ['D4', 'S&T Fund', r.D4, 'phu'], ['D7', 'Incentive', r.D7, 'phu'], ['', '30% reduction on real estate CIT', r.giamD, 'phu'], ['D8', 'CIT on real estate', r.D8, 'phu'],
    ['E5', 'S&T Fund recovery', v.E5, 'phu'], ['E', 'CIT payable', r.E, 'tong'], ['G', 'Provisional CIT paid', v.G],
  ]
  let hangCuoi = []
  function tinhLai() {
    const v = gomB(), r = tinh(v)
    khu.querySelectorAll('.dong-dc').forEach(e => { const { m, tien } = dongRaChiTieu(hoSo.dong[e.dataset.i], tv[hoSo.dong[e.dataset.i].ca], hoSo.b7); e.querySelector('output').textContent = `${m || '?'}: ${so(tien)}` })
    hangCuoi = [...HANG(v, r), ['I', r.I < 0 ? 'Overpaid' : 'Balance payable', Math.abs(r.I)]]
    // Dòng phụ bằng 0 thì ẩn cho gọn
    const dong = ([m, t, x, lop]) => lop === 'phu' && !x ? '' : `<div class="dong-so ${lop || ''}"><b>${m}</b><span>${an(t)}</span><output>${so(x)}</output></div>`
    const dt = hoSo.dong.reduce((s, d) => s + (d.kieu === 'du' ? (d.cuoi || 0) * (/^B(9|1\d)$/.test(tv[d.ca]?.box) ? -1 : 1) : 0), 0)
    kqO.innerHTML = hangCuoi.slice(0, -1).map(dong).join('') + `<div class="dong-so cuoi"><b>I</b><span>${hangCuoi.at(-1)[1]}</span><output>${so(hangCuoi.at(-1)[2])}</output></div>
      <dl class="chi-so">${r.ets != null ? `<div><dt>Effective tax rate</dt><dd>${(r.ets * 100).toFixed(1)}%</dd></div>` : ''}${dt ? `<div><dt>Deferred tax at 20% on closing differences</dt><dd>${so(Math.abs(dt) * .2)} ${dt > 0 ? 'asset' : 'liability'}</dd></div>` : ''}${r.thieu80 ? `<div><dt>Shortfall in the 80% test</dt><dd>${so(r.thieu80)}</dd></div>${r.lai ? `<div><dt>Late interest at 0.03% a day</dt><dd>${so(r.lai)}</dd></div>` : ''}` : ''}</dl>
      ${soat(v, r, hoSo.dong).map(n => `<p class="canh">${an(n.chu)} <button data-ca="${n.ca}">${an(tv[n.ca].m)}</button></p>`).join('')}`
  }

  // ---------- Bảng tính phụ ----------
  function veMay(e) {
    const m = MAY_TINH.find(x => x.id === e.dataset.may)
    if (e.querySelector('.ruot')) return
    const r = document.createElement('form'); r.className = 'ruot'
    r.innerHTML = `<p>${an(m.mo)}</p>${m.o.map(([k, t, vd]) => `<div class="dong-so"><b></b><label for="m-${m.id}-${k}">${an(t)}</label><input id="m-${m.id}-${k}" data-k="${k}" inputmode="decimal" value="${so(vd)}"></div>`).join('')}<div class="kq-may" aria-live="polite"></div><div class="hanh"><button type="submit" class="chinh">Send to workpaper</button><button type="button" data-ca="${m.ca}">Rule and evidence</button></div>`
    e.append(r)
    const chay = () => {
      const v = Object.fromEntries(m.o.map(([k]) => [k, docSo(r.querySelector(`[data-k="${k}"]`).value)])), kq = m.tinh(v)
      r.querySelector('.kq-may').innerHTML = kq.kq.map(([t, x, tong, dv]) => `<div class="dong-so${tong ? ' tong' : ''}"><b></b><span>${an(t)}</span><output>${so(x)}${dv || ''}</output></div>`).join('')
      return kq
    }
    r.addEventListener('input', chay)
    r.addEventListener('submit', ev => {
      ev.preventDefault()
      const kq = chay(), ds = kq.dong.filter(Boolean)
      if (kq.o) Object.assign(hoSo.nhap, kq.o)
      // Gửi lại lần nữa thì thay dòng cũ do chính bảng tính này tạo ra
      hoSo.dong = hoSo.dong.filter(d => d.tu !== m.id)
      themDong(ds.map(d => ({ ...d, tu: m.id, ghi: 'From: ' + m.ten })))
      veLai()
      bao(ds.length || kq.o ? 'Sent to the workpaper.' : 'Nothing to adjust.')
    })
    chay()
  }
  let hen
  const bao = t => { $('#tt-bao').textContent = t; clearTimeout(hen); hen = setTimeout(() => $('#tt-bao').textContent = '', 4000); let n = khu.querySelector('details[open][data-may]:focus-within .kq-may'); if (n) n.insertAdjacentHTML('beforeend', `<p class="canh">${an(t)}</p>`) }
  const veLai = () => { veNhap(); veDong(); tinhLai() }

  // ---------- Xuất CSV ----------
  function xuatCsv() {
    // Ô bắt đầu bằng = + - @ có thể bị Excel hiểu là công thức, nên thêm dấu nháy
    const o = x => { let s = String(x ?? ''); if (typeof x === 'string' && /^[=+\-@\t]/.test(s)) s = "'" + s; return `"${s.replace(/"/g, '""')}"` }
    const dong = [['Item', 'Description', 'VND million'], ...hangCuoi.map(h => h.slice(0, 3)), [], ['Box', 'Case', 'Opening disallowed', 'Closing disallowed', 'Adjustment', 'Legal basis', 'Note'],
    ...hoSo.dong.map(d => { const k = dongRaChiTieu(d, tv[d.ca], hoSo.b7), n = danhBa.get(d.ca)?.n; return [k.m, ten(d.ca), d.kieu === 'du' ? d.dau : '', d.kieu === 'du' ? d.cuoi : '', k.tien, (n?.law || []).map(l => `${dl.vanBan.find(v => v.code === l.doc)?.short}, ${l.ref}`).join('; '), d.ghi] })]
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob(['\ufeff' + dong.map(d => d.map(o).join(',')).join('\r\n')], { type: 'text/csv' }))
    a.download = 'cit-workpaper.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000)
    bao('CSV created.')
  }

  // ---------- Sự kiện ----------
  khu.addEventListener('input', e => {
    const t = e.target, k = t.dataset.nhap, o = t.dataset.o
    if (k) hoSo.nhap[k] = t.type === 'checkbox' ? t.checked : k === 'mienGiam' ? t.value : docSo(t.value)
    else if (o) hoSo.dong[t.closest('.dong-dc').dataset.i][o] = o === 'ghi' ? t.value : docSo(t.value)
    else if (t.id === 'tt-b7') hoSo.b7 = t.checked
    else return
    luu(); tinhLai()
  })
  khu.addEventListener('focusout', e => { const t = e.target; if (t.inputMode === 'decimal') t.value = so(docSo(t.value)) })
  $('#tt-ca').addEventListener('change', e => { const id = e.target.value; if (!id) return; themDong([{ ca: id, kieu: tv[id].nat === 'T' && coDu(id) ? 'du' : 'tien' }]); e.target.value = ''; veDong(); tinhLai(); khu.querySelector('.dong-dc:last-child input')?.focus() })
  khu.addEventListener('click', e => {
    const x = e.target.closest('[data-xoa]'), d = e.target.closest('[data-doi]'), c = e.target.closest('[data-ca]')
    if (x) { const [bo] = hoSo.dong.splice(x.dataset.xoa, 1); if (hoSo.tt[bo.ca] === 'adj' && !hoSo.dong.some(k => k.ca === bo.ca)) delete hoSo.tt[bo.ca]; luu(); veDong(); tinhLai() }
    else if (d) { const r = hoSo.dong[d.dataset.doi]; r.kieu = r.kieu === 'du' ? 'tien' : 'du'; luu(); veDong(); tinhLai() }
    else if (c) moCa(c.dataset.ca)
  })
  khu.addEventListener('toggle', e => { if (e.target.matches?.('[data-may]') && e.target.open) veMay(e.target) }, true)
  $('#tt-csv').onclick = xuatCsv
  // Nạp ví dụ hoặc xóa: nếu đang có số liệu thì bấm hai lần để tránh mất
  const haiLan = (nut, chu, lam) => { let cho = 0; nut.onclick = () => { if (hoSo.dong.length && Date.now() - cho > 4000) { cho = Date.now(); bao(chu); return } cho = 0; lam(); veLai() } }
  haiLan($('#tt-vd'), 'This replaces your figures. Press again to confirm.', () => thayHoSo(structuredClone(VI_DU)))
  haiLan($('#tt-xoa'), 'This deletes all figures and statuses. Press again to confirm.', () => thayHoSo({}))
  veLai()
  return { veLai }
}
