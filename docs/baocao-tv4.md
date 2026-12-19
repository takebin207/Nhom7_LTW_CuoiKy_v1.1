# Phần báo cáo của TV4 (Chu Hữu Lợi) – Cập nhật theo bố cục mới (PR #20)

> Tài liệu này được cập nhật theo bố cục báo cáo mới từ nhánh `docs/tv1-bao-cao-theo-de` (các mục **a–h**, giới hạn độ dài ngắn gọn, không dán đoạn code dài).
> Khi ghép vào `docs/baocao.md`, chép mục **e.4** và chú thích ảnh mục **f.4** vào đúng vị trí.

---

## 1. Xác nhận mục c.2, d.1 và d.2 (phần TV4)

Đã đối chiếu với code hiện tại trên `main`:
- **Collection (`c.2`):** `readings` (unique `room`, `month`) và `repairrequests` (lồng `history[]`) — **đã khớp**.
- **Danh sách API (`d.1`):** 5 API của TV4 (`/readings`, `/readings/bulk`, `/repair-requests`, `/repair-requests/:id/status`) cùng vai trò (`C, L` và `T`) và mã trả về — **đã khớp**.
- **Ma trận phân quyền (`d.2`):** `owner`/`landlord` quản lý chỉ số điện nước và xử lý yêu cầu sửa chữa trong dãy mình; `tenant` gửi và xem yêu cầu sửa chữa của phòng mình — **đã khớp**.

---

## 2. Nội dung điền vào mục e.4 (Lựa chọn kỹ thuật – phần TV4)

- **Bảng chỉ số điện nước dùng Redux (`client/src/store/readingSlice.ts`) thay vì `useState`:** Bảng nhập cùng lúc cho tất cả phòng đang thuê (kèm phòng có hợp đồng kết thúc trong tháng), mỗi phòng có 4 ô nhập và trạng thái lỗi riêng. Tách sang `readingSlice` với `setRows`, `updateCell` (validate ngay khi gõ) và `setRowErrors` (ánh xạ mảng lỗi `{ room, field, message }` từ server) giúp tách biệt phần xử lý dữ liệu khỏi giao diện `client/src/pages/owner/ReadingsPage.tsx`, kết hợp `useRef` để focus thẳng vào ô lỗi đầu tiên và khóa nút lưu khi chuyển tháng lỗi hoặc chưa khớp tháng.
- **Lấy chỉ số cũ gần nhất và đồng bộ tháng sau (`server/src/controllers/reading.controller.ts`):** Thay vì chỉ đọc đúng tháng liền trước (dễ về `0` nếu bị sót một tháng), `getReadings` tìm bản ghi có `month < tháng đang chọn` gần nhất. Khi sửa chỉ số tháng cũ trong `bulkSaveReadings`, server kiểm tra bản ghi gần nhất phía sau: nếu tháng sau đã có hóa đơn thì chặn sửa (`400`), còn chưa có hóa đơn thì tự động cập nhật lại chỉ số cũ của tháng sau để tránh thất thoát hoặc sai lệch hóa đơn.
- **Upload ảnh bằng `multer` và thu hồi object URL:** Ở server (`server/src/middlewares/upload.ts`), `uploadRepairImages` cấu hình `fileFilter` chỉ nhận `jpg/png/webp` và `limits` tối đa 2MB/ảnh, tối đa 3 ảnh (sai trả `400`), đồng thời xóa file tạm trong controller (`server/src/controllers/repairRequest.controller.ts`) nếu người thuê chưa có hợp đồng hiệu lực hoặc thiếu dữ liệu. Ở client (`client/src/pages/tenant/RepairFormPage.tsx`), file được kiểm tra định dạng và dung lượng trước khi tạo URL xem trước bằng `URL.createObjectURL`, rồi thu hồi qua `URL.revokeObjectURL` khi xóa ảnh hoặc rời trang để tránh rò rỉ bộ nhớ trình duyệt.

---

## 3. Ảnh chụp giao diện cho mục f.4

Chụp trên web demo (đã seed), ghép bản máy tính và điện thoại (~400px) cạnh nhau vào `docs/img/`:

1. `docs/img/tv4-readings.png`
   - *Hình f.x – Bảng nhập chỉ số điện nước (máy tính và điện thoại): hiển thị ô báo đỏ khi nhập số mới nhỏ hơn số cũ và trạng thái "Đã xuất HĐ" cho phòng đã phát hành hóa đơn.*
2. `docs/img/tv4-repairs.png`
   - *Hình f.x – Chức năng yêu cầu sửa chữa (máy tính và điện thoại): form gửi yêu cầu kèm ảnh xem trước của người thuê và màn hình tiếp nhận, cập nhật tiến độ `RepairTimeline` của chủ trọ.*
