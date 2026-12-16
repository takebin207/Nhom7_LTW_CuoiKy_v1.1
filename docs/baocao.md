# BÁO CÁO BÀI TẬP LỚN – LẬP TRÌNH WEB

**Đề 4: Hệ thống quản lý nhà trọ** · Nhóm 7

> **Cách dùng file này**
> - Đây là khung chung. Mỗi người điền vào phần có ghi tên mình, thay các chỗ `[...]` và xóa dòng hướng dẫn `>` khi xong.
> - Ảnh chụp màn hình lưu vào `docs/img/` theo tên gợi ý ở từng mục (ví dụ `docs/img/tv4-readings.png`), chèn bằng `![mô tả](img/tv4-readings.png)`.
> - Chụp ảnh trên web demo **sau khi seed** để số liệu giống nhau. Chụp cả bản máy tính và điện thoại (thu nhỏ cửa sổ ~400px) cho mỗi trang chính.
> - Mục **b, e** và phần bảo mật đã viết ở [baocao-tv1.md](baocao-tv1.md). Khi ghép file thì chép vào đúng mục.
> - TV6 (Lê Tiến Mạnh) ghép thành file Word/PDF cuối cùng, đánh số hình và bảng.
> - **Kiểm tra lại với đề:** tên các mục a, d, f dưới đây là nhóm tự đặt theo nội dung. Nếu đề quy định tên mục khác thì đổi theo đề.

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

## a. Giới thiệu đề tài và yêu cầu — *TV1 viết*

### a.1. Bài toán

> 1 đoạn ngắn: chủ trọ quản lý nhiều dãy, phòng; hằng tháng ghi điện nước, tính và thu tiền; người thuê cần xem hóa đơn, báo hỏng hóc.

### a.2. Vai trò người dùng

| Vai trò | Làm được gì |
|---|---|
| Khách | Xem phòng trống, lọc theo giá/diện tích, xem chi tiết, gửi liên hệ thuê phòng |
| Chủ trọ | Quản lý dãy trọ, phòng, người thuê (tạo tài khoản, duyệt tài khoản tự đăng ký, khóa), hợp đồng, chỉ số điện nước, hóa đơn, yêu cầu sửa chữa; xem thống kê, gửi email nhắc nợ |
| Người thuê | Đăng ký (chờ chủ trọ duyệt), xem phòng và hợp đồng, xem hóa đơn, xuất PDF, thanh toán bằng mã QR, gửi yêu cầu sửa chữa kèm ảnh |

### a.3. Đối chiếu yêu cầu của đề

| # | Yêu cầu | Đáp ứng ở đâu |
|---|---|---|
| 1 | HTML ngữ nghĩa, responsive | `Header`/`MainLayout` dùng `header`, `nav`, `main`; mọi form có `<label>`; breakpoint Tailwind `sm/md/lg`, sidebar thu gọn trên điện thoại |
| 2 | ES6 + TypeScript | TypeScript `strict` ở cả client và server, không dùng `any`, `var` |
| 3 | ≥ 15 component, form controlled | 30 component (`components/common/*`…), key = `_id`, form có báo lỗi từng ô |
| 4 | Hooks + ≥ 2 custom hook | 7 custom hook: `useFetch`, `useDebounce`, `useLocalStorage`, `useAuth`, `useTheme`, `usePolling`, `useCountdown`; có `useRef`, `useMemo`, `useCallback` |
| 5 | Routing | Route lồng nhau + `<Outlet />`, `useParams`, `NavLink`, `useNavigate`, `ProtectedRoute` dùng `<Navigate />`, trang 404 |
| 6 | Context + Redux | Context: `AuthContext`, `ThemeContext`. Redux: `toastSlice`, `readingSlice`, `invoiceSlice` |
| 7 | REST API | Router theo tài nguyên, `errorHandler` tập trung, `ApiError`, validate đầu vào |
| 8 | MongoDB | 8 collection; `$regex`, `$gte/$lte`, `$in`; phân trang `skip/limit`; Aggregation doanh thu theo tháng và phòng nợ (`$match`, `$group`, `$lookup`, `$sort`) |
| 9 | Bảo mật | JWT 1 ngày, payload chỉ `id` + `role`, bcrypt, `requireAuth` + `requireRole`, tenant xem hóa đơn người khác → 403, giới hạn đăng nhập sai, `helmet`, `.env` |

