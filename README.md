# Học Từ Vựng

Web app flashcard học từ vựng ngoại ngữ, dùng thuật toán ôn tập ngắt quãng **FSRS** (thư viện [ts-fsrs](https://github.com/open-spaced-repetition/ts-fsrs)).

## Chạy

Mở `index.html` bằng trình duyệt (cần internet để tải ts-fsrs từ CDN).

## Tính năng

- Thêm từ (từ, nghĩa, phiên âm, ví dụ, chủ đề), thêm nhanh nhiều từ bằng định dạng `từ | nghĩa | ví dụ | chủ đề`
- Ôn tập flashcard: Quên / Khó / Nhớ / Dễ, FSRS tự tính ngày ôn lại; phím tắt Space, 1–4
- **Tra từ tự động** (nút 🔍 Tra từ): nghĩa tiếng Việt từ Google Dịch; tiếng Anh có thêm các nghĩa theo từ loại ([Wiktionary tiếng Việt](https://vi.wiktionary.org)), phiên âm, ví dụ và ghi âm thật ([Free Dictionary API](https://dictionaryapi.dev)); tiếng Trung có pinyin ([pinyin-pro](https://github.com/zh-lx/pinyin-pro)); tự nhận ngôn ngữ theo chữ viết. MyMemory làm nguồn dự phòng. Từ bạn tra được gửi tới các dịch vụ này.
- **Tra từ tiếng Việt** (nút 🔍 Tra tiếng Việt cạnh ô Nghĩa): gõ nghĩa tiếng Việt để tìm từ trong ngôn ngữ đang học
- **Bảng xếp hạng** (tab Xếp hạng): người đã đăng nhập tự chọn tham gia với tên hiển thị; xếp theo lượt ôn 7 ngày, chuỗi ngày học, số từ đã thuộc. Chỉ công khai tên hiển thị và các con số này. Chỉ quản trị viên được gỡ dòng khỏi bảng; người bị gỡ không tự tham gia lại được cho đến khi quản trị viên cho phép.
- Phát âm: dùng ghi âm thật nếu có, không thì giọng đọc của trình duyệt; tùy chọn tự đọc khi hiện thẻ; phím P để nghe
- **Loại từ** (danh từ, động từ…): ô riêng khi thêm/sửa từ, hiện trên thẻ và trong danh sách; tra từ tự điền nếu Google có
- **Bộ từ có sẵn** (thư mục `decks/`, theo đề cương HSK 3.0, nguồn [Prep](https://prepedu.com)): HSK1 (298 từ) và HSK 7-9 (5.595 thẻ; nghĩa tham khảo CC-CEDICT, CC BY-SA 4.0). Bấm nạp lần nữa để cập nhật: từ trùng được sửa theo bộ mới nhưng giữ tiến độ ôn và giữ nghĩa bạn đã tự sửa; từ của bộ không còn trong file bị xóa (app hỏi trước). Định dạng file: `{name, lang, words: [{w, p, t, m}]}`
- Thống kê: chuỗi ngày học, lượt ôn hôm nay, tỉ lệ nhớ 30 ngày, biểu đồ lượt ôn 14 ngày và từ cần ôn 7 ngày tới, tiến độ mới / đang học / đã thuộc
- Hai chiều học: từ → nghĩa hoặc nghĩa → từ; giới hạn số từ mới mỗi ngày
- Danh sách: tìm kiếm, lọc theo chủ đề, sửa, xóa
- Dữ liệu lưu trong `localStorage`; xuất/nhập file JSON để sao lưu
- **Đồng bộ giữa các thiết bị** (Cài đặt → Đăng nhập bằng Google): dùng Firebase Auth + Firestore. App vẫn chạy offline; khi có mạng, thay đổi được đẩy lên và các máy khác nhận ngay. Mỗi từ có mốc `updated`, bản sửa sau cùng thắng; từ trùng chữ giữa hai máy (vd cùng nạp HSK1) được gộp, giữ bản đã ôn nhiều hơn.

## Đồng bộ (Firebase)

- Cấu hình nằm trong `firebase-config.js` (dự án Firebase `vocab-app-f10b9`). Đặt `firebaseConfig = null` để tắt đồng bộ.
- Dữ liệu trên Firestore: `users/{uid}/words/{id}`, `users/{uid}/meta/main`, `users/{uid}/logs/{YYYY-MM}`, bảng xếp hạng `leaderboard/{uid}`.
- Security Rules: xem file `firestore.rules` (đã dán vào Firebase Console → Firestore → Rules). Khi đổi quản trị viên, sửa cả `adminUids` trong `firebase-config.js` lẫn hàm `isAdmin()` trong rules.
- Tên miền được phép đăng nhập (Authentication → Settings → Authorized domains): `localhost`, `anhngoc4478-blip.github.io`.

## Đưa lên GitHub Pages

1. Tạo repo mới trên GitHub, đẩy thư mục này lên.
2. Settings → Pages → Source: branch `main`, thư mục `/ (root)`.
3. App sẽ có địa chỉ `https://<tên-bạn>.github.io/<tên-repo>/`.
