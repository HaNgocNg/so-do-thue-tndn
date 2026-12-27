// api/config.js: chạy trên máy chủ Vercel, không chạy trong trình duyệt.
// Đọc hai biến môi trường đã khai trong Vercel rồi trả cho trang web.
// Publishable key được phép lộ ra ngoài. KHÔNG BAO GIỜ đưa secret key (sb_secret_...) vào đây.
export default function handler(req, res) {
  res.setHeader('Cache-Control', 'public, max-age=300')
  res.status(200).json({
    url: process.env.SUPABASE_URL || '',
    key: process.env.SUPABASE_PUBLISHABLE_KEY || '',
  })
}