**Yêu cầu riêng đề 4:** tính hóa đơn ở server; từ chối chỉ số mới < cũ; unique `(room, month)`; không tạo hợp đồng khi phòng đang có hợp đồng hiệu lực; bảng nhập chỉ số cho tất cả phòng, lỗi hiện tại dòng sai; doanh thu và phòng nợ bằng Aggregation; người thuê xem hóa đơn phòng khác nhận 403.

**Phần nâng cao:** xuất PDF hóa đơn, giá điện bậc thang, email nhắc nợ, biểu đồ doanh thu 12 tháng, deploy Vercel + Render + Atlas. Làm thêm: thanh toán bằng mã VietQR, duyệt tài khoản người thuê tự đăng ký.

---

## b. Kiến trúc hệ thống — *TV1, đã viết*

> Chép từ [baocao-tv1.md](baocao-tv1.md) mục b. Cần cập nhật sơ đồ route b.3: thêm `tenant/repairs/new`, `owner/invoices/:id`, `tenant/invoices/:id`.

---

## c. Thiết kế cơ sở dữ liệu — *TV1 viết khung, mỗi TV kiểm tra collection của mình*

### c.1. Sơ đồ quan hệ

```
users ─┬─< buildings ──< rooms ──< contracts >── users (tenant)
       │                   │
       │                   ├──< readings        chỉ số điện nước theo tháng
       │                   ├──< invoices        hóa đơn theo tháng, lồng chi tiết các khoản
       │                   ├──< repairrequests  lồng lịch sử trạng thái
       │                   └──< contacts        khách để lại liên hệ
```

> Có thể thay bằng ảnh vẽ (draw.io): `docs/img/erd.png`.

### c.2. Các collection

| Collection | Trường chính | Ràng buộc / index | Người làm |
|---|---|---|---|
| users | name, email, password (bcrypt), phone, idCard, role, isActive, isApproved | email unique | TV1 |
| buildings | name, address, owner, elecPrice, waterPrice, serviceFee, elecTiers[], bank | | TV2 (bank: TV1) |
| rooms | building, code, price, area, floor, maxPeople, status, images[] | unique (building, code) | TV2 |
| contacts | room, name, phone, message, status | | TV2 |
| contracts | room, tenant, startDate, endDate, rentPrice, deposit, status, endedAt | chặn 2 hợp đồng active cùng phòng (kiểm tra ở controller) | TV3 |
| readings | room, month, elecOld, elecNew, waterOld, waterNew | unique (room, month) | TV4 |
| repairrequests | room, tenant, title, description, images[], status, history[] | | TV4 |
| invoices | room, contract, tenant, month, rent, elec{…, tiers[]}, water{…}, serviceFee, total, status, paidAt | unique (room, month) | TV5 |

### c.3. Vì sao tham chiếu, vì sao lồng

- **Tham chiếu `_id`** khi dữ liệu dùng chung, tra cứu riêng hoặc tăng dần theo thời gian: phòng, hợp đồng, hóa đơn, chỉ số.
- **Lồng document** khi dữ liệu chỉ thuộc về một bản ghi cha và luôn đọc cùng cha:
  - Chi tiết các khoản trong hóa đơn (`elec`, `water`, bậc giá): **chụp lại đơn giá lúc phát hành**, sau này chủ trọ đổi giá thì hóa đơn cũ không đổi theo.
  - Lịch sử trạng thái yêu cầu sửa chữa (`history[]`).
  - Bậc giá điện (`elecTiers[]`) và tài khoản nhận tiền (`bank`) của dãy trọ.

> [Ảnh: MongoDB Atlas – danh sách collection] `docs/img/atlas-collections.png`

---

## d. Chức năng và giao diện — *mỗi TV viết phần mình*

