# Quản Lý Chi Tiêu 50/30/20

Ứng dụng web quản lý chi tiêu cá nhân xây dựng bằng **React + Vite + Tailwind CSS + Recharts**.

## Tính năng chính
- **Tùy chỉnh thu nhập & tỷ lệ động:** Mặc định `17.000.000 ₫`, preset nhanh `50/30/20`, `50/20/30`, `60/20/20` hoặc kéo trượt tùy chỉnh.
- **Smart Quick Log:** Gõ nhanh kiểu `cf 35k`, `an trua 45k`, `grab 28k`, `luong phu 2tr` để tự nhận diện số tiền, loại thu/chi và danh mục.
- **Quản lý danh mục linh hoạt:** Thêm/xóa danh mục và chỉnh sửa hạn mức trực tiếp.
- **Biểu đồ trực quan:** Biểu đồ cột so sánh Mục tiêu vs Thực chi, biểu đồ Donut cơ cấu chi tiêu, biểu đồ Area xu hướng theo ngày.
- **Tự động hóa & Mục tiêu tiết kiệm:** Quản lý giao dịch định kỳ và góp nhanh vào mục tiêu tiết kiệm.
- **Sao lưu dữ liệu:** Tự động lưu trên `localStorage`, hỗ trợ xuất **CSV (UTF-8)**, xuất **JSON Backup** và khôi phục **JSON**.

## Cách deploy nhanh lên Vercel (từ GitHub)
1. Tải giải nén toàn bộ các file trong zip này lên repository GitHub của bạn (**Add file → Upload files**).
2. Vào [vercel.com](https://vercel.com), đăng nhập bằng GitHub.
3. Chọn **Add New → Project** → chọn repo này → bấm **Deploy**.
