# PHÂN CÔNG CÔNG VIỆC – NHÓM 6 NGƯỜI

Mỗi người phụ trách trọn vẹn chức năng của mình **từ model → API → giao diện**, tự commit bằng tài khoản Git của mình, và phải giải thích được code mình viết khi bảo vệ.

Xem thiết kế chung (collection, API, route) trong [PLAN.md](PLAN.md).

| TV | Thành viên (GitHub) | Phụ trách | Collection | Phụ thuộc |
|---|---|---|---|---|
| TV1 | takebin207 (trưởng nhóm) | Nền tảng, xác thực, quản lý người thuê, deploy | users | – |
| TV2 | Ngô Văn Huy (huyngovv) | Dãy trọ, phòng, trang khách, liên hệ | buildings, rooms, contacts | TV1 |
| TV3 | Lê Đức Anh (leteo091107-hue) | Hợp đồng, trang "Phòng của tôi" | contracts | TV1, TV2 |
| TV4 | Chu Hữu Lợi (chuhuuloi) | Chỉ số điện nước, yêu cầu sửa chữa | readings, repairrequests | TV2, TV3 |
| TV5 | Nguyễn Việt Cường (cuongnguyen31107-debug) | Hóa đơn, xuất PDF, giá điện bậc thang | invoices | TV3, TV4 |
| TV6 | Lê Tiến Mạnh (B25DCTV055-LeTienManh) | Dashboard thống kê, biểu đồ, email nhắc nợ | (dùng invoices, rooms) | TV5 |

---

## TV1 – Trưởng nhóm: Nền tảng + Xác thực + Người thuê

**Server**
- Khởi tạo project Express 5: `app.ts`, cấu hình TypeScript, kết nối MongoDB, `.env.example`, CORS, morgan, phục vụ thư mục `uploads/`.
- `utils/ApiError.ts`, `middlewares/errorHandler.ts` (404 + lỗi tập trung, xử lý lỗi Mongoose: ValidationError → 400, CastError → 404, duplicate key → 409, JWT hết hạn → 401).
- `middlewares/auth.ts`: `requireAuth` (xác thực JWT), `requireRole(...roles)`.
- Model `User` (bcrypt hash ở pre-save, `toJSON` bỏ password).
- API auth: đăng ký, đăng nhập (JWT 1 ngày, payload chỉ `{ id, role }`), lấy/sửa thông tin cá nhân, đổi mật khẩu.
- API users (owner): danh sách người thuê có tìm kiếm `$regex` + phân trang server, tạo, sửa, khóa/mở khóa.
- Script seed: tài khoản demo + gọi seed của các TV khác (mỗi TV bổ sung dữ liệu của mình vào `seed.ts`).

**Client**
- Khởi tạo Vite + TypeScript + React Router + Redux Toolkit + Tailwind, proxy `/api`.
- `api/axiosClient.ts` (gắn token, tự đăng xuất khi 401).
- `AuthContext`, `ThemeContext` (sáng/tối lưu localStorage).
- Redux: `store/index.ts` (configureStore), `store/hooks.ts` (useAppDispatch/useAppSelector có kiểu), `toastSlice` (thông báo toàn app).
- `types/index.ts`: kiểu dữ liệu dùng chung (User, Paged, ApiError, FormErrors).
- Custom hook: `useFetch`, `useDebounce`, `useLocalStorage`.
- Component dùng chung: `Button`, `Input`, `Select`, `Textarea`, `Modal`, `ConfirmDialog`, `Pagination`, `Badge`, `Spinner`, `EmptyState`, `PageHeader`, `Toast`, `Header`, `Sidebar`, `MainLayout`, `DashboardLayout`, `ProtectedRoute`.
- Trang: Trang chủ, Đăng nhập, Đăng ký, Hồ sơ cá nhân, 404, Quản lý người thuê (`/owner/tenants`, `/owner/tenants/new`, `/owner/tenants/:id`).
- README, deploy Vercel + Render + Atlas.

