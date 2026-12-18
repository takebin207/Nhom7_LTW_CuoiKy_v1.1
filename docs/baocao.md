# BÁO CÁO BÀI TẬP LỚN – LẬP TRÌNH WEB

**Đề 4: Hệ thống quản lý nhà trọ** · Nhóm 7

> **Cách dùng file này**
> - Các mục a–h đặt tên và sắp thứ tự **đúng theo đề** (mục "Yêu cầu quyển báo cáo"). Không đổi tên mục.
> - Mỗi người điền vào phần có ghi tên mình, thay các chỗ `[...]` và xóa dòng hướng dẫn `>` khi xong.
> - Đề giới hạn **tối đa 20 trang nội dung**, vượt là bị trừ điểm. Mỗi người viết phần mình **không quá 1 trang chữ**, ảnh để ở mục f.
> - **Không dán đoạn code dài.** Chỉ trích vài dòng cần minh họa và ghi đường dẫn file trong repo.
> - Ảnh chụp màn hình lưu vào `docs/img/` theo tên gợi ý ở mục f, chụp trên web demo **sau khi seed** để số liệu giống nhau; mỗi trang chính chụp cả máy tính và điện thoại (thu nhỏ cửa sổ ~400px).
> - TV6 (Lê Tiến Mạnh) ghép thành file PDF cuối cùng: khổ A4, trang bìa, mục lục, đánh số trang, hình và bảng có chú thích.

**Trang bìa** (TV6 dàn trang): tên đề tài, mã nhóm, họ tên và mã sinh viên các thành viên.

| Thông tin | |
|---|---|
| Lớp / Học phần | [...] |
| Giảng viên | [...] |
| Repo | https://github.com/takebin207/Nhom7_LTW_CuoiKy_v1.1 |
| Web demo | https://nhatro.takebin.xyz (API: https://nhatro-api.onrender.com) |
| Tài khoản chấm bài | Gửi riêng cho giảng viên khi nộp, **không ghi vào file này** vì repo công khai |

| TV | Họ tên | MSSV | GitHub |
|---|---|---|---|
| TV1 (trưởng nhóm) | Nguyễn Minh Đức | [...] | takebin207 |
| TV2 | Ngô Văn Huy | [...] | huyngovv |
| TV3 | Lê Đức Anh | [...] | leteo091107-hue |
| TV4 | Chu Hữu Lợi | [...] | chuhuuloi |
| TV5 | Nguyễn Việt Cường | [...] | cuongnguyen31107-debug |
| TV6 | Lê Tiến Mạnh | [...] | B25DCTV055-LeTienManh |

---

## a. Giới thiệu đề tài, vai trò người dùng và chức năng đã làm — *TV1*

### a.1. Bài toán

Chủ trọ thường quản lý một hoặc nhiều dãy trọ bằng sổ tay hoặc bảng tính: cuối mỗi tháng phải ghi số điện, số nước từng phòng, tự tính tiền, nhắn tin báo cho người thuê rồi đánh dấu ai đã đóng. Cách làm này dễ tính nhầm, khó biết phòng nào đang nợ và doanh thu từng tháng. Người thuê thì không có chỗ xem lại hóa đơn chi tiết hay báo hỏng hóc.

"Nhà Trọ Xanh" là ứng dụng web giúp chủ trọ quản lý dãy trọ, phòng, người thuê, hợp đồng, chỉ số điện nước và hóa đơn hằng tháng. Người thuê xem hóa đơn, thanh toán bằng mã QR và gửi yêu cầu sửa chữa. Khách tìm phòng trống và để lại liên hệ.

### a.2. Vai trò người dùng

| Vai trò | Làm được gì |
|---|---|
| Khách (chưa đăng nhập) | Xem phòng trống, lọc theo giá và diện tích, xem chi tiết phòng, để lại thông tin liên hệ; đăng ký tài khoản |
| Chủ trọ (`owner`) | Quản lý dãy trọ, phòng, người thuê (tạo tài khoản, duyệt tài khoản tự đăng ký, khóa), hợp đồng, chỉ số điện nước, hóa đơn, yêu cầu sửa chữa, khách liên hệ; xem dashboard, gửi email nhắc nợ. Chỉ thấy dữ liệu của mình |
| Người thuê (`tenant`) | Đăng ký (chờ chủ trọ duyệt), xem phòng và hợp đồng, xem hóa đơn và chi tiết từng khoản, xuất PDF, thanh toán bằng mã QR, gửi yêu cầu sửa chữa kèm ảnh và theo dõi trạng thái |
| Quản trị viên (`admin`), *làm thêm* | Duyệt, từ chối, khóa, mở khóa tài khoản chủ trọ tự đăng ký. Không xem dữ liệu nhà trọ của ai |

Ngoài ra có vai trò `landlord` (người quản lý dãy trọ, menu rút gọn) do TV2 thêm.

### a.3. Danh sách chức năng đã làm

Ký hiệu: ✔ hoàn thành, ◐ làm một phần (ghi rõ phần chưa làm). Không có chức năng nào trong đề chưa hoàn thành.

**Chức năng bắt buộc của đề 4**

| Vai trò | Chức năng | Trạng thái | Người làm |
|---|---|---|---|
| Chủ trọ | Quản lý dãy trọ và phòng (giá thuê, diện tích, trạng thái Trống / Đang thuê / Đang sửa) | ✔ | TV2 |
| Chủ trọ | Tạo hợp đồng gán người thuê vào phòng, kết thúc hợp đồng | ✔ | TV3 |
| Chủ trọ | Nhập chỉ số điện nước cuối tháng cho từng phòng | ✔ | TV4 |
| Chủ trọ | Phát hành hóa đơn, đánh dấu đã thu tiền | ✔ | TV5 |
| Chủ trọ | Dashboard: phòng trống, phòng nợ tiền, doanh thu theo tháng | ✔ | TV6 |
| Chủ trọ | Quản lý tài khoản người thuê | ✔ | TV1 |
| Người thuê | Xem thông tin phòng và hợp đồng | ✔ | TV3 |
| Người thuê | Danh sách hóa đơn và chi tiết từng khoản | ✔ | TV5 |
| Người thuê | Gửi yêu cầu sửa chữa kèm ảnh, theo dõi trạng thái Mới → Đang xử lý → Xong | ✔ | TV4 |
| Khách | Xem phòng còn trống, lọc theo giá và diện tích, để lại thông tin liên hệ | ✔ | TV2 |
| Tất cả | Đăng ký, đăng nhập, hồ sơ, đổi mật khẩu, giao diện sáng/tối | ✔ | TV1 |

