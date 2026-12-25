# Bàn giao MathBank 0.5.0

## Mục tiêu hiện tại

Website tiếng Việt để quản lý kho Toán lớp 6–12, soạn đề và tự học. Chủ dự án sử dụng MacBook và cần hướng dẫn từng bước. Phiên bản 0.5 chuyển sang kho dùng chung do quản lý cấp quyền theo vai trò. Yêu cầu mới thay thế quy trình giáo viên giao và học sinh nhận bài. Giữ khả năng soạn đề theo Word, PDF, ảnh, sửa ma trận, tự chấm trắc nghiệm, tự đối chiếu các câu khác và ôn lại dạng sai.

Bộ bàn giao gồm thư mục mã nguồn và giao diện đã biên dịch trong `MathBank-0.5.zip`, `README.md`, bản hướng dẫn minh họa `Huong-dan-MacBook.html`, tệp này, `SHA256SUMS.txt` và dữ liệu mẫu trong `examples`. ZIP phát hành không chứa dữ liệu đang dùng, tài khoản thật, khóa API, mật khẩu hay `node_modules`.

## Lời nhắn cho AI tiếp nhận

> Đọc bangiao.md và README.md ở thư mục chứa package.json phiên bản 0.5.0. Tạo bản sao riêng trước khi thay đổi. Chạy thử bằng thư mục MATHBANK_DATA tạm. Không chạy thử bằng dữ liệu thật. Kho bài tập chỉ dùng câu đã kiểm duyệt, có quyền sử dụng và đúng phạm vi xem. AI chỉ hỗ trợ phân loại. Giữ ba vai trò, quyền của nội dung và lịch sử tự luyện riêng tư. Duy trì kho chung và luyện theo dạng. Luồng giao và nhận bài đã được bỏ theo yêu cầu. Giải thích thay đổi bằng tiếng Việt, cập nhật hướng dẫn và kiểm tra gói giải nén trước khi bàn giao.

## Khởi động và chuyển phiên bản

1. Cài Node.js 24 trở lên, dùng Terminal. Gõ `bash` và một khoảng trắng, kéo `Mo-MathBank.sh` từ Finder vào Terminal, nhấn Return. Tập lệnh tự chuyển đến thư mục dự án, trên Mac sẽ thử mở trình duyệt sau khi nghe cổng. Giữ cửa sổ chạy. Dừng bằng Control + C.
2. Cũng có thể mở Terminal tại thư mục có `package.json` rồi dùng `npm start`. Mặc định mở `http://127.0.0.1:3000`. Đổi cổng bằng `PORT=3001 npm start`. `npm test` chạy kiểm thử rồi thoát.
3. Khi nâng cấp, dừng máy chủ cũ. Sao chép thư mục `data` cũ vào thư mục phiên bản mới chưa có dữ liệu **trước lần chạy đầu**. Nếu dùng `MATHBANK_DATA` thì kiểm tra đúng vị trí thực, tạo bản sao riêng để chạy thử. Không ghi đè cơ sở dữ liệu hiện có. Giữ bản cũ để đối chiếu. SQLite thêm bảng còn thiếu khi khởi động, giữ các hàng cũ.
4. Bản cài trống tạo các tài khoản `quanly`, `giaovien`, `hocsinh` với mật khẩu tạm ngẫu nhiên trong `data/Tai-khoan-ban-dau.txt`. Mỗi người đổi mật khẩu trước khi dùng. Bản nâng cấp dùng mật khẩu hiện có. Không đưa tệp này vào Git hay gửi cho AI. Nếu quên mật khẩu người dùng thường, quản lý có thể cấp lại. Chưa có tự khôi phục mật khẩu quản lý.
5. Máy chủ Cloud xem thử chỉ dành cho chủ môi trường, chạy `node server/index.mjs --preview` sau cổng truy cập có xác thực. Cờ này mở lắng nghe trên mọi giao diện mạng và vô hiệu hóa gọi AI. Không dùng cờ này để tự công khai bản cá nhân. Mỗi bản cài độc lập. Muốn phục vụ nhiều người từ xa cần triển khai chung có HTTPS và chính sách bảo vệ dữ liệu.