> Mỗi phần gồm: (1) mô tả ngắn chức năng, (2) bảng API, (3) ảnh giao diện máy tính + điện thoại, (4) đoạn code tiêu biểu kèm giải thích ngắn, (5) cách xử lý lỗi/ràng buộc. Khoảng 1–2 trang mỗi người.

### d.1. Xác thực, người thuê, thanh toán QR — *TV1*

| Method | URL | Vai trò | Ghi chú |
|---|---|---|---|
| POST | /api/auth/register | Khách | Tạo tài khoản chờ duyệt |
| POST | /api/auth/login | Khách | 403 nếu bị khóa hoặc chưa duyệt |
| GET/PATCH | /api/auth/me, /api/auth/me/password | Đã đăng nhập | |
| GET/POST | /api/users | Chủ trọ | Tìm `$regex`, lọc chờ duyệt / hoạt động / khóa, phân trang |
| PATCH | /api/users/:id, /api/users/:id/approve | Chủ trọ | Sửa, khóa/mở khóa, duyệt |
| DELETE | /api/users/:id/reject | Chủ trọ | Từ chối tài khoản chờ duyệt |

- Thanh toán QR: chuỗi VietQR theo chuẩn EMVCo/NAPAS tự tạo ở `client/src/utils/vietqr.ts` (các trường ID–độ dài–giá trị, mã kiểm tra CRC16-CCITT), không gọi dịch vụ ngoài.
- Ảnh: `tv1-login.png`, `tv1-register-pending.png`, `tv1-tenants-pending.png`, `tv1-invoice-qr.png`, `tv1-dark-mode.png`.

### d.2. Dãy trọ, phòng, trang khách, liên hệ — *TV2 (Ngô Văn Huy)*

> API: `/api/buildings`, `/api/rooms`, `/api/contacts` (xem PLAN.md mục 4).
> Ảnh: trang chủ, danh sách phòng có bộ lọc, chi tiết phòng + form liên hệ, quản lý dãy trọ (form bậc giá điện), quản lý phòng.
> Giải thích: `$gte/$lte/$in`, phân trang `skip/limit`, unique index kép `(building, code)`, debounce bộ lọc.

[TV2 điền]

### d.3. Hợp đồng, Phòng của tôi — *TV3 (Lê Đức Anh)*

> API: `/api/contracts`, `/api/contracts/me`, `PATCH /api/contracts/:id/end`.
> Ảnh: danh sách hợp đồng, form tạo hợp đồng (báo lỗi khi phòng đã có hợp đồng → 409), trang Phòng của tôi.
> Giải thích: chặn trùng hợp đồng, vì sao trạng thái phòng đổi ở server.

[TV3 điền]

### d.4. Chỉ số điện nước, yêu cầu sửa chữa — *TV4 (Chu Hữu Lợi)*

> API: `/api/readings`, `POST /api/readings/bulk`, `/api/repair-requests`.
> Ảnh: bảng nhập chỉ số có ô báo đỏ, trạng thái "Đã xuất HĐ"; form gửi sửa chữa kèm ảnh xem trước; danh sách sửa chữa + lịch sử xử lý.
> Giải thích: validate từng dòng ở cả client (`readingSlice`) và server (trả `errors[]` theo dòng), cập nhật chỉ số cũ tháng sau khi sửa tháng trước, multer `fileFilter`/`limits`, thu hồi `URL.createObjectURL`.

[TV4 điền]

### d.5. Hóa đơn, PDF, giá điện bậc thang — *TV5 (Nguyễn Việt Cường)*

> API: `POST /api/invoices/generate`, `GET /api/invoices`, `GET /api/invoices/:id`, `PATCH /api/invoices/:id/pay`.
> Ảnh: danh sách hóa đơn + bộ lọc, hộp phát hành tháng (kết quả bỏ qua/thiếu chỉ số), chi tiết hóa đơn có bậc thang, file PDF, người thuê xem hóa đơn người khác bị chặn.
> Giải thích: công thức và ví dụ tính bậc thang (vd A101: 65 kWh = 50×1.800 + 15×2.300), chọn hợp đồng có hiệu lực trong tháng phát hành, kiểm tra 403.