**Yêu cầu kỹ thuật riêng của đề 4**

| Yêu cầu | Trạng thái | Người làm |
|---|---|---|
| Hóa đơn tính ở server; từ chối chỉ số mới nhỏ hơn cũ; mỗi phòng 1 hóa đơn mỗi tháng (unique `(room, month)`) | ✔ | TV4, TV5 |
| Không tạo hợp đồng vào phòng đang có hợp đồng hiệu lực; trạng thái phòng tự đổi khi tạo / kết thúc hợp đồng | ✔ | TV3 |
| Nhập chỉ số cho tất cả phòng trên một bảng, lỗi hiện ngay tại dòng sai | ✔ | TV4 |
| Doanh thu theo tháng và phòng nợ tiền dùng Aggregation Pipeline | ✔ | TV6 |
| Người thuê gọi thẳng API hóa đơn phòng khác nhận 403 | ✔ | TV5 |

**Nâng cao (cộng điểm) và làm thêm**

| Chức năng | Trạng thái | Người làm |
|---|---|---|
| Xuất hóa đơn PDF | ✔ | TV5 |
| Giá điện bậc thang | ✔ | TV2 (form), TV5 (tính) |
| Gửi email nhắc nợ | ✔ | TV6 |
| Biểu đồ doanh thu 12 tháng | ✔ | TV6 |
| Triển khai Vercel + Render + MongoDB Atlas | ✔ | TV1 |
| *Làm thêm:* thanh toán hóa đơn bằng mã VietQR (in kèm trong PDF) | ◐ Chưa tự xác nhận đã nhận tiền, chủ trọ vẫn bấm "Đã thu" | TV1 |
| *Làm thêm:* duyệt tài khoản tự đăng ký, nhiều chủ trọ, quản trị viên | ✔ | TV1 |
| *Làm thêm:* kiểm thử tự động (tính tiền, mã QR), sao lưu / khôi phục dữ liệu | ✔ | TV1 |

### a.4. Đối chiếu 9 nhóm yêu cầu chung

| # | Yêu cầu | Đáp ứng ở đâu |
|---|---|---|
| 1 | Giao diện | `Header`, `MainLayout` dùng `header`, `nav`, `main`; mọi form có `<label>`; Tailwind breakpoint `sm/md/lg`, sidebar thu gọn trên điện thoại |
| 2 | Quy chuẩn ES6 | TypeScript `strict` ở cả client và server (cộng điểm), không dùng `var`; cập nhật state bằng spread / `map` / `filter`, không `push` / `splice` |
| 3 | Component, Props, State | 30 component (`components/common/*`…), key = `_id`, form controlled báo lỗi từng ô |
| 4 | React Hooks | 7 custom hook: `useFetch`, `useDebounce`, `useLocalStorage`, `useAuth`, `useTheme`, `usePolling`, `useCountdown`; `useEffect` có cleanup, `useRef`, `useMemo`, `useCallback` |
| 5 | Routing | Route lồng + `<Outlet />`, `useParams`, `NavLink`, `useNavigate`, `ProtectedRoute` dùng `<Navigate />`, trang 404 (mục b.3) |
| 6 | Quản lý state | Context: `AuthContext`, `ThemeContext`. Redux Toolkit: `toastSlice`, `readingSlice`, `invoiceSlice` (mục e.1) |
| 7 | REST API | 11 router theo tài nguyên, 46 API, `errorHandler` tập trung, kiểm tra dữ liệu ở server (mục d.1) |
| 8 | MongoDB | 8 collection có liên kết; `$regex`, `$gte/$lte`, `$in`; phân trang ở server; Aggregation doanh thu và phòng nợ (mục c) |
| 9 | Xác thực & bảo mật | JWT 1 ngày, payload chỉ `id` + `role`, bcrypt, `requireAuth` + `requireRole`, kiểm tra chủ sở hữu, `.env` (mục d.3) |

---

## b. Kiến trúc hệ thống — *TV1*

### b.1. Mô hình tổng thể

```
┌──────────────────────┐   HTTP + JSON    ┌───────────────────────┐   Mongoose   ┌──────────────┐
│  Client (SPA)        │ ───────────────► │  Server (REST API)    │ ───────────► │  MongoDB     │
│  React + TypeScript  │  Authorization:  │  Express 5 + TS       │              │  (Atlas)     │
│  Vite, Redux Toolkit │  Bearer <JWT>    │  JWT, bcrypt, helmet  │ ◄─────────── │  8 collection│
│  (Vercel)            │ ◄─────────────── │  (Render)             │              │              │
└──────────────────────┘                  └───────────────────────┘              └──────────────┘
```

*Hình b.1 – Kiến trúc client – server – CSDL*

- **Client** là ứng dụng một trang (SPA): chuyển trang do React Router xử lý trên trình duyệt, chỉ gọi server để lấy hoặc gửi dữ liệu.
- **Server** chỉ trả JSON. Mỗi request đi qua chuỗi middleware: `helmet` → `cors` → `express.json` → router theo tài nguyên → `requireAuth` / `requireRole` → controller → `errorHandler`.
- **CSDL** MongoDB, truy cập qua Mongoose (schema có kiểu, validate, populate).

Khi chạy ở máy, Vite chuyển tiếp `/api` sang `localhost:5000` (`client/vite.config.ts`) nên không vướng CORS.

### b.2. Cấu trúc thư mục

