import { additionalExamples } from './additions.ts'

type Usage = { ipa: string; example: string; translation: string }

// Keyed by the English text so existing bookmarks can use the same examples.
export const examples: Record<string, Usage> = {
  ...additionalExamples,
  // At the coffee shop
  'hot or iced': {
    ipa: 'hɑt ɔɹ aɪst',
    example: 'Would you like your latte hot or iced?',
    translation: 'Bạn muốn uống latte nóng hay đá?',
  },
  'to go': {
    ipa: 'tə ɡoʊ',
    example: 'Can I get that to go?',
    translation: 'Cho mình mang đi được không?',
  },
  "We're out of oat milk": {
    ipa: 'wɪɹ aʊt əv oʊt mɪlk',
    example: "Sorry, we're out of oat milk today.",
    translation: 'Xin lỗi, hôm nay quán hết sữa yến mạch rồi.',
  },
  'at no extra charge': {
    ipa: 'æt noʊ ˈɛkstɹə tʃɑɹdʒ',
    example: 'We can add cinnamon at no extra charge.',
    translation: 'Quán có thể thêm quế mà không tính thêm phí.',
  },
  'waive the surcharge': {
    ipa: 'weɪv ðə ˈsɝˌtʃɑɹdʒ',
    example: 'Could you waive the surcharge this time?',
    translation: 'Lần này quán miễn phụ thu cho mình được không?',
  },
  'keep the queue moving': {
    ipa: 'kip ðə kju ˈmuvɪŋ',
    example: 'We opened a second register to keep the queue moving.',
    translation: 'Quán mở thêm một quầy thu ngân để khách xếp hàng đỡ phải chờ lâu.',
  },

  // Rescheduling a meeting
  "I'm busy at ten": {
    ipa: 'aɪm ˈbɪzi ət tɛn',
    example: "I'm busy at ten. How about eleven?",
    translation: 'Mười giờ mình bận rồi. Mười một giờ được không?',
  },
  'Can we meet at two?': {
    ipa: 'kən wi mit ət tu',
    example: 'I have a call at one. Can we meet at two?',
    translation: 'Một giờ mình có cuộc gọi. Hai giờ mình gặp nhau được không?',
  },
  'running late': {
    ipa: 'ˈɹʌnɪŋ leɪt',
    example: "I'm running late. Start without me.",
    translation: 'Mình sẽ đến muộn. Mọi người cứ bắt đầu trước nhé.',
  },
  'first thing tomorrow': {
    ipa: 'fɝst θɪŋ təˈmɑɹoʊ',
    example: "I'll call you first thing tomorrow.",
    translation: 'Sáng mai mình sẽ gọi cho bạn ngay đầu giờ.',
  },
  'put a decision on hold': {
    ipa: 'pʊt ə dɪˈsɪʒən ɑn hoʊld',
    example: 'We had to put a decision on hold until Friday.',
    translation: 'Chúng tôi phải hoãn việc ra quyết định đến thứ Sáu.',
  },
  'flag concerns in writing': {
    ipa: 'flæɡ kənˈsɝnz ɪn ˈɹaɪtɪŋ',
    example: 'Please flag concerns in writing before the vote.',
    translation: 'Vui lòng nêu những băn khoăn bằng văn bản trước khi bỏ phiếu.',
  },

  // Making weekend plans
  'Are you free on Sunday?': {
    ipa: 'ɑɹ ju fɹi ɑn ˈsʌndeɪ',
    example: "Are you free on Sunday? Let's go hiking.",
    translation: 'Chủ nhật cậu rảnh không? Đi leo núi nhé.',
  },
  'by the lake': {
    ipa: 'baɪ ðə leɪk',
    example: 'We found a quiet spot by the lake.',
    translation: 'Bọn mình tìm được một chỗ yên tĩnh bên hồ.',
  },
  'How about checking out': {
    ipa: 'haʊ əˈbaʊt ˈtʃɛkɪŋ aʊt',
    example: 'How about checking out the night market?',
    translation: 'Hay mình ghé chợ đêm xem thử nhé?',
  },
  'beat the crowds': {
    ipa: 'bit ðə kɹaʊdz',
    example: "Let's go early to beat the crowds.",
    translation: 'Mình đi sớm cho đỡ đông nhé.',
  },
  'keep it fairly low-key': {
    ipa: 'kip ɪt ˈfɛɹli ˌloʊˈki',
    example: "It's my birthday, but I'd like to keep it fairly low-key.",
    translation: 'Sinh nhật mình nhưng mình chỉ muốn tổ chức đơn giản thôi.',
  },
  'feel left out': {
    ipa: 'fil lɛft aʊt',
    example: "Let's invite Max so he doesn't feel left out.",
    translation: 'Rủ cả Max nhé, kẻo cậu ấy thấy mình bị cho ra rìa.',
  },

  // Catching a train
  'platform five': {
    ipa: 'ˈplætˌfɔɹm faɪv',
    example: 'Your train leaves from platform five.',
    translation: 'Tàu của bạn khởi hành từ sân ga số năm.',
  },
  'have your ticket ready': {
    ipa: 'hæv jɚ ˈtɪkət ˈɹɛdi',
    example: 'Please have your ticket ready at the gate.',
    translation: 'Vui lòng chuẩn bị sẵn vé khi đến cổng.',
  },
  'delayed by twenty minutes': {
    ipa: 'dɪˈleɪd baɪ ˈtwɛnti ˈmɪnəts',
    example: 'Our train was delayed by twenty minutes.',
    translation: 'Tàu của bọn mình bị trễ hai mươi phút.',
  },
  'before boarding': {
    ipa: 'bɪˈfɔɹ ˈbɔɹdɪŋ',
    example: 'Check your seat number before boarding.',
    translation: 'Hãy kiểm tra số ghế trước khi lên tàu.',
  },
  'miss your connection': {
    ipa: 'mɪs jɚ kəˈnɛkʃən',
    example: 'What happens if you miss your connection?',
    translation: 'Nếu lỡ chuyến tàu nối tiếp thì sao?',
  },
  'claim compensation': {
    ipa: 'kleɪm ˌkɑmpənˈseɪʃən',
    example: 'Can I claim compensation for the delay?',
    translation: 'Tôi có thể yêu cầu bồi thường vì tàu trễ không?',
  },

  // Getting back online
  'turn on the Wi-Fi': {
    ipa: 'tɝn ɑn ðə ˈwaɪˌfaɪ',
    example: 'First, turn on the Wi-Fi.',
    translation: 'Trước tiên, hãy bật Wi-Fi.',
  },
  'enter the password': {
    ipa: 'ˈɛntɚ ðə ˈpæsˌwɝd',
    example: 'Tap the network name and enter the password.',
    translation: 'Chạm vào tên mạng rồi nhập mật khẩu.',
  },
  'on the same network': {
    ipa: 'ɑn ðə seɪm ˈnɛtˌwɝk',
    example: 'Are both devices on the same network?',
    translation: 'Hai thiết bị có kết nối cùng một mạng không?',
  },
  'if the issue persists': {
    ipa: 'ɪf ði ˈɪʃu pɚˈsɪsts',
    example: 'Call us if the issue persists.',
    translation: 'Hãy gọi cho chúng tôi nếu sự cố vẫn tiếp diễn.',
  },
  'rolling it back': {
    ipa: 'ˈɹoʊlɪŋ ɪt bæk',
    example: "The update broke my Wi-Fi, so I'm rolling it back.",
    translation: 'Bản cập nhật làm Wi-Fi bị lỗi nên mình đang quay về bản cũ.',
  },
  'hold off on a wider rollout': {
    ipa: 'hoʊld ɔf ɑn ə ˈwaɪdɚ ˈɹoʊlˌaʊt',
    example: "Let's hold off on a wider rollout until we fix the bug.",
    translation: 'Mình tạm hoãn triển khai rộng rãi cho đến khi sửa xong lỗi nhé.',
  },

  // Picking a movie
  'a funny movie': {
    ipa: 'ə ˈfʌni ˈmuvi',
    example: "Let's watch a funny movie tonight.",
    translation: 'Tối nay mình xem phim hài nhé.',
  },
  'in row four': {
    ipa: 'ɪn ɹoʊ fɔɹ',
    example: 'Our seats are in row four.',
    translation: 'Chỗ ngồi của mình ở hàng thứ tư.',
  },
  "I'm in the mood for": {
    ipa: 'aɪm ɪn ðə mud fɚ',
    example: "I'm in the mood for a thriller.",
    translation: 'Mình đang muốn xem phim giật gân.',
  },
  'almost sold out': {
    ipa: 'ˈɔlmoʊst soʊld aʊt',
    example: "The eight o'clock show is almost sold out.",
    translation: 'Suất chiếu tám giờ gần hết vé rồi.',
  },
  'give up halfway through': {
    ipa: 'ɡɪv ʌp ˌhæfˈweɪ θɹu',
    example: "Don't give up halfway through. The ending is worth it.",
    translation: 'Đừng bỏ giữa chừng. Đoạn kết đáng xem lắm.',
  },
  'come away frustrated': {
    ipa: 'kʌm əˈweɪ ˈfɹʌsˌtɹeɪtɪd',
    example: 'Fans of the book may come away frustrated.',
    translation: 'Ai yêu thích cuốn sách có thể sẽ thấy hụt hẫng sau khi xem phim.',
  },

  // Building a new habit
  'after breakfast': {
    ipa: 'ˈæftɚ ˈbɹɛkfəst',
    example: 'I take a walk after breakfast.',
    translation: 'Tôi đi dạo sau bữa sáng.',
  },
  'comfortable shoes': {
    ipa: 'ˈkʌmftɚbəl ʃuz',
    example: 'Wear comfortable shoes for the walk.',
    translation: 'Đi bộ thì nhớ mang giày êm chân nhé.',
  },
  'stick to it': {
    ipa: 'stɪk tə ɪt',
    example: 'Pick a routine you like and stick to it.',
    translation: 'Hãy chọn lịch tập bạn thích rồi duy trì đều đặn.',
  },
  'split the time': {
    ipa: 'splɪt ðə taɪm',
    example: 'I split the time between cycling and swimming.',
    translation: 'Tôi chia thời gian tập cho cả đạp xe và bơi lội.',
  },
  'keep my streak alive': {
    ipa: 'kip maɪ stɹik əˈlaɪv',
    example: 'A short walk is enough to keep my streak alive.',
    translation: 'Chỉ cần đi bộ một lát là tôi vẫn giữ được chuỗi ngày tập liên tục.',
  },
  'lose sight of the bigger picture': {
    ipa: 'luz saɪt əv ðə ˈbɪɡɚ ˈpɪktʃɚ',
    example: "Don't let one bad workout make you lose sight of the bigger picture.",
    translation: 'Đừng vì một buổi tập không như ý mà quên mất mục tiêu lớn hơn.',
  },
  // A job interview
  'what you do': {
    ipa: 'wʌt ju du',
    example: 'Tell me what you do at the bank.',
    translation: 'Bạn làm công việc gì ở ngân hàng vậy?',
  },
  'a copy of your résumé': {
    ipa: 'ə ˈkɑpi əv jɚ ˈɹɛzəˌmeɪ',
    example: 'Could you email me a copy of your résumé?',
    translation: 'Bạn gửi cho tôi một bản CV qua email được không?',
  },
  'a time you solved a problem': {
    ipa: 'ə taɪm ju sɑlvd ə ˈpɹɑbləm',
    example: 'Describe a time you solved a problem as a team.',
    translation: 'Hãy kể về một lần bạn cùng cả nhóm giải quyết một vấn đề.',
  },
  'listen patiently': {
    ipa: 'ˈlɪsən ˈpeɪʃəntli',
    example: 'I listen patiently before I offer a solution.',
    translation: 'Tôi kiên nhẫn lắng nghe rồi mới đề xuất cách giải quyết.',
  },
  'weigh their advice against the evidence': {
    ipa: 'weɪ ðɛɹ ədˈvaɪs əˈɡɛnst ði ˈɛvɪdəns',
    example: 'I weigh their advice against the evidence before deciding.',
    translation: 'Tôi đối chiếu lời khuyên của họ với bằng chứng trước khi quyết định.',
  },
  'tip the balance': {
    ipa: 'tɪp ðə ˈbæləns',
    example: 'A strong portfolio could tip the balance in your favor.',
    translation: 'Một bộ hồ sơ năng lực ấn tượng có thể giúp bạn được chọn.',
  },

  // A missing delivery
  'come down': {
    ipa: 'kʌm daʊn',
    example: 'Can you come down to the lobby?',
    translation: 'Bạn xuống sảnh được không?',
  },
  'collect it before six': {
    ipa: 'kəˈlɛkt ɪt bɪˈfɔɹ sɪks',
    example: 'Your package is here. Can you collect it before six?',
    translation: 'Hàng của bạn đến rồi. Bạn đến nhận trước sáu giờ được không?',
  },
  'left with a neighbor': {
    ipa: 'lɛft wɪð ə ˈneɪbɚ',
    example: 'Was my package left with a neighbor?',
    translation: 'Có phải bên giao hàng đã gửi gói hàng của tôi ở nhà hàng xóm không?',
  },
  'tracking status': {
    ipa: 'ˈtɹækɪŋ ˈsteɪtəs',
    example: 'The tracking status hasn’t changed since Monday.',
    translation: 'Trạng thái vận chuyển vẫn chưa thay đổi từ thứ Hai đến giờ.',
  },
  'dispatch a replacement': {
    ipa: 'dɪˈspætʃ ə ɹɪˈpleɪsmənt',
    example: 'Could you dispatch a replacement by Friday?',
    translation: 'Bên bạn có thể gửi sản phẩm thay thế chậm nhất vào thứ Sáu không?',
  },
  'arrange a prepaid return': {
    ipa: 'əˈɹeɪndʒ ə ˌpɹiˈpeɪd ɹɪˈtɝn',
    example: 'We’ll arrange a prepaid return for the extra package.',
    translation: 'Chúng tôi sẽ thu xếp việc gửi trả kiện hàng dư và thanh toán trước phí vận chuyển.',
  },

  // Shopping for dinner
  'a bag of rice': {
    ipa: 'ə bæɡ əv ɹaɪs',
    example: 'How much is a bag of rice?',
    translation: 'Một túi gạo giá bao nhiêu vậy?',
  },
  'near the checkout': {
    ipa: 'nɪɹ ðə ˈtʃɛkˌaʊt',
    example: 'The flowers are near the checkout.',
    translation: 'Hoa ở gần quầy thanh toán.',
  },
  'pick up a jar of pesto': {
    ipa: 'pɪk ʌp ə dʒɑɹ əv ˈpɛstoʊ',
    example: 'Could you pick up a jar of pesto on your way home?',
    translation: 'Trên đường về bạn tiện mua giúp mình một lọ sốt pesto nhé?',
  },
  'have guests coming over': {
    ipa: 'hæv ɡɛsts ˈkʌmɪŋ ˈoʊvɚ',
    example: 'We have guests coming over for dinner tonight.',
    translation: 'Tối nay nhà mình có khách đến ăn cơm.',
  },
  'works out cheaper': {
    ipa: 'wɝks aʊt ˈtʃipɚ',
    example: 'Buying a whole chicken works out cheaper.',
    translation: 'Mua gà nguyên con tính ra rẻ hơn.',
  },
  'provided you use most of it': {
    ipa: 'pɹəˈvaɪdɪd ju juz moʊst əv ɪt',
    example: 'The large jar is a bargain, provided you use most of it.',
    translation: 'Mua lọ lớn thì hời, miễn là bạn dùng gần hết.',
  },

  // Giving a project update
  'I finished the report': {
    ipa: 'aɪ ˈfɪnɪʃt ðə ɹɪˈpɔɹt',
    example: 'I finished the report before lunch.',
    translation: 'Tôi đã làm xong báo cáo trước giờ ăn trưa.',
  },
  'by four today': {
    ipa: 'baɪ fɔɹ təˈdeɪ',
    example: 'Can you send the file by four today?',
    translation: 'Bạn gửi tệp chậm nhất lúc bốn giờ hôm nay được không?',
  },
  'on track to finish': {
    ipa: 'ɑn tɹæk tə ˈfɪnɪʃ',
    example: 'We’re on track to finish by noon.',
    translation: 'Với tiến độ này, mình sẽ kịp hoàn thành trước giờ trưa.',
  },
  'follow up with': {
    ipa: 'ˈfɑloʊ ʌp wɪð',
    example: 'I’ll follow up with the designer about the logo.',
    translation: 'Tôi sẽ hỏi lại bên thiết kế xem logo làm đến đâu rồi.',
  },
  'narrow the scope': {
    ipa: 'ˈnæɹoʊ ðə skoʊp',
    example: 'Let’s narrow the scope of the pilot to one city.',
    translation: 'Mình thu hẹp phạm vi thử nghiệm xuống còn một thành phố nhé.',
  },
  'weigh the cost of a delay': {
    ipa: 'weɪ ðə kɔst əv ə dɪˈleɪ',
    example: 'We need to weigh the cost of a delay against the risk of rushing.',
    translation: 'Ta cần cân nhắc chi phí do chậm trễ và rủi ro khi làm gấp.',
  },

  // Catching up with a friend
  'It’s great to see you again': {
    ipa: 'ɪts ɡɹeɪt tə si ju əˈɡɛn',
    example: 'Mai, it’s great to see you again!',
    translation: 'Mai ơi, gặp lại cậu vui quá!',
  },
  'after work': {
    ipa: 'ˈæftɚ wɝk',
    example: 'Let’s get coffee after work.',
    translation: 'Tan làm mình đi uống cà phê nhé.',
  },
  'we used to visit': {
    ipa: 'wi jus tə ˈvɪzɪt',
    example: 'Remember that café we used to visit?',
    translation: 'Cậu còn nhớ quán cà phê hồi trước mình hay ghé không?',
  },
  'Fancy meeting there?': {
    ipa: 'ˈfænsi ˈmitɪŋ ðɛɹ',
    example: 'The bakery is open again. Fancy meeting there?',
    translation: 'Tiệm bánh mở lại rồi. Cậu muốn gặp ở đó không?',
  },
  'I’ve been meaning to get in touch': {
    ipa: 'aɪv bɪn ˈminɪŋ tə ɡɛt ɪn tʌtʃ',
    example: 'I’ve been meaning to get in touch since your wedding.',
    translation: 'Mình đã định liên lạc với cậu từ hồi đám cưới cậu.',
  },
  'leave the date open': {
    ipa: 'liv ðə deɪt ˈoʊpən',
    example: 'Let’s leave the date open until you know your schedule.',
    translation: 'Đợi cậu biết lịch rồi mình hẵng chốt ngày nhé.',
  },

  // Checking in at a hotel
  'on the third floor': {
    ipa: 'ɑn ðə θɝd flɔɹ',
    example: 'Is the gym on the third floor?',
    translation: 'Phòng tập ở tầng ba phải không?',
  },
  'leave your bags with us': {
    ipa: 'liv jɚ bæɡz wɪð ʌs',
    example: 'You can leave your bags with us after checkout.',
    translation: 'Sau khi trả phòng, anh chị có thể gửi hành lý ở chỗ chúng tôi.',
  },
  'keep your valuables with you': {
    ipa: 'kip jɚ ˈvæljəbəlz wɪð ju',
    example: 'Please keep your valuables with you on the shuttle.',
    translation: 'Khi đi xe đưa đón, quý khách vui lòng giữ đồ có giá trị bên mình.',
  },
  'for an additional fee': {
    ipa: 'fɚ ən əˈdɪʃənəl fi',
    example: 'You can add breakfast for an additional fee.',
    translation: 'Anh chị có thể trả thêm phí để dùng bữa sáng.',
  },
  'for the entire stay': {
    ipa: 'fɚ ði ɪnˈtaɪɚ steɪ',
    example: 'Can we keep the same room for the entire stay?',
    translation: 'Chúng tôi có thể ở cùng một phòng trong suốt kỳ nghỉ không?',
  },
  'subject to availability': {
    ipa: 'ˈsʌbdʒɛkt tə əˌveɪləˈbɪləti',
    example: 'Free upgrades are subject to availability.',
    translation: 'Khách sạn sẽ nâng hạng miễn phí nếu còn phòng trống.',
  },

  // Requesting a refund
  'a larger size': {
    ipa: 'ə ˈlɑɹdʒɚ saɪz',
    example: 'Can I try this in a larger size?',
    translation: 'Tôi thử mẫu này cỡ lớn hơn được không?',
  },
  'the returns desk': {
    ipa: 'ðə ɹɪˈtɝnz dɛsk',
    example: 'Excuse me, where’s the returns desk?',
    translation: 'Cho tôi hỏi quầy đổi trả ở đâu ạ?',
  },
  'stopped working': {
    ipa: 'stɑpt ˈwɝkɪŋ',
    example: 'My new charger stopped working yesterday.',
    translation: 'Cục sạc mới của tôi hỏng từ hôm qua.',
  },
  'a return label': {
    ipa: 'ə ɹɪˈtɝn ˈleɪbəl',
    example: 'Do I need to print a return label?',
    translation: 'Tôi có cần in nhãn gửi trả hàng không?',
  },
  'store credit': {
    ipa: 'stɔɹ ˈkɹɛdɪt',
    example: 'How long is my store credit valid for?',
    translation: 'Khoản tiền tôi được dùng tại cửa hàng có hiệu lực trong bao lâu?',
  },
  'original payment method': {
    ipa: 'əˈɹɪdʒənəl ˈpeɪmənt ˈmɛθəd',
    example: 'The refund will go back to your original payment method.',
    translation: 'Tiền sẽ được hoàn qua phương thức thanh toán ban đầu của bạn.',
  },
}
