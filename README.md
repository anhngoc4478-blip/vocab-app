# Học Từ Vựng

Web app flashcard học từ vựng ngoại ngữ, dùng thuật toán ôn tập ngắt quãng **FSRS** (thư viện [ts-fsrs](https://github.com/open-spaced-repetition/ts-fsrs)).

## Chạy

Mở `index.html` bằng trình duyệt (cần internet để tải ts-fsrs từ CDN).

## Tính năng

- Thêm từ (từ, nghĩa, phiên âm, ví dụ, chủ đề), thêm nhanh nhiều từ bằng định dạng `từ | nghĩa | ví dụ | chủ đề`
- Ôn tập flashcard: Quên / Khó / Nhớ / Dễ, FSRS tự tính ngày ôn lại; phím tắt Space, 1–4
- **Tra từ tự động** (nút 🔍 Tra từ): nghĩa tiếng Việt từ Google Dịch; tiếng Anh có thêm các nghĩa theo từ loại ([Wiktionary tiếng Việt](https://vi.wiktionary.org)), phiên âm, ví dụ và ghi âm thật ([Free Dictionary API](https://dictionaryapi.dev)); tiếng Trung có pinyin ([pinyin-pro](https://github.com/zh-lx/pinyin-pro)); tự nhận ngôn ngữ theo chữ viết. MyMemory làm nguồn dự phòng. Từ bạn tra được gửi tới các dịch vụ này.
- **Tra từ tiếng Việt** (nút 🔍 Tra tiếng Việt cạnh ô Nghĩa): gõ nghĩa tiếng Việt để tìm từ trong ngôn ngữ đang học
- **Bảng xếp hạng** (tab Xếp hạng): người đã đăng nhập tự chọn tham gia với tên hiển thị; xếp theo lượt ôn 7 ngày, chuỗi ngày học, số từ đã thuộc. Chỉ công khai tên hiển thị và các con số này.
- Phát âm: dùng ghi âm thật nếu có, không thì giọng đọc của trình duyệt; tùy chọn tự đọc khi hiện thẻ; phím P để nghe
- Nạp sẵn bộ HSK1 (~500 từ tiếng Trung)
- Thống kê: chuỗi ngày học, lượt ôn hôm nay, tỉ lệ nhớ 30 ngày, biểu đồ lượt ôn 14 ngày và từ cần ôn 7 ngày tới, tiến độ mới / đang học / đã thuộc
- Hai chiều học: từ → nghĩa hoặc nghĩa → từ; giới hạn số từ mới mỗi ngày
- Danh sách: tìm kiếm, lọc theo chủ đề, sửa, xóa
- Dữ liệu lưu trong `localStorage`; xuất/nhập file JSON để sao lưu
- **Đồng bộ giữa các thiết bị** (Cài đặt → Đăng nhập bằng Google): dùng Firebase Auth + Firestore. App vẫn chạy offline; khi có mạng, thay đổi được đẩy lên và các máy khác nhận ngay. Mỗi từ có mốc `updated`, bản sửa sau cùng thắng; từ trùng chữ giữa hai máy (vd cùng nạp HSK1) được gộp, giữ bản đã ôn nhiều hơn.

## Đồng bộ (Firebase)

- Cấu hình nằm trong `firebase-config.js` (dự án Firebase `vocab-app-f10b9`). Đặt `firebaseConfig = null` để tắt đồng bộ.
- Dữ liệu trên Firestore: `users/{uid}/words/{id}`, `users/{uid}/meta/main`, `users/{uid}/logs/{YYYY-MM}`, bảng xếp hạng `leaderboard/{uid}`.
- Security Rules (đã đặt trong Firebase Console):

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{uid}/{document=**} {
      allow read, write: if request.auth != null && request.auth.uid == uid;
    }
    match /leaderboard/{uid} {
      allow read: if request.auth != null;
      allow create, update: if request.auth != null && request.auth.uid == uid
        && request.resource.data.keys().hasOnly(['name', 'streak', 'lastDay', 'days', 'learned', 'total', 'updated'])
        && request.resource.data.name is string
        && request.resource.data.name.size() > 0 && request.resource.data.name.size() <= 30
        && request.resource.data.days is map
        && request.resource.data.streak is int && request.resource.data.learned is int && request.resource.data.total is int;
      allow delete: if request.auth != null && request.auth.uid == uid;
    }
  }
}
```

- Tên miền được phép đăng nhập (Authentication → Settings → Authorized domains): `localhost`, `anhngoc4478-blip.github.io`.

## Đưa lên GitHub Pages

1. Tạo repo mới trên GitHub, đẩy thư mục này lên.
2. Settings → Pages → Source: branch `main`, thư mục `/ (root)`.
3. App sẽ có địa chỉ `https://<tên-bạn>.github.io/<tên-repo>/`.