[TV5 điền]

### d.6. Dashboard, thống kê, email nhắc nợ — *TV6 (Lê Tiến Mạnh)*

> API: `/api/stats/overview`, `/api/stats/revenue?year=`, `/api/stats/debtors`, `POST /api/stats/debtors/remind`.
> Ảnh: Dashboard (thẻ số liệu + biểu đồ 12 tháng), bảng phòng nợ, thông báo gửi email + email nhận được.
> Giải thích: từng stage của pipeline Aggregation, `$lookup`, vì sao bù tháng = 0 ở server, `usePolling` (`setInterval` + cleanup), chặn gửi lại trong 30 giây.

[TV6 điền]

---

## e. Giải thích các lựa chọn kỹ thuật — *TV1 đã viết e.1–e.3, các TV bổ sung*

> Chép từ [baocao-tv1.md](baocao-tv1.md) mục e. Mỗi TV thêm 1 đoạn ngắn về lựa chọn kỹ thuật trong phần mình, ví dụ:
> - TV4: vì sao bảng chỉ số dùng Redux thay vì `useState`.
> - TV5: vì sao tính tiền ở server, vì sao lưu lại đơn giá trong hóa đơn; `createAsyncThunk` trong `invoiceSlice`.
> - TV6: vì sao dùng Aggregation thay vì lấy hết về rồi tính bằng JavaScript.

---

## f. Triển khai và hướng dẫn chạy — *TV1 viết*

### f.1. Môi trường triển khai

| Phần | Nền tảng | Ghi chú |
|---|---|---|
| Client | Vercel | Tự deploy khi `main` thay đổi; tên miền riêng nhatro.takebin.xyz |
| Server | Render (Free) | Deploy thủ công; ngủ khi không có truy cập, lần đầu mở mất ~50 giây |
| CSDL | MongoDB Atlas (M0) | Database `nhatro` |
| CI | GitHub Actions | Type-check, lint, build cho mỗi Pull Request |

> Chép phần "Cài đặt và chạy" + bảng biến môi trường từ [README.md](../README.md).

> [Ảnh: GitHub Actions chạy xanh] `docs/img/ci.png` · [Ảnh: Render "Live"] `docs/img/render.png`

### f.2. Hạn chế và hướng phát triển — *TV1*

**Đã phát hiện và khắc phục khi kiểm thử trước khi nộp**

