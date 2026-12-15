# 29FEB · Bảng Theo Dõi Fake Kho & Gọi Hàng

Ứng dụng web tĩnh (GitHub Pages, giao diện sáng rõ nét, hỗ trợ cả PC & Điện thoại) cho **29feb.closet** theo dõi nhanh 4 bảng Fake Kho & Gọi Hàng:

- **Cảnh báo khẩn ghim đầu trang:** Lỗi Đỏ đang mở, Đắp +30 đợt mở, Cháy kệ 0-3N.
- **4 Tab chuyên biệt:** `🔥 Cần Fake Kho` · `🏭 Cần Gọi Xưởng` · `🔴 Đang Mở & Lỗi Đỏ` · `⛔ Đã Ngừng SX`.
- **Tìm kiếm & Bộ lọc nhanh:** `Khẩn 0-3N`, `Bù +30`, `Mở mới`, `Chủ lực`, `Xả hàng`, `Bán chậm`.
- **Tick 2 Cấp (`Mã cha` & `Biến thể` + `Đã xử lý`):** Tự động lưu `localStorage` và POST lên `gasWebAppUrl` nếu đã cấu hình, kèm nút 1 chạm **📋 Copy thay đổi gửi Đạt/AI** và link Google Sheet quản trị.
- **Nút lơ lửng Hỗ trợ nhanh (`💬 Báo lỗi · HD`):** Kéo thả tự do (chuột + cảm ứng, nhớ vị trí trong `localStorage`), mở thẻ nổi không che bảng gồm 3 tab: `🐛 Báo lỗi` (tự bắt tab & lọc đang xem), `💡 Ý tưởng` (lưu nhật ký trên máy + đồng bộ GAS `action: "feedback"` vào tab `Góp Ý & Lỗi` + 1 chạm `📋 Copy gửi Zalo Đạt`), và `📖 Hướng dẫn 30s`.

## Bảo Mật Dữ Liệu Công Khai (Zero-Secret)

`data.json` được xuất tự động qua:

```powershell
python F:\29feb\scripts\sync_fake_stock_sheet.py --export-web-json F:\29feb\web_fake_kho\data.json
```

Tuyệt đối **KHÔNG** chứa giá vốn (`cost_vnd`), doanh thu (`revenue`), lợi nhuận (`profit` / `margins`), cookie, `sync_token` hay ghi chú nội bộ.