```
client/src/
├── api/          gọi API theo tài nguyên (authApi, userApi, roomApi...), dùng chung axiosClient
├── components/
│   ├── common/   component tái sử dụng: Button, Input, Select, Modal, Pagination, Badge...
│   ├── layout/   Header, Sidebar, MainLayout, DashboardLayout
│   └── rooms/, invoices/, dashboard/...   component riêng từng chức năng
├── contexts/     AuthContext, ThemeContext
├── hooks/        custom hook: useFetch, useDebounce, useLocalStorage, usePolling...
├── pages/        mỗi trang một file, chia theo vai trò (auth, owner, tenant, admin, rooms)
├── store/        Redux store và các slice
├── types/        kiểu dữ liệu dùng chung (User, Room, Invoice, ApiError...)
└── utils/        định dạng tiền/ngày, kiểm tra dữ liệu, tạo mã VietQR, xuất PDF (kèm file *.test.ts)

server/
├── src/
│   ├── config/       kết nối MongoDB
│   ├── models/       Mongoose schema (User, Building, Room, Contract, Invoice...)
│   ├── controllers/  xử lý nghiệp vụ từng tài nguyên
│   ├── routes/       router theo tài nguyên, gom ở routes/index.ts
│   ├── middlewares/  requireAuth, requireRole, errorHandler, rateLimit, upload ảnh
│   ├── services/     gửi email
│   ├── utils/        ApiError, phân trang, tính hóa đơn
│   ├── seed/         tạo dữ liệu mẫu
│   └── scripts/      sao lưu, khôi phục, chuyển dữ liệu
└── tests/            kiểm thử tự động
```

*Hình b.2 – Cấu trúc thư mục*

### b.3. Sơ đồ route React

```
/                         MainLayout (Header + <Outlet /> + Footer)
├── (index)               Trang chủ
├── login, register       Đăng nhập, đăng ký
├── rooms                 Phòng trống (khách)
├── rooms/:id             Chi tiết phòng + form liên hệ
└── profile               [Đăng nhập] Hồ sơ cá nhân

/owner                    [Chủ trọ] ProtectedRoute → DashboardLayout (Sidebar + <Outlet />)
├── (index)               Dashboard
├── buildings, rooms, contacts
├── tenants, tenants/new, tenants/:id
├── contracts, contracts/new
├── readings, repairs
└── invoices, invoices/:id

/admin                    [Quản trị viên] ProtectedRoute → DashboardLayout
└── (index)               Duyệt, khóa chủ trọ

/tenant                   [Người thuê] ProtectedRoute → DashboardLayout
├── (index)               Phòng của tôi
├── invoices, invoices/:id
└── repairs, repairs/new

*                         Trang 404
```

*Hình b.3 – Sơ đồ route (`client/src/App.tsx`)*

| Yêu cầu | Cách làm | File |
|---|---|---|
| Nested route + `<Outlet />` | `MainLayout`, `DashboardLayout` hiện trang con qua `<Outlet />` | `components/layout/*.tsx` |
| Dynamic route + `useParams` | `/owner/tenants/:id`, `/owner/invoices/:id`, `/rooms/:id` | `pages/owner/TenantFormPage.tsx`... |
| `NavLink` có trạng thái active | Menu header và sidebar đổi màu theo `isActive` | `Header.tsx`, `Sidebar.tsx` |
| `useNavigate` sau khi lưu | Lưu người thuê, hợp đồng xong quay về danh sách | `TenantFormPage.tsx`, `ContractFormPage.tsx` |
| Route bảo vệ bằng `<Navigate />` | Chưa đăng nhập → `/login`; sai vai trò → về trang của mình | `components/ProtectedRoute.tsx` |
| Trang 404 | Route `*` | `pages/NotFoundPage.tsx` |

*Bảng b.3 – Các yêu cầu routing*

### b.4. Triển khai

| Phần | Nền tảng | Ghi chú |
|---|---|---|
| Client | Vercel | Tự deploy khi `main` thay đổi; tên miền nhatro.takebin.xyz |
| Server | Render (gói miễn phí) | Deploy thủ công; ngủ sau 15 phút không truy cập, lần đầu mở mất ~50 giây |
| CSDL | MongoDB Atlas (M0) | Database `nhatro` |
| CI | GitHub Actions | Type-check, lint, build client và server cho mỗi Pull Request |

*Bảng b.4 – Môi trường triển khai*

Hướng dẫn cài đặt, chạy, seed và biến môi trường: xem [README.md](../README.md).

---

## c. Thiết kế cơ sở dữ liệu — *TV1 viết, mỗi TV kiểm tra collection của mình*

### c.1. Sơ đồ quan hệ

```
users (owner) ─┬─< users (tenant)          người thuê thuộc một chủ trọ (trường owner)
               └─< buildings ──< rooms ─┬─< contracts >── users (tenant)
                                        ├─< readings        chỉ số điện nước theo tháng
                                        ├─< invoices        hóa đơn theo tháng, lồng chi tiết các khoản
                                        ├─< repairrequests  lồng lịch sử trạng thái
                                        └─< contacts        khách để lại liên hệ
```

*Hình c.1 – Quan hệ giữa các collection (`─<` : một – nhiều)*

> Có thể thay bằng ảnh vẽ (draw.io): `docs/img/erd.png`.

### c.2. Các collection

| Collection | Trường chính | Ràng buộc / index | Người làm |
|---|---|---|---|
| users | name, email, password (bcrypt), phone, idCard, role (`admin` / `owner` / `landlord` / `tenant`), isActive, isApproved, owner | email unique; index `owner` | TV1 |
| buildings | name, address, owner, elecPrice, waterPrice, serviceFee, elecTiers[], bank | | TV2 (bank: TV1) |
| rooms | building, code, price, area, floor, maxPeople, status, images[] | unique (building, code) | TV2 |
| contacts | room, name, phone, message, status | | TV2 |
| contracts | room, tenant, startDate, endDate, rentPrice, deposit, status, endedAt | chặn 2 hợp đồng active cùng phòng (kiểm tra ở controller) | TV3 |
| readings | room, month, elecOld, elecNew, waterOld, waterNew | unique (room, month) | TV4 |
| repairrequests | room, tenant, title, description, images[], status, history[] | | TV4 |
| invoices | room, contract, tenant, month, rent, elec{…, tiers[]}, water{…}, serviceFee, total, status, paidAt | unique (room, month) | TV5 |

*Bảng c.2 – Các collection*

### c.3. Vì sao tham chiếu, vì sao lồng

- **Tham chiếu `_id`** khi dữ liệu dùng chung, tra cứu riêng hoặc tăng dần theo thời gian: phòng, hợp đồng, hóa đơn, chỉ số; người thuê → chủ trọ (`users.owner`, lưu ở phía "nhiều" để mảng không phình to).
- **Lồng document** khi dữ liệu chỉ thuộc về một bản ghi cha và luôn đọc cùng cha:
  - Chi tiết các khoản trong hóa đơn (`elec`, `water`, bậc giá): **chụp lại đơn giá lúc phát hành**, sau này chủ trọ đổi giá thì hóa đơn cũ không đổi theo.
  - Lịch sử trạng thái yêu cầu sửa chữa (`history[]`).
  - Bậc giá điện (`elecTiers[]`) và tài khoản nhận tiền (`bank`) của dãy trọ.

