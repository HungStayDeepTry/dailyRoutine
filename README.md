# Daily English

[Mở Daily English trên GitHub Pages](https://hungstaydeeptry.github.io/dailyRoutine/)

Ứng dụng luyện tiếng Anh cá nhân trên máy tính và điện thoại. Chọn trình độ, quỹ thời gian và chủ đề. Mỗi ngày có một lượt ôn cùng bốn phần nghe, nói, đọc, viết. Khi trò chuyện, hãy nói hoặc gõ “Correct my last sentence” nếu muốn AI sửa câu.

## GitHub Pages

Bản công khai tự khởi động AI trên thiết bị khi bạn mở **Trò chuyện**, vào bài nói hoặc dùng một tính năng AI trong bài học hay phần tổng kết. Bạn có thể gửi câu đầu tiên ngay trong lúc tải. Bạn có thể học ở chế độ khách hoặc đăng nhập Google để đồng bộ giữa các máy.

Mỗi lần cập nhật nhánh `main`, GitHub Actions chạy kiểm tra TypeScript và xuất bản thư mục `dist`. Để tạo bản tương ứng trên máy sau khi cài các gói, chạy `pnpm exec vite build --mode pages --base /dailyRoutine/`.

## Giao diện sáng và tối

Lần đầu mở trang, giao diện theo cài đặt sáng hoặc tối của thiết bị. Bấm biểu tượng mặt trăng hoặc mặt trời cạnh **Cài đặt** để đổi ngay trong lúc học. Trình duyệt ghi nhớ lựa chọn cho các lần sau và cập nhật các thẻ đang mở. Tùy chọn này được lưu riêng trên từng trình duyệt, kể cả khi bạn đăng nhập bằng Google.

## Đăng nhập Google và đồng bộ

1. Chọn **Đăng nhập bằng Google** ở đầu trang hoặc trong **Cài đặt**, rồi chọn tài khoản Google trong cửa sổ bật lên. Dùng cùng tài khoản trên các thiết bị. Mở ảnh đại diện để xem email, trạng thái đồng bộ và nút **Đăng xuất**.
2. Dữ liệu khách vẫn ở riêng trên trình duyệt đã dùng. Để sao chép sang tài khoản, mở **Cài đặt → Nhập dữ liệu khách từ máy này** và xác nhận đúng email. Nút này chỉ hiện khi còn mục có thể nhập. Ứng dụng giữ nguyên các mục đã có trong tài khoản, kể cả mục đã xóa.
3. Khi đăng nhập, ứng dụng đồng bộ hồ sơ, tiến độ, sổ tay, bản nháp, ghi chú và hội thoại dạng chữ qua Cloud Firestore tại Singapore. Bản ghi âm và tệp đính kèm gốc không thuộc dữ liệu đồng bộ. Nếu mất kết nối, thay đổi được giữ trong bộ nhớ trình duyệt. Chờ **Đã đồng bộ** trước khi đổi máy. Nếu vẫn đăng xuất khi chưa đồng bộ, dữ liệu chờ gửi còn trên thiết bị.

GitHub Pages dùng [Firebase Authentication với Google](https://firebase.google.com/docs/auth/web/google-signin). Các giá trị trong `src/google.ts` là [cấu hình SDK web công khai](https://firebase.google.com/docs/projects/api-keys). Mỗi người có một tài liệu `notebooks/{uid}`, tối đa 950.000 byte dữ liệu JSON. [Quy tắc Firestore](firestore.rules) yêu cầu UID khớp với phiên Google, cấm liệt kê hồ sơ và kiểm tra phiên bản mỗi lần ghi. Khi sửa quy tắc, xuất bản riêng trên Firebase. Quy trình GitHub Pages chỉ triển khai giao diện.

Để dùng bản sao riêng, thay cấu hình web bằng dự án Firebase của bạn, bật nhà cung cấp Google, thêm tên miền vào **Authentication → Settings → Authorized domains** và xuất bản `firestore.rules` cho Firestore mặc định trước khi cho người dùng đăng nhập.

### Chạy với tài khoản giả lập trên máy phát triển

Dùng Firebase CLI và Java 21. Mở hai cửa sổ dòng lệnh trong thư mục dự án, chạy mỗi dòng dưới đây ở một cửa sổ. Chế độ này dùng dự án demo và chỉ khả dụng trên máy phát triển.

```bash
firebase emulators:start --only auth,firestore --project demo-daily-english
VITE_FIREBASE_EMULATORS=1 pnpm exec vite --mode pages --base /dailyRoutine/
```

## Chạy trên máy

Dùng Node.js 24 và pnpm 11. Tại thư mục gốc của repo, chạy các lệnh sau.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Mở địa chỉ localhost do Vite in ra. Bản này dùng bài tập có sẵn, lưu tiến độ trong trình duyệt và dùng giọng đọc, nhận diện tiếng Anh của trình duyệt nếu có.

Dùng `pnpm check` để kiểm tra TypeScript và `pnpm build` để tạo bản web trong `dist/`.

## Học với AI trên thiết bị

Mở **Trò chuyện**, bấm **Bật mic** và cấp quyền micro. Thử nói “Can we practice ordering coffee?” rồi dừng một nhịp. AI đáp bằng giọng nói và tự nghe tiếp. Bấm **Ngắt lời** nếu muốn nói sớm hơn. Màn hình giữ nguyên chế độ gọi thoại. Bấm **Bàn phím** để tắt mic, xem lại hội thoại, gõ câu hoặc đính kèm tài liệu. Lịch sử chữ vẫn được lưu trên trình duyệt.

Lần đầu vào phòng nói trên GitHub Pages cần Internet để tải khoảng 485 MB. Trong đó, [SmolLM2-360M-Instruct Q8](https://huggingface.co/HuggingFaceTB/SmolLM2-360M-Instruct/tree/main/onnx) cùng thư viện chạy mô hình chiếm khoảng 390 MB và giọng Heart thêm khoảng 95 MB. Trình duyệt sẽ dùng lại dữ liệu đã lưu nếu còn trong bộ nhớ đệm.

- AI trên máy phù hợp với câu tiếng Anh ngắn, dùng tối đa 5 tin nhắn gần nhất và 900 ký tự đầu của đoạn tài liệu đã chọn. Có thể hủy tải và thử lại. Nếu tải lỗi, bạn có thể luyện theo mẫu.
- Với ảnh hoặc PDF quét, chọn **Đọc chữ** hoặc **Mô tả ảnh**. [Florence-2](https://huggingface.co/onnx-community/Florence-2-base-ft) tự tải thêm khoảng 280 MB khi dùng lần đầu. Kiểm tra và chỉnh sửa kết quả trước khi đính kèm. AI hội thoại dùng đoạn chữ này làm ngữ cảnh.
- Trong bài nghe và đọc, mô hình viết đoạn luyện mới, ứng dụng chọn đáp án từ nội dung thực tế. Tổng kết tuần tính số liệu từ lịch sử trên máy và nhờ AI đặt câu hỏi luyện tập.
- Trên GitHub Pages, AI tạo câu trả lời trên thiết bị. Dịch vụ nhận diện giọng nói của trình duyệt có thể gửi âm thanh tới nhà cung cấp. Nếu dịch vụ này không khả dụng, ứng dụng có thể tải thêm khoảng 60 MB để nhận biết lượt nói và chuyển giọng nói thành chữ bằng Whisper trên máy. Bạn vẫn cần cấp quyền micro.
- Khi Cloudflare kết nối thành công, web ưu tiên Cloudflare cho hội thoại và đồng bộ lịch sử chữ.

## Kết nối Cloudflare

Cần một tài khoản Cloudflare có Workers AI và D1. Tạo cơ sở dữ liệu một lần.

```sh
pnpm exec wrangler login
pnpm exec wrangler d1 create daily-routine --update-config=false
```

Trong `wrangler.jsonc`, thay giá trị toàn số 0 ở `database_id` bằng UUID vừa nhận. Giữ tên binding `DB` và `AI`. [Hướng dẫn D1](https://developers.cloudflare.com/d1/reference/migrations/)

### Thử Workers AI trên máy phát triển

Tạo tệp `.dev.vars` chỉ trên máy phát triển, chứa một dòng `LOCAL_DEV=1`. Biến này dành riêng cho địa chỉ loopback. Giữ máy chủ thử nghiệm trên máy cá nhân và chỉ cấu hình ba secret Cloudflare nêu ở bước triển khai khi chạy thật.

```sh
pnpm build
pnpm exec wrangler d1 migrations apply daily-routine --local
pnpm worker
```

Mở địa chỉ do Wrangler hiển thị, thường là `http://127.0.0.1:8787`. D1 cục bộ lưu dữ liệu thử riêng. Các lượt gọi Workers AI dùng hạn mức thật của tài khoản.

### Triển khai riêng cho một người

1. Chạy `pnpm exec wrangler d1 migrations apply daily-routine --remote` rồi `pnpm run deploy`. Lần đầu, giao diện tĩnh có thể truy cập công khai. Worker khóa API học và đồng bộ cho đến khi xác minh được danh tính.
2. Trong Cloudflare, mở Worker `daily-routine`. Bật Cloudflare Access cho địa chỉ `workers.dev` chính và các địa chỉ xem trước. Trong ứng dụng Access, đặt chính sách **Allow** chỉ cho địa chỉ email của chủ tài khoản và bật phương thức đăng nhập tương ứng. [Bảo vệ workers.dev](https://developers.cloudflare.com/workers/configuration/routing/workers-dev/) · [Chính sách Access](https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/self-hosted-public-app/)
3. Nhập từng giá trị khi Wrangler hỏi. `ACCESS_TEAM_DOMAIN` có dạng `https://<ten-nhom>.cloudflareaccess.com`. `ACCESS_AUD` là **Application Audience (AUD) Tag** của ứng dụng Access bảo vệ bản chính. `OWNER_EMAIL` là email đã cho phép. [Xác minh Access JWT](https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/authorization-cookie/validating-json/)

```sh
pnpm exec wrangler secret put ACCESS_TEAM_DOMAIN
pnpm exec wrangler secret put ACCESS_AUD
pnpm exec wrangler secret put OWNER_EMAIL
```

Đăng nhập trên trang vừa triển khai, mở `/api/status` cùng tên miền và kiểm tra `ready` cùng `sync` đều là `true`. Gửi một câu trong khung chat để xác nhận AI trả lời. Thử mở trang trong cửa sổ riêng tư để kiểm tra yêu cầu đăng nhập.

## Giọng nói và dữ liệu

- Cấp quyền micro trên HTTPS hoặc localhost. Khi kết nối Cloudflare, trình duyệt nhận biết lượt nói rồi gửi từng đoạn âm thanh đến Whisper qua Worker. Gemma xử lý hội thoại. Lịch sử chữ và tiến độ được lưu trên thiết bị và đồng bộ với D1 khi đã đăng nhập. Bản ghi âm và tệp gốc chỉ dùng trong phiên.
- Giọng Anh Mỹ Heart của [Kokoro](https://github.com/hexgrad/kokoro/tree/main/kokoro.js) được chọn sẵn. Nếu Heart gặp lỗi, ứng dụng thử dùng giọng đọc của máy. Bạn cũng có thể chọn giọng của máy trong cài đặt. Luyện phát âm tải thêm [mô hình nhận diện âm vị](https://huggingface.co/kita0811/eigo-phoneme-lite) khoảng 175 MB. Kết quả là gợi ý nghe đối chiếu cho câu ngắn. Tốc độ phụ thuộc thiết bị và mạng.
- Hạn mức Workers AI miễn phí là 10.000 Neurons mỗi ngày, làm mới lúc 07:00 giờ Việt Nam. Chỉ số trong ứng dụng là ước tính. Xem mức sử dụng thực tế trong Cloudflare. Thời lượng hội thoại 60 phút và độ trễ trên thiết bị thật cần được đo sau khi kết nối tài khoản. [Giá Workers AI](https://developers.cloudflare.com/workers-ai/platform/pricing/)
