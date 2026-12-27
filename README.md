# Vietnam CIT map (sơ đồ thuế TNDN)

Web gồm hai sơ đồ tư duy: chiều xuôi (doanh thu đến thuế phải nộp) và chiều ngược (lợi nhuận kế toán qua chỉ tiêu 03/TNDN), kèm bảng thử số. Giao diện tiếng Anh, có tên gốc tiếng Việt dưới mỗi tiêu đề và tìm được bằng cả hai thứ tiếng. Viết bằng HTML, CSS, JavaScript thuần, không cần bước build, để bạn đọc được toàn bộ code.

Ba dịch vụ, mỗi cái một việc:

| Dịch vụ | Việc |
|---|---|
| GitHub | Giữ code và lịch sử sửa |
| Vercel | Lấy code từ GitHub, đưa lên một địa chỉ web |
| Supabase | Cơ sở dữ liệu: nội dung sơ đồ và ghi chú riêng của bạn |

## Đưa web lên mạng

Nên làm trên máy tính. Sau bước 2 web đã chạy, bước 3 và 4 thêm Supabase.

### 1. GitHub

1. Vào github.com, tạo repository mới tên `so-do-thue-tndn`, chọn Private.
2. Bấm **uploading an existing file**, kéo toàn bộ file và thư mục bên trong thư mục này vào, rồi **Commit changes**. File `index.html` phải nằm ngay ngoài cùng.

### 2. Vercel

1. Vào vercel.com, đăng nhập bằng GitHub.
2. **Add New > Project**, chọn repository vừa tạo, **Import**.
3. Framework Preset để **Other**, ô Build Command để trống. Bấm **Deploy**.
4. Mở địa chỉ `.vercel.app` được cấp. Góc dưới ghi "Data: JSON files in the data folder" là đúng.

### 3. Supabase

1. Vào supabase.com, tạo project mới. Lưu mật khẩu database vào nơi an toàn.
2. Mở **SQL Editor**, dán toàn bộ `supabase/01_tao_bang.sql`, bấm **Run**.
3. Làm tương tự với `supabase/02_nap_du_lieu.sql`. Vào **Table Editor**, bảng `nodes` phải có 259 dòng.
4. **Authentication > Users > Add user**: tạo tài khoản cho chính bạn, chọn tự xác nhận email.
5. Trong phần cài đặt đăng nhập của Authentication, tắt cho phép người mới đăng ký. Chỉ mình bạn có tài khoản.

### 4. Nối Vercel với Supabase

1. Supabase, **Settings > API Keys**: chép **Publishable key** (`sb_publishable_...`). Chép thêm **Project URL** (có trong hộp **Connect**).
2. Vercel, project của bạn, **Settings > Environment Variables**, thêm hai biến:
   - `SUPABASE_URL` = Project URL
   - `SUPABASE_PUBLISHABLE_KEY` = Publishable key
3. **Deployments > Redeploy**. Góc dưới web đổi thành "Data: Supabase" và có nút Sign in.

**Không dùng secret key (`sb_secret_...`)** ở bất kỳ chỗ nào trong web này. Key đó bỏ qua mọi lớp bảo vệ.

Gói miễn phí của Supabase có thể tạm dừng project lâu không dùng. Khi đó web tự chuyển về file JSON, vào Supabase bật lại là xong.

## Cập nhật từ bản tiếng Việt cũ

Trên GitHub, mở repository, chọn **Add file > Upload files**, kéo toàn bộ file và thư mục vào rồi **Commit changes**. File trùng tên được ghi đè, Vercel tự cập nhật. Nếu đã chạy SQL trên Supabase thì chạy lại cả hai file theo thứ tự 01, 02.

## Đọc code theo thứ tự này

1. `index.html`: khung trang, có 5 phần đánh số.
2. `css/style.css`: màu sắc, bố cục. Đoạn `@media(max-width:900px)` là giao diện điện thoại.
3. `js/app.js`: điểm bắt đầu, nối các phần với nhau.
4. `js/thu-so.js`: hàm `tinh()` là công thức thuế viết bằng code, dễ đọc nhất nếu bạn đã biết thuế.
5. `js/du-lieu.js`: lấy dữ liệu từ Supabase hoặc file.
6. `js/so-do.js`: vẽ sơ đồ. Khó nhất, đọc sau cùng.
7. `api/config.js`: đoạn code duy nhất chạy trên máy chủ.

Khi mở trang: trình duyệt tải `index.html` > chạy `app.js` > `du-lieu.js` hỏi `api/config` > đọc bảng `nodes` > `so-do.js` vẽ.

## Bài tập nhỏ

1. Đổi màu `--do` trong `css/style.css`, commit trên GitHub, đợi Vercel tự cập nhật rồi tải lại trang.
2. Trong Supabase, bảng `nodes`, sửa cột `note` của một nhánh. Tải lại trang sẽ thấy ngay, không cần sửa code.
3. Thêm một mức thuế suất vào danh sách `[20, 17, 15, 10]` trong `js/thu-so.js`.
4. Thêm một nhánh con vào `data/xuoi.json`, rồi chạy `npm run seed` và dán lại `02_nap_du_lieu.sql`.

## Chạy trên máy

Cần cài Node.js. Trong thư mục này chạy `npx serve` rồi mở địa chỉ hiện ra. Mở thẳng file `index.html` sẽ không chạy vì trình duyệt chặn đọc file JSON.

`npm run kiem-tra` kiểm tra dữ liệu và phép tính.

## Cập nhật khi luật đổi

Mỗi nhánh có `law`: danh sách `{doc, ref, text}`, trong đó `doc` là mã ở `data/van-ban.json`. Phần `note` là lưu ý thực hành, không phải nội dung văn bản. Danh sách văn bản còn thiếu nằm ở màn hình Sources.

`02_nap_du_lieu.sql` ghi đè nội dung sơ đồ trong Supabase bằng nội dung file JSON. Nếu bạn đã sửa trực tiếp trong Supabase thì chép về JSON trước. Ghi chú riêng không bị ảnh hưởng.