> [Ảnh: MongoDB Atlas – danh sách collection] `docs/img/atlas-collections.png`

---

## d. Danh sách API và ma trận phân quyền — *TV1 tổng hợp, mỗi TV kiểm tra phần mình*

### d.1. Danh sách API

Tất cả API có tiền tố `/api`, nhận và trả JSON (riêng gửi yêu cầu sửa chữa dùng `multipart/form-data` để kèm ảnh).

**Mã trạng thái chung**, không lặp lại ở từng dòng:
- **401**: API cần đăng nhập mà thiếu token, token hết hạn hoặc tài khoản bị khóa.
- **403**: sai vai trò.
- **404**: id sai định dạng.
- **500**: lỗi không lường trước, không lộ chi tiết.

Lỗi trả về có dạng `{ message, errors? }`, trong đó `errors` chỉ ra trường sai.

Cột "Vai trò": K = khách, T = người thuê, C = chủ trọ, L = landlord, A = quản trị viên, Đ = mọi tài khoản đã đăng nhập.

**Xác thực** – `routes/auth.routes.ts` (TV1)

| Method | URL | Vai trò | Mô tả | Mã trả về |
|---|---|---|---|---|
| POST | /auth/register | K | Đăng ký người thuê (chọn nhà trọ) hoặc chủ trọ; tài khoản chờ duyệt | 201, 400, 409, 429 |
| POST | /auth/login | K | Đăng nhập, trả JWT | 200, 400, 401, 403 (bị khóa / chờ duyệt), 429 |
| GET | /auth/me | Đ | Thông tin người đang đăng nhập | 200 |
| PATCH | /auth/me | Đ | Sửa họ tên, số điện thoại | 200, 400 |
| PATCH | /auth/me/password | Đ | Đổi mật khẩu | 200, 400, 429 |

**Người thuê** – `routes/users.routes.ts` (TV1). Chỉ thao tác trên người thuê **của chủ trọ đang đăng nhập**.

| Method | URL | Vai trò | Mô tả | Mã trả về |
|---|---|---|---|---|
| GET | /users | C | Danh sách, tìm `q` (`$regex`), lọc trạng thái, phân trang | 200 |
| POST | /users | C | Tạo tài khoản người thuê | 201, 400, 409 |
| GET | /users/:id | C | Chi tiết một người thuê | 200, 404 |
| PATCH | /users/:id | C | Sửa thông tin, khóa / mở khóa | 200, 400, 404 |
| DELETE | /users/:id | C | Khóa tài khoản (không xóa hẳn) | 200, 400, 404 |
| PATCH | /users/:id/approve | C | Duyệt tài khoản tự đăng ký | 200, 400, 404 |
| DELETE | /users/:id/reject | C | Từ chối, xóa tài khoản đang chờ duyệt | 200, 400, 404 |

**Quản trị viên** – `routes/admin.routes.ts` (TV1)

| Method | URL | Vai trò | Mô tả | Mã trả về |
|---|---|---|---|---|
| GET | /admin/owners | A | Danh sách chủ trọ, tìm, lọc, phân trang | 200 |
| PATCH | /admin/owners/:id/approve | A | Duyệt chủ trọ mới đăng ký | 200, 400, 404 |
| DELETE | /admin/owners/:id/reject | A | Từ chối chủ trọ đang chờ duyệt | 200, 400, 404 |
| PATCH | /admin/owners/:id/active | A | Khóa / mở khóa chủ trọ | 200, 400, 404 |

**Dãy trọ, phòng, liên hệ** – `buildings`, `rooms`, `contacts` (TV2)

| Method | URL | Vai trò | Mô tả | Mã trả về |
|---|---|---|---|---|
| GET | /buildings/public | K | Tên, địa chỉ các nhà trọ (cho trang đăng ký) | 200 |
| GET | /buildings | C, L | Dãy trọ của mình | 200 |
| POST | /buildings | C, L | Thêm dãy trọ (đơn giá, bậc giá điện, tài khoản nhận tiền) | 201, 400 |
| PUT | /buildings/:id | C, L | Sửa dãy trọ | 200, 400, 404 |
| DELETE | /buildings/:id | C, L | Xóa dãy trọ (không được nếu còn phòng) | 200, 400, 404 |
| GET | /rooms | K / C, L | Khách: phòng trống; chủ trọ: phòng của mình. Lọc giá, diện tích (`$gte/$lte`), trạng thái (`$in`), phân trang | 200, 400, 404 |
| GET | /rooms/:id | K | Chi tiết phòng | 200, 404 |
| POST | /rooms | C, L | Thêm phòng | 201, 400, 404 |
| PUT | /rooms/:id | C, L | Sửa phòng | 200, 400, 404 |
| DELETE | /rooms/:id | C, L | Xóa phòng (không được nếu đang thuê) | 200, 400, 404 |
| POST | /contacts | K | Để lại liên hệ thuê phòng | 201, 400, 404 |
| GET | /contacts | C, L | Danh sách liên hệ về phòng của mình | 200 |
| PATCH | /contacts/:id | C, L | Đánh dấu đã xử lý | 200, 404 |

**Hợp đồng** – `routes/contracts.routes.ts` (TV3)

| Method | URL | Vai trò | Mô tả | Mã trả về |
|---|---|---|---|---|
| GET | /contracts/me | T | Hợp đồng và phòng của mình | 200 |
| GET | /contracts | C | Hợp đồng ở các phòng của mình, lọc trạng thái, dãy, tìm người thuê | 200, 400 |
| POST | /contracts | C | Tạo hợp đồng, phòng chuyển "Đang thuê" | 201, 400, 404, 409 (phòng / người thuê đã có hợp đồng hiệu lực) |
| PATCH | /contracts/:id/end | C | Kết thúc hợp đồng, phòng về "Trống" | 200, 400, 404 |

**Chỉ số điện nước, yêu cầu sửa chữa** – `readings`, `repair-requests` (TV4)

