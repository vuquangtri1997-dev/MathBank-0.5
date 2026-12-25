# MathBank trên MacBook

MathBank 0.5 giúp quản lý chia sẻ tài liệu, giáo viên soạn đề và học sinh tự luyện theo dạng toán từ lớp 6 đến lớp 12. Mỗi bản cài có kho và tài khoản riêng. Bản Cloud và bản MacBook không tự đồng bộ. Bạn có thể chạy trên Mac với Node.js, chưa cần GitHub hay khóa AI.

> **Nếu đã dùng MathBank 0.4 hoặc cũ hơn trên Mac**, dừng máy chủ cũ bằng **Control + C**, sao lưu thư mục `data` rồi giải nén bản 0.5 vào một **thư mục riêng**. Trước lần chạy đầu, dùng Finder **sao chép** thư mục `data` cũ có `mathbank.sqlite` vào thư mục mới, bên cạnh `Mo-MathBank.sh`. Chỉ chép khi đích chưa có `data`. Nếu đã có hai bản dữ liệu, giữ riêng cả hai để đối chiếu. Tiếp tục dùng tài khoản, mật khẩu cũ. Kiểm tra số câu và quyền chia sẻ ở mục 2. Bài từng giao được giữ trong dữ liệu cũ, đã ẩn khỏi giao diện. Nếu chỉ có JSON, xem mục 4.

## 1. Mở lần đầu

