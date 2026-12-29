# Vietnam tax map (sơ đồ thuế TNDN và GTGT)

Web gồm ba sơ đồ tư duy: thuế TNDN chiều xuôi (doanh thu đến thuế phải nộp), thuế TNDN chiều ngược (lợi nhuận kế toán qua chỉ tiêu 03/TNDN) và thuế GTGT (theo tờ khai 01/GTGT). Phần thuế TNDN có thêm ba màn hình làm việc: thư viện 140 khoản điều chỉnh (Adjustments), tờ tính từ lợi nhuận kế toán ra tờ khai 03/TNDN (Workpaper) và hướng dẫn soát xét (Review guide). Kèm trang hỏi AI. Giao diện tiếng Anh, có tên tiếng Việt dưới mỗi tiêu đề và tìm được bằng cả hai thứ tiếng. Viết bằng HTML, CSS, JavaScript thuần, không cần bước build, để bạn đọc được toàn bộ code.

Ba dịch vụ, mỗi cái một việc:

| Dịch vụ | Việc |
|---|---|
| GitHub | Giữ code và lịch sử sửa |
| Vercel | Lấy code từ GitHub, đưa lên một địa chỉ web |
| Supabase | Cơ sở dữ liệu: nội dung sơ đồ và ghi chú riêng của bạn |

## Đưa web lên mạng

Nên làm trên máy tính. Sau bước 2 web đã chạy, bước 3 và 4 thêm Supabase.

### 1. GitHub

1. Vào github.com, tạo repository mới tên `so-do-thue-tndn`, chọn Private hoặc Public.
2. Bấm **uploading an existing file**, kéo toàn bộ file và thư mục bên trong thư mục này vào, rồi **Commit changes**. File `index.html` phải nằm ngay ngoài cùng.

### 2. Vercel

1. Vào vercel.com, đăng nhập bằng GitHub.
2. **Add New > Project**, chọn repository vừa tạo, **Import**.
3. Framework Preset để **Other**, ô Build Command để trống. Bấm **Deploy**.
4. Mở địa chỉ `.vercel.app` được cấp. Góc dưới ghi "Data: JSON files in the data folder" là đúng.

### 3. Supabase

1. Vào supabase.com, tạo project mới. Lưu mật khẩu database vào nơi an toàn.
2. Mở **SQL Editor**, dán toàn bộ `supabase/01_tao_bang.sql`, bấm **Run**.
3. Làm tương tự với `supabase/02_nap_du_lieu.sql`. Vào **Table Editor**, bảng `nodes` phải có 523 dòng.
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

### 5. Bật Hỏi AI

Khi chưa làm bước này, trang Ask AI vẫn chạy: nó hiện các nhánh gần với câu hỏi nhất, chưa có câu trả lời viết sẵn.

1. Vào platform.claude.com, tạo tài khoản, nạp một khoản nhỏ và đặt **hạn mức chi tiêu** hằng tháng. Tài khoản này tính tiền riêng, không dùng chung với gói Claude trong app.
2. Tạo một API key, chép lại ngay.
3. Vercel, project của bạn, **Settings > Environment Variables**, thêm hai biến:
   - `ANTHROPIC_API_KEY` = key vừa tạo
   - `QA_PASSCODE` = một mã bạn tự nghĩ, từ 12 ký tự
4. **Deployments > Redeploy**. Vào Ask AI, nhập mã ở ô Passcode rồi hỏi.

Không ghi API key vào code, GitHub hay tin nhắn. Trang web là công khai nên mã giúp chặn người lạ tiêu tiền của bạn. Mặc định dùng model `claude-haiku-5-5`; muốn đổi thì thêm biến `QA_MODEL`.

AI chỉ đọc nội dung trong `data/*.json`, không đọc phần bạn sửa trực tiếp trên Supabase.

## Cập nhật từ bản cũ

Trên GitHub, tải file theo từng thư mục để không bị mất thư mục: mở thư mục `js`, **Add file > Upload files**, chọn hết file trong thư mục `js` của máy, **Commit changes**. Làm tương tự với `css`, `data`, `api`, rồi các file nằm ngoài cùng. Nếu đã chạy SQL trên Supabase thì chạy lại cả hai file theo thứ tự 01, 02.

## Đọc code theo thứ tự này