| Method | URL | Vai trò | Mô tả | Mã trả về |
|---|---|---|---|---|
| GET | /readings?month=&building= | C, L | Bảng chỉ số tất cả phòng trong tháng (tự lấy chỉ số cũ) | 200, 400, 404 |
| POST | /readings/bulk | C, L | Lưu cả bảng; dòng sai trả lỗi theo từng dòng | 200, 400 |
| GET | /repair-requests | C, L, T | Chủ trọ: yêu cầu ở phòng của mình; người thuê: của mình | 200 |
| POST | /repair-requests | T | Gửi yêu cầu kèm ảnh (kiểm tra định dạng, dung lượng) | 201, 400 |
| PATCH | /repair-requests/:id/status | C, L | Chuyển Mới → Đang xử lý → Xong | 200, 400, 404 |

**Hóa đơn** – `routes/invoices.routes.ts` (TV5)

| Method | URL | Vai trò | Mô tả | Mã trả về |
|---|---|---|---|---|
| POST | /invoices/generate | C, L | Phát hành hóa đơn tháng (cả dãy hoặc một phòng), tính tiền ở server | 201, 400, 404, 409 (đã có hóa đơn tháng đó) |
| GET | /invoices | C, L, T | Danh sách, lọc tháng, trạng thái, dãy; người thuê chỉ thấy của mình | 200, 400, 404 |
| GET | /invoices/:id | C, L, T | Chi tiết hóa đơn | 200, **403** (hóa đơn phòng khác), 404 |
| PATCH | /invoices/:id/pay | C, L | Đánh dấu đã thu | 200, 400, 403, 404 |

**Thống kê** – `routes/stats.routes.ts` (TV6)

| Method | URL | Vai trò | Mô tả | Mã trả về |
|---|---|---|---|---|
| GET | /stats/overview | C, L | Số phòng trống, đang thuê, tổng nợ... | 200 |
| GET | /stats/revenue?year= | C, L | Doanh thu 12 tháng (Aggregation) | 200, 400 |
| GET | /stats/debtors | C, L | Phòng nợ tiền (Aggregation, `$lookup`) | 200 |
| POST | /stats/debtors/remind | C, L | Gửi email nhắc nợ | 200, 400, 403, 404, 429 (gửi lại trong 30 giây), 502, 503 (chưa cấu hình mail) |

*Bảng d.1 – Danh sách API (46 API, 11 nhóm)*

### d.2. Ma trận phân quyền

Ký hiệu:
- ✔ được phép.
- ✔* chỉ dữ liệu của mình. Server lọc theo chủ sở hữu; dữ liệu của người khác trả 404, riêng hóa đơn trả 403.
- – bị chặn: 401 nếu chưa đăng nhập, 403 nếu sai vai trò.

| Tài nguyên / thao tác | Khách | Người thuê | Chủ trọ | Landlord | Quản trị viên |
|---|---|---|---|---|---|
| Đăng ký, đăng nhập | ✔ | ✔ | ✔ | ✔ | ✔ |
| Hồ sơ, đổi mật khẩu | – | ✔* | ✔* | ✔* | ✔* |
| Xem phòng trống, gửi liên hệ | ✔ | ✔ | ✔ | ✔ | ✔ |
| Dãy trọ, phòng (thêm / sửa / xóa) | – | – | ✔* | ✔* | – |
| Khách liên hệ | – | – | ✔* | ✔* | – |
| Người thuê (tạo, sửa, khóa, duyệt) | – | – | ✔* | – | – |
| Hợp đồng (tạo, kết thúc) | – | – | ✔* | – | – |
| Xem hợp đồng của mình | – | ✔* | – | – | – |
| Chỉ số điện nước | – | – | ✔* | ✔* | – |
| Phát hành hóa đơn, đánh dấu đã thu | – | – | ✔* | ✔* | – |
| Xem hóa đơn | – | ✔* | ✔* | ✔* | – |
| Gửi yêu cầu sửa chữa | – | ✔* | – | – | – |
| Xử lý yêu cầu sửa chữa | – | – | ✔* | ✔* | – |
| Dashboard, thống kê, nhắc nợ | – | – | ✔* | ✔* | – |
| Duyệt, khóa chủ trọ | – | – | – | – | ✔ |

*Bảng d.2 – Ma trận phân quyền*

Phân quyền làm ở **hai lớp**, đều ở server:

1. **Theo vai trò:** middleware `requireRole(...)` khai báo ngay ở router (`server/src/middlewares/auth.ts`). Ẩn nút trên giao diện chỉ để dễ dùng, không phải lớp bảo vệ.
2. **Theo chủ sở hữu:** điều kiện "thuộc người đang đăng nhập" đặt ngay trong truy vấn. Ví dụ:
   - Người thuê: `{ _id, role: 'tenant', owner: req.user._id }` (`user.controller.ts`).
   - Hợp đồng: lần ngược hợp đồng → phòng → dãy trọ → chủ (`contract.controller.ts`).

### d.3. Xác thực và bảo mật

| Yêu cầu | Cách làm | File |
|---|---|---|
| JWT có thời hạn | Hết hạn sau `JWT_EXPIRES_IN` (1 ngày). Hết hạn → 401, client tự đăng xuất | `auth.controller.ts`, `api/axiosClient.ts` |
| Không để thông tin nhạy cảm trong payload | Payload chỉ có `{ id, role }` | `auth.controller.ts` |
| Mã hóa mật khẩu | bcrypt 10 vòng trong hook `pre('save')`; `toJSON` luôn bỏ trường password | `models/User.ts` |
| Kiểm tra quyền ở API | `requireAuth` xác thực token, chặn tài khoản bị khóa hoặc chưa duyệt; `requireRole` trả 403 | `middlewares/auth.ts` |
| Tài khoản tự đăng ký | Chờ duyệt (`isApproved: false`); không ai tự đăng ký làm quản trị viên | `auth.controller.ts` |
| Secret trong `.env` | `JWT_SECRET`, `MONGO_URI`, mật khẩu tài khoản mẫu đọc từ biến môi trường; `.env` không lên Git | `.env.example`, `.gitignore` |
| Chống dò mật khẩu | Mỗi IP sai tối đa 10 lần / 15 phút, sau đó 429 | `middlewares/rateLimit.ts` |
| Dữ liệu cá nhân | API danh sách, hợp đồng, hóa đơn không trả số CCCD; form chỉ hiện 4 số cuối | `user.controller.ts`, `utils/format.ts` |
| Header bảo mật, lỗi tập trung | `helmet`; lỗi lạ trả 500 "Lỗi server", không lộ chi tiết | `app.ts`, `middlewares/errorHandler.ts` |

