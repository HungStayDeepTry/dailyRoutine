import type { TopicUnit } from './additions'

export const interests: TopicUnit[] = [
  {
    id: 'study',
    title: 'A study routine that fits',
    category: 'Phát triển bản thân',
    description: 'Xếp lịch học tiếng Anh và tìm cách học đều khi đổi ca làm.',
    goal: 'Mô tả thói quen học, rủ bạn học cùng và thống nhất lịch dự phòng.',
    Beginner: {
      audio: 'I study English on the bus. I listen to a short story every morning.',
      listening: ['Where does the speaker study?', 'On the bus', 'At home', 'At school'],
      passage: 'Hi Sam! Can we study together on Friday? Bring your notebook. I have two copies of the story.',
      reading: ['What should Sam bring?', 'A notebook', 'Two books', 'A bus ticket'],
      prompt: 'Nhắn cho Sam biết bạn thường học gì trên xe buýt và rủ Sam học cùng vào thứ Sáu.',
      sample: 'I listen to English stories on the bus. Can we study together on Friday?',
      phrases: [
        ['on the bus', 'trên xe buýt', 'ɑn ðə bʌs', 'I read on the bus every day.', 'Ngày nào mình cũng đọc sách trên xe buýt.'],
        ['study together', 'học cùng nhau', 'ˈstʌdi təˈɡɛðɚ', 'Do you want to study together tonight?', 'Tối nay bạn có muốn học cùng mình không?'],
      ],
    },
    Intermediate: {
      audio:
        "I used to save all my homework for Sunday. Now I set aside twenty minutes each weekday so I can spend Sundays with my kids.",
      listening: ['Why did the speaker change the routine?', 'To free up Sundays for family', 'To study longer on Sundays', 'To help the kids with homework'],
      passage:
        'For homework this week, read one page before bed each night. On Friday, pair up with a classmate and take turns telling the story without looking at the book.',
      reading: ['What should partners do on Friday?', 'Retell the story from memory', 'Read a page aloud together', 'Write a new ending'],
      prompt: 'Đề xuất thời lượng ôn bài mỗi tối và rủ bạn cùng lớp thay phiên nhau kể lại câu chuyện vào thứ Sáu.',
      sample: "Let's set aside fifteen minutes each evening to review the story. On Friday, we can take turns telling it from memory.",
      phrases: [
        ['set aside', 'dành riêng ra', 'sɛt əˈsaɪd', 'I set aside an hour for writing each week.', 'Mỗi tuần mình dành riêng một tiếng để luyện viết.'],
        ['take turns', 'thay phiên nhau', 'teɪk tɝnz', 'We take turns asking questions.', 'Chúng mình thay phiên nhau đặt câu hỏi.'],
      ],
    },
    Advanced: {
      audio:
        "My shifts change on short notice, so a fixed study time rarely works. I tie my first lesson to a meal instead, even if breakfast happens to be at noon.",
      listening: ['What determines when the speaker studies?', 'The timing of a meal', 'The start of a shift', 'A reminder at noon'],
      passage:
        'If we both have the same evening off, we can practice in person. Otherwise, send me a voice note by Thursday evening. That gives me a day to reply before we meet our tutor on Saturday.',
      reading: ['Why is Thursday the cutoff for voice notes?', 'To leave time for a reply', 'To confirm the shift schedule', 'To let the tutor grade them on Friday'],
      prompt: 'Giải thích vì sao bạn khó học vào giờ cố định. Đề xuất một thói quen thay thế và cách luyện với bạn khi lệch ca.',
      sample:
        "My shifts can change on short notice, so I'm going to study over breakfast whenever that falls. If we can't meet in person, I'll send you a voice note by Thursday evening.",
      phrases: [
        ['on short notice', 'trong thời gian gấp', 'ɑn ʃɔɹt ˈnoʊtɪs', "It's hard to find a tutor on short notice.", 'Khó tìm được gia sư khi cần gấp như vậy.'],
        ['in person', 'trực tiếp', 'ɪn ˈpɝsən', 'We usually meet online but practice in person once a month.', 'Chúng mình thường gặp qua mạng nhưng mỗi tháng lại luyện trực tiếp một lần.'],
      ],
    },
  },
  {
    id: 'focus',
    title: 'Fewer distractions',
    category: 'Phát triển bản thân',
    description: 'Xử lý tiếng ồn, tin nhắn và những việc chen ngang lúc cần tập trung.',
    goal: 'Đề nghị giữ yên tĩnh và thỏa thuận cách liên lạc khi có việc gấp.',
    Beginner: {
      audio: "The music is too loud. Can you turn it down? I'm trying to read.",
      listening: ['What is making it hard to read?', 'Loud music', 'A phone call', 'A noisy fan'],
      passage: 'Please put your phone on silent in the quiet room. You can take calls in the hall.',
      reading: ['Where can you take a call?', 'In the hall', 'At your desk', 'In the quiet room'],
      prompt: 'Nói với bạn cùng phòng rằng bạn đang đọc sách và nhờ bạn ấy vặn nhỏ nhạc.',
      sample: "I'm trying to read. The music is a bit loud. Can you turn it down, please?",
      phrases: [
        ['turn it down', 'vặn nhỏ âm lượng', 'tɝn ɪt daʊn', 'I like this song, but could you turn it down a little?', 'Mình thích bài này, nhưng bạn vặn nhỏ một chút được không?'],
        ['put your phone on silent', 'để điện thoại ở chế độ im lặng', 'pʊt jɚ foʊn ɑn ˈsaɪlənt', 'Please put your phone on silent before class.', 'Bạn nhớ để điện thoại ở chế độ im lặng trước giờ học nhé.'],
      ],
    },
    Intermediate: {
      audio:
        "I lose my place every time a message pops up. Now I mute the group chat while I read and catch up on messages during my break.",
      listening: ['When does the speaker read messages now?', 'During a break', 'As soon as they arrive', 'After each paragraph'],
      passage:
        "Hey Lee, I'm working on my essay until three. If the delivery driver needs directions, please knock on my door. Everything else can wait until I'm done.",
      reading: ['When should Lee interrupt?', 'If a driver needs help finding the address', 'When a new message arrives', 'When the essay is ready to read'],
      prompt: 'Báo cho nhóm biết bạn sẽ tắt thông báo để viết bài đến ba giờ và nói khi nào bạn sẽ đọc tin nhắn.',
      sample: "I'm going to mute the group chat while I work on my essay. I'll catch up on messages when I take a break at three.",
      phrases: [
        ['lose my place', 'quên mình đang đọc đến đâu', 'luz maɪ pleɪs', 'If I look up, I lose my place.', 'Cứ ngẩng lên là mình quên đang đọc đến đâu.'],
        ['mute the group chat', 'tắt thông báo của nhóm chat', 'mjut ðə ɡɹup tʃæt', 'I mute the group chat during class.', 'Mình tắt thông báo của nhóm chat trong giờ học.'],
      ],
    },
    Advanced: {
      audio:
        "Even a quick question can throw me off when I'm editing. Before I switch tasks, I jot down the next change I was about to make so I can pick up where I left off.",
      listening: ['What does the speaker write down?', 'The next intended edit', 'How long each interruption lasts', 'Every question that comes in'],
      passage:
        'Please save routine questions for the afternoon check-in. If a problem prevents someone from continuing, call the person who can resolve it. A tight deadline alone does not justify an interruption.',
      reading: ['Which situation calls for an immediate phone call?', 'A teammate is unable to continue', 'A deadline is approaching', 'A routine question has gone unanswered all morning'],
      prompt: 'Đề xuất quy tắc tránh làm gián đoạn đồng đội. Nêu một ngoại lệ và cách bạn quay lại việc đang làm sau khi bị ngắt quãng.',
      sample:
        "Let's save routine questions for the afternoon unless someone is stuck. If I have to step away, I'll jot down my next edit so I can pick up where I left off.",
      phrases: [
        ['throw me off', 'làm mình mất tập trung', 'θɹoʊ mi ɔf', 'Sudden noises can throw me off during a recording.', 'Tiếng động bất ngờ có thể làm mình mất tập trung khi thu âm.'],
        ['pick up where I left off', 'tiếp tục từ chỗ mình dừng lại', 'pɪk ʌp wɛɹ aɪ lɛft ɔf', 'A bookmark helps me pick up where I left off.', 'Tấm đánh dấu sách giúp mình đọc tiếp từ chỗ đã dừng.'],
      ],
    },
  },
  {
    id: 'goals',
    title: 'Tracking a personal goal',
    category: 'Phát triển bản thân',
    description: 'Theo dõi quá trình tập đàn từ hợp âm đầu tiên đến một bài hoàn chỉnh.',
    goal: 'Báo tiến độ, nhận ra điểm còn vướng và điều chỉnh mục tiêu luyện tập.',
    Beginner: {
      audio: 'My goal is to learn four chords on the guitar. I can play two now.',
      listening: ['How many chords can the speaker play now?', 'Two', 'Four', 'One'],
      passage: 'Draw a star on your chart for each new chord you learn. Count the stars at the end of the week.',
      reading: ['When do you draw a star?', 'When you learn a new chord', 'Every time you practice', 'Only on Sunday'],
      prompt: 'Nói bạn muốn học bao nhiêu hợp âm và hiện đã chơi được bao nhiêu.',
      sample: 'My goal is to learn six chords. I can play three now.',
      phrases: [
        ['My goal is to', 'Mục tiêu của mình là', 'maɪ ɡoʊl ɪz tə', 'My goal is to play a whole song.', 'Mục tiêu của mình là chơi được trọn một bài.'],
        ['at the end of the week', 'vào cuối tuần', 'ət ði ɛnd əv ðə wik', "I'll check my progress at the end of the week.", 'Mình sẽ xem lại tiến độ vào cuối tuần.'],
      ],
    },
    Intermediate: {
      audio:
        'I record myself every Friday to keep track of my progress. This week I played the whole verse without stopping, but I still slow down at the chorus.',
      listening: ['Which part still causes trouble?', 'The chorus', 'The first note', 'The verse'],
      passage:
        'For our next lesson, play the last two bars of the verse and the first two of the chorus as a loop. Once you can play them smoothly three times in a row, try the whole song.',
      reading: ['What should happen before you try the whole song?', 'Play the transition smoothly three times in a row', 'Record three different songs', 'Learn a new verse'],
      prompt: 'Nhắn cho giáo viên biết bạn theo dõi tiến độ thế nào, phần nào đã chơi tốt và phần nào cần luyện thêm.',
      sample: 'I record myself on Fridays to keep track of my progress. I can play the verse smoothly now, but I need more practice switching to the chorus.',
      phrases: [
        ['keep track of my progress', 'theo dõi tiến độ của mình', 'kip tɹæk əv maɪ ˈpɹɑɡɹɛs', 'I use a chart to keep track of my progress.', 'Mình dùng biểu đồ để theo dõi tiến độ.'],
        ['three times in a row', 'ba lần liên tiếp', 'θɹi taɪmz ɪn ə ɹoʊ', 'Can you play that part three times in a row?', 'Bạn chơi đoạn đó ba lần liên tiếp được không?'],
      ],
    },
    Advanced: {
      audio:
        "I've doubled my practice time, yet my recordings sound much the same. Counting minutes gave me a false sense of progress because I kept rehearsing the parts I already knew.",
      listening: ['Why did the practice log give a misleading impression?', 'It rewarded time spent on familiar sections', 'It left out half the practice sessions', 'It measured only the hardest sections'],
      passage:
        'Starting this week, record one attempt at the bridge each Monday at a fixed tempo. Compare it with the previous take and count missed notes. Increase the tempo only after two consecutive error-free recordings.',
      reading: ['What would justify playing faster?', 'Two clean recordings in succession', 'One recording with fewer mistakes', 'Two extra sessions at the current tempo'],
      prompt: 'Giải thích vì sao số phút tập chưa phản ánh đúng tiến bộ. Đề xuất cách đo mới và điều kiện để tăng tốc độ.',
      sample:
        "Repeating easy sections gave me a false sense of progress. I'll count missed notes in the bridge at a fixed tempo and speed up only after two clean recordings in a row.",
      phrases: [
        ['a false sense of progress', 'cảm giác đang tiến bộ dù thực tế không phải vậy', 'ə fɔls sɛns əv ˈpɹɑɡɹɛs', 'Repeating the same quiz gave me a false sense of progress.', 'Làm đi làm lại một bài kiểm tra khiến mình tưởng là đã tiến bộ.'],
        ['at a fixed tempo', 'với tốc độ không đổi', 'ət ə fɪkst ˈtɛmpoʊ', 'Try playing the piece at a fixed tempo.', 'Bạn thử chơi bản nhạc với tốc độ không đổi nhé.'],
      ],
    },
  },
  {
    id: 'books',
    title: 'Joining a book club',
    category: 'Giải trí',
    description: 'Tham gia câu lạc bộ sách, tránh tiết lộ kết truyện và tranh luận về nhân vật.',
    goal: 'Trao đổi về phần đã đọc và dùng chi tiết trong truyện để bảo vệ ý kiến.',
    Beginner: {
      audio: 'Our book club meets on Tuesday evenings. We sit by the window in the library.',
      listening: ['When does the club meet?', 'On Tuesday evenings', 'On Tuesday mornings', 'On Thursday evenings'],
      passage: 'Welcome to the club! Please read the first chapter before we meet. You can borrow a copy at the front desk.',
      reading: ['How much should you read before the meeting?', 'The first chapter', 'The whole book', 'The first page'],
      prompt: 'Nhắn rằng bạn muốn tham gia câu lạc bộ sách và hỏi có thể mượn sách ở đâu.',
      sample: "I'd like to join the book club. Where can I borrow a copy?",
      phrases: [
        ['book club', 'câu lạc bộ sách', 'bʊk klʌb', 'My sister runs a book club.', 'Chị mình phụ trách một câu lạc bộ sách.'],
        ['borrow a copy', 'mượn một cuốn', 'ˈbɑɹoʊ ə ˈkɑpi', 'Can I borrow a copy of the novel?', 'Mình mượn một cuốn tiểu thuyết này được không?'],
      ],
    },
    Intermediate: {
      audio:
        "I'm only halfway through the book, so please don't give away the ending. I do want to talk about the letter that turns up in chapter five.",
      listening: ['What would the speaker like to discuss?', 'A letter in chapter five', 'The final twist', 'The opening paragraph'],
      passage:
        "Tonight we'll discuss the first six chapters until eight. After a short break, anyone who has finished the novel can stay to talk about the ending. Please keep spoilers out of the group chat.",
      reading: ['When can readers discuss the ending?', 'After the break at the meeting', 'In the group chat before eight', 'During the first part of the meeting'],
      prompt: 'Nói bạn mới đọc nửa cuốn, nhờ mọi người đừng tiết lộ đoạn kết và nêu một chi tiết bạn muốn bàn.',
      sample: "I'm halfway through the book, so please don't give away the ending. Why do you think the letter was hidden in the piano?",
      phrases: [
        ['halfway through the book', 'đọc được nửa cuốn sách', 'ˌhæfˈweɪ θɹu ðə bʊk', 'I was halfway through the book when I guessed the secret.', 'Đọc đến nửa cuốn thì mình đoán ra bí mật.'],
        ['give away the ending', 'tiết lộ kết truyện', 'ɡɪv əˈweɪ ði ˈɛndɪŋ', "The review doesn't give away the ending.", 'Bài đánh giá không tiết lộ kết truyện.'],
      ],
    },
    Advanced: {
      audio:
        "I took the narrator at her word until she described the night of the storm. She claims she never left the house, yet she knows exactly where the boat ran aground.",
      listening: ['What makes the speaker question the narrator?', 'Her detailed knowledge of an event outside', 'Her refusal to describe the weather', 'Her uncertainty about where the boat landed'],
      passage:
        "The map on the kitchen wall marks the spot where the boat struck the rocks. Before we jump to conclusions, remember that the final chapter leaves it unclear who drew the mark or when. — Maya",
      reading: ['Why does Maya urge caution?', 'The origin of the mark is uncertain', 'The map shows the wrong coastline', 'The narrator admits to drawing the mark'],
      prompt: 'Phản hồi ý kiến của Maya. Dùng chi tiết tấm bản đồ để đưa ra một cách lý giải khác và nêu điều bạn vẫn chưa chắc.',
      sample:
        "I agree we shouldn't jump to conclusions. Someone could have marked the map for her after the storm, which would explain her knowledge of the wreck. I'm still unsure when she first saw it.",
      phrases: [
        ['took the narrator at her word', 'tin lời người kể chuyện', 'tʊk ðə ˈnɛɹeɪtɚ ət hɚ wɝd', 'At first, I took the narrator at her word about the missing key.', 'Lúc đầu mình tin lời người kể chuyện về chiếc chìa khóa bị mất.'],
        ['jump to conclusions', 'vội kết luận', 'dʒʌmp tə kənˈkluʒənz', "Let's hear both sides before we jump to conclusions.", 'Hãy nghe cả hai phía trước khi vội kết luận.'],
      ],
    },
  },
  {
    id: 'games',
    title: 'Board game night',
    category: 'Giải trí',
    description: 'Rủ bạn chơi board game, giải thích luật và phân xử một lượt chơi gây tranh cãi.',
    goal: 'Hướng dẫn người mới và đề xuất cách xử lý công bằng khi luật chưa rõ.',
    Beginner: {
      audio: "It's your turn. Roll the dice and move your piece.",
      listening: ['What should you do before moving?', 'Roll the dice', 'Draw a card', 'Change seats'],
      passage: 'Game night starts at seven. Pick a color and put your piece on the first square. The youngest player goes first.',
      reading: ['Who starts the game?', 'The youngest player', 'The host', 'The first person to arrive'],
      prompt: 'Báo cho bạn biết đã đến lượt bạn ấy và hướng dẫn hai bước cần làm.',
      sample: "It's your turn. Roll the dice, then move your piece.",
      phrases: [
        ['your turn', 'lượt của bạn', 'jɚ tɝn', 'Is it your turn or mine?', 'Đến lượt bạn hay lượt mình rồi?'],
        ['move your piece', 'di chuyển quân của bạn', 'muv jɚ pis', 'You can move your piece two spaces.', 'Bạn có thể đi quân của mình hai ô.'],
      ],
    },
    Intermediate: {
      audio:
        "We've got two new players tonight. Let's play a practice round without keeping score so everyone can try trading cards.",
      listening: ['Why play a practice round?', 'To let newcomers try trading cards', 'To decide who keeps score', 'To choose the winning team'],
      passage:
        'You may trade one card with another player at the start of your turn. Once you draw a card from the pile, you have to wait until your next turn to trade.',
      reading: ['What happens if you draw first?', 'You must wait a turn to trade', 'You can trade two cards', 'You have to return the card'],
      prompt: 'Đề nghị chơi thử một lượt không tính điểm rồi giải thích cho người mới khi nào được đổi bài.',
      sample: "Let's play a practice round without keeping score. You can trade one card at the start of your turn, before you draw.",
      phrases: [
        ['a practice round', 'một vòng chơi thử', 'ə ˈpɹæktɪs ɹaʊnd', 'Can we start with a practice round?', 'Mình chơi thử một vòng trước được không?'],
        ['without keeping score', 'không tính điểm', 'wɪˈðaʊt ˈkipɪŋ skɔɹ', 'We played for an hour without keeping score.', 'Bọn mình chơi suốt một tiếng mà không tính điểm.'],
      ],
    },
    Advanced: {
      audio:
        "The rulebook says you can undo a move before the next player acts. It doesn't say whether revealing a hidden card counts as an action, and that could change the outcome.",
      listening: ['What is open to interpretation?', 'Whether showing a hidden card counts as acting', 'Whether players can ever reverse a move', 'Which player made the last move'],
      passage:
        "I suggest we let the last move stand because everyone has now seen the card. For future rounds, let's agree on a house rule that a move becomes final as soon as new information is revealed.",
      reading: ['Under the proposed rule, when is a move final?', 'When players learn something new', 'When the next round starts', 'When the score is announced'],
      prompt: 'Nêu ý kiến về việc có nên cho đi lại nước vừa rồi sau khi lộ bài. Giải thích lý do và đề xuất luật cho những vòng sau.',
      sample:
        "I wouldn't let anyone undo a move once the card is visible. That would give them an unfair advantage. Let's make it a house rule that revealing new information ends the chance to take a move back.",
      phrases: [
        ['undo a move', 'đi lại một nước vừa đi', 'ʌnˈdu ə muv', 'Can I undo a move if I picked up the wrong piece?', 'Mình đi lại được không nếu vừa cầm nhầm quân?'],
        ['a house rule', 'một luật riêng do nhóm đặt ra', 'ə haʊs ɹul', 'We have a house rule that the winner sets up the next game.', 'Nhóm mình có luật riêng là người thắng sẽ bày bàn cho ván sau.'],
      ],
    },
  },
  {
    id: 'photos',
    title: 'Sharing a photo album',
    category: 'Công nghệ',
    description: 'Sắp xếp ảnh sau chuyến đi, chia sẻ album và kiểm soát ai được xem.',
    goal: 'Hướng dẫn chọn ảnh, phân quyền truy cập và xử lý khi chia sẻ nhầm.',
    Beginner: {
      audio: 'I put the beach photos in a new album. I can send you the link tonight.',
      listening: ['Which photos are in the new album?', 'Beach photos', 'Birthday photos', 'School photos'],
      passage: 'Hi Ben! Open the album and tap the heart under your favorite photo. I want to print one for Grandma.',
      reading: ['How should Ben choose a photo?', 'Tap the heart', 'Write a comment', 'Send an email'],
      prompt: 'Nói bạn đã tạo album ảnh đi biển và cho biết khi nào bạn sẽ gửi đường dẫn.',
      sample: "I made a new album for our beach photos. I'll send you the link tonight.",
      phrases: [
        ['a new album', 'một album mới', 'ə nu ˈælbəm', 'I made a new album for our trip.', 'Mình đã tạo một album mới cho chuyến đi.'],
        ['send you the link', 'gửi đường dẫn cho bạn', 'sɛnd ju ðə lɪŋk', "Can I send you the link by email?", 'Mình gửi đường dẫn cho bạn qua email được không?'],
      ],
    },
    Intermediate: {
      audio:
        'Before you upload the pictures, sort them by date and leave out any duplicates. We only need one copy of each group photo.',
      listening: ['Which pictures should stay out of the album?', 'Duplicate shots', 'All group photos', 'Photos from the first day'],
      passage:
        'Everyone in the group can add trip photos until Friday evening. On Saturday the album switches to view-only mode. Send any late additions directly to Mina.',
      reading: ['How can you add a picture on Saturday?', 'Send it to Mina', 'Upload it to the album yourself', 'Post it as a comment'],
      prompt: 'Dặn nhóm sắp xếp ảnh theo ngày, bỏ ảnh trùng và gửi ảnh trực tiếp cho Mina nếu lỡ hạn tối thứ Sáu.',
      sample: 'Please sort them by date and leave out any duplicates. If you miss the Friday evening deadline, send your photos directly to Mina.',
      phrases: [
        ['sort them by date', 'sắp xếp chúng theo ngày', 'sɔɹt ðəm baɪ deɪt', 'Select the files and sort them by date.', 'Chọn các tệp rồi sắp xếp theo ngày.'],
        ['leave out any duplicates', 'bỏ qua những bản trùng nhau', 'liv aʊt ˈɛni ˈduplɪkəts', 'When you copy the photos, leave out any duplicates.', 'Khi chép ảnh, bạn nhớ bỏ qua những ảnh trùng nhau.'],
      ],
    },
    Advanced: {
      audio:
        "I accidentally shared the album with the entire club instead of the trip organizers. I've disabled the link, but that won't erase any copies people have already saved.",
      listening: ['What is still a concern after disabling the link?', 'People may have saved copies', 'The album has been permanently deleted', 'The link still works for all club members'],
      passage:
        'Please restrict access to the trip organizers for now. Before we publish the highlights, get permission from everyone pictured. If anyone declines, choose a different shot for the public album.',
      reading: ['What should happen if someone declines permission?', 'Select another photo', 'Publish the same shot without names', 'Give the whole club temporary access'],
      prompt: 'Nhắn cho ban tổ chức về việc gửi nhầm album. Nêu biện pháp đã làm, giới hạn của biện pháp đó và cách xin phép trước khi đăng ảnh.',
      sample:
        "I sent the link to the whole club by mistake. I've disabled it, though saved copies may still exist. I'll restrict access to the organizers and get permission from everyone pictured before posting any highlights.",
      phrases: [
        ['restrict access to', 'giới hạn quyền truy cập cho', 'ɹɪˈstɹɪkt ˈækˌsɛs tə', 'Can we restrict access to team members?', 'Mình có thể giới hạn quyền truy cập cho thành viên trong nhóm không?'],
        ['get permission from', 'xin phép', 'ɡɛt pɚˈmɪʃən fɹəm', 'Please get permission from the photographer before sharing this image.', 'Hãy xin phép người chụp trước khi chia sẻ ảnh này.'],
      ],
    },
  },
]
