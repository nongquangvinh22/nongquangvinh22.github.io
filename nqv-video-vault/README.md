# NQV Video Vault

Web app local, tương thích điện thoại và máy tính, dùng để nhập video bạn sở hữu/được phép sử dụng, xem metadata cơ bản và tải lại nguyên tệp gốc.

## Tính năng
- Giao diện responsive cho Android, iPhone, tablet và desktop.
- Chọn nhiều video hoặc kéo thả tệp.
- Xem trước video và thông tin độ phân giải, dung lượng, thời lượng (tùy codec/trình duyệt).
- Nhận diện nhãn 4K/8K dựa trên kích thước khung hình do trình duyệt đọc được.
- Tải lại chính tệp đã chọn; không mã hóa lại, upscale hay nén lại.
- Không có endpoint tải lên, analytics, API từ xa hoặc script bên thứ ba.

## Chạy trên Windows
1. Tải/giải nén thư mục nqv-video-vault.
2. Cài Python 3 nếu máy chưa có.
3. Nhấp đúp start-local.bat.
4. Trên PC, mở http://localhost:8765/
5. Muốn dùng trên điện thoại cùng Wi-Fi: chạy ipconfig trên PC, tìm địa chỉ IPv4 của bộ điều hợp Wi-Fi, rồi mở http://DIA-CHI-IP:8765/ trên trình duyệt điện thoại.
6. Giữ cửa sổ server mở trong khi sử dụng; nhấn Ctrl+C để dừng.

Nếu Windows Firewall hỏi, chỉ cho phép Python trên mạng Private. Không mở server này ra Internet hoặc mạng công cộng.

## Giới hạn
- Dự án không trích xuất media từ URL TikTok/Douyin, không xóa watermark, không vượt giới hạn tải xuống và không lấy bài đăng của người khác. Dùng công cụ chính thức của nền tảng hoặc bản ghi gốc cho nội dung bạn sở hữu hay được cấp phép.
- Không thể biến nguồn độ phân giải thấp thành 4K thật; ứng dụng chỉ giữ nguyên tệp được nhập.
- Khả năng xem trước/đọc metadata tùy codec mà trình duyệt hỗ trợ. Nếu không xem trước được, tệp gốc vẫn có thể tải lại.
- Danh sách chỉ tồn tại trong tab trình duyệt. Tải lại/đóng trang sẽ xóa danh sách; ứng dụng không giữ thư viện video vĩnh viễn.

## License
MIT. Xem tệp LICENSE.