*Bảng d.3 – Các biện pháp bảo mật*

**Kiểm tra thực tế**

| Thao tác | Kết quả |
|---|---|
| Gọi API không có token | 401 |
| Người thuê gọi `GET /api/buildings` | 403 |
| Người thuê mở hóa đơn phòng khác | 403 |
| Chủ trọ A mở người thuê hoặc hợp đồng của chủ trọ B | 404 |
| Đăng nhập sai lần thứ 11 | 429 |

Bộ kiểm thử API gồm 119 trường hợp, đủ các vai trò và cả các thao tác bị cấm, đều đạt.

---

## e. Giải thích các lựa chọn kỹ thuật — *TV1 viết e.1–e.3, các TV bổ sung e.4*

### e.1. Context API và Redux Toolkit

| Dữ liệu | Công cụ | Lý do |
|---|---|---|
| Người dùng đang đăng nhập | `AuthContext` | Ít thay đổi (chỉ khi đăng nhập / đăng xuất), gần như trang nào cũng đọc |
| Giao diện sáng/tối | `ThemeContext` | Một giá trị đơn giản, lưu localStorage qua `useLocalStorage` |
| Thông báo (toast) toàn app | Redux `toastSlice` (TV1) | Nhiều trang cùng thêm thông báo, một nơi hiển thị |
| Bảng nhập chỉ số điện nước | Redux `readingSlice` (TV4) | Bảng nhiều dòng, sửa từng ô, lỗi theo từng dòng → cần reducer rõ ràng |
| Danh sách hóa đơn | Redux `invoiceSlice` (TV5) | Đánh dấu đã thu xong cập nhật ngay trong store |

*Bảng e.1 – Phân chia Context và Redux*

Nguyên tắc chọn công cụ:
- Dữ liệu toàn cục, ít thay đổi để ở Context.
- Dữ liệu nghiệp vụ thay đổi nhiều, có nhiều thao tác cập nhật để ở Redux Toolkit (`createSlice`, `configureStore`, `useSelector`, `useDispatch`, bọc kiểu sẵn trong `store/hooks.ts`).

State không bao giờ bị sửa trực tiếp. Ví dụ, khóa một người thuê chỉ thay đúng phần tử đó:

```ts
// client/src/pages/owner/TenantsPage.tsx
setData((prev) => prev ? { ...prev, items: prev.items.map((u) => (u._id === updated._id ? updated : u)) } : prev);
```

### e.2. Các custom hook

| Hook | Chức năng | Người viết |
|---|---|---|
| `useFetch(fetcher, deps)` | Gọi API khi mount hoặc `deps` đổi, trả `data`, `loading`, `error`, `refetch`; cleanup bằng cờ `ignore` để bỏ kết quả của request cũ về muộn | TV1 |
| `useDebounce(value, delay)` | Trả giá trị sau khi ngừng gõ; cleanup `clearTimeout` | TV1 |
| `useLocalStorage(key, init)` | Như `useState` nhưng tự lưu localStorage | TV1 |
| `useAuth`, `useTheme` | Đọc Context, báo lỗi nếu dùng ngoài Provider | TV1 |
| `usePolling`, `useCountdown` | Gọi lại định kỳ / đếm ngược bằng `setInterval` có cleanup | TV6 |

*Bảng e.2 – Các custom hook*

Ví dụ: ô tìm người thuê chỉ gọi API sau khi ngừng gõ 400 ms (`client/src/pages/owner/TenantsPage.tsx`).

```ts
const q = useDebounce(keyword, 400);
const { data } = useFetch(() => userApi.getAll({ q, status, page }), [q, status, page]);
```

Các hook có sẵn của React cũng được dùng:
- `useRef` focus ô email ở trang đăng nhập.
- `useCallback` cho `logout`, vì hàm này nằm trong deps của `useEffect` gắn listener.
- `useEffect` có cleanup ở `Modal` (phím Esc) và `Toast` (timer).

### e.3. TypeScript, kiểm thử và mã VietQR

- **TypeScript `strict`** ở cả client và server (đề cho cộng điểm). Kiểu dùng chung ở `client/src/types/index.ts`, mỗi model có interface riêng. Sai kiểu bị phát hiện lúc build; CI chạy type-check cho mọi Pull Request.
- **Kiểm thử tự động:**
  - Hàm tính hóa đơn (bậc thang, làm tròn, chỉ số sai) bằng `node:test` (`server/tests/calcInvoice.test.ts`).
  - Mã VietQR và che CCCD bằng Vitest (`client/src/utils/*.test.ts`).
- **Mã VietQR** tự tạo ở trình duyệt theo chuẩn EMVCo/NAPAS (`client/src/utils/vietqr.ts`): các trường ID – độ dài – giá trị, mã kiểm tra CRC16. Số tài khoản không gửi ra dịch vụ ngoài.

### e.4. Lựa chọn kỹ thuật trong phần từng thành viên

> Mỗi TV viết 3–5 câu, ví dụ:
> - TV2: lọc phòng bằng `$gte/$lte/$in`, unique index kép `(building, code)`.
> - TV3: vì sao trạng thái phòng đổi ở server khi tạo / kết thúc hợp đồng.
> - TV4: vì sao bảng chỉ số dùng Redux thay vì `useState`; multer `fileFilter`/`limits`.
> - TV5: vì sao tính tiền ở server, vì sao chụp lại đơn giá trong hóa đơn; `createAsyncThunk`.
> - TV6: vì sao dùng Aggregation thay vì lấy hết về rồi tính bằng JavaScript; bù tháng doanh thu = 0.

[TV2–TV6 điền]

---

## f. Ảnh chụp giao diện các màn hình chính — *mỗi TV chụp phần mình*

> Mỗi ảnh có chú thích "Hình f.x – ..." và một câu mô tả. Mỗi màn hình chính chụp **cả máy tính và điện thoại**, ghép hai ảnh cạnh nhau cho đỡ tốn trang. Tên file gợi ý ở cột cuối, lưu trong `docs/img/`.

