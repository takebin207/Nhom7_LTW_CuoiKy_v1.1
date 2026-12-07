# Bản nháp báo cáo – phần TV1

> Nội dung cho các mục **b** (kiến trúc), **e** (lựa chọn kỹ thuật) và phần bảo mật của quyển báo cáo.
> Đánh số hình, bảng theo quyển báo cáo chung khi TV6 ghép file. Các chỗ `[Ảnh: ...]` là ảnh chụp màn hình cần bổ sung.

---

## b. Kiến trúc hệ thống

### b.1. Mô hình tổng thể

Hệ thống gồm ba phần tách biệt, giao tiếp với nhau qua HTTP và JSON:

```
┌──────────────────────┐   HTTP + JSON    ┌───────────────────────┐   Mongoose   ┌─────────────┐
│  Client (SPA)        │ ───────────────► │  Server (REST API)    │ ───────────► │  MongoDB    │
│  React + TypeScript  │  Authorization:  │  Express 5 + TS       │              │  (Atlas)    │
│  Vite, Redux Toolkit │  Bearer <JWT>    │  JWT, bcrypt, helmet  │ ◄─────────── │  8 collection│
│  (Vercel)            │ ◄─────────────── │  (Render)             │              │             │
└──────────────────────┘                  └───────────────────────┘              └─────────────┘
```

*Hình b.1 – Kiến trúc client – server – CSDL*

- **Client** là ứng dụng một trang (SPA): toàn bộ chuyển trang do React Router xử lý trên trình duyệt, chỉ gọi server để lấy hoặc gửi dữ liệu.
- **Server** chỉ trả JSON, không render giao diện. Mỗi request đi qua chuỗi middleware: `helmet` → `cors` → `express.json` → router theo tài nguyên → `requireAuth` / `requireRole` → controller → `errorHandler`.
- **CSDL** MongoDB, truy cập qua Mongoose (schema có kiểu, validate, populate).

Khi chạy dev, Vite proxy đường dẫn `/api` sang `localhost:5000` nên client và server chạy song song mà không cần cấu hình CORS (`client/vite.config.ts`).

### b.2. Cấu trúc thư mục

```
client/src/
├── api/          gọi API theo tài nguyên (authApi, userApi, roomApi...) dùng chung axiosClient
├── components/
│   ├── common/   component tái sử dụng: Button, Input, Select, Modal, Pagination, Badge...
│   ├── layout/   Header, Sidebar, MainLayout, DashboardLayout
│   └── rooms/    component riêng của chức năng phòng
├── contexts/     AuthContext, ThemeContext
├── hooks/        custom hook: useFetch, useDebounce, useLocalStorage...
├── pages/        mỗi trang một file, chia theo vai trò (auth, owner, tenant, rooms)
├── store/        Redux store và các slice
├── types/        kiểu dữ liệu dùng chung (User, Room, Paged, ApiError...)
└── utils/        hàm định dạng tiền/ngày, hàm kiểm tra dữ liệu

server/src/
├── config/       kết nối MongoDB
├── models/       Mongoose schema (User, Building, Room, Contact...)
├── controllers/  xử lý nghiệp vụ cho từng tài nguyên
├── routes/       router tách theo tài nguyên, gom lại ở routes/index.ts
├── middlewares/  requireAuth, requireRole, errorHandler, rateLimit
├── utils/        ApiError, phân trang
└── seed/         script tạo dữ liệu mẫu
```

*Hình b.2 – Cấu trúc thư mục*

### b.3. Sơ đồ route React

```
/                         MainLayout (Header + <Outlet /> + Footer)
├── (index)               Trang chủ
├── login, register       Đăng nhập, đăng ký
├── rooms                 Danh sách phòng trống (khách)
├── rooms/:id             Chi tiết phòng + form liên hệ
└── profile               [Đăng nhập] Hồ sơ cá nhân

/owner                    [Chủ trọ] ProtectedRoute → DashboardLayout (Sidebar + <Outlet />)
├── (index)               Tổng quan, thống kê
├── buildings, rooms, contacts
├── tenants               Danh sách người thuê
├── tenants/new           Thêm người thuê
├── tenants/:id           Sửa người thuê (useParams)
├── contracts, readings, repairs, invoices

/tenant                   [Người thuê] ProtectedRoute → DashboardLayout
├── (index)               Phòng của tôi
├── invoices, repairs

*                         Trang 404
```

