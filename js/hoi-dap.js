// hoi-dap.js: màn hình "Ask AI".
// Gửi câu hỏi tới api/hoi.js. Khi AI chưa cài hoặc bị lỗi, vẫn hiện các nhánh liên quan nhất.
import { timCauHoi } from './tim-kiem.js'

const GOI_Y = [
  'Lỗ chuyển nhượng bất động sản có được bù trừ với thu nhập đang ưu đãi không?',
  'Nợ phải thu quá hạn 14 tháng được trích dự phòng bao nhiêu?',
  'Trích trước chi phí cuối năm chưa có hóa đơn thì điều chỉnh ở chỉ tiêu nào, năm sau xử lý ra sao?',
  'A supplier was paid VND 6 million in cash. What happens to VAT and CIT?',
  'When can an investment project claim a VAT refund?',
]
const LOI = {
  passcode: 'The passcode is not correct.',
  too_long: 'The question is too long. Keep it under 1,000 characters.',
  api_key: 'The API key on the server was rejected. Check ANTHROPIC_API_KEY in Vercel.',
  busy: 'The AI is busy or the spending limit was reached. Try again later.',
  no_answer: 'The AI returned no answer. Try rewording the question.',
}
const KHAC = 'The AI could not be reached.'

// Bộ nhớ của trình duyệt có thể bị chặn, nên luôn bọc try
const nho = { doc: () => { try { return sessionStorage.getItem('qa-ma') || '' } catch { return '' } }, ghi: v => { try { sessionStorage.setItem('qa-ma', v) } catch { } } }

// Đổi câu trả lời thành HTML. Luôn làm sạch bằng an() trước, rồi mới thêm thẻ của mình.
export function veTraLoi(chu, an, danhBa) {
  const dong = s => an(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\[\[([a-z0-9-]+)\]\]/gi, (_, id) => {
    const m = danhBa.get(id)
    return m ? ` <button class="trich" data-toi="${id}">${an(m.n.title)}</button>` : ''
  })
  let ra = '', trongDs = false
  for (const d of chu.split('\n')) {
    const muc = d.match(/^\s*(?:[-*•]|\d+[.)])\s+(.*)/)
    if (muc && !trongDs) { ra += '<ul>'; trongDs = true }
    if (!muc && trongDs) { ra += '</ul>'; trongDs = false }
    if (muc) ra += `<li>${dong(muc[1])}</li>`
    else if (d.trim()) ra += `<p>${dong(d.replace(/^#+\s*/, ''))}</p>`
  }
  return ra + (trongDs ? '</ul>' : '')
}

export function taoHoiDap(khu, { kho, danhBa, an, nhan, thue }) {
  const lichSu = []
  khu.innerHTML = `
    <h2>Ask AI</h2>
    <p>Ask in Vietnamese or English. Answers use only the content of these maps, and each one links to the branch it came from. Check the cited article before relying on an answer.</p>
    <div class="ds goi-y">${GOI_Y.map(c => `<button>${an(c)}</button>`).join('')}</div>
    <div id="hd-dong" aria-live="polite"></div>
    <form id="hd-form">
      <label for="hd-hoi">Your question</label>
      <textarea id="hd-hoi" rows="3" maxlength="1000" required></textarea>
      <div class="hd-duoi">
        <label for="hd-ma">Passcode</label>
        <input id="hd-ma" type="password" autocomplete="off">
        <button type="submit" class="chinh">Ask</button>
      </div>
    </form>`
  const $ = s => khu.querySelector(s), form = $('#hd-form'), o = $('#hd-hoi'), dong = $('#hd-dong'), nut = form.querySelector('.chinh')
  $('#hd-ma').value = nho.doc()

  const lienQuan = cau => {
    const kq = timCauHoi(kho, cau)
    return kq.length ? `<p>Closest branches in the maps:</p><div class="ds">${kq.map(d => `<button data-toi="${d.id}">${an(danhBa.get(d.id).n.title)}<small>${an(nhan(d.so))}</small></button>`).join('')}</div>` : '<p>No matching branch. Try other words.</p>'
  }

  async function hoi(cau) {
    const the = document.createElement('div')
    the.className = 'hd-luot'
    the.innerHTML = `<p class="hd-cau">${an(cau)}</p><div class="hd-dap"><p class="cho">Reading the maps…</p></div>`
    dong.append(the)
    const dap = the.querySelector('.hd-dap')
    nut.disabled = true
    try {
      const ma = $('#hd-ma').value
      const tra = await fetch('api/hoi', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ question: cau, history: lichSu.slice(-6), passcode: ma, tax: thue() }) })
      const kq = await tra.json().catch(() => ({}))
      if (tra.ok && kq.answer) {
        nho.ghi(ma)
        dap.innerHTML = veTraLoi(kq.answer, an, danhBa) + (kq.cut ? '<p class="ngoai">The answer was cut short. Ask for the rest.</p>' : '')
        lichSu.push({ role: 'user', content: cau }, { role: 'assistant', content: kq.answer })
      } else if (kq.error && !['not_configured', 'method'].includes(kq.error)) {
        dap.innerHTML = `<p class="ngoai">${an(LOI[kq.error] || KHAC)}</p>` + lienQuan(cau)
        if (kq.error === 'passcode') $('#hd-ma').focus()
      } else dap.innerHTML = '<p class="ngoai">AI is not switched on yet. The README explains how to add the key in Vercel.</p>' + lienQuan(cau)
    } catch {
      dap.innerHTML = `<p class="ngoai">${KHAC}</p>` + lienQuan(cau)
    }
    nut.disabled = false
    the.scrollIntoView({ block: 'nearest' })
  }

  form.addEventListener('submit', e => { e.preventDefault(); const c = o.value.trim(); if (c && !nut.disabled) { o.value = ''; hoi(c) } })
  o.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); form.requestSubmit() } })
  khu.querySelector('.goi-y').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { o.value = b.textContent; o.focus() } })
}
