# Exercise 1.1 — Replacing Legacy GridFS with Presigned Storage

## 1. Vì sao loại bỏ GridFS cho media quy mô lớn
- **Hệ sinh thái ngừng phát triển:** `gridfs-stream` đã bị deprecate và lỗi trên MongoDB Driver v6+; dù `multer-gridfs-storage` có bản vá, MongoDB vẫn không phù hợp để phân phối file nhị phân dung lượng lớn.
- **Nghẽn tài nguyên database:** Cắt file thành các chunk BSON 255KB bên trong MongoDB làm nghẽn connection pool, phình bộ nhớ RAM làm việc và tăng tải truy vấn.
- **Thiếu Edge Caching:** Dữ liệu nhị phân nằm trong DB không được cache gốc bởi CDN biên, không tạo thumbnail theo yêu cầu và làm tăng băng thông server.

## 2. Kiến trúc Direct-Upload chuẩn sản xuất (2026)
1. **Pre-Signed Request:** Client đã xác thực gửi metadata file (MIME type, dung lượng byte) lên Express 5 để xin URL upload có chữ ký mã hóa và thời hạn ngắn (`expiresIn <= 300s`).
2. **Direct Binary Transport:** Client đẩy trực tiếp dữ liệu nhị phân lên Object Storage (Cloudflare R2, AWS S3 qua Presigned PUT, hoặc Cloudinary qua Signed Parameters), không đi qua RAM của server ứng dụng.
3. **Lightweight Metadata Persistence:** Sau khi storage xác nhận upload xong, client chỉ gửi JSON nhẹ gồm CDN URL bất biến và metadata bài viết về Express 5 để lưu vào MongoDB.