**Điểm phải giải thích được khi bảo vệ:** luồng JWT, vì sao payload không chứa email/password, middleware phân quyền, cách `ProtectedRoute` dùng `<Navigate />`, khi nào dùng Context và khi nào dùng Redux, cleanup trong `useDebounce`/`useFetch` (AbortController).

---

## TV2 – Dãy trọ, Phòng, Trang khách, Liên hệ (Ngô Văn Huy)

**Server**
- Model `Building` (name, address, owner, elecPrice, waterPrice, serviceFee, `elecTiers: [{ upTo, price }]`).
- Model `Room` (building, code, price, area, floor, maxPeople, status, description, images) – unique index `(building, code)`.
- Model `Contact` (room, name, phone, message, status).
- API `/api/buildings` CRUD (owner). Không cho xóa dãy còn phòng → 400.
- API `/api/rooms`: khách chỉ thấy `status: 'empty'`; lọc `minPrice/maxPrice/minArea/maxArea` bằng `$gte/$lte`, `status` bằng `$in`, phân trang server, `populate('building')`.
- Không cho xóa phòng đang thuê → 400. Không cho đổi tay trạng thái sang `rented` (do hợp đồng quyết định).
- API `/api/contacts`: khách gửi (validate số điện thoại), owner xem + đánh dấu đã liên hệ.

**Client**
- `/rooms`: danh sách phòng trống, bộ lọc giá/diện tích (dùng `useDebounce`), `RoomCard`, phân trang.
- `/rooms/:id`: chi tiết phòng (`useParams`) + `ContactForm` (form controlled, hiện lỗi).
- `/owner/buildings`: CRUD dãy trọ, form có phần nhập bậc giá điện thêm/bớt dòng.
- `/owner/rooms`: bảng phòng lọc theo dãy, trạng thái; form thêm/sửa (modal), `RoomStatusBadge`.
- `/owner/contacts`: danh sách liên hệ.
- Seed: 2 dãy trọ, ~15 phòng.

**Phải giải thích được:** toán tử `$gte/$lte/$in`, phân trang `skip/limit`, unique index kép, debounce.

---

## TV3 – Hợp đồng + Phòng của tôi (Lê Đức Anh)

**Server**
- Model `Contract` (room, tenant, startDate, endDate, rentPrice, deposit, status, endedAt, note).
- `POST /api/contracts`: kiểm tra phòng tồn tại, không ở trạng thái `repairing`, **không có hợp đồng `active`** → nếu có trả 409; người thuê chưa có hợp đồng active khác; `endDate > startDate`. Tạo xong đổi `room.status = 'rented'`.
- `PATCH /api/contracts/:id/end`: đổi `status = 'ended'`, `endedAt`, trả phòng về `empty`.
- `GET /api/contracts` (owner) lọc theo trạng thái, dãy, tìm theo tên người thuê, phân trang.
- `GET /api/contracts/me` (tenant): hợp đồng đang hiệu lực + thông tin phòng, dãy.
- Bổ sung cho TV1: không cho khóa người thuê đang có hợp đồng active.

**Client**
- `/owner/contracts`: danh sách, nút "Kết thúc hợp đồng" (ConfirmDialog).
- `/owner/contracts/new`: form chọn phòng trống + chọn người thuê, ngày bắt đầu/kết thúc, tiền cọc; validate; lưu xong `useNavigate` về danh sách.
- `/tenant`: trang "Phòng của tôi" (thông tin phòng, hợp đồng, số ngày còn lại).
- Seed: hợp đồng cho ~8 phòng.

**Phải giải thích được:** cách chặn trùng hợp đồng, vì sao trạng thái phòng đổi ở server chứ không ở client.

---

## TV4 – Chỉ số điện nước + Yêu cầu sửa chữa

