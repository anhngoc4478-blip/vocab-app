# Học Từ Vựng

Web app flashcard học từ vựng ngoại ngữ, dùng thuật toán ôn tập ngắt quãng **FSRS** (thư viện [ts-fsrs](https://github.com/open-spaced-repetition/ts-fsrs)).

## Chạy

Mở `index.html` bằng trình duyệt (cần internet để tải ts-fsrs từ CDN).

## Tính năng

- Thêm từ (từ, nghĩa, phiên âm, ví dụ, chủ đề), thêm nhanh nhiều từ bằng định dạng `từ | nghĩa | ví dụ | chủ đề`
- Ôn tập flashcard: Quên / Khó / Nhớ / Dễ, FSRS tự tính ngày ôn lại; phím tắt Space, 1–4
- Phát âm bằng giọng đọc của trình duyệt (chọn ngôn ngữ trong Cài đặt)
- Hai chiều học: từ → nghĩa hoặc nghĩa → từ; giới hạn số từ mới mỗi ngày
- Danh sách: tìm kiếm, lọc theo chủ đề, sửa, xóa
- Dữ liệu lưu trong `localStorage`; xuất/nhập file JSON để sao lưu

## Đưa lên GitHub Pages

1. Tạo repo mới trên GitHub, đẩy thư mục này lên.
2. Settings → Pages → Source: branch `main`, thư mục `/ (root)`.
3. App sẽ có địa chỉ `https://<tên-bạn>.github.io/<tên-repo>/`.
