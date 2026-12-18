import { additionalUnits } from './additions.ts'

export type Level = 'Beginner' | 'Intermediate' | 'Advanced'
export type Phrase = { en: string; vi: string }
export type Quiz = [question: string, answer: string, alternative: string, alternative: string]

export type Stage = {
  audio: string
  listening: Quiz
  passage: string
  reading: Quiz
  prompt: string
  sample: string
  phrases: Phrase[]
}

export type Topic = {
  id: string
  title: string
  category: string
  description: string
  goal: string
}

type Unit = Topic & Record<Level, Stage>

// Each level follows one situation through a spoken message, a text and a reply.
const units: Unit[] = [
  {
    id: 'coffee',
    title: 'At the coffee shop',
    category: 'Đời sống',
    description: 'Gọi đồ uống, chọn loại sữa và xử lý khi quán hết món.',
    goal: 'Tự gọi món, nêu sở thích và xác nhận lại đơn hàng.',
    Beginner: {
      audio: 'Good morning! The small latte is three dollars. Would you like it hot or iced?',
      listening: ['What is the price of a small latte?', 'Three dollars', 'Two dollars', 'Five dollars'],
      passage: 'Your order is ready. One small iced latte to go. Please pick it up at the counter.',
      reading: ['Where do you get the drink?', 'At the counter', 'At your table', 'By the door'],
      prompt: 'Viết lời gọi một ly latte nhỏ mang đi. Nêu rõ nóng hay lạnh.',
      sample: 'Can I get a small iced latte to go, please?',
      phrases: [
        { en: 'hot or iced', vi: 'nóng hay thêm đá' },
        { en: 'to go', vi: 'mang đi' },
      ],
    },
    Intermediate: {
      audio:
        "We're out of oat milk this morning. I can make your latte with almond milk at no extra charge, or you can try our cold brew.",
      listening: [
        'Which change is free?',
        'Switching to almond milk',
        'Adding a shot of espresso',
        'Ordering a larger size',
      ],
      passage:
        'Order update: your latte will be ready in five minutes. If you need to change your order, speak to the barista before your name appears on the screen.',
      reading: [
        'When can you still make a change?',
        'Before your name appears',
        'After collecting the drink',
        'Only after five minutes',
      ],
      prompt: 'Nhắn cho quán để đổi sữa yến mạch sang sữa hạnh nhân và hỏi giờ lấy đồ.',
      sample: 'Could you swap the oat milk for almond milk in my latte? What time can I pick it up?',
      phrases: [
        { en: "We're out of oat milk", vi: 'Quán đã hết sữa yến mạch' },
        { en: 'at no extra charge', vi: 'không tính thêm phí' },
      ],
    },
    Advanced: {
      audio:
        "I can waive the surcharge on a milk substitute today. I should mention, though, that we use the same steam wand for every drink, so I can't rule out traces of dairy.",
      listening: [
        'What is the barista unable to guarantee?',
        'A drink free of dairy traces',
        'A waived surcharge',
        'A substitute for milk',
      ],
      passage:
        'We welcome reusable cups. To keep the queue moving, the discount applies to in-store orders only. Mobile orders are prepared before customers arrive and cannot be transferred to another cup at pickup.',
      reading: [
        'Why are mobile orders excluded?',
        'The drinks are already prepared',
        'The store charges for reusable cups',
        'Only members receive discounts',
      ],
      prompt:
        'Góp ý lịch sự về chính sách cốc cá nhân. Thừa nhận khó khăn của quán và đề xuất cách đặt trước phù hợp.',
      sample:
        'I appreciate that the team needs to keep the queue moving. Would you consider letting customers reserve a slot online and have their drinks made when they arrive with a reusable cup?',
      phrases: [
        { en: 'waive the surcharge', vi: 'miễn khoản phụ thu' },
        { en: 'keep the queue moving', vi: 'giúp dòng khách di chuyển nhanh' },
      ],
    },
  },
  {
    id: 'meeting',
    title: 'Rescheduling a meeting',
    category: 'Công việc',
    description: 'Thương lượng thời gian họp khi hai bên cùng bận.',
    goal: 'Giải thích lý do, đề xuất giờ khác và chốt lịch.',
    Beginner: {
      audio: "I'm busy at ten. Can we meet at two this afternoon?",
      listening: ['What time does the speaker suggest?', '2 p.m.', '10 a.m.', '12 p.m.'],
      passage: 'Our meeting is now at two. Please bring your laptop to room six.',
      reading: ['What should you bring?', 'A laptop', 'A key', 'A notebook'],
      prompt: 'Xác nhận giờ họp và hỏi số phòng.',
      sample: 'Two works for me. Which room are we in?',
      phrases: [
        { en: "I'm busy at ten", vi: 'Tôi bận lúc mười giờ' },
        { en: 'Can we meet at two?', vi: 'Hai giờ mình gặp nhau được không?' },
      ],
    },
    Intermediate: {
      audio:
        "My client call is running late. Could we push our meeting back by half an hour? If that doesn't work, I'm free first thing tomorrow.",
      listening: [
        'What is the first choice?',
        'Start thirty minutes later',
        'Meet tomorrow afternoon',
        'Cancel the meeting',
      ],
      passage:
        'The room is booked until three. We can start at three fifteen if we finish by four. Otherwise, the next available slot is Friday morning.',
      reading: [
        'How long can the meeting last today?',
        'Forty-five minutes',
        'One hour',
        'Fifteen minutes',
      ],
      prompt: 'Đề xuất họp lúc 3 giờ 15, giải thích vì sao và xin xác nhận.',
      sample:
        'The room is booked until three. Could we start at 3:15 and wrap up by four? Please let me know if that works.',
      phrases: [
        { en: 'running late', vi: 'trễ so với dự kiến' },
        { en: 'first thing tomorrow', vi: 'ngay đầu giờ sáng mai' },
      ],
    },
    Advanced: {
      audio:
        "Rather than put the launch decision on hold, I'd suggest we keep the slot and circulate the figures beforehand. Anyone who can't attend can flag concerns in writing by noon.",
      listening: [
        'Why keep the original slot?',
        'To prevent a decision from slipping',
        'To wait for everyone to attend',
        'To postpone sharing the figures',
      ],
      passage:
        'The only time all directors can attend is next Wednesday. Finance needs a preliminary decision by Friday, but final approval can wait until the full board meets.',
      reading: [
        'What can be deferred?',
        'Formal approval',
        'A preliminary decision',
        'The Friday deadline',
      ],
      prompt:
        'Viết email cân bằng hai hạn chót, nêu quyết định nào có thể đưa ra trước và cách tiếp nhận ý kiến vắng mặt.',
      sample:
        'Could we agree on a provisional direction by Friday and reserve formal approval for Wednesday? I’ll circulate the figures today so anyone unable to join can flag concerns in writing.',
      phrases: [
        { en: 'put a decision on hold', vi: 'tạm hoãn việc ra quyết định' },
        { en: 'flag concerns in writing', vi: 'nêu các băn khoăn bằng văn bản' },
      ],
    },
  },
  {
    id: 'weekend',
    title: 'Making weekend plans',
    category: 'Giao tiếp',
    description: 'Rủ bạn đi chơi và thống nhất phương án dự phòng.',
    goal: 'Chủ động mời, từ chối khéo hoặc đề xuất lựa chọn khác.',
    Beginner: {
      audio: 'Are you free on Sunday? Let’s have lunch by the lake at noon.',
      listening: ['When is lunch?', 'Sunday at noon', 'Saturday at noon', 'Sunday evening'],
      passage: 'Meet me at the bus stop. We can walk to the lake together.',
      reading: ['Where do you meet first?', 'At the bus stop', 'At the lake', 'At the café'],
      prompt: 'Mời bạn cùng ăn trưa vào Chủ nhật và chọn nơi gặp.',
      sample: 'Are you free on Sunday? Let’s meet at the park for lunch.',
      phrases: [
        { en: 'Are you free on Sunday?', vi: 'Chủ nhật bạn rảnh không?' },
        { en: 'by the lake', vi: 'bên hồ' },
      ],
    },
    Intermediate: {
      audio:
        'I was thinking of a picnic on Saturday, but the forecast looks pretty bad. How about checking out that new indoor market instead?',
      listening: ['What changed the plan?', 'The weather forecast', 'A late bus', 'A closed market'],
      passage:
        'The market opens at nine, but the food stalls start serving at eleven. I suggest arriving half an hour before the food stalls open to beat the crowds.',
      reading: ['When should you arrive?', '10:30 a.m.', '9 a.m.', '11:30 a.m.'],
      prompt: 'Từ chối buổi dã ngoại vì lịch bận và đề xuất hoạt động khác sau 11 giờ.',
      sample:
        'I’d love to join, but I’m tied up until eleven. How about grabbing lunch at the indoor market around noon?',
      phrases: [
        { en: 'How about checking out', vi: 'Hay mình thử ghé xem' },
        { en: 'beat the crowds', vi: 'đi sớm để tránh đông người' },
      ],
    },
    Advanced: {
      audio:
        "I'm up for a hike as long as we keep it fairly low-key. Ben's still recovering from a knee injury, and I'd hate for him to feel left out.",
      listening: [
        'What matters most to the speaker?',
        'Including Ben comfortably',
        'Finishing the hike quickly',
        'Choosing a challenging trail',
      ],
      passage:
        'The ridge trail offers a better view but involves steep steps. The lakeside route takes twice as long, although there are benches and several shortcuts back to the car park.',
      reading: [
        'Which feature makes the lakeside walk flexible?',
        'Several ways to shorten it',
        'A view from the ridge',
        'A shorter overall route',
      ],
      prompt:
        'Nhắn cho nhóm chọn cung đường phù hợp với tất cả mọi người, tránh làm bạn bị đau chân ngại ngùng.',
      sample:
        'How about taking the lakeside path? We could catch up on the walk, stop for coffee and take a shortcut if we feel like heading back early.',
      phrases: [
        { en: 'keep it fairly low-key', vi: 'giữ cho hoạt động khá nhẹ nhàng' },
        { en: 'feel left out', vi: 'cảm thấy bị bỏ rơi' },
      ],
    },
  },
  {
    id: 'train',
    title: 'Catching a train',
    category: 'Du lịch',
    description: 'Mua vé, tìm sân ga và đổi chuyến khi tàu trễ.',
    goal: 'Hỏi đường đến sân ga và kiểm tra điều kiện sử dụng vé.',
    Beginner: {
      audio: 'The train to London leaves at eight from platform five. Please have your ticket ready.',
      listening: ['Which platform do you need?', 'Five', 'Eight', 'Three'],
      passage: 'Your ticket is for one adult. Seat twelve is in coach B. Please use the front door.',
      reading: ['What is your seat number?', 'Twelve', 'One', 'Two'],
      prompt: 'Viết lời hỏi mua một vé đi London và hỏi giờ khởi hành.',
      sample: 'One ticket to London, please. What time does the train leave?',
      phrases: [
        { en: 'platform five', vi: 'sân ga số năm' },
        { en: 'have your ticket ready', vi: 'chuẩn bị vé sẵn sàng' },
      ],
    },
    Intermediate: {
      audio:
        "The express has been delayed by twenty minutes. If you're in a hurry, the local train leaves in five minutes, but it makes six stops.",
      listening: [
        'What is the downside of the local train?',
        'It stops more often',
        'It leaves twenty minutes later',
        'It costs twice as much',
      ],
      passage:
        'Express tickets are valid on local services today. Passengers with seat reservations should speak to a member of staff before boarding to request a new seat.',
      reading: [
        'Who should speak to staff?',
        'Passengers with reserved seats',
        'All local passengers',
        'Passengers without luggage',
      ],
      prompt: 'Hỏi nhân viên xem vé tàu nhanh có dùng cho tàu thường được không và xin đổi chỗ ngồi.',
      sample:
        'Can I use my express ticket on the local train? I reserved a window seat. Could you help me get another one?',
      phrases: [
        { en: 'delayed by twenty minutes', vi: 'trễ hai mươi phút' },
        { en: 'before boarding', vi: 'trước khi lên tàu' },
      ],
    },
    Advanced: {
      audio:
        "If you miss your connection because of the signal failure, the operator will honor your ticket on the next service. That arrangement doesn't extend to trains operated by other companies.",
      listening: [
        'What restricts the replacement journey?',
        'It must be with the same operator',
        'It must be booked two days ahead',
        'It requires a first-class ticket',
      ],
      passage:
        'Refunds cover unused tickets only. If you complete your journey and arrive at least thirty minutes late, you may instead claim compensation. Keep your ticket and include your arrival time.',
      reading: [
        'Which claim fits a completed journey forty minutes late?',
        'Compensation for delay',
        'A refund for an unused ticket',
        'Both claims at once',
      ],
      prompt:
        'Viết yêu cầu bồi thường do lỡ chuyến nối tiếp, nêu nguyên nhân và giờ đến dự kiến lẫn thực tế.',
      sample:
        'A signal failure caused me to miss my connection. I arrived at 18:45 instead of 18:00. Could you confirm whether I qualify for delay compensation? I’ve attached my ticket.',
      phrases: [
        { en: 'miss your connection', vi: 'lỡ chuyến nối tiếp' },
        { en: 'claim compensation', vi: 'yêu cầu bồi thường' },
      ],
    },
  },
  {
    id: 'laptop',
    title: 'Getting back online',
    category: 'Công nghệ',
    description: 'Trao đổi với bộ phận hỗ trợ khi máy tính mất kết nối.',
    goal: 'Mô tả triệu chứng, kể lại các bước đã thử và hỏi cách xử lý.',
    Beginner: {
      audio: 'Please turn on the Wi-Fi. Choose the guest network and enter the password.',
      listening: [
        'Which network should you choose?',
        'The guest network',
        'The office network',
        'The home network',
      ],
      passage:
        'The password is on the back of your visitor card. Ask at the front desk if you need help.',
      reading: ['Where is the password?', 'On your visitor card', 'On your laptop', 'In an email'],
      prompt: 'Viết tin nhắn xin mật khẩu Wi-Fi của khách.',
      sample: 'Hi, can I have the password for the guest network?',
      phrases: [
        { en: 'turn on the Wi-Fi', vi: 'bật Wi-Fi' },
        { en: 'enter the password', vi: 'nhập mật khẩu' },
      ],
    },
    Intermediate: {
      audio:
        'My laptop keeps losing its connection during video calls. I restarted it twice, but that only helped for a few minutes. My phone works fine on the same network.',
      listening: [
        'What happened after restarting?',
        'The problem came back',
        'Both devices stopped working',
        'The calls worked all day',
      ],
      passage:
        'Please try a wired connection for your next call. If the issue persists, send us a screenshot of the error and the time it occurred.',
      reading: [
        'What should you do first?',
        'Use a cable for the next call',
        'Replace your phone',
        'Send the laptop for repair',
      ],
      prompt: 'Báo lỗi khi gọi video, mô tả cách đã thử và kết quả.',
      sample:
        'My laptop keeps disconnecting during video calls. I tried restarting it, but the connection dropped again after five minutes. What should I try next?',
      phrases: [
        { en: 'on the same network', vi: 'trên cùng một mạng' },
        { en: 'if the issue persists', vi: 'nếu sự cố vẫn tiếp diễn' },
      ],
    },
    Advanced: {
      audio:
        'We initially suspected a hardware fault. The dropouts started immediately after the driver update, though, and rolling it back restored the connection on two of the three affected laptops.',
      listening: [
        'Which finding points to a software issue?',
        'Undoing the update helped two laptops',
        'Every machine failed a hardware check',
        'The cables were replaced',
      ],
      passage:
        'Support recommends holding off on a wider rollout until the remaining machine has been tested. A small group will trial the patch tomorrow. The rest of the department will receive it only if the trial succeeds.',
      reading: [
        'What determines whether the whole department gets the patch?',
        'A successful limited trial',
        'The date of the original update',
        'The number of new laptops',
      ],
      prompt:
        'Viết báo cáo ngắn về nguyên nhân có khả năng nhất, mức độ chắc chắn và bước kiểm tra tiếp theo.',
      sample:
        'The timing points to the driver update, although one device remains offline after the rollback. I recommend testing that machine separately and postponing the wider rollout until the pilot is complete.',
      phrases: [
        { en: 'rolling it back', vi: 'khôi phục phiên bản trước' },
        { en: 'hold off on a wider rollout', vi: 'tạm hoãn triển khai trên diện rộng' },
      ],
    },
  },
  {
    id: 'movie',
    title: 'Picking a movie',
    category: 'Giải trí',
    description: 'Chọn phim cùng bạn và chia sẻ cảm nhận sau khi xem.',
    goal: 'Nêu sở thích, giải thích lựa chọn và bình luận về một bộ phim.',
    Beginner: {
      audio: 'I love comedies. Do you want to see a funny movie tonight? It starts at seven.',
      listening: [
        'What kind of movie does the speaker like?',
        'Comedies',
        'Action films',
        'Horror films',
      ],
      passage:
        'Two tickets for tonight. Our seats are in row four. Meet me at the cinema at six thirty.',
      reading: ['What time should you meet?', '6:30', '7:00', '4:00'],
      prompt: 'Rủ bạn đi xem một bộ phim mà bạn thích tối nay.',
      sample: 'Do you want to see a comedy tonight? The movie starts at seven.',
      phrases: [
        { en: 'a funny movie', vi: 'một bộ phim vui nhộn' },
        { en: 'in row four', vi: 'ở hàng ghế thứ tư' },
      ],
    },
    Intermediate: {
      audio:
        "I'd normally go for a thriller, but it's been a long week. I'm in the mood for something light. Have you seen that comedy about the two chefs?",
      listening: [
        'Why does the speaker want a comedy?',
        'They want to relax after a long week',
        'They have already seen the thriller',
        'They dislike thrillers',
      ],
      passage:
        'The evening screening is almost sold out. Only front-row seats are left. The afternoon screening still has seats in the middle and includes a short talk with the director.',
      reading: [
        'Which screening offers a chance to meet the director?',
        'The afternoon show',
        'The late show',
        'Both screenings',
      ],
      prompt: 'Gợi ý suất chiếu buổi chiều, nêu hai lý do và hỏi ý kiến bạn.',
      sample:
        'How about the afternoon show? We can sit in the middle, and the director is giving a talk afterward. Does that work for you?',
      phrases: [
        { en: "I'm in the mood for", vi: 'Tôi đang có hứng với' },
        { en: 'almost sold out', vi: 'gần hết vé' },
      ],
    },
    Advanced: {
      audio:
        'I nearly gave up halfway through. The pacing felt painfully slow, but the final scene made me rethink every conversation the sisters had. I might actually watch it again.',
      listening: [
        'How did the ending affect the speaker?',
        'It changed their view of earlier scenes',
        'It confirmed that the film was pointless',
        'It made them dislike the sisters',
      ],
      passage:
        'The film leaves the central argument unresolved. Viewers hoping for a neat explanation may come away frustrated, yet that ambiguity is precisely what makes the story linger.',
      reading: [
        'What does the reviewer value?',
        'The room left for interpretation',
        'A clear solution to the argument',
        'The speed of the plot',
      ],
      prompt:
        'Viết đánh giá ngắn về một kết phim gây tranh cãi. Nhắc tới một điểm yếu và lý do bạn vẫn muốn giới thiệu phim.',
      sample:
        'The middle drags a little, but the final scene rewards your patience. Its ambiguity invites you to reconsider both sisters’ motives, which makes it well worth discussing afterward.',
      phrases: [
        { en: 'give up halfway through', vi: 'bỏ dở giữa chừng' },
        { en: 'come away frustrated', vi: 'cảm thấy hụt hẫng sau khi trải nghiệm' },
      ],
    },
  },
  {
    id: 'fitness',
    title: 'Building a new habit',
    category: 'Phát triển bản thân',
    description: 'Chia sẻ mục tiêu vận động và tìm cách duy trì thói quen.',
    goal: 'Nêu một mục tiêu cụ thể, kể về trở ngại và nhờ bạn đồng hành.',
    Beginner: {
      audio: 'I walk for ten minutes after breakfast. My sister walks with me on Mondays.',
      listening: ['When does the speaker walk?', 'After breakfast', 'Before lunch', 'After dinner'],
      passage:
        'Our walking group meets on Sunday at the park gate. Bring some water and wear comfortable shoes.',
      reading: ['What should you bring?', 'Water', 'A bicycle', 'A hat'],
      prompt: 'Viết hai câu về thói quen vận động và thời điểm bạn tập.',
      sample: 'I walk around the park every morning. I go after breakfast.',
      phrases: [
        { en: 'after breakfast', vi: 'sau bữa sáng' },
        { en: 'comfortable shoes', vi: 'đôi giày thoải mái' },
      ],
    },
    Intermediate: {
      audio:
        'I used to skip my evening runs whenever I worked late. Now I take a short walk during my lunch break, and I’ve managed to stick to it for a month.',
      listening: [
        'What made the new routine easier?',
        'Moving the activity to lunchtime',
        'Working later each day',
        'Running longer distances',
      ],
      passage:
        'This week’s challenge is to move for fifteen minutes on any four days. You can split the time into shorter sessions. Record your total before going to bed.',
      reading: [
        'How can you complete the challenge?',
        'Take three five-minute walks on four days',
        'Take one hour-long walk on Sunday',
        'Exercise for ten minutes on three days',
      ],
      prompt: 'Rủ bạn đi bộ giờ nghỉ trưa. Đưa ra mục tiêu tuần này và phương án cho ngày bận.',
      sample:
        'Would you like to walk with me at lunch four times this week? On busy days we could split the walk into shorter breaks.',
      phrases: [
        { en: 'stick to it', vi: 'duy trì việc đó' },
        { en: 'split the time', vi: 'chia nhỏ thời gian' },
      ],
    },
    Advanced: {
      audio:
        'I got so caught up in keeping my streak alive that missing one day felt like a failure. Tracking my weekly average has given me some flexibility without losing sight of the bigger picture.',
      listening: [
        'Why did the speaker switch to a weekly measure?',
        'To allow for occasional missed days',
        'To increase the number of daily reminders',
        'To avoid tracking progress altogether',
      ],
      passage:
        'A milestone can be motivating, yet counting only consecutive days ignores the effort it takes to restart. Our group now celebrates returning after a break as well as reaching a target.',
      reading: [
        'What does the group now recognize?',
        'The effort of resuming a habit',
        'Only perfect attendance',
        'Only the highest weekly total',
      ],
      prompt:
        'Viết cho nhóm về một cách theo dõi thói quen công bằng hơn và một nhược điểm của cách đó.',
      sample:
        'A weekly target would give us room to adapt when life gets busy. It might also tempt us to put everything off until Sunday, so a brief midweek check-in could help.',
      phrases: [
        { en: 'keep my streak alive', vi: 'duy trì chuỗi ngày liên tục' },
        { en: 'lose sight of the bigger picture', vi: 'quên mất mục tiêu tổng thể' },
      ],
    },
  },
  {
    id: 'interview',
    title: 'A job interview',
    category: 'Phỏng vấn',
    description: 'Giới thiệu bản thân và kể lại một thành tích cụ thể.',
    goal: 'Trình bày điểm mạnh bằng ví dụ, kết quả và bài học kinh nghiệm.',
    Beginner: {
      audio: 'Thank you for coming in today. Please tell me your name and what you do.',
      listening: [
        'What does the interviewer ask for?',
        'Your name and job',
        'Your age and address',
        'Your favorite food',
      ],
      passage:
        'Your interview is on Tuesday morning. Please bring a copy of your résumé and arrive ten minutes early.',
      reading: ['What should you take to the interview?', 'Your résumé', 'A laptop', 'A photo'],
      prompt: 'Giới thiệu tên, công việc và một điều bạn làm tốt.',
      sample: 'My name is Lan. I work in customer service. I’m good at solving problems.',
      phrases: [
        { en: 'what you do', vi: 'công việc của bạn' },
        { en: 'a copy of your résumé', vi: 'một bản hồ sơ xin việc' },
      ],
    },
    Intermediate: {
      audio:
        'Can you tell me about a time you solved a problem at work? I’m particularly interested in what you did personally and how you knew it worked.',
      listening: [
        'What should your answer highlight?',
        'Your own actions and results',
        'Your salary expectations',
        'The size of your last team',
      ],
      passage:
        'We need someone who can explain technical issues to new customers. Experience writing simple guides is helpful, although the ability to listen patiently matters most.',
      reading: [
        'Which quality is the top priority?',
        'Patient listening',
        'Writing long reports',
        'Managing a technical team',
      ],
      prompt: 'Kể một lần bạn giải quyết khó khăn cho khách hàng. Nêu vấn đề, hành động và kết quả.',
      sample:
        'Several customers struggled to reset their passwords. I listened to their questions and rewrote the guide with screenshots. Support requests dropped by a third the following month.',
      phrases: [
        { en: 'a time you solved a problem', vi: 'một lần bạn giải quyết vấn đề' },
        { en: 'listen patiently', vi: 'kiên nhẫn lắng nghe' },
      ],
    },
    Advanced: {
      audio:
        'Suppose your most experienced colleague disagreed with a decision you were responsible for. How would you weigh their advice against the evidence, and what might make you change your mind?',
      listening: [
        'What is the interviewer probing?',
        'Judgment when challenged',
        'Willingness to work overtime',
        'Knowledge of company history',
      ],
      passage:
        'The hiring panel values candidates who can challenge assumptions respectfully. In the final round, be prepared to discuss a decision you reversed and explain which new information tipped the balance.',
      reading: [
        'What example should you prepare?',
        'A time fresh evidence changed your decision',
        'A project where nobody disagreed',
        'A list of every role you have held',
      ],
      prompt:
        'Soạn câu trả lời về một quyết định bạn từng thay đổi trước bằng chứng mới. Nêu cách bạn trao đổi với đồng nghiệp.',
      sample:
        'I initially favored a single rollout to reduce overhead. When a colleague showed me how many customers relied on an older version, I proposed a pilot instead. I explained the trade-off to the team and asked her to help define the exit criteria.',
      phrases: [
        { en: 'weigh their advice against the evidence', vi: 'cân nhắc lời khuyên dựa trên bằng chứng' },
        { en: 'tip the balance', vi: 'làm thay đổi quyết định cuối cùng' },
      ],
    },
  },
  {
    id: 'delivery',
    title: 'A missing delivery',
    category: 'Xử lý sự cố',
    description: 'Liên hệ đơn vị vận chuyển khi bưu kiện chưa tới nơi.',
    goal: 'Nêu mã đơn, kiểm tra thông tin và yêu cầu giao lại.',
    Beginner: {
      audio: 'Hi, this is your delivery driver. I’m outside the red gate. Can you come down?',
      listening: ['Where is the driver?', 'Outside the red gate', 'Inside the lift', 'Near a blue door'],
      passage: 'We have a package for you at reception. Please collect it before six today.',
      reading: ['Where can you collect the package?', 'At reception', 'At the post office', 'At home'],
      prompt: 'Nhắn cho tài xế rằng bạn đang xuống và xin chờ hai phút.',
      sample: 'I’m coming down now. Can you wait two minutes, please?',
      phrases: [
        { en: 'come down', vi: 'đi xuống' },
        { en: 'collect it before six', vi: 'nhận món hàng trước sáu giờ' },
      ],
    },
    Intermediate: {
      audio:
        'The tracking page says my parcel was left with a neighbor. I’ve checked with the people on both sides of my apartment, and neither of them has seen it.',
      listening: [
        'What has the caller already done?',
        'Asked both neighbors',
        'Requested a refund',
        'Collected the parcel',
      ],
      passage:
        'If your tracking status says delivered, check the photo attached to your confirmation email. If you do not recognize the location, reply with your order number so we can contact the driver.',
      reading: [
        'What should you send if the location looks unfamiliar?',
        'The order number',
        'A new payment',
        'Your neighbor’s phone number',
      ],
      prompt:
        'Báo rằng ảnh giao hàng không đúng địa chỉ, cung cấp mã đơn giả định và đề nghị kiểm tra với tài xế.',
      sample:
        'My order is marked as delivered, but I don’t recognize the door in the photo. Could you check with the driver? My order number is A123.',
      phrases: [
        { en: 'left with a neighbor', vi: 'gửi nhờ hàng xóm' },
        { en: 'tracking status', vi: 'trạng thái vận chuyển' },
      ],
    },
    Advanced: {
      audio:
        'We can dispatch a replacement immediately, provided someone is available to sign for it tomorrow. If that’s inconvenient, I can arrange collection from a locker, but that would take an extra day.',
      listening: [
        'What is required for the faster option?',
        'Someone to sign for the parcel',
        'An extra delivery charge',
        'Collection from a locker',
      ],
      passage:
        'Once a replacement has been dispatched, refunds are suspended until the carrier completes its investigation. If the original item turns up, contact us and we will arrange a prepaid return.',
      reading: [
        'What happens if both parcels arrive?',
        'The store will organize a prepaid return',
        'You must pay for both items',
        'A refund is issued immediately',
      ],
      prompt:
        'Chọn một phương án giao lại, giải thích ràng buộc về thời gian và xác nhận cách xử lý nếu nhận cả hai kiện.',
      sample:
        'A locker would suit me better since I’ll be away tomorrow. I can accommodate the extra day. Should the original parcel arrive as well, could you confirm that your team will cover the return postage?',
      phrases: [
        { en: 'dispatch a replacement', vi: 'gửi sản phẩm thay thế' },
        { en: 'arrange a prepaid return', vi: 'sắp xếp trả hàng đã thanh toán phí vận chuyển' },
      ],
    },
  },
  {
    id: 'grocery',
    title: 'Shopping for dinner',
    category: 'Đời sống',
    description: 'Chọn nguyên liệu, so sánh giá và tìm món thay thế.',
    goal: 'Hỏi về giá, số lượng và đề xuất thay thế nguyên liệu.',
    Beginner: {
      audio: 'Can you buy three tomatoes and a bag of rice? We still have eggs at home.',
      listening: ['What do you already have?', 'Eggs', 'Rice', 'Tomatoes'],
      passage:
        'Fresh bread is on the left. Fruit and vegetables are next to the milk. Rice is near the checkout.',
      reading: ['Where is the rice?', 'By the checkout', 'Next to the milk', 'On the left'],
      prompt: 'Viết danh sách ngắn nhờ bạn mua hai nguyên liệu và hỏi giá một món.',
      sample: 'Could you get some eggs and a bag of rice? How much is the rice?',
      phrases: [
        { en: 'a bag of rice', vi: 'một túi gạo' },
        { en: 'near the checkout', vi: 'gần quầy thanh toán' },
      ],
    },
    Intermediate: {
      audio:
        'The fresh basil looks a little tired today. We could use parsley instead, or pick up a jar of pesto if we want to save some time.',
      listening: ['What would save time?', 'A jar of pesto', 'Fresh basil', 'Chopping parsley'],
      passage:
        'The recipe serves four. We have six guests coming over, so we’ll need one and a half times the usual amount of pasta. We already have enough sauce.',
      reading: [
        'What needs to be increased?',
        'The amount of pasta',
        'The amount of sauce',
        'The number of guests',
      ],
      prompt: 'Nhắn cho bạn cùng nhà về một nguyên liệu đã hết và đề xuất hai lựa chọn thay thế.',
      sample:
        'They’re out of fresh basil. Should I get some parsley instead, or would you prefer a jar of pesto?',
      phrases: [
        { en: 'pick up a jar of pesto', vi: 'tiện mua một lọ sốt pesto' },
        { en: 'have guests coming over', vi: 'có khách sắp ghé nhà' },
      ],
    },
    Advanced: {
      audio:
        'The larger pack works out cheaper per kilo, but we’d have to freeze half of it. Given how little room we have in the freezer, I’d go for the smaller one this time.',
      listening: [
        'Why does the speaker favor the smaller pack?',
        'Limited storage space',
        'A lower price per kilo',
        'Better packaging',
      ],
      passage:
        'A produce box costs less than buying each item separately, provided you use most of its contents. The selection varies with the season, and customers cannot request substitutions.',
      reading: [
        'What could make the box less economical?',
        'Leaving several items unused',
        'Choosing seasonal vegetables',
        'Ordering items separately at a discount',
      ],
      prompt:
        'Thuyết phục bạn cùng nhà chọn cách mua tiết kiệm. Cân nhắc giá theo cân, chỗ cất và nguy cơ bỏ phí.',
      sample:
        'Although the larger pack costs less per kilo, we’re short on freezer space. I’d rather buy only what we’ll use this week, unless we can split the larger pack with a neighbor.',
      phrases: [
        { en: 'works out cheaper', vi: 'tính ra rẻ hơn' },
        { en: 'provided you use most of it', vi: 'với điều kiện bạn dùng gần hết' },
      ],
    },
  },
  {
    id: 'update',
    title: 'Giving a project update',
    category: 'Công việc',
    description: 'Báo cáo tiến độ, nêu vướng mắc và đề nghị hỗ trợ.',
    goal: 'Tóm tắt việc đã làm, bước kế tiếp và rủi ro đúng trọng tâm.',
    Beginner: {
      audio:
        'I finished the report this morning. I need help with the slides. Can we work together after lunch?',
      listening: ['What is already done?', 'The report', 'The slides', 'The meeting'],
      passage: 'Please send me the slides by four today. The team will look at them tomorrow morning.',
      reading: [
        'When should you send the slides?',
        'By four today',
        'Tomorrow morning',
        'After the meeting',
      ],
      prompt: 'Báo một việc đã xong và nhờ giúp một việc còn lại.',
      sample: 'The report is ready. Can you help me finish the slides?',
      phrases: [
        { en: 'I finished the report', vi: 'Tôi đã hoàn thành báo cáo' },
        { en: 'by four today', vi: 'chậm nhất lúc bốn giờ hôm nay' },
      ],
    },
    Intermediate: {
      audio:
        'We’re on track to finish the design by Friday. The only thing holding us up is the product photos. Could you follow up with the photographer today?',
      listening: [
        'What is the speaker asking for?',
        'A check on the missing photos',
        'A change to the launch date',
        'A complete redesign',
      ],
      passage:
        'The design is approved. Please upload the final images by Thursday afternoon so we can test the site on Friday. If the images are late, use placeholders for testing.',
      reading: [
        'What is the backup plan?',
        'Test with temporary images',
        'Postpone the design review',
        'Cancel testing',
      ],
      prompt: 'Viết cập nhật cho nhóm gồm một kết quả, một trở ngại và một hành động kèm thời hạn.',
      sample:
        'The design is approved, but we’re still waiting for the photos. I’ll follow up with the photographer today and share the final files by Thursday afternoon.',
      phrases: [
        { en: 'on track to finish', vi: 'đang đúng tiến độ hoàn thành' },
        { en: 'follow up with', vi: 'liên hệ lại để kiểm tra tiến độ với' },
      ],
    },
    Advanced: {
      audio:
        'We could meet the original deadline by narrowing the scope. The risk is that early users would have to enter their details twice, so I’d like to weigh that inconvenience against the cost of a delay.',
      listening: [
        'What trade-off is under discussion?',
        'A timely launch versus extra user effort',
        'Higher prices versus fewer employees',
        'A better design versus a larger budget',
      ],
      passage:
        'The pilot showed that fewer customers completed registration when asked for duplicate information. Leadership will accept a brief delay if the team can estimate the impact on completion rates.',
      reading: [
        'What would help justify a delay?',
        'A forecast of the effect on completion',
        'A list of employee schedules',
        'A promise to launch immediately',
      ],
      prompt:
        'Đề xuất lùi lịch hoặc thu hẹp phạm vi. Phân biệt thông tin đã biết với ước tính và nêu quyết định cần phê duyệt.',
      sample:
        'The pilot showed a drop in registrations when users repeated their details. We expect a short delay to help, although the size of the effect is uncertain. I’m requesting two days to quantify the benefit before we commit to a revised launch date.',
      phrases: [
        { en: 'narrow the scope', vi: 'thu hẹp phạm vi' },
        { en: 'weigh the cost of a delay', vi: 'cân nhắc chi phí do chậm trễ' },
      ],
    },
  },
  {
    id: 'reunion',
    title: 'Catching up with a friend',
    category: 'Giao tiếp',
    description: 'Nối lại câu chuyện với một người bạn lâu ngày chưa gặp.',
    goal: 'Mở lời, chia sẻ tin mới và hỏi tiếp một cách tinh tế.',
    Beginner: {
      audio: 'It’s great to see you again! I live near the river now. I moved there in May.',
      listening: [
        'Where does the speaker live now?',
        'Near the river',
        'Next to a school',
        'By the beach',
      ],
      passage:
        'Hi! I have a new job at a bookstore. Come and visit me on Saturday. We can have coffee after work.',
      reading: ['Where does your friend work?', 'At a bookstore', 'At a café', 'At a school'],
      prompt: 'Chào người bạn cũ, kể một thay đổi gần đây và hỏi thăm bạn.',
      sample: 'It’s great to see you again! I have a new job. How are you?',
      phrases: [
        { en: 'It’s great to see you again', vi: 'Rất vui được gặp lại bạn' },
        { en: 'after work', vi: 'sau giờ làm' },
      ],
    },
    Intermediate: {
      audio:
        'I’ve just moved back to town after two years away. A few places have changed, but that little bakery we used to visit is still there. Fancy meeting there on Friday?',
      listening: [
        'What does the speaker suggest?',
        'Revisiting a familiar bakery',
        'Opening a bakery',
        'Moving away on Friday',
      ],
      passage:
        'Friday works for me, but I won’t be free until after six. The bakery closes at six thirty. We could grab something to take away and walk along the river.',
      reading: [
        'Why does your friend suggest taking food away?',
        'The bakery closes soon after they arrive',
        'The bakery has no chairs',
        'They have to leave at six',
      ],
      prompt: 'Trả lời lời mời gặp mặt, gợi lại một kỷ niệm và xác nhận thời gian cụ thể.',
      sample:
        'I’d love to! I still remember those cinnamon rolls we used to share. Shall we meet outside the bakery at 6:10 on Friday?',
      phrases: [
        { en: 'we used to visit', vi: 'chúng ta từng hay ghé' },
        { en: 'Fancy meeting there?', vi: 'Cậu muốn gặp ở đó không?' },
      ],
    },
    Advanced: {
      audio:
        'I’ve been meaning to get in touch, but things have been a bit overwhelming since the move. I’d love to catch up, even if it’s just a quick call to start with.',
      listening: [
        'Which reply best fits the speaker’s situation?',
        'Offer a short call at a convenient time',
        'Insist on meeting for an entire weekend',
        'Ask why they stopped being friends',
      ],
      passage:
        'I’m gradually settling in. Weekends are still unpredictable, so I’d rather leave the date open for now. A voice message would be lovely whenever you have a minute.',
      reading: [
        'What form of contact is welcome right now?',
        'A voice note without a fixed schedule',
        'An unannounced visit',
        'A firm plan for Sunday',
      ],
      prompt:
        'Viết lời nhắn thể hiện sự quan tâm, kể một kỷ niệm chung và để bạn tự quyết định khi nào liên hệ lại.',
      sample:
        'I passed our old bakery today and thought of those rainy afternoons we spent there. I hope the move is getting easier. Drop me a voice note whenever you feel up to it. There’s no rush.',
      phrases: [
        { en: 'I’ve been meaning to get in touch', vi: 'Tôi đã định liên lạc từ lâu' },
        { en: 'leave the date open', vi: 'chưa ấn định ngày cụ thể' },
      ],
    },
  },
  {
    id: 'hotel',
    title: 'Checking in at a hotel',
    category: 'Du lịch',
    description: 'Xác nhận đặt phòng và thương lượng yêu cầu đặc biệt.',
    goal: 'Nêu thông tin đặt phòng, hỏi dịch vụ và xử lý thay đổi.',
    Beginner: {
      audio: 'Welcome! Your room is on the third floor. Breakfast starts at seven in the morning.',
      listening: [
        'What floor is your room on?',
        'The third floor',
        'The seventh floor',
        'The first floor',
      ],
      passage:
        'Please return your room key to reception before eleven on the day you leave. You can leave your bags with us.',
      reading: ['What must you return?', 'Your room key', 'Your bags', 'Your passport'],
      prompt: 'Viết câu giới thiệu tên đặt phòng và hỏi giờ ăn sáng.',
      sample: 'I have a reservation under the name Minh. What time is breakfast?',
      phrases: [
        { en: 'on the third floor', vi: 'ở tầng ba' },
        { en: 'leave your bags with us', vi: 'gửi hành lý ở chỗ chúng tôi' },
      ],
    },
    Intermediate: {
      audio:
        'Your room won’t be ready until three. You’re welcome to leave your luggage here and use the pool while you wait. Please keep your valuables with you.',
      listening: [
        'What can you do before check-in?',
        'Use the pool',
        'Enter your room now',
        'Leave valuables at the pool',
      ],
      passage:
        'Late checkout is available until two for an additional fee. Guests who only need luggage storage can use the front desk free of charge until eight in the evening.',
      reading: [
        'Which service is free until eight?',
        'Luggage storage',
        'Late checkout',
        'An extra night',
      ],
      prompt: 'Hỏi giá trả phòng muộn và xác nhận có thể gửi hành lý đến 7 giờ tối.',
      sample:
        'Could you tell me how much late checkout costs? If I leave at the usual time, can I store my luggage here until seven this evening?',
      phrases: [
        { en: 'keep your valuables with you', vi: 'giữ đồ có giá trị bên mình' },
        { en: 'for an additional fee', vi: 'với một khoản phí bổ sung' },
      ],
    },
    Advanced: {
      audio:
        'I’m afraid the courtyard room you requested is unavailable tonight. We can move you tomorrow or offer a street-facing suite for the entire stay. The suite has double glazing, although you may still hear some traffic.',
      listening: [
        'What is the drawback of choosing the suite?',
        'Possible noise from the street',
        'Moving rooms every day',
        'An extra night’s charge',
      ],
      passage:
        'Room preferences are subject to availability unless confirmed in writing. Our records show that a courtyard room was guaranteed in your confirmation email. Please present it to the duty manager to discuss alternatives.',
      reading: [
        'Why is the confirmation email important?',
        'It documents a room guarantee',
        'It waives every hotel fee',
        'It confirms a shorter stay',
      ],
      prompt:
        'Viết yêu cầu đổi phòng lịch sự dựa trên email xác nhận. Nêu lý do cần yên tĩnh và một phương án bạn chấp nhận.',
      sample:
        'My confirmation email guarantees a courtyard room. As I have an early presentation, a quiet night matters to me. Would it be possible to stay in a room away from the street tonight and move to the courtyard tomorrow?',
      phrases: [
        { en: 'for the entire stay', vi: 'trong suốt thời gian lưu trú' },
        { en: 'subject to availability', vi: 'tùy tình trạng còn chỗ' },
      ],
    },
  },
  {
    id: 'refund',
    title: 'Requesting a refund',
    category: 'Xử lý sự cố',
    description: 'Trao đổi về sản phẩm bị lỗi và yêu cầu hoàn tiền.',
    goal: 'Nêu vấn đề, cung cấp bằng chứng và xác nhận bước tiếp theo.',
    Beginner: {
      audio: 'I bought this blue shirt yesterday. It’s too small. Do you have a larger size?',
      listening: [
        'What is wrong with the shirt?',
        'It is too small',
        'It is the wrong color',
        'It is too big',
      ],
      passage:
        'Bring the shirt and your receipt to the store. The returns desk is next to the main door.',
      reading: ['What do you need with the shirt?', 'Your receipt', 'A shopping list', 'Another shirt'],
      prompt: 'Nhắn cho cửa hàng để xin đổi một món đồ quá nhỏ.',
      sample: 'This shirt is too small for me. Can I exchange it for a larger size?',
      phrases: [
        { en: 'a larger size', vi: 'một cỡ lớn hơn' },
        { en: 'the returns desk', vi: 'quầy đổi trả' },
      ],
    },
    Intermediate: {
      audio:
        'I ordered a pair of headphones last week. The left side stopped working after two days. I tried them on another device, but the problem was exactly the same.',
      listening: [
        'What did the customer try?',
        'Connecting to a different device',
        'Ordering another pair',
        'Replacing the left side',
      ],
      passage:
        'To request a refund, send us your order number and a short description of the fault. We will email you a return label within two working days. Please wait for that label before shipping the item.',
      reading: [
        'When should you send the item back?',
        'After receiving the label',
        'As soon as you notice a fault',
        'Before sending your order number',
      ],
      prompt: 'Gửi yêu cầu hoàn tiền, nêu mã đơn giả định, lỗi đã gặp và cách bạn kiểm tra.',
      sample:
        'I’d like a refund for order H204. The left side of my headphones stopped working after two days. I tested them on another device and had the same issue. Could you send me a return label?',
      phrases: [
        { en: 'stopped working', vi: 'ngừng hoạt động' },
        { en: 'a return label', vi: 'nhãn vận chuyển để trả hàng' },
      ],
    },
    Advanced: {
      audio:
        'I appreciate the offer of store credit, but this is the second replacement with the same fault. Given the time I’ve spent arranging returns, I’d prefer a refund to my original payment method.',
      listening: [
        'Why is the customer turning down store credit?',
        'The same defect has recurred',
        'The card has expired',
        'The shipment never arrived',
      ],
      passage:
        'Once our warehouse confirms receipt, we will issue a refund within three working days. Your bank may take up to five additional working days to post the funds. We will cover standard return shipping but cannot reimburse express upgrades.',
      reading: [
        'Which cost remains with the customer?',
        'The extra charge for express shipping',
        'Standard return shipping',
        'The warehouse inspection fee',
      ],
      prompt:
        'Từ chối đề nghị nhận tín dụng cửa hàng một cách lịch sự. Yêu cầu hoàn về thẻ cũ và xác nhận thời hạn xử lý.',
      sample:
        'Thank you for offering store credit. As the replacement has developed the same fault, I’d prefer a refund to my original card. Could you confirm when the warehouse receives the return and when I should expect the funds?',
      phrases: [
        { en: 'store credit', vi: 'khoản tiền chỉ dùng tại cửa hàng' },
        { en: 'original payment method', vi: 'phương thức thanh toán ban đầu' },
      ],
    },
  },
  ...additionalUnits,
]

export const topics: Topic[] = units.map(({ id, title, category, description, goal }) => ({
  id,
  title,
  category,
  description,
  goal,
}))

export function material(id: string, level: Level): Stage {
  const unit = units.find((item) => item.id === id)
  if (!unit) throw new Error('Không tìm thấy bài học này.')
  return unit[level]
}
