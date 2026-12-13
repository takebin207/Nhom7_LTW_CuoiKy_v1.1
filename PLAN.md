# KẾ HOẠCH DỰ ÁN – QUẢN LÝ NHÀ TRỌ

> Bài tập lớn cuối kỳ Lập trình Web – Đề 4. Nhóm 6 thành viên.
> Repo: `<MãNhóm>_LTW_CuoiKy` gồm 2 thư mục `client/` và `server/`.

## 1. Công nghệ

| Phần | Dùng |
|---|---|
| Client | React 19 + Vite + **TypeScript**, React Router 7, Redux Toolkit, Axios, Tailwind CSS v4, Recharts (biểu đồ), jsPDF (xuất PDF) |
| Server | Node.js + Express 5 + **TypeScript** (chạy dev bằng `tsx`, build bằng `tsc`), Mongoose, jsonwebtoken, bcryptjs, multer, nodemailer, dotenv, cors, morgan |
| CSDL | MongoDB (local khi dev, MongoDB Atlas khi deploy) |
| Deploy | Vercel (client), Render (server), MongoDB Atlas |

Toàn bộ code viết **TypeScript** (đề cho cộng điểm), cú pháp ES6 module (`import/export`), không dùng `var`.

Quy ước TypeScript:
- Bật `strict` ở cả client và server. Không dùng `any`; chưa rõ kiểu thì dùng `unknown` rồi ép kiểu (`err as ApiError`).
- Client: kiểu dữ liệu dùng chung để trong `client/src/types/index.ts` (User, Paged, ApiError…). Mỗi TV thêm kiểu của mình vào đây (Room, Contract, Invoice…).
- Client: gọi API theo mẫu `axiosClient.get<Room, Room>(...)` (interceptor đã trả sẵn `res.data`).
- Client: dùng `useAppDispatch` / `useAppSelector` trong `store/hooks.ts`, không dùng trực tiếp `useDispatch` / `useSelector`.
- Server: mỗi model khai báo `interface IRoom` rồi `new Schema<IRoom>(...)`. Controller có kiểu `(req: Request, res: Response)`.
- Server: import trong code server phải ghi đuôi `.js` (`import Room from '../models/Room.js'`), vì đây là quy tắc của Node ESM, dù file thật là `.ts`.
- Trước khi tạo Pull Request phải chạy `npm run type-check` không còn lỗi.

## 2. Vai trò

| Vai trò | Mô tả |
|---|---|
| Khách (chưa đăng nhập) | Xem phòng trống, lọc theo giá/diện tích, xem chi tiết phòng, để lại thông tin liên hệ |
| Chủ trọ (`owner`) | Quản lý dãy trọ, phòng, người thuê, hợp đồng, chỉ số điện nước, hóa đơn, yêu cầu sửa chữa, xem dashboard |
| Người thuê (`tenant`) | Xem phòng + hợp đồng của mình, xem hóa đơn, gửi yêu cầu sửa chữa kèm ảnh |

Tài khoản chủ trọ tạo bằng seed. Người thuê tự đăng ký hoặc được chủ trọ tạo.

## 3. Thiết kế CSDL (8 collection)

```
users ─┬─< buildings ──< rooms ──< contracts >── users(tenant)
       │                   │
       │                   ├──< readings      (chỉ số điện nước theo tháng)
       │                   ├──< invoices      (hóa đơn theo tháng, lồng chi tiết các khoản)
       │                   ├──< repairrequests (lồng lịch sử trạng thái)
       │                   └──< contacts      (khách để lại liên hệ)
```

| Collection | Trường chính | Ghi chú |
|---|---|---|
| **users** | name, email (unique), password (bcrypt), phone, role (`owner`/`tenant`), isActive | |
| **buildings** | name, address, owner → users, elecPrice, waterPrice, serviceFee, elecTiers[] | elecTiers lồng (giá bậc thang) |
| **rooms** | building → buildings, code, price, area, floor, maxPeople, status (`empty`/`rented`/`repairing`), description, images[] | unique (building, code) |
| **contracts** | room → rooms, tenant → users, startDate, endDate, rentPrice, deposit, status (`active`/`ended`), endedAt | chặn 2 hợp đồng active cùng phòng |
| **readings** | room → rooms, month (`YYYY-MM`), elecOld, elecNew, waterOld, waterNew | unique (room, month) |
| **invoices** | room, contract, tenant, month, rent, elec {old,new,used,amount}, water {…}, serviceFee, total, status (`unpaid`/`paid`), paidAt | unique (room, month), chi tiết các khoản lồng trong document |
| **repairrequests** | room, tenant, title, description, images[], status (`new`/`processing`/`done`), history[{status, note, at}] | history lồng |
| **contacts** | room → rooms, name, phone, message, status (`new`/`done`) | |

