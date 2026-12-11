# Ôn tập — React + GitHub Pages

Website luyện trắc nghiệm **Giải tích 1** và **Xác suất thống kê**, xây dựng từ giao diện `index.html` ban đầu (bản gốc giữ tại `index.template.html`).

- 17 đề HTML trong `GiaiTich/` và `SXTK/`, tổng cộng 600 câu có đáp án.
- Luyện từng câu: chọn phương án, kiểm tra đáp án; thi thử có đồng hồ và tự nộp khi hết giờ.
- Đánh dấu câu cần xem lại, xáo câu hỏi, lưu tiến độ, lịch sử 50 bài, làm lại câu chưa đúng.
- Tự nạp HTML cùng cấu trúc đề nguồn, JSON, TXT, DOCX hoặc PDF có lớp văn bản. Có bước xem trước, sửa câu hỏi/phương án, bổ sung đáp án và bỏ câu nhận diện sai.
- Xuất JSON để gửi bạn bè. Đề riêng lưu bằng IndexedDB, tiến độ và lịch sử lưu bằng localStorage trên trình duyệt; không đồng bộ giữa thiết bị, không có tài khoản/máy chủ.

## Chạy ở máy

Yêu cầu Node.js 24 và npm.

```sh
npm ci
npm run dev
```

```sh
npm test
npm run build
npm run preview
```

`build:data` đọc toàn bộ HTML nguồn, kiểm tra đáp án và tham chiếu SVG rồi tạo `public/exams/*.json`. Thư viện chỉ tải metadata lúc mở trang; nội dung từng đề được tải khi người dùng chọn.

## Nạp đề

Dùng `public/de-mau.txt` làm mẫu. Với TXT, DOCX và PDF, mỗi câu bắt đầu bằng `Câu 1.`, mỗi phương án dùng `A.`, `B.`, `C.`, `D.`. Có thể ghi `Đáp án: B` dưới câu hoặc bảng đáp án cuối đề:

```text
Câu 1. Đạo hàm của $x^2$?
A. $x$
B. $2x$
C. $2$
D. $0$

ĐÁP ÁN
1. B
```

JSON mẫu (đáp án số đếm từ 0, hoặc dùng chữ A–F):

```json
{
  "title": "Đề của mình",
  "subject": "calculus",
  "questions": [
    { "prompt": "Đạo hàm của $x^2$?", "options": ["$x$", "$2x$", "$2$", "$0$"], "correct": "B", "explanation": "Áp dụng quy tắc đạo hàm hàm lũy thừa." }
  ]
}
```

`subject`: `calculus`, `probability` hoặc `other`. Bỏ `correct` hoặc đặt `null` nếu chưa có đáp án; câu đó được loại khỏi mẫu số khi chấm điểm. Hệ thống sử dụng đáp án trong file, không tự suy đoán đáp án. Không tạo lời giải cho các đề nguồn nếu file không có lời giải.

HTML nguồn giữ nguyên công thức SVG; JSON/TXT hỗ trợ LaTeX bằng KaTeX. DOCX/PDF được đọc dưới dạng văn bản: công thức, bảng hoặc bố cục nhiều cột có thể mất định dạng, nên cần xem trước và sửa. PDF scan/ảnh chưa có OCR. Tối đa 20 MB, 500 câu/đề, 100 trang/PDF. Nội dung HTML được lọc trước khi hiển thị; không chạy script từ đề nhập.

Để chia sẻ đề riêng: trong **Đề của tôi**, chọn biểu tượng tải xuống để xuất JSON, gửi file cho bạn bè rồi họ chọn **Nạp đề riêng**. Đề riêng không tự xuất hiện trong thư viện chung của mọi người.

## GitHub Pages

Workflow `.github/workflows/deploy.yml` tự cài dependency, chạy kiểm tra, build và triển khai khi push `main`. Vite dùng đường dẫn tương đối, chạy được dưới đường dẫn repository.

1. Push repository lên GitHub.
2. Trong Settings → Pages, chọn Source: **GitHub Actions**.
3. Xem workflow **Deploy to GitHub Pages** hoàn thành.

Hướng dẫn nền tảng: [Vite — GitHub Pages](https://vite.dev/guide/static-deploy.html#github-pages).

Để bổ sung đề chung, thêm HTML đúng cấu trúc vào một trong hai thư mục nguồn rồi commit/push. Build tiếp theo tự cập nhật thư viện. Không cần sửa danh sách đề bằng tay.

## Kiểm tra giao diện

```sh
npx playwright install chromium
npx playwright test
```

Kiểm tra desktop/mobile, tìm kiếm/lọc, công thức SVG, trả lời/chấm điểm, tiếp tục sau reload, nạp TXT, chỉnh đáp án, xuất/xóa JSON, lịch sử, và hết giờ tự nộp.