1. Tải `MathBank-0.5.zip`. Vào Finder → Downloads (Tải về), bấm đúp để giải nén. Nếu Safari đã giải nén, mở thư mục `MathBank-0.5` luôn. Bạn cần thấy `package.json`, `Mo-MathBank.sh` và các thư mục `src`, `public`, `server`.
2. Vào [nodejs.org](https://nodejs.org/en/download), chọn bản **LTS từ 24 trở lên**, trình cài đặt macOS `.pkg`. Máy chip M chọn ARM64, máy Intel chọn x64 nếu trang hỏi. Xem chip ở  → Giới thiệu về máy Mac này. Cài theo hướng dẫn của Apple.
3. Nhấn **⌘ + Space**, gõ **Terminal** rồi nhấn Return. Dán bằng **⌘ + V**, nhấn Return sau mỗi dòng. Hai lệnh này chỉ xem phiên bản.

```bash
node -v
npm -v
```

4. Cách dễ nhất là gõ `bash` rồi nhấn **phím cách** một lần. Kéo tệp **Mo-MathBank.sh** từ Finder thả vào Terminal rồi nhấn **Return**. Nếu thư mục đúng tên và ở Tải về, có thể dùng lệnh dưới đây.

```bash
cd ~/Downloads/MathBank-0.5 && bash Mo-MathBank.sh
```

Trên Mac, tập lệnh mở trình duyệt mặc định khi máy chủ sẵn sàng. Bạn cũng có thể vào [http://127.0.0.1:3000](http://127.0.0.1:3000) bằng Chrome mới. Cứ để Terminal chạy. Địa chỉ 127.0.0.1 chính là máy của bạn.

**Nếu đã đổi vị trí thư mục**, gõ `cd` và một dấu cách trong Terminal, kéo thư mục MathBank-0.5 từ Finder thả vào Terminal, nhấn Return, sau đó gõ `bash Mo-MathBank.sh`. Bạn có thể chuyển cả thư mục vào Documents để giữ lâu dài. Hãy dừng phần mềm trước khi di chuyển.

### Đăng nhập và phân quyền

1. Mở Finder → Downloads → MathBank-0.5 → **data → Tai-khoan-ban-dau.txt**. Tệp được tạo một lần khi chạy lần đầu trên một kho chưa có tài khoản. Nếu dùng biến `MATHBANK_DATA`, mở thư mục đó. Bản Cloud sử dụng bộ mật khẩu riêng.
2. Nhập **quanly** và mật khẩu tạm của dòng Quản lý. Khi được hỏi, nhập lại mật khẩu tạm rồi đặt mật khẩu mới từ 10 đến 128 ký tự. Lưu trong trình quản lý mật khẩu của bạn. Hiện chưa có chức năng tự lấy lại mật khẩu quản lý qua email.
3. Chọn **Quản lý tài khoản** ở thanh bên để xem người dùng. Muốn thêm người, chọn **Thêm tài khoản**, chọn vai trò, nhập họ tên và tên đăng nhập rồi bấm **Tạo tài khoản**. Sao chép mật khẩu tạm ngay khi được hiển thị. Chỉ gửi riêng thông tin của đúng một người.
4. Đổi mật khẩu hoặc đăng xuất bằng cách bấm biểu tượng tài khoản ở góc trên bên phải. Phiên kéo dài tối đa 8 giờ và kết thúc khi máy chủ khởi động lại. Khi thử nhiều vai trò, hãy đăng xuất trước khi chuyển tài khoản.
5. Chọn **Khóa** khi cần tạm dừng truy cập. Nếu người dùng quên mật khẩu, chọn **Cấp lại mật khẩu**. Cả hai thao tác đều hủy phiên đang mở trên máy chủ. Người đang mở trang có thể vẫn thấy nội dung đã tải cho tới khi tải lại.
6. Đổi mật khẩu cho cả ba tài khoản, hoặc khóa các tài khoản chưa dùng. Xóa tệp mật khẩu tạm sau khi đổi hết. Không chia sẻ tệp này, thư mục data, phiên đăng nhập hoặc tệp SQLite với người khác.

| Tên ban đầu | Vai trò | Phạm vi |
|---|---|---|
| `quanly` | Quản lý | Quản lý tài khoản, cây kiến thức, tài liệu, kiểm duyệt, quyền xem, ma trận, đề và sao lưu. |
| `giaovien` | Giáo viên | Xem tài liệu, câu hỏi, lời giải được chia sẻ, tạo ma trận và xuất đề của mình. |
| `hocsinh` | Học sinh | Xem tài liệu, tự chọn dạng hoặc câu, luyện theo mẫu, xem kết quả cá nhân và ôn lỗi sai. |

![Màn hình quản lý tài khoản](huong-dan/tai-khoan.png)

> Với tài khoản quản lý trên bản cài mới, bạn sẽ thấy **Kho thực hành** gồm 128 câu mẫu, trong đó 112 câu có thể dùng thử và 16 câu đang chờ duyệt. **Kho chính** có cây kiến thức mẫu và chưa có câu hỏi. Hai kho được lưu riêng.

![Trang tổng quan trên máy tính](huong-dan/tong-quan.png)

## 2. Chia sẻ và tự luyện

### Quản lý đăng tài liệu

1. Mở **Kho chung → Tài liệu → Thêm tài liệu**. Khi thử lần đầu dùng **Kho thực hành**. Khi đưa tài liệu thật vào kho, chọn **Kho chính** ở cuối thanh bên. Hai kho hoạt động độc lập.
2. Điền tên, chọn lớp, nhập hướng dẫn hoặc đính kèm tệp Word, PDF, JPG, PNG, WebP. Có thể nhập công thức giữa hai dấu `$`. Mỗi tài liệu có một tệp tối đa 2 GiB. Đợi đến khi tải xong mới đóng trang.
3. Chọn quyền xem. **Chỉ quản lý** giữ tài liệu riêng. **Chỉ giáo viên** hoặc **Chỉ học sinh** giới hạn theo nhóm. **Giáo viên và học sinh** dành cho cả hai nhóm. Quản lý luôn thấy toàn bộ tài liệu. Xác nhận quyền chia sẻ rồi bấm **Lưu tài liệu**.
4. Bấm **Chỉnh sửa** để thay nội dung, thay tệp hoặc chuyển về **Chỉ quản lý** khi muốn ngừng chia sẻ. Hãy lưu bản cũ trước khi thay tệp. Hệ thống giữ bản mới nhất. Nút tải lại trên trang kho lấy danh sách mới nhất.

![Tài liệu do quản lý chia sẻ cho cả hai nhóm](huong-dan/kho-chung.png)

> **Kiểm tra bản gốc trước khi đăng.** Người có quyền xem có thể tải toàn bộ tệp, kể cả trang đáp án hoặc thông tin cá nhân trong tệp. Quyền xem mới áp dụng từ lần yêu cầu tiếp theo. Bản đã tải xuống và nội dung đã hiển thị trên máy người dùng vẫn có thể còn đó.

### Quản lý chia sẻ bài tập

- Để học sinh làm bài và giáo viên tạo đề, dùng **Nhập tài liệu** ở thanh bên để tách câu. Kiểm tra ở **Kiểm duyệt**, chọn **Quyền xem sau khi duyệt**, xác nhận rồi bấm **Phê duyệt**. Thao tác đăng tệp trong Kho chung chỉ đưa tài liệu lên để đọc và tải.
- Đổi quyền cho câu đã duyệt tại **Kho chung → Bài tập**. Lọc theo lớp, dạng, mức độ hoặc hình thức. Tích vào từng câu hoặc **Chọn tất cả** để chọn mọi kết quả đang lọc trên tất cả các trang. Chọn nhóm và bấm **Áp dụng**. Kiểm tra số câu trước khi xác nhận.
- Câu tự nhập, câu vừa sửa và câu cũ chưa từng đặt quyền mặc định chỉ quản lý thấy. 112 câu mẫu đã duyệt, còn nguyên của **Kho thực hành** dùng được cho cả hai nhóm. Hãy cấp quyền cho câu trong kho chính sau khi nâng cấp.
- Khi một câu mất quyền xem, đề hoặc bài tự luyện có câu đó tạm ẩn nội dung với nhóm bị thu hồi. Nếu chỉ đổi quyền rồi cấp lại, bài còn nguyên có thể mở lại. Nếu sửa nội dung, cần duyệt lại và tạo bài mới.

![Chọn một hay nhiều câu đã duyệt và áp dụng quyền xem](huong-dan/phan-quyen.png)

### Giáo viên tra cứu

Vào **Kho chung**. Chọn **Tài liệu** để đọc mô tả hoặc tải tệp. Chọn **Bài tập** để xem câu, đáp án và lời giải được phép. Dùng **Tạo đề thi**, **Ma trận đề** hoặc **Đề đã tạo** như mục dưới. Giáo viên không còn chức năng giao bài và theo dõi bài làm của học sinh.

### Học sinh chọn dạng toán

1. Chọn **Luyện theo dạng → Kho thực hành → Lớp 6**. Thử chọn **Ước chung lớn nhất**. Có thể tìm theo từ khóa, lọc mức độ và hình thức.
2. Đặt số câu, chẳng hạn 2, bấm **Bắt đầu luyện**. Giới hạn là số câu khác nhau có sẵn trong nhóm, tối đa 100 mỗi lượt. Các lượt khác nhau có thể lặp lại câu.
3. Chọn đáp án, bấm **Nộp bài** để xem kết quả, lời giải và những dạng cần ôn. Khi quay lại trang chủ, chọn **Ôn lỗi sai** hoặc **Bài tập** để xem lịch sử tự luyện cá nhân.
4. Để luyện một câu cụ thể, vào **Kho chung → Bài tập → Làm câu này**. Muốn đọc đề cương, chọn thẻ **Tài liệu**. Nếu không thấy nội dung mới, kiểm tra đã chọn đúng kho và nhấn biểu tượng tải lại.

![Luyện theo dạng với số câu có sẵn của từng nhóm](huong-dan/luyen-theo-dang.png)

### Thử tạo đề lớp 9

Giữ nguyên **Kho thực hành** cho bài tập đầu tiên.

1. Bấm **Tạo đề thi → Theo đề mẫu**. Chọn `examples/De-mau-lop-9.docx` trong thư mục vừa tải.
2. Xem văn bản trích xuất, chọn **Lớp 9** rồi bấm **Phân tích đề mẫu**.
3. Kiểm tra hai dòng. Dòng đầu là *Tổng bình phương hai nghiệm*, tự luận, thông hiểu. Dòng sau là *Tích hai nghiệm*, trắc nghiệm, nhận biết. Sửa nếu phần mềm gợi ý chưa đúng.
4. Bấm **Tạo 1 đề** ở cuối trang. Hai bài trong đề mới đều được chọn từ kho đang mở. Bấm biểu tượng mũi tên xoay bên một câu để đổi riêng câu đó.
5. Bấm **Làm thử**, chọn đáp án trắc nghiệm và **Nộp bài**. Tự luận và trả lời ngắn cần tự đối chiếu. Kết quả chỉ hiện trong phiên làm thử.
6. Bấm **Thoát làm thử**. Bỏ chọn **Kèm đáp án và lời giải** khi xuất bản cho học sinh. Bấm **Word**, hoặc **In / Lưu PDF** rồi chọn lưu PDF trong cửa sổ in. Nên tắt đầu trang và chân trang của trình duyệt. Mở lại đề ở **Đề đã tạo**.

### Giáo viên đọc ảnh và sửa ma trận

- Đăng nhập **giaovien**, chọn **Kho thực hành** ở cuối thanh bên. Bấm **Tải đề mẫu**, chọn `examples/De-anh-lop-9.png` hoặc `examples/De-scan-lop-9.pdf`. Có thể thả nhiều ảnh JPG, PNG, WebP của cùng một đề theo đúng thứ tự. Ảnh HEIC trên Mac cần mở bằng Preview và xuất thành JPEG hoặc PNG trước.
- Trang PDF có rất ít chữ sẽ tự chạy OCR tiếng Việt. Với trang vừa có tiêu đề chữ vừa có ảnh chụp đề, bấm **Đọc lại bằng OCR**. Có thể chọn khoảng trang trước. OCR chạy trong trình duyệt và cần thêm thời gian, bộ nhớ. Hãy dùng ảnh chụp thẳng, rõ, đủ sáng.
- **Kiểm tra văn bản trước khi phân tích.** Trong ảnh mẫu, nếu số mũ `x²` thành `x2`, hãy sửa lại. Kiểm tra dấu âm, phân số, thứ tự A–D và ngắt dòng từng câu. Tên câu nên có dạng `Câu 1.` hoặc `Bài 1.`. Dán thêm văn bản nếu hình hoặc công thức bị thiếu. Tệp gốc ở trên thiết bị. Văn bản được chuyển cho máy chủ MathBank để gợi ý dạng toán, không tự thêm vào kho.
- Chọn khối lớp đúng rồi **Phân tích đề mẫu**. Bảng **Ma trận ôn tập** tổng hợp số câu theo dạng, hình thức và mức độ. Trên điện thoại, mỗi dạng có một dòng tóm tắt. Trong **Ma trận chi tiết**, sửa thư mục, hình thức, mức độ, số câu, thêm, xóa hoặc dùng mũi tên để đổi thứ tự. Đối chiếu dòng gợi ý với yêu cầu đề của trường, nhất là khi đề có nhiều ý nhỏ. Thời gian có thể chỉnh.
- Bấm **Lưu ma trận**. Để sửa lại, mở **Ma trận đề → Dùng ma trận**, chỉnh rồi chọn **Cập nhật ma trận** hoặc **Lưu thành bản mới**. Các đề đã tạo giữ nguyên. Hệ thống lưu phần chữ đã chuẩn hóa để tránh chọn lại câu trùng đề mẫu. Hãy bỏ thông tin cá nhân trước khi phân tích.
- Chọn **Tạo 1 đề**. Khi thiếu câu đúng tiêu chí, hệ thống báo dòng thiếu để bạn chỉnh lại hoặc nhờ quản lý bổ sung kho. Gợi ý số lượng ban đầu chưa trừ tất cả trường hợp trùng chữ.

![Ma trận tạo từ đề mẫu](huong-dan/ma-tran.png)

### Học sinh tự luyện theo đề trường

1. Đăng nhập bằng **hocsinh**. Bấm **Ôn theo đề mẫu**. Mặc định dùng **Kho thực hành** để thử. Chọn **Kho chính** khi đã có câu do quản lý duyệt và chia sẻ cho học sinh. Chọn kho trước khi tải tệp.
2. Dùng một trong ba đề lớp 9 ở thư mục `examples` hoặc chọn đề riêng. Kiểm tra phần chữ, chọn lớp, bấm **Phân tích đề mẫu**, kiểm tra ma trận rồi chọn **Tạo đề tự luyện**. Mỗi lần tạo một đề, tối đa 150 câu. Khi quay lại, xem mục **Bài tập → Theo đề mẫu**.
3. Làm bài rồi bấm **Nộp bài**. Trắc nghiệm được chấm trên máy chủ. Với câu tự luận và trả lời ngắn, tự so lời giải rồi chọn **Cần luyện thêm** hoặc **Đã hiểu**. Các câu bỏ trống được ghi riêng. Không tải lại trang khi chưa nộp vì chưa có lưu nháp.
4. Chọn **Ôn lỗi sai** để xem số câu sai, số bỏ trống và số tự đánh dấu theo từng dạng, hình thức và mức độ trong các bài đã nộp còn hiệu lực. Đây là thống kê lịch sử, không tự xóa lỗi cũ khi làm đúng câu mới. Bấm **Xem bài** để mở bài có lỗi. Chọn **Luyện thêm** để nhận từ một đến ba câu mới cùng tiêu chí. Hệ thống loại các câu đã gặp và câu không còn đủ điều kiện. Nếu hết câu mới, hệ thống báo rõ.

![Sổ ôn lỗi sai trên tài khoản học sinh](huong-dan/on-loi-sai.png)

**Muốn tạo đề theo ma trận riêng?** Chọn **Tạo đề thi → Theo ma trận**, chọn khối lớp, sau đó chọn đúng thư mục, hình thức, mức độ và số câu cho từng dòng. Bấm **Thêm dòng** để ghép nhiều dạng. Bấm **Lưu ma trận** rồi **Dùng ma trận** để tạo nhiều đề từ cùng bộ tiêu chí. Mở ma trận có sẵn để cập nhật hoặc lưu thêm một bản.

Số câu khớp là lượng có sẵn trước khi loại câu trùng. Hệ thống loại các đề bài trùng văn bản sau chuẩn hóa trong cùng đợt tạo và đối chiếu với mẫu trực tiếp. Ma trận lưu kèm danh sách loại trừ đã chuẩn hóa nếu có. Hãy xem lại các câu gần giống về ngữ nghĩa. Nếu thiếu câu, giảm số đề hoặc số câu, hoặc duyệt thêm dữ liệu. Phần mềm sẽ dừng cả đợt khi thiếu.

## 3. Xây kho của bạn

### Nhập tài liệu lớn

- Mở **Nhập tài liệu** hoặc **Tạo đề thi → Theo đề mẫu**. Chọn hay kéo thả một tệp DOCX, PDF, TXT mã hóa UTF-8 hoặc một nhóm ảnh JPG, PNG, WebP. Mức tối đa **2 GB mỗi tệp** tương ứng 2.000.000.000 byte. Phần XML văn bản của Word sau giải nén cũng phải dưới hoặc bằng 2 GB.
- Với PDF dày, có thể mở **Chọn khoảng trang PDF** trước khi chọn tệp, điền trang đầu và trang cuối. Để trống nếu muốn đọc hết. Bạn cũng có thể sửa khoảng và bấm **Đọc lại các trang** sau khi chọn tệp. Bản 0.2 đã bỏ giới hạn 100 trang. Hãy lấy trọn trang chứa đề bài và lời giải.
- Chờ thanh tiến trình hoàn tất. Bấm **Hủy** để dừng đọc. Bấm **Đọc lại bằng OCR** nếu bản scan bị thiếu chữ. Chọn lại tệp, đọc lại trang hoặc đổi phần sẽ bỏ nội dung chỉnh sửa chưa lưu.
- Tài liệu dài được tách thành các **phần** gồm tối đa 20.000 câu khi nhập kho, hoặc 150 câu khi phân tích đề mẫu. Mỗi phần còn giới hạn khoảng 16 triệu ký tự. Chọn phần cần đọc ở **Phần tài liệu**. Kiểm tra các đoạn văn bản, chọn khối, bấm **Tách câu hỏi**. Mỗi trang xem trước hiển thị 10 câu. Bấm **Nhập chờ duyệt** để lưu toàn bộ phần đang chọn. Nếu còn phần sau, phần mềm sẽ mở phần tiếp theo để bạn kiểm tra và lưu. Hãy nhập lần lượt từ phần đầu.
- Riêng ở mục **Nhập tài liệu**, tệp gốc được đọc trong trình duyệt. Kho lưu phần nội dung bài toán, được giới hạn **128 MiB mỗi kho** gồm cả thông tin phân loại, đề đã tạo và thùng rác. Kiểm tra dòng **Dung lượng kho đã dùng** trước khi nhập nhiều. Tệp gốc có nhiều ảnh có thể lớn hơn nhiều so với văn bản được trích ra. Nếu vượt giới hạn kho, phần đang nhập sẽ không được lưu. Các phần đã lưu trước đó được giữ nguyên.
- Với tệp rất lớn nên dùng Chrome mới trên MacBook, đóng các tab không cần thiết và chọn khoảng trang phù hợp nếu thiếu RAM. Tốc độ và lượng dữ liệu xử lý được phụ thuộc vào máy, cấu trúc tài liệu và dung lượng trống.

### Quản lý kho riêng

1. Ở cuối thanh bên trái, bấm **Kho thực hành → Kho chính**. Dùng nút ☰ trên màn hình hẹp. Xác nhận kho chính đang có 0 câu trước lần nhập đầu.
2. Mở **Cây kiến thức**. Bấm vào Lớp 9, sau đó mở các nhánh Đại số → Phương trình bậc hai → Hệ thức Viète. Bấm **Thêm thư mục con** để tạo dạng mới. Nhập mô tả giúp tìm kiếm và phân loại. Biểu tượng bút cho phép đổi tên, chọn lại thư mục cha trong cùng lớp. Chỉ xóa được thư mục con trống chưa gắn dữ liệu.
3. Mở **Nhập tài liệu**, thử `examples/Toan-9.txt` trước, sau đó thử một tệp Word của bạn có 5–10 câu. Giữ bản gốc ngoài thư mục mã nguồn.
4. Chọn lớp và bấm **Tách câu hỏi**. Đối chiếu số câu, sửa nhãn, bỏ câu thừa rồi bấm **Nhập chờ duyệt**. Một bài gồm nhiều ý được giữ cùng nhau khi các ý dùng a), b), c).
5. Vào **Kiểm duyệt** và bấm từng câu. Chọn **Chỉnh sửa** để thêm đáp án, nguồn, lời giải, sửa ký hiệu. Sau khi lưu, mở lại câu, chọn nhóm được xem, xác nhận đã kiểm tra và có quyền sử dụng thương mại rồi bấm **Phê duyệt**. Chỉ xác nhận khi bạn có đủ quyền với tài liệu đó.
6. Vào **Tạo đề thi** để kiểm tra kết quả. Chương trình chọn đúng thư mục đã gán, kể cả khi bạn đặt câu ở thư mục cha. Các câu của thư mục con được tính riêng khi tạo đề.