**Lý do tham chiếu / lồng** (ghi vào báo cáo mục c):
- Tham chiếu `_id` khi dữ liệu dùng chung, tra cứu riêng, số lượng lớn dần (phòng, hợp đồng, hóa đơn).
- Lồng document khi dữ liệu chỉ thuộc về 1 cha và luôn đọc cùng cha: chi tiết khoản tiền của hóa đơn (chụp lại giá tại thời điểm phát hành, sau này đổi đơn giá không ảnh hưởng hóa đơn cũ), lịch sử trạng thái yêu cầu sửa chữa, bậc giá điện.

## 4. Danh sách API

Mã trạng thái chung: 200 OK, 201 tạo mới, 400 dữ liệu sai, 401 chưa đăng nhập/token hết hạn, 403 không đủ quyền, 404 không thấy, 409 trùng (hợp đồng, hóa đơn tháng), 500 lỗi server.

| Method | URL | Vai trò | Người làm |
|---|---|---|---|
| POST | /api/auth/register | Khách | TV1 |
| POST | /api/auth/login | Khách | TV1 |
| GET | /api/auth/me | Đã đăng nhập | TV1 |
| PATCH | /api/auth/me | Đã đăng nhập | TV1 |
| PATCH | /api/auth/me/password | Đã đăng nhập | TV1 |
| GET | /api/users?role=&q=&page= | owner | TV1 |
| GET/POST | /api/users, /api/users/:id | owner | TV1 |
| PATCH/DELETE | /api/users/:id | owner | TV1 |
| GET | /api/buildings | owner | TV2 |
| POST/PUT/DELETE | /api/buildings/:id | owner | TV2 |
| GET | /api/rooms?status=&minPrice=&maxPrice=&minArea=&maxArea=&page= | Khách (chỉ phòng trống), owner (tất cả) | TV2 |
| GET | /api/rooms/:id | Khách | TV2 |
| POST/PUT/DELETE | /api/rooms/:id | owner | TV2 |
| POST | /api/contacts | Khách | TV2 |
| GET/PATCH | /api/contacts, /api/contacts/:id | owner | TV2 |
| GET | /api/contracts?status=&page= | owner | TV3 |
| GET | /api/contracts/me | tenant | TV3 |
| POST | /api/contracts | owner (409 nếu phòng có HĐ hiệu lực) | TV3 |
| PATCH | /api/contracts/:id/end | owner | TV3 |
| GET | /api/readings?month=&building= | owner | TV4 |
| POST | /api/readings/bulk | owner (400 + lỗi từng dòng) | TV4 |
| GET/POST | /api/repair-requests | tenant (của mình), owner (tất cả) | TV4 |
| PATCH | /api/repair-requests/:id/status | owner | TV4 |
| POST | /api/invoices/generate | owner (409 nếu tháng đã có) | TV5 |
| GET | /api/invoices?month=&status=&page= | owner, tenant (chỉ phòng mình) | TV5 |
| GET | /api/invoices/:id | owner, tenant (403 nếu không phải phòng mình) | TV5 |
| PATCH | /api/invoices/:id/pay | owner | TV5 |
| GET | /api/stats/overview | owner | TV6 |
| GET | /api/stats/revenue?year= | owner (Aggregation) | TV6 |
| GET | /api/stats/debtors | owner (Aggregation) | TV6 |
| POST | /api/stats/debtors/remind | owner (gửi email) | TV6 |

## 5. Sơ đồ route React

```
/                         MainLayout
├── (index)               HomePage                 TV1/TV2
├── rooms                 RoomListPage (lọc)       TV2
├── rooms/:id             RoomDetailPage + form liên hệ  TV2
├── login, register       TV1
├── profile               (bảo vệ) ProfilePage     TV1
/owner                    ProtectedRoute(owner) → DashboardLayout (<Outlet />)
├── (index)               DashboardPage            TV6
├── buildings, rooms      TV2
├── contacts              TV2
├── tenants, tenants/new, tenants/:id  TV1
├── contracts, contracts/new           TV3
├── readings              TV4
├── repairs               TV4
├── invoices, invoices/:id             TV5
/tenant                   ProtectedRoute(tenant) → DashboardLayout
├── (index)               MyRoomPage (phòng + hợp đồng)  TV3
├── invoices, invoices/:id            TV5
├── repairs, repairs/new              TV4
*                         NotFoundPage             TV1
```

## 6. Đối chiếu 9 nhóm yêu cầu