| Vấn đề | Cách khắc phục |
|---|---|
| Chủ trọ này xem, kết thúc, tạo được hợp đồng trên phòng của chủ trọ khác (API hợp đồng không kiểm tra chủ sở hữu) | Lọc hợp đồng theo dãy trọ của người đang đăng nhập; thao tác trên phòng của người khác trả 404 (PR #17) |
| Driver MongoDB có 2 lỗ hổng mức nghiêm trọng (`npm audit`) | Nâng mongoose 8 → 9, sửa các chỗ đổi kiểu dữ liệu (PR #15) |
| API danh sách người thuê, hóa đơn, hợp đồng trả kèm số CCCD | Bỏ CCCD khỏi các API này; form sửa chỉ hiện 4 số cuối (PR #16) |
| Chạy `npm run seed` nhầm sẽ xóa toàn bộ dữ liệu thật | Seed dừng lại nếu database đã có dữ liệu; thêm lệnh sao lưu / khôi phục (PR #14) |
| Hệ thống chỉ dùng được cho 1 chủ trọ | Thêm vai trò quản trị viên, chủ trọ tự đăng ký chờ duyệt, người thuê gắn với chủ trọ (PR #18) |

Sau khi sửa, nhóm chạy kiểm thử API trên database riêng: 119 trường hợp (đủ 3 vai trò, cả các thao tác bị cấm) đều đạt.

**Hạn chế còn lại**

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

**Hướng phát triển chức năng**

- Tự phát hành hóa đơn vào đầu tháng và gửi thông báo cho người thuê (email, Zalo).
- Một phòng có nhiều người ở: hợp đồng có người đại diện và danh sách người ở cùng.
- Hợp đồng điện tử: ký online, gia hạn, nhắc trước khi hết hạn.
- Ứng dụng cho điện thoại (PWA) để người thuê chụp ảnh sự cố, xem hóa đơn nhanh hơn.
- Xuất báo cáo doanh thu, công nợ ra Excel.

---

## g. Phân công và mức độ đóng góp — *cả nhóm chốt*

> Số commit tính trên nhánh `main` đến 13/12/2026 (không tính commit merge), chỉ để tham khảo. % đóng góp cả nhóm thống nhất rồi mới điền.

| TV | Họ tên | Công việc thực tế | Commit | % |
|---|---|---|---|---|
| TV1 | Nguyễn Minh Đức | Nền tảng client/server, xác thực, người thuê, CI, deploy, README; review và merge PR; thanh toán QR, duyệt tài khoản; sửa lỗi mail và biểu đồ phần TV6 | 45 | [...] |
| TV2 | Ngô Văn Huy | Dãy trọ, phòng, trang khách, liên hệ, script chuyển dữ liệu cũ | 7 | [...] |
| TV3 | Lê Đức Anh | Hợp đồng, trang Phòng của tôi | 4 | [...] |
| TV4 | Chu Hữu Lợi | Chỉ số điện nước, yêu cầu sửa chữa, upload ảnh | 6 | [...] |
| TV5 | Nguyễn Việt Cường | Hóa đơn, giá điện bậc thang, xuất PDF | 5 | [...] |
| TV6 | Lê Tiến Mạnh | Dashboard, thống kê Aggregation, biểu đồ, email nhắc nợ; tổng hợp báo cáo, video | 11 | [...] |

---

## Phụ lục – Kịch bản video demo (TV6 tổng hợp)

> Mỗi người quay phần mình 1–2 phút trên web demo, nói rõ đang làm gì. Mở web trước 2–3 phút để server tỉnh.

| Thứ tự | Người | Nội dung | Thời lượng |
|---|---|---|---|
| 1 | TV1 | Giới thiệu, kiến trúc; khách đăng ký → bị chặn chờ duyệt → chủ trọ duyệt → đăng nhập được; sáng/tối, responsive | 2' |
| 2 | TV2 | Khách lọc phòng, gửi liên hệ; chủ trọ thêm dãy (bậc giá điện), thêm phòng | 1'30 |
| 3 | TV3 | Tạo hợp đồng (thử tạo trùng → báo lỗi), người thuê xem Phòng của tôi | 1'30 |
| 4 | TV4 | Nhập chỉ số cả dãy (thử số mới < cũ → báo đỏ); người thuê gửi sửa chữa kèm ảnh, chủ trọ xử lý | 2' |
| 5 | TV5 | Phát hành hóa đơn tháng, xem bậc thang, xuất PDF, đánh dấu đã thu; người thuê mở hóa đơn người khác → bị chặn | 2' |
| 6 | TV1 | Thanh toán bằng mã QR: quét bằng app ngân hàng, số tiền tự điền | 1' |
| 7 | TV6 | Dashboard, đổi năm biểu đồ, gửi email nhắc nợ | 1'30 |

## Phụ lục – Việc cần làm trước khi nộp

- [ ] Mỗi TV điền mục d (và đoạn bổ sung mục e) của mình, chụp đủ ảnh
- [ ] TV1 điền mục a, f; cập nhật sơ đồ route ở mục b
- [ ] Cả nhóm chốt bảng % ở mục g
- [ ] TV6 ghép file, đánh số hình/bảng, xuất Word/PDF
- [ ] TV6 ghép video
- [ ] Hỏi lại thầy: tên mục báo cáo, hạn nộp, hình thức nộp (link repo, file báo cáo, link web), tên repo `Nhom7_LTW_CuoiKy_v1.1` có cần đổi không
- [ ] Gửi riêng tài khoản chấm bài cho thầy; chấm xong đổi mật khẩu