![Tạo và quản lý thư mục theo từng lớp](huong-dan/cay-kien-thuc.png)

Bạn cũng có thể vào **Kho câu hỏi → Thêm câu hỏi**. Nhập công thức như `$x^2+1$`, `$\frac{a}{b}$`, `$\sqrt{x}$`. Nhìn bản xem trước và kiểm tra những phần có màu đỏ. Trắc nghiệm cần bốn lựa chọn khác nhau và một đáp án A, B, C hoặc D.

**Mẫu văn bản dễ tách**. Mỗi bài bắt đầu trên một dòng mới, có số và dấu chấm. Đáp án và lời giải đặt ngay sau từng câu.

```text
Câu 1. Tìm $x$ biết $3x+1=10$.
Đáp án: 3
Lời giải: Trừ 1 rồi chia hai vế cho 3.

Câu 2. Tính $2+3$.
A. 2    B. 4    C. 5    D. 7
Đáp án: C
Lời giải: $2+3=5$.
```

**Sửa hoặc gỡ câu đã duyệt.** Mỗi lần sửa, câu trở về chờ duyệt. Đề chứa câu bị sửa, tạm ngưng hoặc xóa sẽ ngừng sử dụng kể cả sau khi duyệt lại. Hãy xuất bản lưu nếu cần giữ phiên bản cũ. Khôi phục câu bằng bộ lọc **Thùng rác** trong Kho câu hỏi, sau đó duyệt lại.