## Cấu trúc quyền

| Vai trò | Hoạt động |
|---|---|
| Quản lý | Quản lý tài khoản, cây, nhập, kiểm duyệt, cấp hoặc thu quyền xem tài liệu và bài tập, soạn đề và sao lưu. |
| Giáo viên | Đọc và tải tài liệu được chia sẻ, xem bài tập cùng đáp án, tạo ma trận, chỉnh sửa ma trận và đề của mình, xuất Word hoặc in PDF. |
| Học sinh | Đọc và tải tài liệu được chia sẻ, chọn một câu hoặc chọn dạng để tự luyện, ôn theo đề mẫu, xem kết quả cá nhân sau khi nộp, đánh dấu tự luận và luyện thêm dạng sai. |

Quyền xem đặt theo nhóm tài khoản. `private` chỉ quản lý, `teacher` thêm giáo viên, `student` thêm học sinh, `both` thêm cả hai. Áp dụng độc lập trên mỗi tài liệu và câu hỏi, không có quyền theo từng cá nhân. Kho `demo` và `main` tách rời. Tên thư mục kiến thức dùng chung để chọn tiêu chí. Trạng thái câu hỏi và quyền xem là hai điều kiện khác nhau.

- Mỗi câu được phân loại theo `node`, `type` (mc, short, essay), `level` từ 0 tới 3 và `state` (draft, approved, blocked, trash). Câu dùng trong đề và bài phải approved, rights=true, với người dùng thường phải được cấp quyền. Đề mới không tự bịa câu để điền thiếu.
- `src/sharing.js` là quy tắc chung. Khi nâng cấp, các câu mẫu gốc trong demo chưa từng sửa hoặc duyệt lại, nguồn “Bài tập mẫu MathBank”, mã Q và bốn chữ số, được dùng cho cả hai vai trò nếu đã duyệt. Các câu khác thiếu audience mặc định riêng tư. Kho chính của bản mới có sẵn cây, chưa có câu. Kho demo mới có 128 câu gồm 112 đã duyệt, 16 bản nháp.
- Chọn quyền lúc phê duyệt hoặc vào **Kho chung → Bài tập** để lọc và áp dụng hàng loạt. Mỗi lần sửa câu, câu về nháp và phải cấp lại quyền. Đề tham chiếu câu bị sửa bị vô hiệu hóa. Thu quyền thuần túy chặn truy cập đề và bài có liên quan cho đến khi đủ quyền trở lại. Nội dung đã hiển thị hoặc tải xuống vẫn có thể còn trên thiết bị.
- Phân biệt **Thêm tài liệu** (lưu bản gốc hoặc nội dung đọc chung) và **Nhập tài liệu** (trích câu, lưu nháp). Người được xem tệp tải trọn bản gốc, kể cả lời giải có sẵn. Cần loại dữ liệu cá nhân và kiểm tra quyền thương mại trước khi chia sẻ.

## Dữ liệu, sao lưu và khôi phục

Tệp đầy đủ là `data/mathbank.sqlite`. Tại thư mục dự án dùng các lệnh dưới, thay đường dẫn ví dụ ở dòng thứ hai bằng thư mục mới do dòng đầu in ra.

```bash
node tools/sao-luu.mjs data/mathbank.sqlite
node tools/sao-luu.mjs --kiem-tra "/đường/dẫn/đến/bản/sao"
```

Tiện ích sử dụng SQLite backup, kiểm tra integrity, khóa ngoại, kích thước các phần tệp đã đăng, nội dung JSON của hai kho và SHA-256. Mỗi lần tạo một thư mục riêng trong `~/MathBank-Backups` trừ khi chỉ định đích khác. Bản sao không mã hóa. Giữ ở nơi riêng, ưu tiên ổ đĩa mã hóa. Luôn thử mở bản sao trong một thư mục riêng, so sánh số câu, tài khoản, tài liệu, tải lại tệp mẫu trước khi thay bản đang dùng.

