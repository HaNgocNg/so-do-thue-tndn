// ghi-chu.js: đăng nhập và ghi chú riêng cho từng nhánh. Chỉ chạy khi đã nối Supabase.
// Quyền xem do Supabase giữ (Row Level Security), không phải do file này. Xem supabase/01_tao_bang.sql.
import { supabase } from './du-lieu.js'

let nguoi = null

export async function batDauGhiChu(khiDoi) {
  if (!supabase) return
  const $ = id => document.getElementById(id)
  const nut = $('nut-tk'), hop = $('hop-dn')
  const capNhat = phien => {
    nguoi = phien?.user || null
    nut.textContent = nguoi ? 'Đăng xuất' : 'Đăng nhập'
    khiDoi()
  }
  nut.hidden = false
  nut.onclick = () => nguoi ? supabase.auth.signOut() : hop.showModal()
  $('dn-dong').onclick = () => hop.close()
  $('form-dn').onsubmit = async e => {
    e.preventDefault()
    $('dn-loi').textContent = ''
    const { error } = await supabase.auth.signInWithPassword({ email: $('dn-email').value, password: $('dn-mk').value })
    $('dn-mk').value = ''
    if (error) $('dn-loi').textContent = 'Không đăng nhập được. Kiểm tra lại email và mật khẩu.'
    else hop.close()
  }
  const { data } = await supabase.auth.getSession()
  capNhat(data.session)
  supabase.auth.onAuthStateChange((_, phien) => capNhat(phien))
}

// Thêm khung ghi chú vào cuối bảng chi tiết
export async function veGhiChu(khu, idNhanh) {
  if (!supabase) return
  const o = document.createElement('div')
  khu.append(o)
  if (!nguoi) { o.innerHTML = '<h3>Ghi chú của tôi</h3><p>Đăng nhập ở góc dưới để ghi chú cho nhánh này.</p>'; return }
  o.innerHTML = '<h3><label for="gc">Ghi chú của tôi</label></h3><textarea id="gc" disabled></textarea><button class="chinh">Lưu</button> <span role="status"></span>'
  const [ta, nut, bao] = [o.querySelector('textarea'), o.querySelector('button'), o.querySelector('span')]
  const { data, error } = await supabase.from('notes').select('content').eq('node_id', idNhanh).maybeSingle()
  if (error) { bao.textContent = 'Không tải được ghi chú.'; nut.disabled = true; return }
  ta.value = data?.content || ''
  ta.disabled = false
  nut.onclick = async () => {
    nut.disabled = true
    const { error } = await supabase.from('notes')
      .upsert({ user_id: nguoi.id, node_id: idNhanh, content: ta.value, updated_at: new Date().toISOString() })
    nut.disabled = false
    bao.textContent = error ? 'Chưa lưu được, thử lại.' : 'Đã lưu.'
  }
}
