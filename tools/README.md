# Dựng lại hình

Chạy trong thư mục này, cần Python có `bpy`, `numpy`, `pillow` và Node có `playwright`:

1. Tạo thư mục `art`, `out`; đặt font Yuji Boku ở `font/y.ttf` và Bangers ở `font_b.ttf` (cả hai theo giấy phép OFL, tải ở Google Fonts).
2. `node exp.js` vẽ nét khắc, `bash render.sh` vẽ Wild, dựng quân bài, nút và nền, `python pack.py` gộp vào `../img`.
