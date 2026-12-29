// tim-kiem.js: tìm các nhánh khớp với một câu hỏi, gõ tiếng Anh hay tiếng Việt, có dấu hay không đều được.

// Bỏ dấu để gõ "lai vay" vẫn tìm ra "lãi vay"
export const boDau = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase()

// Từ quá phổ biến, bỏ qua khi chấm điểm
const BO_QUA = new Set('la gi co duoc khong thi nhu the nao cua cho va voi khi nao bao nhieu toi minh cac nhung mot trong tu den phai neu hay ve what is the a an of for to in on how when can do does i my we are be if and or not with from it this that thue tax'.split(' '))

export function lamKho(danhBa, vanBan, dieuChinh = {}) {
  return [...danhBa].map(([id, { n, so }]) => ({
    id, so,
    ten: boDau(n.title + ' ' + (n.title_vi || '')),
    het: boDau([n.title, n.title_vi, n.form, n.formula, n.note, n.example, ...['m', 'why', 'gl', 'scan', 'docs'].map(k => dieuChinh[id]?.[k]), ...(n.law || []).flatMap(l => [vanBan.get(l.doc)?.short, l.ref, l.text])].filter(Boolean).join(' ')),
  }))
}

// Ô tìm kiếm: đúng cụm trong tên, rồi đúng cụm trong nội dung, rồi đủ các từ
export function timCum(kho, cau) {
  const q = boDau(cau.trim()), tu = q.split(/\s+/)
  const diem = d => d.ten.includes(q) ? 3 : d.het.includes(q) ? 2 : tu.every(t => d.het.includes(t)) ? 1 : 0
  return kho.map(d => ({ ...d, p: diem(d) })).filter(d => d.p).sort((a, b) => b.p - a.p)
}

// Câu hỏi dài: chấm điểm từng từ và từng cặp từ. Từ càng hiếm càng nhiều điểm, nằm ở tên thì nhân 4.
export function timCauHoi(kho, cau, soLuong = 6) {
  const het = boDau(cau).split(/[^a-z0-9%]+/).filter(Boolean)
  const tu = [...new Set(het.filter(t => t.length > 1 && !BO_QUA.has(t)))]
  const cap = [...new Set(het.slice(1).map((t, i) => het[i] + ' ' + t))].filter(c => c.split(' ').some(t => !BO_QUA.has(t)))
  const nang = [...tu.map(t => [t, 1]), ...cap.map(t => [t, 3])].map(([t, he]) => {
    const re = new RegExp(`(^|[^a-z0-9])${t.replace(/[%]/g, '\\%')}($|[^a-z0-9])`)
    const co = kho.filter(d => re.test(d.het)).length
    return { re, w: co ? he * Math.log(1 + kho.length / co) : 0 }
  }).filter(x => x.w)
  return kho.map(d => ({ ...d, p: nang.reduce((s, { re, w }) => s + (re.test(d.ten) ? 4 * w : re.test(d.het) ? w : 0), 0) }))
    .filter(d => d.p > 0).sort((a, b) => b.p - a.p).slice(0, soLuong)
}