**Server**
- Model `Reading` (room, month `YYYY-MM`, elecOld, elecNew, waterOld, waterNew) – unique `(room, month)`.
- `GET /api/readings?month=&building=`: trả danh sách tất cả phòng đang thuê kèm chỉ số cũ (lấy `elecNew/waterNew` tháng trước) và chỉ số tháng này nếu đã nhập.
- `POST /api/readings/bulk`: nhận mảng, **kiểm tra từng dòng** (số không âm, mới ≥ cũ), nếu có dòng sai trả 400 với `errors: [{ room, field, message }]`; đúng hết thì upsert. Không cho sửa chỉ số tháng đã phát hành hóa đơn.
- Model `RepairRequest` (room, tenant, title, description, images, status, `history[]`).
- Upload ảnh bằng **multer**: chỉ nhận jpg/png/webp, ≤ 2MB, tối đa 3 ảnh; sai → 400.
- `POST /api/repair-requests` (tenant, phòng lấy từ hợp đồng active), `GET` (tenant chỉ thấy của mình), `PATCH /:id/status` (owner, chỉ cho đi tiến: new → processing → done).

**Client**
- Redux `readingSlice`: giữ bảng chỉ số đang nhập (`setRows`, `updateCell`, `setRowErrors`).
- `/owner/readings`: chọn tháng + dãy, **một bảng nhập cho tất cả phòng**, validate ngay khi gõ, lỗi hiện đỏ tại dòng sai, `useRef` focus ô lỗi đầu tiên, nút Lưu tất cả.
- `/tenant/repairs`, `/tenant/repairs/new`: gửi yêu cầu kèm ảnh (xem trước bằng `URL.createObjectURL`, thu hồi khi bỏ ảnh / unmount).
- `/owner/repairs`: danh sách, lọc trạng thái, nút chuyển trạng thái, `RepairTimeline`.
- Seed: chỉ số 3 tháng gần nhất.

**Phải giải thích được:** validate từng dòng ở cả client và server, multer fileFilter/limits, cleanup object URL.

---

## TV5 – Hóa đơn (+ nâng cao: PDF, giá điện bậc thang)

**Server**
- Model `Invoice` – unique `(room, month)`; các khoản tiền lưu lồng trong document.
- `utils/calcInvoice.ts`: tổng = tiền phòng + tiền điện + (nước mới − cũ) × giá nước + phí dịch vụ. Tiền điện: nếu dãy có `elecTiers` thì tính **bậc thang**, không thì × đơn giá.
- `POST /api/invoices/generate { month, building }`: phát hành cho các phòng đã có chỉ số tháng đó; phòng đã có hóa đơn → bỏ qua và báo lại; gọi lẻ 1 phòng đã có → 409.
- `GET /api/invoices`: owner lọc tháng/trạng thái/dãy + phân trang; tenant **chỉ thấy hóa đơn của mình** (lọc theo tenant ở server).
- `GET /api/invoices/:id`: tenant xem hóa đơn không phải của mình → **403**.
- `PATCH /api/invoices/:id/pay` (owner): đánh dấu đã thu, lưu `paidAt`.

**Client**
- Redux `invoiceSlice` (`createAsyncThunk` lấy danh sách, đánh dấu đã thu cập nhật ngay trong store).
- `/owner/invoices`: bảng hóa đơn, lọc tháng/trạng thái, nút "Phát hành hóa đơn tháng", "Đã thu".
- `/owner/invoices/:id`, `/tenant/invoices/:id`: chi tiết từng khoản (`InvoiceDetail` dùng chung), nút **Xuất PDF** (jsPDF).
- `/tenant/invoices`: danh sách hóa đơn của mình.
- Seed: hóa đơn 3 tháng, một số chưa thu.

**Phải giải thích được:** công thức + giá bậc thang, vì sao lưu lại đơn giá trong hóa đơn, kiểm tra 403.

---

## TV6 – Dashboard, Thống kê, Biểu đồ, Email nhắc nợ

**Server** (`routes/stats.routes.ts`, chỉ owner)
- `GET /api/stats/overview`: số phòng theo trạng thái (Aggregation `$group` theo status), tổng nợ, doanh thu tháng này.
- `GET /api/stats/revenue?year=`: **Aggregation** doanh thu theo tháng (`$match` đã thu + năm, `$group` theo month, `$sort`), trả đủ 12 tháng (tháng không có = 0).
- `GET /api/stats/debtors`: **Aggregation** phòng nợ tiền (`$match unpaid`, `$group` theo room, `$lookup` rooms/users, `$sort` tổng nợ giảm dần).
- `POST /api/stats/debtors/remind`: gửi email nhắc nợ bằng **nodemailer** cho người thuê đang nợ (cấu hình SMTP trong `.env`, dev dùng Ethereal).

