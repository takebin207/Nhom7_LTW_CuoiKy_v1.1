# Bản nháp báo cáo – phần TV4 (Chu Hữu Lợi)

> Nội dung cho mục **d.4** (Chỉ số điện nước, yêu cầu sửa chữa) và đoạn bổ sung của TV4 trong mục **e** (Giải thích lựa chọn kỹ thuật) của báo cáo chung.
> Khi ghép vào [baocao.md](baocao.md), chép mục **d.4** và đoạn **e.4** vào đúng vị trí, rồi bổ sung các ảnh chụp màn hình từ web demo vào `docs/img/`.

---

## d.4. Chỉ số điện nước, yêu cầu sửa chữa — *TV4 (Chu Hữu Lợi)*

### d.4.1. Mô tả chức năng

TV4 phụ trách hai nghiệp vụ vận hành hằng tháng của nhà trọ trên cả server (`models`, `middlewares`, `controllers`, `routes`, `seed`) và client (`types`, `api`, Redux `readingSlice`, các trang quản lý):

1. **Quản lý chỉ số điện nước (`/owner/readings`):**
   - Chủ trọ (`owner`/`landlord`) chọn tháng (`YYYY-MM`) và lọc theo dãy trọ để xem bảng nhập chỉ số chung cho tất cả phòng đang thuê (cộng thêm phòng có hợp đồng vừa kết thúc trong tháng đó hoặc đã có chỉ số trong tháng để không bỏ sót hóa đơn tháng cuối).
   - Hệ thống tự điền `elecOld`, `waterOld` từ lần ghi gần nhất trước tháng đang chọn (kể cả khi bị sót một tháng trung gian) nếu tháng hiện tại chưa lưu dữ liệu.
   - Cho phép nhập trực tiếp trên bảng, tính sẵn mức tiêu thụ (`mới - cũ`), validate ngay khi gõ, bỏ qua các phòng chưa nhập, tự động focus ô lỗi đầu tiên và chặn sửa những tháng đã phát hành hóa đơn.

2. **Quản lý yêu cầu sửa chữa (`/tenant/repairs`, `/tenant/repairs/new`, `/owner/repairs`):**
   - Người thuê gửi yêu cầu sửa chữa (tiêu đề, mô tả và tối đa 3 ảnh minh họa `jpg`/`png`/`webp`, mỗi ảnh `<= 2MB`); phòng hỏng được server tự xác định từ hợp đồng `active` của người thuê đó.
   - Chủ trọ xem danh sách yêu cầu thuộc các dãy trọ của mình, lọc theo trạng thái (`Mới gửi`, `Đang xử lý`, `Đã xong`), xem ảnh đính kèm, theo dõi lịch sử xử lý (`RepairTimeline`) và chỉ được chuyển trạng thái đi tiến (`new` → `processing` → `done`).

---

### d.4.2. Danh sách API

| Method | URL | Vai trò | Mô tả & Xử lý |
|---|---|---|---|
| `GET` | `/api/readings?month=&building=` | `owner`, `landlord` | Trả danh sách phòng cần ghi chỉ số trong tháng, kèm chỉ số cũ lấy từ lần ghi gần nhất trước `month` (`month < đang chọn`), chỉ số đã nhập (nếu có) và cờ `hasInvoice` |
| `POST` | `/api/readings/bulk` | `owner`, `landlord` | Nhận `{ month, items[] }`, kiểm tra từng dòng (`>= 0`, `mới >= cũ`, chưa xuất hóa đơn). Sai trả `400` kèm `errors: [{ room, field, message }]`; đúng hết thì upsert và đồng bộ lại chỉ số cũ của tháng kế tiếp nếu chưa xuất hóa đơn |
| `GET` | `/api/repair-requests?status=&page=&limit=` | `owner`, `landlord`, `tenant` | Lọc theo trạng thái và phân trang. `tenant` chỉ thấy yêu cầu của chính mình; `owner`/`landlord` chỉ thấy yêu cầu thuộc các dãy trọ mình quản lý |
| `POST` | `/api/repair-requests` | `tenant` | Nhận `multipart/form-data` (qua middleware `uploadRepairImages` của `multer`), gắn phòng từ hợp đồng `active`, tạo trạng thái `new` và ghi mốc đầu tiên vào `history[]` |
| `PATCH` | `/api/repair-requests/:id/status` | `owner`, `landlord` | Chuyển trạng thái theo thứ tự tiến (`new` → `processing` → `done`), lưu thêm `note` và thời gian vào `history[]` |

---

