// so-do.js: vẽ sơ đồ tư duy. Mỗi nhánh là một thẻ <div> đặt đúng tọa độ, dây nối là <path> trong <svg>.

// Màn hình hẹp dùng thẻ nhỏ hơn để thấy được hai cột
const hep = matchMedia('(max-width:900px)').matches
const RONG = hep ? 200 : 244, KHE_NGANG = hep ? 44 : 64, KHE_DOC = 12
export const LOP_DAU = { '+': 'cong', '−': 'tru', '×': 'nhan', '=': 'ket' }

export function taoSoDo(khung, lop, day, khiChon) {
  let goc = null, dangMo = new Set(), idChon = null
  let nhin = { x: 20, y: 20, k: 1 }        // vị trí và độ phóng của "máy quay"
  let toaDo = new Map()                    // id -> {x, y, h}

  const apDung = () => { lop.style.transform = `translate(${nhin.x}px,${nhin.y}px) scale(${nhin.k})` }

  // Bước 1: tạo thẻ HTML cho những nhánh đang nhìn thấy
  function taoThe(n, cap, ds) {
    const the = document.createElement('div')
    the.className = `nut c${Math.min(cap, 2)}${n.id === idChon ? ' chon' : ''}`
    the.dataset.id = n.id
    the.style.width = RONG + 'px'
    const ten = document.createElement('button')
    ten.className = 'ten'
    if (n.sign) {
      const d = document.createElement('span')
      d.className = `dau ${LOP_DAU[n.sign] || ''}`
      d.textContent = n.sign
      ten.append(d)
    }
    const chu = document.createElement('span')
    chu.textContent = n.title              // textContent an toàn: không bao giờ chạy thành code
    ten.append(chu)
    ten.onclick = () => khiChon(n.id)
    the.append(ten)
    if (n.children?.length) {
      the.classList.add('co-con')
      const b = document.createElement('button')
      const mo = dangMo.has(n.id)
      b.className = 'bung'
      b.textContent = mo ? '−' : n.children.length
      b.setAttribute('aria-expanded', mo)
      b.setAttribute('aria-label', `${mo ? 'Collapse' : 'Expand'} ${n.title}`)
      b.onclick = () => batTat(n.id)
      the.append(b)
    }
    lop.append(the)
    ds.push({ n, cap, the })
    if (dangMo.has(n.id)) n.children.forEach(c => taoThe(c, cap + 1, ds))
  }

  // Bước 2: đo chiều cao rồi xếp chỗ. Cha nằm giữa các con.
  function xepCho(ds) {
    const cao = new Map(ds.map(d => [d.n.id, d.the.offsetHeight]))
    toaDo = new Map()
    const caoCay = n => {
      const h = cao.get(n.id)
      if (!dangMo.has(n.id)) return h
      const con = n.children.reduce((t, c) => t + caoCay(c), 0) + KHE_DOC * (n.children.length - 1)
      return Math.max(h, con)
    }
    const dat = (n, cap, tren) => {
      const H = caoCay(n), h = cao.get(n.id)
      toaDo.set(n.id, { x: cap * (RONG + KHE_NGANG), y: tren + (H - h) / 2, h })
      if (!dangMo.has(n.id)) return
      const tong = n.children.reduce((t, c) => t + caoCay(c), 0) + KHE_DOC * (n.children.length - 1)
      let y = tren + (H - tong) / 2
      for (const c of n.children) { dat(c, cap + 1, y); y += caoCay(c) + KHE_DOC }
    }
    dat(goc, 0, 0)
  }

  // Bước 3: đặt thẻ vào tọa độ và vẽ dây nối cong
  function ve() {
    lop.querySelectorAll('.nut').forEach(e => e.remove())
    const ds = []
    taoThe(goc, 0, ds)
    xepCho(ds)
    let duong = ''
    for (const { n, the } of ds) {
      const p = toaDo.get(n.id)
      the.style.left = p.x + 'px'; the.style.top = p.y + 'px'
      if (!dangMo.has(n.id)) continue
      const x1 = p.x + RONG, y1 = p.y + p.h / 2
      for (const c of n.children) {
        const q = toaDo.get(c.id), y2 = q.y + q.h / 2, g = x1 + KHE_NGANG / 2
        duong += `<path d="M${x1} ${y1}C${g} ${y1} ${g} ${y2} ${q.x} ${y2}"/>`
      }
    }
    day.innerHTML = duong
    apDung()
  }

  // Mở hoặc thu một nhánh, giữ nhánh đó đứng yên trên màn hình
  function batTat(id) {
    const cu = toaDo.get(id)
    dangMo.has(id) ? dangMo.delete(id) : dangMo.add(id)
    ve()
    const moi = toaDo.get(id)
    nhin.y += (cu.y - moi.y) * nhin.k
    // Màn hình hẹp: kéo sang để thấy các con vừa mở
    if (dangMo.has(id)) {
      const phai = nhin.x + (moi.x + 2 * RONG + KHE_NGANG) * nhin.k
      if (phai > khung.clientWidth) nhin.x -= phai - khung.clientWidth + 12
    }
    apDung()
    lop.querySelector(`[data-id="${id}"] .bung`)?.focus({ preventScroll: true })
  }

  const timDuong = (id, n = goc, d = []) => {
    if (n.id === id) return d
    for (const c of n.children || []) { const r = timDuong(id, c, [...d, n.id]); if (r) return r }
    return null
  }

  // Đưa một nhánh vào giữa phần nhìn thấy. chua = phần bị tấm chi tiết che ở dưới
  function toiNhanh(id, chua = 0) {
    timDuong(id)?.forEach(i => dangMo.add(i))
    idChon = id
    ve()
    const p = toaDo.get(id)
    nhin.x = Math.min(24, khung.clientWidth * .42 - (p.x + RONG / 2) * nhin.k)
    nhin.y = (khung.clientHeight - chua) / 2 - (p.y + p.h / 2) * nhin.k
    apDung()
  }

  function toMau(id) {
    idChon = id
    lop.querySelectorAll('.nut').forEach(e => e.classList.toggle('chon', e.dataset.id === id))
  }

  function phong(k, cx = khung.clientWidth / 2, cy = khung.clientHeight / 2) {
    k = Math.min(2, Math.max(.2, k))
    nhin.x = cx - (cx - nhin.x) * k / nhin.k
    nhin.y = cy - (cy - nhin.y) * k / nhin.k
    nhin.k = k
    apDung()
  }

  function vuaKhung() {
    const ds = [...toaDo.values()]
    const w = Math.max(...ds.map(p => p.x)) + RONG + 24, h = Math.max(...ds.map(p => p.y + p.h))
    const k = Math.min(1, (khung.clientWidth - 40) / w, (khung.clientHeight - 90) / h)
    nhin.k = Math.max(k, .72)              // không nhỏ hơn mức còn đọc được
    nhin.x = 20
    nhin.y = Math.max(20, (khung.clientHeight - 60 - h * nhin.k) / 2)
    if (h * nhin.k > khung.clientHeight) nhin.y = 20
    apDung()
  }

  function hien(cay, id) {
    goc = cay
    dangMo = new Set([goc.id])
    idChon = id || goc.id
    ve()
    id && id !== goc.id ? toiNhanh(id) : vuaKhung()
  }

  // Kéo bằng chuột hoặc một ngón, chụm hai ngón để phóng
  const ngon = new Map()
  let khoang = 0, diDuoc = 0
  khung.addEventListener('pointerdown', e => {
    ngon.set(e.pointerId, e); diDuoc = 0
    if (ngon.size === 2) { const [a, b] = [...ngon.values()]; khoang = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) }
  })
  window.addEventListener('pointermove', e => {
    const truoc = ngon.get(e.pointerId)
    if (!truoc) return
    ngon.set(e.pointerId, e)
    if (ngon.size === 1) {
      const dx = e.clientX - truoc.clientX, dy = e.clientY - truoc.clientY
      diDuoc += Math.abs(dx) + Math.abs(dy)
      nhin.x += dx; nhin.y += dy
      if (diDuoc > 6) khung.classList.add('keo')
      apDung()
    } else if (ngon.size === 2) {
      const [a, b] = [...ngon.values()], r = khung.getBoundingClientRect()
      const moi = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)
      phong(nhin.k * moi / khoang, (a.clientX + b.clientX) / 2 - r.left, (a.clientY + b.clientY) / 2 - r.top)
      khoang = moi; diDuoc = 99
    }
  })
  const tha = e => { ngon.delete(e.pointerId); khung.classList.remove('keo') }
  window.addEventListener('pointerup', tha)
  window.addEventListener('pointercancel', tha)
  // Vừa kéo xong thì không tính là bấm
  khung.addEventListener('click', e => { if (diDuoc > 6) { e.stopPropagation(); e.preventDefault() } }, true)
  khung.addEventListener('wheel', e => {
    e.preventDefault()
    if (e.ctrlKey || e.metaKey) {
      const r = khung.getBoundingClientRect()
      phong(nhin.k * Math.exp(-e.deltaY / 200), e.clientX - r.left, e.clientY - r.top)
    } else { nhin.x -= e.deltaX; nhin.y -= e.deltaY; apDung() }
  }, { passive: false })
  // Dùng phím Tab: đưa nhánh đang được chọn vào tầm nhìn
  khung.addEventListener('focusin', e => {
    khung.scrollLeft = khung.scrollTop = 0
    if (!e.target.matches(':focus-visible')) return
    const a = e.target.getBoundingClientRect(), r = khung.getBoundingClientRect()
    if (a.left < r.left || a.right > r.right) nhin.x += r.left + 40 - a.left
    if (a.top < r.top || a.bottom > r.bottom) nhin.y += r.top + r.height / 2 - a.top
    apDung()
  })

  const moHet = () => { const di = n => { if (n.children?.length) { dangMo.add(n.id); n.children.forEach(di) } }; di(goc); ve(); toiNhanh(idChon) }
  const thuGon = () => { dangMo = new Set([goc.id]); idChon = goc.id; ve(); vuaKhung() }
  return { hien, toiNhanh, toMau, moHet, thuGon, phongTo: () => phong(nhin.k * 1.25), thuNho: () => phong(nhin.k / 1.25) }
}