JSON trên giao diện là bản sao từng kho, giữ cây, câu, quyền câu, ma trận và đề. **Chỉ SQLite** giữ tài liệu trong Kho chung, tệp đính kèm, tài khoản, lịch sử làm bài và đánh dấu cá nhân. Khôi phục JSON thay toàn bộ nội dung kho được chọn nhưng không thay bảng tài liệu. Mã chủ sở hữu đề có thể không còn khớp ở bản cài khác. Tệp nguồn chỉ dùng để tách câu hoặc so khớp ma trận cần được chủ kho giữ riêng. Bảo quản cấu hình `.env` riêng, không sao chép khóa vào mã.

| Bảng | Nội dung |
|---|---|
| workspaces | Hai hàng scope. revision tăng khi sửa kho, body là JSON version 1 gồm nodes, questions, matrices, exams. Giới hạn 128 MiB mỗi kho. |
| accounts | Tên đăng nhập, vai trò, trạng thái khóa, cờ đổi mật khẩu, mật khẩu băm scrypt có salt. |
| documents | Tên, lớp, nội dung, quyền xem, thời điểm, version và tham chiếu tệp. |
| attachments, pieces | Tên tệp, chủ tải lên, số byte và các phần BLOB 1 MiB. Tối đa 2 GiB mỗi tệp, tách khỏi giới hạn JSON. |
| assignments | Bảng tương thích phiên bản cũ, giữ bài lịch sử. Bài tự luyện có người tạo và người làm trùng nhau. |
| practice, selfReview | Bản đề tự luyện riêng cùng các đánh dấu tự đối chiếu. Chỉ lấy bản ghi có liên kết practice, cùng người tạo và người làm, đúng tài khoản và còn quyền với mọi câu. |

Không đổi cấu trúc dấu kiểm tra nội dung trong `snapshot` nếu chưa lập kế hoạch tương thích. Sửa nội dung, phân loại hoặc thời điểm duyệt có thể làm bài tự luyện cũ mất hiệu lực. Bài giao từ phiên bản cũ không còn được truy xuất trên giao diện hay API. Đề đã có bài làm lưu trữ vẫn được bảo vệ khỏi xóa hoặc đổi câu.

## Mã và giao tiếp máy chủ

- `server/index.mjs` phục vụ HTTP, khởi tạo SQLite, kiểm tra phiên và phiên bản kho. `server/auth.mjs` cấp tài khoản và phiên trong bộ nhớ, tối đa 8 giờ. Máy chủ khởi động lại sẽ cần đăng nhập lại. `src/api.js` dùng sessionStorage theo thẻ, gửi X-MathBank-Session, X-MathBank và JSON. Không đặt mã phiên vào đường dẫn.
- `server/access.mjs` lọc quyền giáo viên và chủ sở hữu. `server/core.mjs` kiểm tra cây, phê duyệt, chia sẻ, chọn đề đúng tiêu chí, loại trùng, đổi câu. `server/seed.mjs` là cây và bài mẫu ban đầu. `server/model.mjs` phân loại tùy chọn cho quản lý với `OPENAI_API_KEY`. Khi không bật, ứng dụng dùng từ khóa. Kiểm tra trước khi gửi nội dung tới dịch vụ bên ngoài.
- `GET /library?scope=demo` hoặc `main` trả tài liệu, danh mục và câu được phép. Không trả khóa đáp án câu hỏi cho học sinh. Tải tệp thông qua cùng đường dẫn có thêm `&file=ID&version=N`. Mỗi yêu cầu kiểm tra tài khoản và phạm vi. Không phục vụ tệp gốc bằng đường dẫn tĩnh.
- `POST /library` cùng scope chỉ cho quản lý. Dùng begin, chunk theo offset với base64, save hoặc cancel. Khi lưu, kiểm tra đủ byte và version, thay tệp trong giao dịch. Phiên tải dở quá 24 giờ được dọn khi khởi động hoặc bắt đầu lần tải tiếp. Nên giữ đủ dung lượng cho tệp mới, tệp cũ, nhật ký và sao lưu.
- `POST /api?scope=...` cần revision, action, data. Quản lý dùng share với ids và audience hoặc status khi phê duyệt. Giáo viên chỉ soạn/sửa ma trận và đề của mình, có thể gọi suggest. Trường hợp kho thay đổi ở thẻ khác cần tải lại.
- `GET /practice?scope=...` chỉ học sinh, trả số câu khác nhau theo node, level, type. POST topic nhận data gồm node, level, type, count (1–100). POST one dùng id câu. POST suggest và generate phục vụ đề mẫu có ít nhất một câu gốc. Mỗi lượt chọn ngẫu nhiên không trùng trong lượt. Đề mẫu tối đa 150 câu. Giáo viên tạo tối đa 10 đề mỗi đợt, có thể lưu và cập nhật ma trận.
- `/tasks` chỉ cho học sinh xem bài riêng. `?id=...` để mở bài, POST submit chấm trắc nghiệm một lần, mark cho câu tự đánh giá, retry chọn tối đa ba câu chưa gặp cùng nhóm. Đáp án chỉ trả sau khi nộp. Chưa lưu nháp trước khi nộp. Không có luồng assign.
- `src/main.jsx` điều hướng quản lý và giáo viên, `src/accounts.jsx` đăng nhập và cấp tài khoản, `src/classroom.jsx` trang chủ giáo viên và định dạng kết quả, `src/student.jsx` trang tự học, `src/library.jsx` quản lý tài liệu, cấp quyền, danh sách bài và chọn dạng. `src/library.css`, `src/style.css`, `src/accounts.css` định dạng. `src/ui.jsx` thành phần dùng chung, hiển thị công thức bằng KaTeX.
- `src/bank.jsx` cây và kiểm duyệt, `src/exams.jsx` tạo đề, `src/reader*.js`, `src/ocr.js`, `src/parse.js`, `src/parts.js` đọc đầu vào, `src/suggest.js` so khớp nhãn, `src/documents.js`, `src/math-word.js` xuất Word. Xem giới hạn nhận dạng trên README. Thư viện và giấy phép trong package-lock và THIRD-PARTY-NOTICES.