## 4. Dừng, mở lại và sao lưu

- Bấm lưu biểu mẫu đang soạn. Quay lại Terminal và nhấn **Control + C** để dừng. Lần sau lặp lại lệnh ở bước 1.4. Dữ liệu tự lưu sau mỗi thao tác ghi thành công.
- Nếu bạn đã mở Terminal đúng thư mục, `npm start` cũng chạy máy chủ. Cách này cần tự mở địa chỉ hiển thị.
- **Sau mỗi buổi nhập liệu**, mở **Sao lưu & dữ liệu → Tải bản sao JSON**. Cất tệp ở nơi riêng tư, tốt nhất trên một ổ khác. Sao lưu từng kho riêng. Bản sao gồm cả đáp án, trạng thái duyệt và các đề.
- Muốn chuyển dữ liệu từ bản xem trước Cloud sang Mac, tải JSON trong đúng kho trên Cloud. Trên máy Mac chọn cùng loại kho, tải bản sao hiện tại trước, rồi **Khôi phục từ JSON**. Xem kỹ tên tệp và xác nhận. Thao tác này **thay toàn bộ kho đang mở**. Chỉ dùng tệp đáng tin vì trạng thái kiểm duyệt được khôi phục theo tệp.
- JSON chứa câu hỏi và quyền xem của chúng, cây, ma trận, đề. JSON không chứa tài liệu đăng trong Kho chung, tệp đính kèm, tài khoản hoặc bài làm. Khôi phục JSON có thể thay quyền xem câu hoặc làm ẩn bài tự luyện phụ thuộc câu cũ. Tài liệu ở thẻ **Tài liệu** được giữ nguyên.
- **Sao lưu toàn bộ bằng SQLite** để giữ cả hai kho, tệp chia sẻ, tài khoản, bài luyện và lịch sử. Dừng máy chủ nếu sao chép thủ công tệp `data/mathbank.sqlite`. Tài liệu nguồn chỉ dùng ở **Nhập tài liệu** hoặc **Ôn theo đề mẫu** cần lưu riêng. Bảo quản tệp sao lưu như mật khẩu.
- Khi có phiên bản mới, giải nén vào thư mục mới, thử bằng bản sao SQLite đầy đủ sau khi xác nhận phiên bản đó hỗ trợ tệp. Giữ bản cũ đến khi đối chiếu xong.