*Hình b.3 – Sơ đồ route (`client/src/App.tsx`)*

Các kỹ thuật routing đã dùng:

| Yêu cầu | Cách làm | File |
|---|---|---|
| Nested route + `<Outlet />` | `MainLayout`, `DashboardLayout` render `<Outlet />` cho trang con | `components/layout/*.tsx` |
| Dynamic route + `useParams` | `/owner/tenants/:id` dùng chung form thêm/sửa | `pages/owner/TenantFormPage.tsx` |
| `NavLink` có trạng thái active | Menu header và sidebar đổi màu theo `isActive` | `components/layout/Header.tsx`, `Sidebar.tsx` |
| `useNavigate` sau khi lưu | Lưu người thuê xong quay về danh sách | `pages/owner/TenantFormPage.tsx` |
| Route bảo vệ bằng `<Navigate />` | Chưa đăng nhập → `/login` (nhớ trang đang muốn vào); sai vai trò → về trang của mình | `components/ProtectedRoute.tsx` |
| Trang 404 | Route `*` | `pages/NotFoundPage.tsx` |

---

## e. Giải thích các lựa chọn kỹ thuật

### e.1. Context API và Redux Toolkit

Nhóm dùng cả hai, chia theo tính chất dữ liệu:

| Dữ liệu | Công cụ | Lý do |
|---|---|---|
| Người dùng đang đăng nhập | `AuthContext` | Ít thay đổi (chỉ khi đăng nhập/đăng xuất), gần như trang nào cũng đọc. Context đủ dùng, không cần thêm action/reducer |
| Giao diện sáng/tối | `ThemeContext` | Một giá trị đơn giản, lưu localStorage qua `useLocalStorage` |
| Thông báo (toast) toàn app | Redux `toastSlice` | Nhiều trang cùng thêm thông báo, component `Toast` tự xóa sau 3 giây |
| Bảng nhập chỉ số điện nước | Redux `readingSlice` (TV4) | Bảng nhiều dòng, sửa từng ô, lỗi theo từng dòng → cần reducer rõ ràng |
| Danh sách hóa đơn | Redux `invoiceSlice` (TV5) | Đánh dấu đã thu xong cập nhật ngay trong store, nhiều trang dùng chung |

Nguyên tắc: dữ liệu toàn cục ít thay đổi thì để Context. Dữ liệu nghiệp vụ thay đổi nhiều, cần nhiều thao tác cập nhật thì để Redux Toolkit (`createSlice`, `configureStore`, `useSelector`, `useDispatch`). Hai hook `useAppDispatch` và `useAppSelector` (`store/hooks.ts`) bọc sẵn kiểu TypeScript cho cả nhóm.

State không bao giờ bị sửa trực tiếp. Ví dụ khóa tài khoản người thuê xong, chỉ thay đúng một phần tử trong danh sách:

```ts
// client/src/pages/owner/TenantsPage.tsx
setData((prev) =>
  prev ? { ...prev, items: prev.items.map((u) => (u._id === updated._id ? updated : u)) } : prev
);
```

### e.2. Các custom hook

| Hook | Chức năng | Dùng ở |
|---|---|---|
| `useFetch(fetcher, deps)` | Gọi API khi mount hoặc khi `deps` đổi, trả `data`, `loading`, `error`, `refetch`. Cleanup bằng cờ `ignore` để bỏ qua kết quả của request cũ trả về muộn | Danh sách người thuê, phòng... |
| `useDebounce(value, delay)` | Trả giá trị sau khi người dùng ngừng gõ. Cleanup `clearTimeout` mỗi lần gõ | Ô tìm kiếm người thuê, bộ lọc phòng |
| `useLocalStorage(key, init)` | Giống `useState` nhưng tự lưu vào localStorage | Chế độ sáng/tối |
| `useAuth`, `useTheme` | Đọc Context, báo lỗi nếu dùng ngoài Provider | Toàn app |

