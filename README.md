# LingoKids VN — Học Tiếng Anh & Tiếng Trung Lớp 1–5

Ứng dụng web tương tác (PWA, hỗ trợ học offline) giúp học sinh tiểu học từ **Lớp 1 đến Lớp 5** luyện **Tiếng Anh** và **Tiếng Trung** với 80 đơn vị bài học (40 bài Tiếng Anh + 40 bài Tiếng Trung).

## Tính năng chính

- **Video bài học hoạt hình tương tác**: Kết hợp giọng đọc Web Speech API (`en-US` / `zh-CN`) và phụ đề tiếng Việt.
- **Thẻ từ vựng (Flashcards)** & **Trắc nghiệm (Quiz)** tính điểm sao thưởng và chuỗi ngày học.
- **Luyện ghép câu & đánh vần**: Trộn từ/chữ cái có kiểm tra đáp án tức thì.
- **Tập viết chữ Hán (`HanziCanvas`)**: Bảng ô điền chữ Mễ hỗ trợ luyện viết theo từng nét.
- **Cài đặt như ứng dụng (PWA)**: Hỗ trợ thêm vào màn hình chính trên điện thoại và học ngoại tuyến.

## Chạy trên máy cá nhân

Yêu cầu [Node.js](https://nodejs.org/) (>= 20.19 hoặc >= 22) hoặc [Bun](https://bun.sh/).

```bash
npm install
npm run dev
```

Kiểm tra kiểu TypeScript và chạy kiểm thử:

```bash
npm run lint
npx tsx --test src/utils/learningEngine.test.ts
```

## Tự động xuất bản lên GitHub Pages

Repository đã được cấu hình sẵn workflow tại `.github/workflows/deploy.yml`:

1. Đẩy mã nguồn lên nhánh `main` (chế độ **Public** để dùng GitHub Pages miễn phí).
2. Vào **Settings → Pages → Build and deployment → Source**, chọn **GitHub Actions**.
3. Sau khi workflow hoàn tất, truy cập ứng dụng tại `https://<tên-tài-khoản>.github.io/<tên-repo>/`.