| Mục | Màn hình | Người chụp | File gợi ý |
|---|---|---|---|
| f.1 | Đăng nhập, đăng ký (chọn vai trò, chọn nhà trọ), thông báo chờ duyệt | TV1 | `tv1-login.png`, `tv1-register.png` |
| f.1 | Quản lý người thuê (lọc chờ duyệt, duyệt), form sửa (CCCD che) | TV1 | `tv1-tenants.png` |
| f.1 | Quản trị viên duyệt chủ trọ; giao diện tối | TV1 | `tv1-admin.png`, `tv1-dark.png` |
| f.1 | Mã QR thanh toán trên hóa đơn | TV1 | `tv1-invoice-qr.png` |
| f.2 | Trang chủ, danh sách phòng có bộ lọc, chi tiết phòng + liên hệ | TV2 | `tv2-rooms.png` |
| f.2 | Quản lý dãy trọ (bậc giá điện), quản lý phòng | TV2 | `tv2-buildings.png` |
| f.3 | Danh sách hợp đồng, tạo hợp đồng (báo lỗi trùng), Phòng của tôi | TV3 | `tv3-contracts.png` |
| f.4 | Bảng nhập chỉ số (ô báo đỏ), gửi sửa chữa kèm ảnh, xử lý sửa chữa | TV4 | `tv4-readings.png`, `tv4-repairs.png` |
| f.5 | Danh sách hóa đơn, phát hành tháng, chi tiết bậc thang, file PDF | TV5 | `tv5-invoices.png` |
| f.6 | Dashboard + biểu đồ 12 tháng, bảng phòng nợ, email nhắc nợ | TV6 | `tv6-dashboard.png` |

### f.1. Xác thực, người thuê, quản trị viên, thanh toán QR — *TV1*

[Ảnh]

### f.2. Dãy trọ, phòng, trang khách, liên hệ — *TV2 (Ngô Văn Huy)*

[TV2 điền]

### f.3. Hợp đồng, Phòng của tôi — *TV3 (Lê Đức Anh)*

[TV3 điền]

### f.4. Chỉ số điện nước, yêu cầu sửa chữa — *TV4 (Chu Hữu Lợi)*

[TV4 điền]

### f.5. Hóa đơn, PDF, giá điện bậc thang — *TV5 (Nguyễn Việt Cường)*

[TV5 điền]

### f.6. Dashboard, thống kê, email nhắc nợ — *TV6 (Lê Tiến Mạnh)*

[TV6 điền]

---

## g. Bảng phân công và mức độ đóng góp — *cả nhóm chốt*

> Số commit tính trên nhánh `main` đến 16/12/2026 (không tính commit merge), chỉ để tham khảo. % đóng góp cả nhóm thống nhất rồi mới điền, tổng 100%.

| TV | Họ tên | Công việc cụ thể | Commit | % |
|---|---|---|---|---|
| TV1 | Nguyễn Minh Đức | Nền tảng client/server, component và hook dùng chung, xác thực, phân quyền, quản lý người thuê, duyệt tài khoản, nhiều chủ trọ và quản trị viên, thanh toán QR; sửa lỗi bảo mật hợp đồng, nâng cấp thư viện, kiểm thử tự động, sao lưu dữ liệu; CI, deploy, README; review và merge PR; khung báo cáo | 64 | [...] |
| TV2 | Ngô Văn Huy | Dãy trọ, phòng, trang khách, liên hệ, script chuyển dữ liệu cũ | 7 | [...] |
| TV3 | Lê Đức Anh | Hợp đồng, trang Phòng của tôi | 4 | [...] |
| TV4 | Chu Hữu Lợi | Chỉ số điện nước, yêu cầu sửa chữa, upload ảnh | 6 | [...] |
| TV5 | Nguyễn Việt Cường | Hóa đơn, giá điện bậc thang, xuất PDF | 5 | [...] |
| TV6 | Lê Tiến Mạnh | Dashboard, thống kê Aggregation, biểu đồ, email nhắc nợ; ghép báo cáo, video | 11 | [...] |

*Bảng g – Phân công và đóng góp*

---

## h. Kết luận — *TV1*

### h.1. Kết quả đạt được

- Hoàn thành **toàn bộ** chức năng bắt buộc, 5 yêu cầu kỹ thuật riêng của đề 4 và cả 4 phần nâng cao (PDF, giá điện bậc thang, email nhắc nợ, biểu đồ 12 tháng).
- Đáp ứng đủ 9 nhóm yêu cầu chung; viết hoàn toàn bằng TypeScript `strict`.
- Làm thêm: thanh toán bằng mã VietQR, duyệt tài khoản tự đăng ký, nhiều chủ trọ với vai trò quản trị viên, kiểm thử tự động, sao lưu / khôi phục dữ liệu.
- Đã triển khai thật: client trên Vercel, server trên Render, CSDL trên MongoDB Atlas; CI kiểm tra mọi Pull Request.

**Lỗi đã phát hiện và khắc phục khi kiểm thử trước khi nộp**