## Kiểm tra trước khi tiếp tục

```bash
npm test
npm ci
npm run build
MATHBANK_DATA="$(mktemp -d)" PORT=3085 npm start
```

Lệnh cuối mở một cơ sở dữ liệu trống để thử. Tệp mật khẩu thử nằm tại vị trí Terminal in ra. Thử với ba người dùng ở ba cửa sổ riêng. Kiểm tra vai trò riêng, cả hai nhóm và thu hồi. Kiểm tra không thể xem tệp chéo kho, học sinh không đọc đáp án trước khi nộp, giáo viên không lấy câu riêng qua tạo hoặc đổi đề. Nhập, duyệt, tạo đề mẫu, sao lưu và mở lại. Khi thay mã, tạo lại public, tài liệu và danh sách SHA-256 trước khi đóng gói.

Bản 0.5 đã qua 28 kiểm tra tự động bằng Node, thử trình duyệt Chromium trên Linux ở kích thước máy tính và điện thoại, đọc đề Word, ảnh và PDF quét, tạo và sửa ma trận, tự luyện, ôn lỗi sai, tải tệp thật và kiểm tra sao lưu trên dữ liệu thử. Thử đường truyền nội bộ bằng dữ liệu nhị phân 2 GiB từ tài khoản quản lý sang học sinh, đối chiếu từng byte. Thử nghiệm này kiểm tra lưu và truyền tệp, không đo khả năng OCR tài liệu 2 GiB. Chưa chạy trực tiếp trên macOS hay thử tải nhiều người đồng thời.

## Trước khi kinh doanh

Cần hệ thống triển khai dùng chung có HTTPS, kiểm soát tần suất và dung lượng, quét tệp tải lên, lưu trữ mở rộng, sao lưu và thử phục hồi, quản trị phiên và khôi phục tài khoản, quản lý thuê bao và thanh toán. Hiện tại kho nạp JSON theo từng kho, danh sách chia trang ở trình duyệt, lưu tệp cùng SQLite. Cần đo hiệu năng trước khi mở rộng. Xác nhận giấy phép tài liệu, chính sách dữ liệu học sinh và kiểm tra OCR thủ công. Xem thêm `README.md` để vận hành, quản lý Git riêng và xử lý lỗi thường gặp.