Ví dụ debounce ô tìm kiếm: API chỉ được gọi sau khi ngừng gõ 400 ms, không gọi theo từng phím.

```ts
// client/src/pages/owner/TenantsPage.tsx
const q = useDebounce(keyword, 400);
const { data, loading } = useFetch(() => userApi.getAll({ q, status, page }), [q, status, page]);
```

Các hook React khác: `useRef` để focus ô email khi mở trang đăng nhập; `useCallback` cho hàm `logout` vì nó nằm trong deps của `useEffect` gắn/gỡ listener sự kiện `auth:logout`; `useEffect` có cleanup ở `Modal` (gỡ listener phím Esc) và `Toast` (xóa timer).

### e.3. TypeScript

Toàn bộ client và server viết TypeScript ở chế độ `strict` (được cộng điểm theo đề). Kiểu dữ liệu dùng chung nằm ở `client/src/types/index.ts`; mỗi model ở server có interface riêng (`IUser`, `IRoom`...). Lỗi sai kiểu (truyền thiếu prop, gọi API sai tham số) bị phát hiện lúc build thay vì lúc chạy.

---

## Xác thực và bảo mật (phần TV1)

| Yêu cầu | Cách làm | File |
|---|---|---|
| JWT có thời hạn | Token hết hạn sau `JWT_EXPIRES_IN` (1 ngày). Hết hạn → 401, client tự đăng xuất | `controllers/auth.controller.ts`, `api/axiosClient.ts` |
| Không để thông tin nhạy cảm trong payload | Payload chỉ có `{ id, role }`. Không có email, mật khẩu | `controllers/auth.controller.ts` |
| Mã hóa mật khẩu | bcrypt 10 vòng, hash trong hook `pre('save')`; `toJSON` luôn bỏ trường password | `models/User.ts` |
| Kiểm tra quyền ở API | `requireAuth` xác thực token và chặn tài khoản bị khóa; `requireRole('owner')` trả 403 nếu sai vai trò | `middlewares/auth.ts` |
| Secret trong `.env` | `JWT_SECRET`, `MONGO_URI` đọc từ biến môi trường, `.env` không đưa lên Git | `.env.example`, `.gitignore` |
| Chống dò mật khẩu | Mỗi IP sai tối đa 10 lần trong 15 phút, lần sau nhận 429 | `middlewares/rateLimit.ts` |
| Header bảo mật | `helmet` thêm các header như `X-Content-Type-Options`, `X-Frame-Options` | `app.ts` |
| Lỗi tập trung | Mọi lỗi ném ra đều qua `errorHandler`: lỗi validate → 400, sai id → 404, trùng → 409, lỗi lạ → 500 và không lộ chi tiết | `middlewares/errorHandler.ts` |

```ts
// server/src/middlewares/auth.ts
export const requireRole = (...roles: Role[]) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    throw new ApiError(403, 'Bạn không có quyền thực hiện thao tác này');
  }
  next();
};
```

Kiểm tra thực tế: người thuê gọi thẳng `GET /api/buildings` (chỉ dành cho chủ trọ) nhận **403**; gọi API không có token nhận **401**; đăng nhập sai lần thứ 11 nhận **429**.

## Quy trình làm việc nhóm

- Mỗi thành viên làm trên nhánh `feature/<chức-năng>`, mở Pull Request vào `main`.
- GitHub Actions (`.github/workflows/ci.yml`) tự chạy type-check, lint và build cho cả client và server ở mỗi Pull Request; PR báo lỗi thì phải sửa trước khi merge.

[Ảnh: trang Đăng nhập – máy tính và điện thoại]
[Ảnh: trang Quản lý người thuê – máy tính và điện thoại]
[Ảnh: giao diện tối]
[Ảnh: GitHub Actions chạy xanh]