### d.4.3. Các đoạn code tiêu biểu và giải thích

#### 1. Validate từng dòng ở cả client (`readingSlice`) và server (`bulkSaveReadings`)

Ở client, mỗi lần người dùng gõ vào ô điện/nước trong bảng, `ReadingsPage` gọi action `updateCell` của `readingSlice` để cập nhật giá trị và kiểm tra ngay dòng đang sửa; khi bấm **"Lưu tất cả"**, `ReadingsPage` kiểm tra toàn bộ các dòng đã nhập, dùng `useRef` (`inputRefs`) focus thẳng vào ô lỗi đầu tiên:

```ts
// client/src/store/readingSlice.ts
updateCell: (state, action: PayloadAction<{ roomId: string; field: ReadingField; value: string }>) => {
  const { roomId, field, value } = action.payload;
  const row = state.rows.find((item) => item.room._id === roomId);
  if (!row || row.hasInvoice) return;

  row[field] = value;

  // Validate ngay khi nguoi dung go
  const errs = validateReadingRow(row, false);
  if (Object.keys(errs).length > 0) {
    state.rowErrors[roomId] = errs;
  } else {
    delete state.rowErrors[roomId];
  }
},
```

Ở server (`server/src/controllers/reading.controller.ts`), `bulkSaveReadings` kiểm tra lại toàn bộ mảng `items` gửi lên (không tin dữ liệu từ client): nếu có bất kỳ dòng nào âm, `mới < cũ`, đã có hóa đơn ở tháng đó hoặc làm sai chỉ số tháng sau đã xuất hóa đơn thì **không lưu dòng nào** và ném `ApiError(400, ..., rowErrors)` với danh sách lỗi theo từng `{ room, field, message }` để client tô đỏ đúng ô sai.

#### 2. Lấy chỉ số cũ gần nhất và đồng bộ tháng kế tiếp

Trong `getReadings` (`server/src/controllers/reading.controller.ts`), thay vì chỉ tìm đúng tháng liền trước (dễ bị về `0` nếu tháng trước bị sót không ghi), hệ thống truy vấn các bản ghi có `month < tháng đang chọn`, sắp xếp giảm dần theo `month` để lấy **lần ghi gần nhất**:

```ts
// server/src/controllers/reading.controller.ts
const [currentReadings, prevReadings, invoicedRoomIds] = await Promise.all([
  Reading.find({ room: { $in: roomIds }, month }),
  // Lay lan ghi gan nhat truoc thang dang xem (tranh bi ve 0 neu bi sot 1 thang)
  Reading.find({ room: { $in: roomIds }, month: { $lt: month } }).sort({ month: -1 }),
  getInvoicedRoomIds(roomIds, month),
]);
```

Khi người dùng quay lại sửa chỉ số mới của một tháng cũ trong `bulkSaveReadings`, server kiểm tra bản ghi gần nhất phía sau (`month: { $gt: month }`): nếu tháng sau **đã phát hành hóa đơn** thì từ chối sửa (`400`); nếu chưa phát hành hóa đơn thì tự động cập nhật lại `elecOld`, `waterOld` của tháng sau cho khớp với chỉ số mới vừa sửa.

#### 3. Upload ảnh bằng `multer` và thu hồi object URL

Ở server (`server/src/middlewares/upload.ts`), middleware `uploadRepairImages` cấu hình `diskStorage` lưu ảnh vào thư mục `uploads/`, dùng `fileFilter` chỉ cho phép `jpg`, `png`, `webp`, đặt `limits` tối đa 2MB/ảnh và tối đa 3 ảnh, đồng thời bọc `MulterError` để mọi lỗi upload đều trả về HTTP `400` thống nhất:

```ts
// server/src/middlewares/upload.ts
const fileFilter: multer.Options['fileFilter'] = (_req, file, cb) => {
  const ext = path.extname(file.originalname).toLowerCase();
  if (!ALLOWED_MIME.includes(file.mimetype) || !ALLOWED_EXT.includes(ext)) {
    cb(new ApiError(400, 'Chỉ nhận file ảnh định dạng jpg, png hoặc webp', {
      images: 'Chỉ nhận file ảnh jpg, png hoặc webp',
    }));
    return;
  }
  cb(null, true);
};
```

Nếu controller kiểm tra sau đó thấy người thuê chưa có hợp đồng `active` hoặc thiếu tiêu đề/mô tả, hàm `cleanupUploadedFiles` sẽ xóa ngay các file vừa upload để tránh rác trên ổ đĩa.

