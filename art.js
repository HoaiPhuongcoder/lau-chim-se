// Quân bài dựng sẵn bằng Blender (xem thư mục tools), gộp trong một ảnh 7 cột x 4 hàng.
const NAMES = { fa: 'Phát', zhong: 'Trung', bai: 'Bạch', wan: 'Bát vạn', dong: 'Đông', tay: 'Tây', tong5: 'Ngũ văn', suo5: 'Ngũ sách', tong2: 'Nhị văn', suo3: 'Tam sách', tong1: 'Nhất văn', wild: 'Wild', scatter: 'Quân Ù' };
const ATLAS = ['fa', 'zhong', 'bai', 'wan', 'dong', 'tay', 'tong5', 'suo5', 'tong2', 'suo3', 'tong1', 'wild', 'scatter', 'shadow', ...Object.keys(PAY).map(s => 'G' + s)]; // G = quân vàng
const TAU = Math.PI * 2;
const disc = (g, x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