| Vấn đề | Cách khắc phục |
|---|---|
| Chủ trọ này xem, kết thúc, tạo được hợp đồng trên phòng của chủ trọ khác (API hợp đồng không kiểm tra chủ sở hữu) | Lọc hợp đồng theo dãy trọ của người đang đăng nhập; thao tác trên phòng của người khác trả 404 (PR #17) |
| Driver MongoDB có 2 lỗ hổng mức nghiêm trọng (`npm audit`) | Nâng mongoose 8 → 9, sửa các chỗ đổi kiểu dữ liệu (PR #15) |
| API danh sách người thuê, hóa đơn, hợp đồng trả kèm số CCCD | Bỏ CCCD khỏi các API này; form sửa chỉ hiện 4 số cuối (PR #16) |
| Chạy `npm run seed` nhầm sẽ xóa toàn bộ dữ liệu thật | Seed dừng lại nếu database đã có dữ liệu; thêm lệnh sao lưu / khôi phục (PR #14) |
| Hệ thống chỉ dùng được cho 1 chủ trọ | Thêm vai trò quản trị viên, chủ trọ tự đăng ký chờ duyệt, người thuê gắn với chủ trọ (PR #18) |

*Bảng h.1 – Lỗi đã khắc phục*

Sau khi sửa, nhóm chạy kiểm thử API trên database riêng: 119 trường hợp (đủ các vai trò, cả các thao tác bị cấm) đều đạt.

### h.2. Hạn chế

| # | Hạn chế | Ảnh hưởng | Hướng khắc phục |
|---|---|---|---|
| 1 | Ảnh yêu cầu sửa chữa lưu trên ổ đĩa server | Gói Render miễn phí xóa file mỗi lần deploy hoặc khởi động lại → mất ảnh | Lưu ảnh lên dịch vụ lưu trữ (Cloudinary, S3), database chỉ giữ đường dẫn |
| 2 | Chưa có chức năng quên mật khẩu; chủ trọ không đặt lại được mật khẩu cho người thuê | Người dùng quên mật khẩu không tự lấy lại được | Gửi email đặt lại mật khẩu bằng mã dùng một lần có hạn 15 phút; cho chủ trọ cấp mật khẩu tạm |
| 3 | Sao lưu phải chạy tay (`npm run backup`); gói Atlas M0 không tự sao lưu | Quên sao lưu thì có thể mất dữ liệu | Lập lịch sao lưu hằng ngày (GitHub Actions) lưu vào nơi riêng tư, hoặc nâng gói Atlas có sao lưu tự động |
| 4 | Server gói miễn phí ngủ sau 15 phút không có truy cập | Lần mở đầu tiên chờ khoảng 50 giây | Dùng gói trả phí khi đưa vào sử dụng thật |
| 5 | Email nhắc nợ cần cấu hình SMTP và do chủ trọ bấm gửi từng phòng | Chưa nhắc nợ tự động | Dùng dịch vụ gửi mail (Brevo, SendGrid), tự gửi khi hóa đơn quá hạn |
| 6 | Thanh toán QR chưa tự xác nhận | Chủ trọ phải kiểm tra tài khoản rồi bấm "Đã thu" | Nhận thông báo giao dịch qua webhook của dịch vụ đối soát ngân hàng, khớp theo nội dung chuyển khoản |
| 7 | Lưu CCCD, số điện thoại nhưng chưa có chính sách bảo mật và bước xin đồng ý; CCCD chưa được mã hóa trong database | Chưa đáp ứng đủ Nghị định 13/2023 về bảo vệ dữ liệu cá nhân | Thêm điều khoản và ô đồng ý khi đăng ký, mã hóa trường CCCD, cho xóa dữ liệu khi người thuê trả phòng |
| 8 | API phòng công khai trả cả thông tin dãy trọ, gồm tài khoản nhận tiền của chủ trọ | Khách chưa đăng nhập xem được số tài khoản qua API (giao diện không hiển thị) | Chỉ trả các trường cần cho khách (tên, địa chỉ, đơn giá) |
| 9 | Quản trị viên chưa xóa được chủ trọ đã duyệt, chưa có nhật ký thao tác; người thuê không chuyển được sang chủ trọ khác | Khó xử lý tài khoản rác và tra cứu ai đã sửa gì | Thêm xóa mềm, bảng nhật ký thao tác, chức năng chuyển người thuê |
| 10 | Kiểm thử tự động mới phủ phần tính tiền và mã QR; bộ kiểm thử API 119 trường hợp đang chạy bằng script riêng, chưa chạy trong CI | Lỗi ở phần khác có thể lọt khi sửa code | Đưa kiểm thử API vào CI (Supertest + database tạm trong bộ nhớ), thêm kiểm thử giao diện (Playwright) |

*Bảng h.2 – Hạn chế còn lại*

### h.3. Hướng phát triển

- Tự phát hành hóa đơn vào đầu tháng và gửi thông báo cho người thuê (email, Zalo).
- Một phòng có nhiều người ở: hợp đồng có người đại diện và danh sách người ở cùng.
- Hợp đồng điện tử: ký online, gia hạn, nhắc trước khi hết hạn.
- Ứng dụng cho điện thoại (PWA) để người thuê chụp ảnh sự cố, xem hóa đơn nhanh hơn.
- Xuất báo cáo doanh thu, công nợ ra Excel.

---

## Phụ lục – Kịch bản video demo (TV6 tổng hợp)

> Đề yêu cầu video **5–10 phút**. Tổng thời lượng dưới đây là 9 phút, chừa 1 phút cho phần ghép. Mỗi người quay phần mình trên web demo, nói rõ đang làm gì. Mở web trước 2–3 phút để server tỉnh.

| Thứ tự | Người | Nội dung | Thời lượng |
|---|---|---|---|
| 1 | TV1 | Giới thiệu, kiến trúc; khách đăng ký → bị chặn chờ duyệt → chủ trọ duyệt → đăng nhập được; sáng/tối, responsive | 1'30 |
| 2 | TV2 | Khách lọc phòng, gửi liên hệ; chủ trọ thêm dãy (bậc giá điện), thêm phòng | 1'15 |
| 3 | TV3 | Tạo hợp đồng (thử tạo trùng → báo lỗi), người thuê xem Phòng của tôi | 1'15 |
| 4 | TV4 | Nhập chỉ số cả dãy (thử số mới < cũ → báo đỏ); người thuê gửi sửa chữa kèm ảnh, chủ trọ xử lý | 1'30 |
| 5 | TV5 | Phát hành hóa đơn tháng, xem bậc thang, xuất PDF, đánh dấu đã thu; người thuê mở hóa đơn người khác → bị chặn | 1'30 |
| 6 | TV1 | Thanh toán bằng mã QR: quét bằng app ngân hàng, số tiền tự điền | 0'45 |
| 7 | TV6 | Dashboard, đổi năm biểu đồ, gửi email nhắc nợ | 1'15 |

## Phụ lục – Việc cần làm trước khi nộp

- [ ] Mỗi TV viết đoạn e.4 và chụp ảnh mục f của mình; kiểm tra lại các dòng API phần mình ở mục d.1
- [ ] Cả nhóm chốt bảng % ở mục g, điền MSSV ở trang bìa
- [ ] TV6 ghép file PDF: bìa, mục lục, đánh số trang, chú thích hình/bảng; kiểm tra **không quá 20 trang nội dung**
- [ ] TV6 ghép video 5–10 phút
- [ ] README có tài khoản demo cho từng vai trò (đề yêu cầu)
- [ ] Hỏi lại thầy: hình thức nộp (link repo, file báo cáo, link web); tên repo `Nhom7_LTW_CuoiKy_v1.1` có cần đổi thành `Nhom7_LTW_CuoiKy` không
- [ ] Gửi riêng tài khoản chấm bài cho thầy; chấm xong đổi mật khẩu