1. `index.html`: khung trang, có các phần đánh số.
2. `css/style.css`: màu sắc, bố cục. Đoạn `@media(max-width:900px)` là giao diện điện thoại.
3. `js/thue.js`: danh sách sắc thuế, sơ đồ và công thức hiện phía trên.
4. `js/app.js`: điểm bắt đầu, nối các phần với nhau.
5. `js/tinh-thue.js`: mọi phép tính thuế viết bằng code, dễ đọc nhất nếu bạn đã biết thuế. `tinh()` là tờ khai 03/TNDN, `MAY_TINH` là các bảng tính phụ.
6. `js/dieu-chinh.js`, `js/to-tinh.js`, `js/ra-soat.js`: ba màn hình làm việc. `js/ho-so.js` giữ số liệu và trạng thái trong trình duyệt.
7. `js/tim-kiem.js`: tìm nhánh theo từ khóa hoặc cả câu hỏi.
8. `js/hoi-dap.js` và `api/hoi.js`: hai đầu của phần Hỏi AI, một ở trình duyệt, một ở máy chủ.
9. `js/du-lieu.js`: lấy dữ liệu từ Supabase hoặc file.
10. `js/so-do.js`: vẽ sơ đồ. Khó nhất, đọc sau cùng.

Khi mở trang: trình duyệt tải `index.html` > chạy `app.js` > `du-lieu.js` hỏi `api/config` > đọc bảng `nodes` > `so-do.js` vẽ.

## Bài tập nhỏ

1. Đổi màu `--do` trong `css/style.css`, commit trên GitHub, đợi Vercel tự cập nhật rồi tải lại trang.
2. Trong Supabase, bảng `nodes`, sửa cột `note` của một nhánh. Tải lại trang sẽ thấy ngay, không cần sửa code.
3. Thêm một bảng tính phụ mới vào danh sách `MAY_TINH` trong `js/tinh-thue.js`. Màn hình Workpaper tự hiện nó.
4. Thêm một nhánh con vào `data/xuoi.json`, rồi chạy `npm run seed` và dán lại `02_nap_du_lieu.sql`.

## Thêm hoặc sửa một khoản điều chỉnh

Mỗi khoản nằm ở hai file, cùng một id:

- `data/nguoc.json`: tên, căn cứ pháp lý, ví dụ. Đây cũng là nhánh trên sơ đồ From profit.
- `data/dieu-chinh.json`: chỉ tiêu (`box`), chỉ tiêu đảo ngược năm sau (`rev`), tính chất (`nat`: P vĩnh viễn, T tạm thời, E tùy trường hợp), cách tính, tài khoản, cách lọc sổ, chứng từ, cơ sở dẫn liệu, mức rủi ro.

Rồi thêm id đó vào điều khoản tương ứng trong `phuLuat` của `data/ra-soat.json`. Chạy `npm run kiem-tra`: máy báo lỗi nếu một điều khoản trong bảng không có khoản nào và cũng không có lý do.

Mã như B4.12 là số thứ tự riêng của thư viện, không phải mã chính thức trên tờ khai. Chênh lệch tạm thời mặc định vào B4 và B12; tờ tính có ô chọn đưa sang B7.

Số liệu nhập ở Workpaper chỉ nằm trong trình duyệt của bạn. Không đưa số liệu khách hàng vào các file trong repo, vì repo có thể công khai.

## Thêm một sắc thuế mới

1. Tạo `data/<tên>.json` theo đúng dạng của `data/vat.json`.
2. Thêm sắc thuế và sơ đồ vào `js/thue.js`. Menu, tìm kiếm và file SQL tự nhận.
3. Muốn AI đọc được sơ đồ mới thì thêm tên vào `TEN`, `PHAN` và hàm `chonPhan` trong `api/hoi.js`.
4. Chạy `npm run seed` và `npm run kiem-tra`.

## Chạy trên máy

Cần cài Node.js. Trong thư mục này chạy `npx serve` rồi mở địa chỉ hiện ra. Mở thẳng file `index.html` sẽ không chạy vì trình duyệt chặn đọc file JSON.

`npm run kiem-tra` kiểm tra dữ liệu và phép tính.

## Cập nhật khi luật đổi

Mỗi nhánh có `law`: danh sách `{doc, ref, text}`, trong đó `doc` là mã ở `data/van-ban.json`. Phần `note` là lưu ý thực hành, không phải nội dung văn bản. Danh sách văn bản còn thiếu nằm ở màn hình Sources.

`02_nap_du_lieu.sql` ghi đè nội dung sơ đồ trong Supabase bằng nội dung file JSON. Nếu bạn đã sửa trực tiếp trong Supabase thì chép về JSON trước. Ghi chú riêng không bị ảnh hưởng.