Ở client (`client/src/pages/tenant/RepairFormPage.tsx`), các file chọn lên đều được kiểm tra hợp lệ **trước** khi gọi `URL.createObjectURL(file)` để xem trước. Khi người thuê bấm xóa một ảnh hoặc rời khỏi trang (unmount), `URL.revokeObjectURL` được gọi để giải phóng bộ nhớ trình duyệt:

```ts
// client/src/pages/tenant/RepairFormPage.tsx
useEffect(() => {
  return () => {
    for (const url of previewUrlsRef.current) {
      URL.revokeObjectURL(url);
    }
  };
}, []);
```

---

### d.4.4. Xử lý lỗi và các ràng buộc đã kiểm tra

| Tình huống | Cách xử lý | Nơi cài đặt |
|---|---|---|
| Nhập chỉ số âm hoặc `mới < cũ` | Báo đỏ tại dòng sai, focus ô lỗi đầu tiên ở client; server trả `400` với `errors[]` | `readingSlice.ts`, `ReadingsPage.tsx`, `reading.controller.ts` |
| Trùng chỉ số cùng phòng trong 1 tháng | Unique index `(room, month)` trên `Reading`, lưu bằng upsert | `models/Reading.ts`, `reading.controller.ts` |
| Chuyển tháng khi tải lỗi hoặc xóa trống ô tháng | Khóa nút "Lưu tất cả" nếu `error` hoặc `row.month !== month`; ô tháng trống tự đặt lại tháng hiện tại | `ReadingsPage.tsx` |
| Sửa chỉ số tháng đã xuất hóa đơn | Khóa ô nhập trên bảng (`Đã xuất HĐ`) và chặn ở server (`400`) | `reading.controller.ts`, `ReadingsPage.tsx` |
| Upload ảnh sai đuôi, > 2MB hoặc > 3 ảnh | Kiểm tra trước khi tạo preview ở client; server chặn bằng `multer` và trả `400` | `RepairFormPage.tsx`, `middlewares/upload.ts` |
| Người thuê chưa có hợp đồng `active` gửi sửa chữa | Từ chối (`400`) và xóa file ảnh vừa upload nếu có | `repairRequest.controller.ts` |
| Chuyển ngược trạng thái yêu cầu sửa chữa | Chỉ cho phép đi tiến `new` → `processing` → `done`, sai trả `400` | `repairRequest.controller.ts` |

---

### d.4.5. Ảnh chụp giao diện (chèn ảnh khi ghép báo cáo)

- `[Ảnh: Bảng nhập chỉ số điện nước – có ô báo đỏ lỗi và trạng thái Đã xuất HĐ (máy tính & điện thoại)]` → `docs/img/tv4-readings.png`
- `[Ảnh: Form gửi yêu cầu sửa chữa kèm ảnh xem trước (máy tính & điện thoại)]` → `docs/img/tv4-repair-form.png`
- `[Ảnh: Danh sách yêu cầu sửa chữa & RepairTimeline lịch sử xử lý (máy tính & điện thoại)]` → `docs/img/tv4-repairs.png`

---

## e. Giải thích lựa chọn kỹ thuật (bổ sung phần TV4)

### e.4. Vì sao bảng chỉ số dùng Redux Toolkit (`readingSlice`) thay vì `useState`

Bảng nhập chỉ số điện nước hiển thị đồng thời nhiều phòng, mỗi phòng có 4 ô nhập liệu (`elecOld`, `elecNew`, `waterOld`, `waterNew`), kèm dữ liệu tiêu thụ và trạng thái lỗi riêng của từng dòng (`rowErrors[roomId][field]`). Nếu gom toàn bộ bằng nhiều `useState` trong component trang thì phần cập nhật từng ô, đồng bộ lỗi khi gõ và nạp lại danh sách lỗi từ API sẽ rườm rà và khó theo dõi. Việc tách sang `readingSlice` giúp:

- Đóng gói tập trung 3 thao tác rõ ràng: `setRows` (nạp bảng mới từ API), `updateCell` (cập nhật 1 ô và chạy `validateReadingRow` ngay lập tức), `setRowErrors` (ánh xạ mảng lỗi từ server về từng ô trong bảng).
- Giữ component `ReadingsPage.tsx` gọn hơn, chỉ tập trung vào hiển thị bảng, điều phối lọc tháng/dãy và dùng `useRef` để focus ô lỗi đầu tiên.
- Đồng bộ với kiến trúc Redux chung của nhóm (`toastSlice`, `readingSlice`, `invoiceSlice`).
