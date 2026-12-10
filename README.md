# Bao Ngoc — Doll Box portfolio

Website tĩnh, không phụ thuộc thư viện ngoài. Lệnh build: `node build.mjs`, kết quả nằm trong `dist/`.

## Cấu trúc
- `content/site.json`: toàn bộ chữ (giới thiệu, About, Contact, mạng xã hội).
- `content/projects.json`: danh sách dự án. Mỗi mục tương ứng với một trang `/work/<slug>`.
- `src/assets/img/projects/<thư-mục>/`: ảnh của từng dự án.
- `src/assets/mascot/`: các khung hình mascot (spin = xoay 360°, idle = đứng lắc nhẹ).
- `src/assets/css`, `src/assets/js`: phần giao diện và chức năng.
- `src/templates/pages.mjs`: khung HTML của các trang.

## Thêm một dự án
1. Bỏ ảnh vào `src/assets/img/projects/ten-du-an/`, định dạng WebP hoặc JPG.
2. Thêm một mục vào `content/projects.json`, chép theo mẫu của mục có sẵn.
   - Đặt `"featured": true` nếu muốn dự án hiện ở trang Home.
3. Build lại. Nếu thiếu ảnh hoặc trùng slug, lệnh build sẽ báo lỗi chứ không xuất trang hỏng.

## Deploy (Vercel)
Đã có sẵn `vercel.json` với `buildCommand` là `node build.mjs`, `outputDirectory` là `dist` và cleanUrls.
Không đổi `slug` của dự án đã publish. Nếu buộc phải đổi, thêm một mục vào `redirects` trong `vercel.json` để link cũ vẫn mở được.
