# Nhà Trọ Xanh – Quản lý nhà trọ

Bài tập lớn cuối kỳ Lập trình Web – Đề 4. React + Express + MongoDB, viết bằng TypeScript.

- Kế hoạch, thiết kế CSDL, danh sách API: [PLAN.md](PLAN.md)
- Phân công: [phancong.md](phancong.md)

## Bản demo

| Phần | Link | Nền tảng |
|---|---|---|
| Web (client) | https://nhatro.takebin.xyz (dự phòng: https://nhom7-ltw-cuoi-ky-v1-1.vercel.app) | Vercel |
| API (server) | https://nhatro-api.onrender.com | Render (gói Free) |
| CSDL | MongoDB Atlas, cluster M0, database `nhatro` | Atlas |

Server dùng gói Free của Render nên sẽ "ngủ" khi không có ai truy cập. Lần mở đầu tiên có thể mất khoảng 50 giây, các lần sau bình thường.

## Cấu trúc

```
client/   React + TypeScript (Vite), React Router, Redux Toolkit, Tailwind
server/   Express 5 + TypeScript, Mongoose, JWT
```

## Cài đặt và chạy

Yêu cầu: Node.js 20+, MongoDB (cài local hoặc dùng MongoDB Atlas).

```bash
# 1. Server
cd server
npm install
cp .env.example .env      # sửa MONGO_URI, JWT_SECRET nếu cần
npm run seed              # tạo dữ liệu mẫu
npm run dev               # http://localhost:5000 (chạy file .ts trực tiếp bằng tsx)

# 2. Client (mở terminal khác)
cd client
npm install
npm run dev               # http://localhost:5173
```

Kiểm tra kiểu: `npm run type-check` (chạy được ở cả `client` và `server`).

Client gọi API qua proxy `/api` của Vite nên không cần cấu hình CORS khi dev.

## Tài khoản

Web dùng được cho **nhiều chủ trọ**: mỗi chủ trọ chỉ thấy dãy trọ, phòng, người thuê, hợp đồng, hóa đơn của mình.

- **Quản trị viên:** tạo bằng seed hoặc `npm run migrate:multi-owner`, email và mật khẩu lấy từ `SEED_ADMIN_*` trong `server/.env`. Vào trang **Chủ trọ** để duyệt, từ chối, khóa hoặc mở khóa tài khoản chủ trọ. Quản trị viên không xem được dữ liệu nhà trọ của ai.
- **Chủ trọ:** tự đăng ký ở `/register` (chọn "Tôi là chủ trọ"), chờ quản trị viên duyệt. Tài khoản chủ trọ mẫu do seed tạo từ `SEED_OWNER_*`.
- **Người thuê:** có 2 cách
  1. Tự đăng ký ở `/register`, chọn **nhà trọ** mình thuê. Tài khoản chờ **chủ trọ của nhà đó** duyệt (Người thuê → lọc "Chờ duyệt" → **Duyệt** hoặc **Từ chối**).
  2. Chủ trọ tạo trực tiếp ở **Người thuê → Thêm người thuê** (dùng được ngay).
- **Khách:** không cần đăng nhập, xem phòng trống và gửi liên hệ.

Repo để công khai nên không ghi mật khẩu vào code hay README; ai cần tài khoản thì hỏi trưởng nhóm.

Seed tạo thêm 9 người thuê mẫu (`thue2@example.com`…) có mật khẩu ngẫu nhiên, không đăng nhập được, chỉ để có dữ liệu cho các phòng; 2 người thuê và 1 chủ trọ (`chutro.moi@example.com`) đang chờ duyệt để thử chức năng duyệt.

### Chuyển database cũ (1 chủ trọ) sang nhiều chủ trọ

Không xóa dữ liệu: gắn người thuê chưa có chủ trọ theo hợp đồng của họ (chưa có hợp đồng thì gắn cho chủ trọ duy nhất), tạo quản trị viên từ `SEED_ADMIN_*` nếu chưa có.

```bash
npm run backup                          # sao lưu trước cho chắc
npm run migrate:multi-owner             # chạy thử, chỉ in ra sẽ đổi gì
npm run migrate:multi-owner -- --force  # ghi vào database
```

## Sao lưu và khôi phục dữ liệu

Seed **xóa toàn bộ** dữ liệu cũ rồi tạo lại, nên nếu database đã có tài khoản thì `npm run seed` sẽ dừng và nhắc sao lưu trước. Chạy trong thư mục `server`:

```bash
npm run backup                              # xuất mọi collection ra server/backups/<db>-<thời gian>/
npm run seed -- --force                     # chắc chắn muốn xóa và tạo lại dữ liệu mẫu
npm run restore -- backups/<thư mục> --force  # ghi đè database bằng bản sao lưu
```

Bản sao lưu dùng định dạng EJSON nên giữ nguyên ObjectId và ngày tháng. Thư mục `server/backups/` không đưa lên git vì chứa dữ liệu cá nhân (CCCD, số điện thoại), nên chép sang nơi an toàn khác.

## Biến môi trường (server/.env)

| Biến | Ý nghĩa |
|---|---|
| PORT | Cổng server, mặc định 5000 |
| MONGO_URI | Chuỗi kết nối MongoDB |
| JWT_SECRET | Khóa ký JWT |
| JWT_EXPIRES_IN | Thời hạn token, ví dụ `1d` |
| CLIENT_URL | Địa chỉ client được phép gọi API (CORS). Nhiều địa chỉ thì cách nhau dấu phẩy |
| SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS | Gửi email nhắc nợ (không bắt buộc). Bỏ trống khi dev thì mail vào hộp thư thử Ethereal |
| SEED_OWNER_NAME, SEED_OWNER_EMAIL, SEED_OWNER_PASSWORD | Tài khoản chủ trọ do `npm run seed` tạo (bắt buộc khi chạy seed) |
| SEED_TENANT_EMAIL, SEED_TENANT_PASSWORD | Tài khoản người thuê có hợp đồng, hóa đơn mẫu (bắt buộc khi chạy seed) |
| SEED_ADMIN_EMAIL, SEED_ADMIN_PASSWORD | Tài khoản quản trị viên duyệt chủ trọ (không bắt buộc khi seed, cần cho `migrate:multi-owner`) |
| SEED_BANK_BIN, SEED_BANK_ACCOUNT, SEED_BANK_NAME | Tài khoản nhận tiền QR gắn vào dãy trọ đầu tiên (không bắt buộc) |

## Deploy

- Server: Render (Root Directory `server`, Build `npm install && npm run build`, Start `npm start`, khai báo các biến môi trường ở trên).
- Database: MongoDB Atlas, lấy chuỗi kết nối gán vào `MONGO_URI`, chạy `npm run seed` một lần (sau đó muốn seed lại phải sao lưu và thêm `--force`). Network Access phải mở `0.0.0.0/0` vì Render không có IP cố định.
- Database `nhatro` trên Atlas là dữ liệu của bản demo. Khi dev, mỗi người đổi tên database trong `.env` của mình (ví dụ `/nhatro_huy`) để chạy seed không xóa mất dữ liệu demo.
- Client: Vercel (Root Directory `client`), đặt `VITE_API_URL=https://<server>.onrender.com/api`. File `vercel.json` đã cấu hình để F5 không bị 404.
