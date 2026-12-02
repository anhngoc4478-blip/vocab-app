// Cấu hình Firebase cho tính năng đồng bộ (dự án "vocab-app").
// Lấy từ Firebase Console → Project settings → Your apps → Web app.
// Các giá trị này được phép công khai: dữ liệu được bảo vệ bằng Security Rules của Firestore
// (mỗi người chỉ đọc/ghi được users/{uid của mình}).
// Đặt thành null thì app vẫn chạy bình thường, chỉ không có đồng bộ.
export const firebaseConfig = {
  apiKey: "AIzaSyDVc1XmzNmZ99GTu0ef0qxkh915DkrkEJM",
  authDomain: "vocab-app-f10b9.firebaseapp.com",
  projectId: "vocab-app-f10b9",
  storageBucket: "vocab-app-f10b9.firebasestorage.app",
  messagingSenderId: "1001500387767",
  appId: "1:1001500387767:web:cc17e6c8b969f1a3a32032",
};

// Tài khoản quản trị bảng xếp hạng (UID trong Firebase Authentication).
// Chỉ những tài khoản này được gỡ người khác khỏi bảng; danh sách phải khớp với Security Rules.
export const adminUids = ["I8U27Ou638gaNjLpcT8rl6dHzG53"];