**Sao lưu đầy đủ.** Trong Terminal ở thư mục MathBank-0.5, chạy lệnh sau. Tiện ích tạo một bản riêng có SQLite, hai JSON và thông tin kiểm tra trong thư mục cá nhân **MathBank-Backups**. Tệp chưa được mã hóa. Hãy giữ bản sao ở nơi riêng tư. Khi khôi phục, chép riêng tệp SQLite đã kiểm tra vào thư mục data trống ở bản cài mới trước khi chạy. Tài khoản sẽ dùng mật khẩu tương ứng thời điểm sao lưu.

```bash
node tools/sao-luu.mjs data/mathbank.sqlite
```

## 5. Hiểu và sửa mã nguồn

Mở [Visual Studio Code](https://code.visualstudio.com/), chọn **File → Open Folder** rồi chọn thư mục MathBank. Bản đã đóng gói mở được ngay với Node.js. Khi muốn sửa giao diện, cần tải các thư viện theo phiên bản đã khóa. Trong Terminal, tại thư mục dự án, chạy từng dòng.

```bash
npm ci
npm test
npm run build
npm start
```

- `npm ci` tải thư viện vào `node_modules`, cần Internet. Dùng lần đầu sửa mã hoặc sau khi thay `package-lock.json`.
- `npm test` chạy các kiểm tra nghiệp vụ cục bộ. Bài kiểm tra AI dùng dữ liệu giả lập, không phát sinh phí.
- `npm run build` biên dịch giao diện vào `public`. Khi chỉnh nhiều lần, dùng `npm run dev` thay cho bước build và start. Tải lại trang bằng ⌘ + R sau khi lưu. Với thay đổi ở máy chủ, hãy dừng và chạy lại.
- Chạy một máy chủ duy nhất cho mỗi thư mục dữ liệu.

| Bạn muốn thay đổi | Tệp cần mở |
|---|---|
| Lời chào, tên menu, màn hình tổng quan | `src/main.jsx` |
| Màu sắc, kích cỡ, giao diện điện thoại | `src/style.css` |
| Thư mục, nhập tài liệu, duyệt câu | `src/bank.jsx` |
| Tạo đề, làm thử, giao diện in | `src/exams.jsx` |
| Đọc tệp lớn và chia phần | `src/reader.js`, `src/reader-worker.js`, `src/parts.js` |
| Tách tài liệu, gợi ý từ khóa, xuất Word | `src/documents.js` |
| Công thức Word và vị trí chữ PDF | `src/math-word.js`, `src/pdf-lines.js` |
| Quy tắc kiểm duyệt và chọn câu | `server/core.mjs` |
| Máy chủ, lưu SQLite và kiểm tra phiên bản | `server/index.mjs` |
| Dữ liệu mẫu khi tạo kho lần đầu | `server/seed.mjs` |
| Kết nối AI tùy chọn | `server/model.mjs` |
| Đăng nhập, tài khoản và phân quyền | `server/auth.mjs`, `server/access.mjs`, `src/accounts.jsx`, `src/api.js` |
| Tài liệu chung, quyền xem và luyện theo dạng | `server/library.mjs`, `src/library.jsx`, `src/library.css`, `src/sharing.js`, `server/learning.mjs` |
| Nhận dạng ảnh, tách câu và tự luyện | `src/ocr.js`, `src/parse.js`, `src/student.jsx`, `server/learning.mjs` |
| Các tình huống kiểm thử | `tests/core.test.mjs`, `tests/roles.test.mjs`, `tests/learning.test.mjs`, `tests/large-files.test.mjs` |

**Bài tập đầu tiên.** Trong `src/main.jsx`, nhấn ⌘ + F để tìm “Xin chào, Quản lý!”. Đổi thành tên trung tâm, nhấn ⌘ + S, chạy `npm run build` rồi mở lại trang. Thử đổi `--green` trong `src/style.css`. Giữ thay đổi ở thư mục `src` vì lần build sau sẽ ghi lại `public/app.js` và `public/app.css`.

## 6. Làm chủ lịch sử bằng Git và GitHub

**Git** giữ lịch sử mã trên máy. **GitHub** là lựa chọn để giữ một bản mã nguồn riêng trên mạng. File ZIP đã chứa toàn bộ mã nguồn dự án. Có thể hoàn thành bước này sau khi chạy thử.

1. Chạy `git --version`. Nếu macOS mời cài Command Line Tools, chọn Install. Nếu cần, chạy `xcode-select --install` rồi chờ cài xong.
2. Mở Terminal trong thư mục MathBank và chạy từng dòng. Thay tên và email trong dấu ngoặc kép bằng thông tin của bạn. Có thể dùng email noreply trong cài đặt GitHub.

```bash
git init -b main
git config user.name "Tên của bạn"
git config user.email "dia-chi-email-cua-ban"
git add .gitignore .env.example package.json package-lock.json build.mjs Mo-MathBank.sh README.md Huong-dan-MacBook.html THIRD-PARTY-NOTICES.txt src server public tests examples huong-dan tools bangiao.md SHA256SUMS.txt
git status
```

3. Kiểm tra danh sách trước khi lưu. Dữ liệu riêng, `.env`, thư mục `data` và bản sao JSON phải nằm ngoài danh sách. File `.env.example` chỉ chứa tên biến và giá trị mẫu. Khi đã kiểm tra, chạy tiếp.

```bash
git commit -m "Phiên bản MathBank đầu tiên"
git log --oneline
```

4. Khi sửa giao diện, dùng `git diff` để xem thay đổi. Sau khi build và kiểm tra, chạy `git add src public`, `git status` và `git commit -m "Đổi lời chào"`. Để xem bản cũ, chạy `git log --oneline` và mở lịch sử trong VS Code. Sao lưu thay đổi chưa lưu trước khi phục hồi tệp.
5. Nếu muốn đưa mã lên GitHub, tải [GitHub Desktop](https://desktop.github.com/download/), đăng nhập tài khoản của bạn. Vào **File → Add Local Repository**, chọn MathBank và bấm **Publish repository**. Kiểm tra chủ sở hữu, chọn **Keep this code private**, kiểm tra tên và bấm Publish. Lần sau bấm **Push origin** sau khi lưu phiên bản. GitHub lưu mã nguồn. Bạn vẫn cần bản sao dữ liệu ở mục 4.

## 7. Bật AI nếu cần

Chỉ quản lý có thể bật và gọi AI. Khi chưa bật AI, ứng dụng so khớp từ khóa với cây kiến thức và các câu đã duyệt. Bạn có thể sửa tất cả nhãn. Chỉ máy chủ quyết định câu nào được lấy từ kho.

1. Nếu muốn dùng dịch vụ phân loại qua OpenAI, chuẩn bị khóa API của bạn có hạn mức phù hợp. Phí API được tính riêng. Trên Mac, mở thư mục MathBank trong VS Code, tạo tệp `.env` cạnh `package.json` dựa trên `.env.example`.
2. Điền khóa vào `OPENAI_API_KEY=`, giữ khóa ở máy và chọn mô hình hỗ trợ đầu ra có cấu trúc nếu cần thay cấu hình mặc định. Khởi động lại máy chủ. Không chụp, gửi hoặc đưa tệp này lên GitHub.
3. Sau khi tách câu, nút **Phân loại trang này bằng AI** sẽ xuất hiện. Khi bạn bấm và xác nhận, máy chủ gửi phần văn bản đề bài cùng tên và mô tả thư mục của lớp đã chọn đến OpenAI. Xóa thông tin học sinh trước. Ở màn hình nhập kho, AI gắn nhãn từng trang xem trước gồm tối đa 10 câu. API nhận tối đa 25 câu mỗi lần, mỗi đề bài lấy 3.000 ký tự đầu. API chỉ cung cấp mã chủ đề và mức độ. Kiểm tra nhãn trước khi lưu hoặc tạo đề.
4. Bỏ khóa trong `.env` rồi khởi động lại để tắt tích hợp. Bản xem thử Cloud luôn tắt AI.

## 8. Khi gặp sự cố

| Hiện tượng | Cách xử lý |
|---|---|
| `command not found: node` hoặc lỗi `node:sqlite` | Cài Node.js LTS từ 24, đóng và mở lại Terminal, chạy `node -v`. |
| `No such file or directory` | Kéo đúng thư mục chứa `package.json` vào Terminal sau `cd` và một khoảng trắng. |
| Cổng 3000 đã dùng | Thử mở trang trước. Nếu cần cổng khác, chạy `PORT=3001 bash Mo-MathBank.sh` rồi mở `http://127.0.0.1:3001`. |
| Trang báo `ERR_CONNECTION_REFUSED` | Chạy **Mo-MathBank.sh** theo mục 1.4, giữ Terminal mở, chỉ mở đúng địa chỉ Terminal in ra sau khi thấy “MathBank đang chạy”. |
| `npm error ENOENT` | Terminal chưa ở đúng thư mục. Dùng cách kéo tệp ở mục 1.4. `npm test` chỉ kiểm tra phần mềm. Các dòng tests, pass và fail là kết quả, không cần nhập lại. |
| Cửa sổ khác vừa cập nhật | Sao chép nội dung chưa lưu ra ngoài, nhấn ⌘ + R rồi thử lại với dữ liệu mới. |
| Thiếu câu ở một dòng | Xem đúng thư mục con, loại câu, độ khó, số đề, số câu trạng thái duyệt và quyền xem. |
| Nhập sai công thức | Dùng bản gốc, sửa thủ công rồi mới duyệt. Với .doc cũ, mở Word và lưu thành .docx. |
| Tệp scan không đọc được | Bấm **Đọc lại bằng OCR** trên khoảng trang cần đọc, chọn ảnh rõ hơn hoặc dán văn bản. |
| Câu từng có nhưng biến mất | Kiểm tra đúng thư mục chạy chương trình, loại kho, bộ lọc trạng thái và Thùng rác. |

## 9. Phạm vi trước khi kinh doanh

Đây là bản cá nhân, chỉ nên chạy trên máy riêng. Mặc định máy chủ chỉ lắng nghe trên 127.0.0.1. Cờ `--preview` dành riêng cho môi trường Cloud có kiểm soát truy cập. Không mở cổng hoặc chia sẻ máy chủ cá nhân qua Internet. Bản dùng thử riêng chỉ dành cho chủ môi trường Cloud. Để nhiều người truy cập từ xa cần triển khai máy chủ riêng có HTTPS.

- Đọc DOCX, TXT, PDF và ảnh. OCR tiếng Việt phù hợp văn bản in rõ nét. Tối đa 2 GB mỗi tệp, 20.000 câu mỗi phần khi nhập kho, 150 câu mỗi đề và 10 đề một đợt. Mỗi đề bài và lời giải tối đa 20.000 ký tự, mỗi đáp án hay lựa chọn tối đa 4.000 ký tự. Đề bài có hình, số thứ tự tự động của Word, bảng, công thức phức tạp, tài liệu nhiều cột và MathType có thể thiếu hoặc sai. Chưa tự xử lý đầy đủ hình vẽ, chữ viết tay, bảng đáp án cuối đề, chấm đúng sai theo từng ý hay ma trận điểm chi tiết.
- Bản Word hỗ trợ một số công thức Equation qua OMML. Biểu thức chưa hỗ trợ có thể hiện ở dạng mã LaTeX. Hãy kiểm tra bản in, chỉ số, dấu căn, công thức, đáp án và trang cuối trước khi phát đề.
- Mỗi kho có tối đa 128 MiB dữ liệu cây, câu và đề. Tài liệu đăng ở Kho chung dùng bảng SQLite riêng, cần đủ dung lượng cho tệp, tệp thay thế và bản sao lưu. Máy ít bộ nhớ hoặc mạng chậm có thể gặp giới hạn thấp hơn. Hãy thử trước bằng một tài liệu nhỏ.
- Trước khi bán tài khoản, cần triển khai cơ sở dữ liệu phân tách từng người dùng, bảo vệ phiên đăng nhập, hạn mức sử dụng, khôi phục mật khẩu quản lý, sao lưu tự động, phân trang, thanh toán, bảo vệ dữ liệu cá nhân và kiểm tra quyền kinh doanh đối với nguồn tài liệu. Thử trên tài liệu thật, so sánh kết quả với bản gốc và kiểm thử tải trước khi mở bán.