**Client**
- `/owner` (DashboardPage): `StatCard` (phòng trống / đang thuê / đang sửa / tổng nợ), **biểu đồ doanh thu 12 tháng** (Recharts), chọn năm, bảng phòng nợ tiền + nút "Gửi email nhắc nợ".
- Custom hook `usePolling` (tự tải lại số liệu mỗi 60s, `setInterval` + cleanup) – dùng cho dashboard.
- Kiểm tra toàn bộ giao diện responsive (điện thoại/máy tính), chụp ảnh màn hình cho báo cáo.
- Phụ trách tổng hợp **báo cáo PDF** và **video demo** (mọi người gửi nội dung phần mình).

**Phải giải thích được:** từng stage của pipeline, `$lookup`, vì sao phải bù tháng = 0 ở server.

---

## Phần làm thêm / làm thay (ghi để tính % đóng góp)

- **TV1 làm thêm – Thanh toán bằng mã QR:** chủ trọ nhập tài khoản ngân hàng ở trang Dãy trọ (`Building.bank`); hóa đơn chưa thu hiện mã VietQR (chuẩn NAPAS, tự tạo trong `utils/vietqr.ts`, có CRC16) để người thuê quét bằng app ngân hàng, số tiền và nội dung điền sẵn; file PDF hóa đơn in kèm mã QR. Chủ trọ vẫn tự bấm "Đã thu" sau khi kiểm tra tài khoản.
- **TV1 sửa giúp phần TV6 (sau khi test bản demo):** gửi mail nhắc nợ báo "Lỗi server" khi chưa cấu hình SMTP → trả thông báo rõ ràng (503/502) và hiện link xem email thử; nhãn trục Y biểu đồ doanh thu bị lặp.
- **TV1 sửa giúp phần TV3 – phân quyền hợp đồng:** 3 API hợp đồng chưa kiểm tra chủ trọ nên chủ trọ A xem, kết thúc và tạo được hợp đồng trên phòng của chủ trọ B. Đã giới hạn `GET /api/contracts` theo dãy trọ của chủ trọ đang đăng nhập; `PATCH /:id/end` và `POST /` trả 404 nếu phòng không thuộc dãy của mình.
- **TV1 làm thêm – Nhiều chủ trọ:** thêm vai trò quản trị viên (`admin`) duyệt, khóa tài khoản chủ trọ (trang `/admin`); chủ trọ tự đăng ký ở `/register`; người thuê chọn nhà trọ khi đăng ký và chỉ chủ trọ nhà đó duyệt được; người thuê gắn với chủ trọ (`User.owner`) nên mỗi chủ trọ chỉ thấy, sửa, khóa, tạo hợp đồng với người thuê của mình. Có script `npm run migrate:multi-owner` chuyển dữ liệu cũ, không xóa gì.

## Việc chung (ai cũng làm)

- Viết phần báo cáo về chức năng mình làm (API, giao diện, ảnh chụp).
- Bổ sung dữ liệu seed cho collection của mình.
- Review ít nhất 1 Pull Request của người khác.
- Quay phần demo chức năng của mình (1–2 phút).

## Bảng % đóng góp dự kiến (ghi vào báo cáo mục g)

| TV | Công việc | % |
|---|---|---|
| TV1 | Nền tảng, auth, người thuê, deploy, README | 18% |
| TV2 | Dãy trọ, phòng, trang khách, liên hệ | 17% |
| TV3 | Hợp đồng, phòng của tôi | 15% |
| TV4 | Chỉ số điện nước, sửa chữa + upload | 17% |
| TV5 | Hóa đơn, PDF, bậc thang | 17% |
| TV6 | Thống kê, biểu đồ, email, tổng hợp báo cáo | 16% |