| # | Yêu cầu | Làm ở đâu |
|---|---|---|
| 1 | HTML ngữ nghĩa, responsive | `Header` (header/nav), `MainLayout` (main), mọi form có `<label>`; Tailwind breakpoint `sm/md/lg`; sidebar thu gọn trên điện thoại |
| 2 | ES6 + TypeScript | `strict`, ESLint chặn `var`; cập nhật state bằng spread/map/filter; async/await trong `api/*` |
| 3 | ≥ 15 component, key ổn định, form controlled có lỗi | `components/common/*` (Button, Input, Select, Modal, Pagination, Badge, Spinner, EmptyState, ConfirmDialog, Toast, PageHeader…), key = `_id` |
| 4 | Hooks + ≥ 2 custom hook | `useFetch`, `useDebounce`, `useLocalStorage` (TV1), `useCountdown`/`usePolling` (TV6); `useRef` focus ô input, `useMemo` tính tổng, `useCallback` cho handler truyền xuống |
| 5 | Routing | nested + `<Outlet />`, `/owner/tenants/:id` + `useParams`, `NavLink` active, `useNavigate` sau khi lưu, `ProtectedRoute` dùng `<Navigate />`, trang 404 |
| 6 | Context + Redux | Context: `AuthContext`, `ThemeContext`. Redux: `toastSlice` (TV1), `readingSlice` (bảng nhập chỉ số – TV4), `invoiceSlice` (TV5) |
| 7 | REST API | router tách theo tài nguyên, `errorHandler` tập trung, `ApiError`, validate đầu vào ở controller |
| 8 | MongoDB | 8 collection; `$regex` (tìm người thuê), `$gte/$lte` (lọc giá, diện tích), `$in` (lọc trạng thái); phân trang `skip/limit`; Aggregation: doanh thu theo tháng, phòng nợ tiền |
| 9 | Bảo mật | JWT hết hạn `1d`, payload chỉ có `id` + `role`, bcrypt, middleware `requireAuth` + `requireRole`, kiểm tra sở hữu hóa đơn trả 403, `.env` |

**Yêu cầu riêng đề 4:**
- Hóa đơn tính ở server, từ chối chỉ số mới < cũ, unique index (room, month) → TV4, TV5
- Không tạo HĐ khi phòng đang có HĐ hiệu lực, tự đổi trạng thái phòng → TV3
- Bảng nhập chỉ số cho tất cả phòng, lỗi hiện tại dòng sai → TV4
- Doanh thu theo tháng + phòng nợ tiền bằng Aggregation → TV6
- Người thuê gọi API hóa đơn phòng khác nhận 403 → TV5

**Nâng cao (làm đủ cả 4):**
- Xuất hóa đơn PDF (jsPDF ở client) → TV5
- Giá điện bậc thang (`elecTiers` trong building) → TV5 (tính), TV2 (form nhập bậc)
- Gửi email nhắc nợ (nodemailer, dùng Ethereal/Gmail App Password) → TV6
- Biểu đồ doanh thu 12 tháng (Recharts) → TV6
- Deploy Vercel + Render + Atlas → TV1
- Thanh toán hóa đơn bằng mã VietQR (tài khoản ngân hàng của dãy trọ, in kèm trong PDF) → TV1

## 7. Tiến độ (4 tuần)

| Tuần | Việc |
|---|---|
| 1 | TV1 dựng khung + auth + component chung, đẩy lên `main`. Các TV khác viết model + API của mình, test bằng Postman/Thunder Client |
| 2 | Làm giao diện từng chức năng, ghép API. TV2 xong phòng sớm vì TV3, TV4 phụ thuộc |
| 3 | TV5 hóa đơn (cần TV3, TV4), TV6 thống kê (cần TV5). Làm phần nâng cao |
| 4 | Seed dữ liệu đầy đủ, test chéo, sửa lỗi, responsive, deploy, viết báo cáo, quay video |

## 8. Quy ước làm việc

- Mỗi người làm trên nhánh `feature/<tên-chức-năng>`, tạo Pull Request vào `main`, ít nhất 1 người khác review.
- Commit nhỏ, message tiếng Việt hoặc Anh đều được nhưng rõ ràng: `feat(room): loc phong theo gia`, `fix(invoice): chan hoa don trung thang`.
- **Tự commit bằng tài khoản Git của mình** (lịch sử commit dùng để chấm điểm cá nhân).
- Không commit `.env`, `node_modules`, `uploads/`.
- Dùng sẵn những thứ TV1 đã có: `api/axiosClient`, `components/common/*`, `useFetch`, `ApiError`, `requireAuth`, `requireRole`. Không tự viết lại.
- Lỗi trả về luôn có dạng `{ message, errors? }`. `errors` là object `{ tenTruong: 'thông báo' }` hoặc mảng lỗi từng dòng (bảng chỉ số).
- Danh sách phân trang trả về dạng `{ items, total, page, totalPages }`.
