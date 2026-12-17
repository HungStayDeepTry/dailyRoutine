# Daily English

[Mở Daily English trên GitHub Pages](https://hungstaydeeptry.github.io/dailyRoutine/)

Ứng dụng luyện tiếng Anh cá nhân trên máy tính và điện thoại. Chọn trình độ, quỹ thời gian và chủ đề. Mỗi ngày có một lượt ôn cùng bốn phần nghe, nói, đọc, viết. Khi trò chuyện, hãy nói hoặc gõ “Correct my last sentence” nếu muốn AI sửa câu.

## GitHub Pages

Bản công khai chạy AI trên thiết bị. Bật tính năng này trong **Cài đặt học tập**. Tiến độ trên từng trình duyệt được lưu riêng, kể cả khi chuyển từ localhost sang GitHub Pages. Đồng bộ dữ liệu và phân tích ảnh cần bản có máy chủ Cloudflare.

Mỗi lần cập nhật nhánh `main`, GitHub Actions chạy kiểm tra TypeScript và xuất bản thư mục `dist`. Để tạo bản tương ứng trên máy sau khi cài các gói, chạy `pnpm exec vite build --mode pages --base /dailyRoutine/`.

## Chạy trên máy

Dùng Node.js 24 và pnpm 11. Tại thư mục gốc của repo, chạy các lệnh sau.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Mở địa chỉ localhost do Vite in ra. Bản này dùng bài tập có sẵn, lưu tiến độ trong trình duyệt và dùng giọng đọc, nhận diện tiếng Anh của trình duyệt nếu có.

Dùng `pnpm check` để kiểm tra TypeScript và `pnpm build` để tạo bản web trong `dist/`.

## Bật AI trên thiết bị

Khi chưa kết nối Cloudflare, mở **Cài đặt học tập** và bật AI trên máy. Lần đầu cần Internet để tải khoảng 390 MB, gồm mô hình [SmolLM2-360M-Instruct Q8](https://huggingface.co/HuggingFaceTB/SmolLM2-360M-Instruct/tree/main/onnx), bộ tách từ và thư viện chạy mô hình. Chờ trạng thái sẵn sàng rồi vào phòng trò chuyện, thử gõ “Can we practice ordering coffee?”.

- AI trên máy xử lý câu ngắn bằng tiếng Anh, dùng tối đa 5 tin nhắn gần nhất và đọc được 900 ký tự đầu của đoạn PDF. Gửi ảnh và luyện với ngữ cảnh dài cần Cloudflare.
- Việc tạo câu trả lời diễn ra trong trình duyệt. Dịch vụ nhận diện giọng nói của trình duyệt có thể gửi âm thanh tới nhà cung cấp. Gõ tin nhắn nếu muốn giữ âm thanh trên máy.
- Bấm tắt để hủy tải hoặc giải phóng bộ nhớ. Sau khi tải lại trang, hãy bật lại để sử dụng mô hình đã lưu trong bộ nhớ đệm nếu còn. Khi Cloudflare kết nối thành công, web ưu tiên Cloudflare cho hội thoại và đồng bộ lịch sử chữ.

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
- Tùy chọn giọng Kokoro tải mô hình tiếng Anh vào trình duyệt. Luyện phát âm tải thêm mô hình nhận diện âm vị khoảng 175 MB. Kết quả là gợi ý nghe đối chiếu cho câu ngắn. Tốc độ phụ thuộc thiết bị và mạng. [Kokoro](https://github.com/hexgrad/kokoro/tree/main/kokoro.js) · [Mô hình âm vị](https://huggingface.co/kita0811/eigo-phoneme-lite)
- Hạn mức Workers AI miễn phí là 10.000 Neurons mỗi ngày, làm mới lúc 07:00 giờ Việt Nam. Chỉ số trong ứng dụng là ước tính. Xem mức sử dụng thực tế trong Cloudflare. Thời lượng hội thoại 60 phút và độ trễ trên thiết bị thật cần được đo sau khi kết nối tài khoản. [Giá Workers AI](https://developers.cloudflare.com/workers-ai/platform/pricing/)
