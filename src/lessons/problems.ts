import type { TopicUnit } from './additions'

export const problems: TopicUnit[] = [
  {
    id: 'lost',
    title: 'A bag left on the bus',
    category: 'Xử lý sự cố',
    description: 'Tìm túi bỏ quên trên xe buýt và hẹn nhận lại đồ thất lạc.',
    goal: 'Mô tả đặc điểm riêng của đồ bị mất và xác nhận cách nhận lại.',
    Beginner: {
      audio: "I left my bag on the bus this morning. It's a blue backpack with a yellow star on the front.",
      listening: ['What is on the backpack?', 'A yellow star', 'A blue flower', 'A red heart'],
      passage: 'We found a blue bag on bus six. You can pick it up at the station after lunch. Ask for Kim.',
      reading: ['When can you get the bag?', 'After lunch', 'Before breakfast', 'During lunch'],
      prompt: 'Báo với nhà xe rằng bạn quên ba lô trên xe buýt số 6 và mô tả chiếc ba lô.',
      sample: 'I left my bag on bus six. It is a blue backpack with a yellow star.',
      phrases: [
        ['left my bag', 'để quên túi của mình', 'lɛft maɪ bæɡ', 'I left my bag in the taxi.', 'Tôi để quên túi trên taxi.'],
        ['pick it up', 'đến lấy lại', 'pɪk ɪt ʌp', 'Can I pick it up tomorrow?', 'Ngày mai tôi đến lấy được không?'],
      ],
    },
    Intermediate: {
      audio: "We have two backpacks that match your description. Could you tell me what's in the front pocket? That would help us tell them apart.",
      listening: ['Why does the clerk ask about the pocket?', 'To identify the right bag', 'To check for damage', 'To estimate the value'],
      passage: 'Lost and found closes at six. If you need someone to collect an item on your behalf, email us their full name and your claim number before they arrive.',
      reading: ['What should you send if a friend collects the bag?', 'Their full name and your claim number', 'A photo of the bag and your ticket', 'Your address and their phone number'],
      prompt: 'Nêu một món đồ trong ngăn trước để nhân viên nhận ra túi và hỏi xem bạn mình có thể đến lấy thay không.',
      sample: 'There is a silver pen in the front pocket. Can my friend collect the bag on my behalf?',
      phrases: [
        ['tell them apart', 'phân biệt chúng', 'tɛl ðəm əˈpɑɹt', 'The bags look alike, but the tags help me tell them apart.', 'Hai chiếc túi trông giống nhau, nhưng nhờ có thẻ tên mà tôi phân biệt được.'],
        ['on your behalf', 'thay mặt bạn', 'ɑn jʊɹ bɪˈhæf', 'I can call the station on your behalf.', 'Tôi có thể gọi cho nhà ga thay bạn.'],
      ],
    },
    Advanced: {
      audio: "The driver turned in a backpack just before the depot closed. The tag is missing, so we can't release it on the strength of a name alone. A photo showing a distinctive mark would help.",
      listening: ['What makes the name insufficient as proof?', 'The bag no longer has its tag', 'Another passenger has the same name', 'The driver forgot to file a report'],
      passage: 'Unclaimed items are sent to central storage on Friday. If you have already submitted proof of ownership, the depot will hold the item until your claim has been reviewed, even if that takes us into next week.',
      reading: ['Which bag will stay at the depot over the weekend?', 'One with evidence awaiting review', 'One reported missing by phone only', 'One with no claim on file'],
      prompt: 'Giải thích một chi tiết trong ảnh giúp xác nhận túi là của bạn. Đề nghị nhà xe giữ túi trong lúc xét hồ sơ.',
      sample: 'The attached photo shows a patch I sewed over a tear near the zipper. Would that count as proof of ownership? I would appreciate it if you could hold the bag at the depot while you review my claim.',
      phrases: [
        ['a distinctive mark', 'một dấu hiệu dễ nhận ra', 'ə dɪˈstɪŋktɪv mɑɹk', 'A paint stain left a distinctive mark on the strap.', 'Vết sơn để lại một dấu hiệu dễ nhận ra trên quai túi.'],
        ['proof of ownership', 'bằng chứng sở hữu', 'pɹuf əv ˈoʊnɚʃɪp', 'Will a receipt count as proof of ownership?', 'Hóa đơn có được xem là bằng chứng sở hữu không?'],
      ],
    },
  },
  {
    id: 'repair',
    title: 'Booking a repair',
    category: 'Xử lý sự cố',
    description: 'Báo máy giặt bị hỏng, hẹn thợ và hỏi rõ chi phí sửa chữa.',
    goal: 'Mô tả sự cố, chọn lịch sửa và thống nhất khoản phí cần trả.',
    Beginner: {
      audio: "My washing machine makes a loud noise. It stops after five minutes. Can you send someone today?",
      listening: ['When does the machine stop?', 'After five minutes', 'After an hour', 'As soon as it starts'],
      passage: 'Your repair visit is booked for Tuesday. Our technician will arrive between two and four in the afternoon. Please be at home.',
      reading: ['When should you be home?', 'Tuesday afternoon', 'Tuesday morning', 'Thursday afternoon'],
      prompt: 'Báo máy giặt phát ra tiếng ồn lớn và hỏi xem hôm nay có thợ đến được không.',
      sample: 'My washing machine makes a loud noise. Could you send someone today?',
      phrases: [
        ['a loud noise', 'một tiếng động lớn', 'ə laʊd nɔɪz', 'I heard a loud noise in the kitchen.', 'Tôi nghe thấy một tiếng động lớn trong bếp.'],
        ['send someone', 'cử người đến', 'sɛnd ˈsʌmwʌn', 'Could you send someone to check the door?', 'Anh có thể cử người đến kiểm tra cửa được không?'],
      ],
    },
    Intermediate: {
      audio: "We've had a cancellation, so an earlier slot just opened up for this afternoon. If you're still at work, we can stick with the original appointment tomorrow morning.",
      listening: ['Why can the technician come today?', 'Another customer canceled', 'The repair will take less time', 'The shop is staying open late'],
      passage: 'The visit fee covers the first thirty minutes of work. Parts cost extra. Before the technician fits a new part, we will text you the price and wait for your approval.',
      reading: ['What requires the customer’s approval?', 'Installing a new part', 'Sending a price by text', 'Inspecting the machine'],
      prompt: 'Từ chối lịch sớm hơn vì bạn còn ở chỗ làm. Xác nhận lịch cũ và hỏi giá linh kiện.',
      sample: "Thanks for offering an earlier slot, but I'm still at work. Can we stick with tomorrow morning? How much will the new part cost?",
      phrases: [
        ['an earlier slot', 'một khung giờ sớm hơn', 'ən ˈɝliɚ slɑt', 'Let me know if an earlier slot opens up.', 'Báo cho tôi nếu có khung giờ sớm hơn nhé.'],
        ['parts cost extra', 'linh kiện tính phí riêng', 'pɑɹts kɔst ˈɛkstɹə', 'The mechanic said that parts cost extra.', 'Thợ sửa máy nói linh kiện được tính phí riêng.'],
      ],
    },
    Advanced: {
      audio: "We were able to reproduce the fault, but only with a full load. The motor is still under warranty. The manufacturer will cover the part, though you'll have to pay for labor.",
      listening: ['Which expense falls to the customer?', 'The work to fit the motor', 'The replacement motor itself', 'Shipping the motor back'],
      passage: 'Our quote includes installation and a test cycle. If the same fault recurs within thirty days, we will return at no additional cost. A visit for an unrelated issue will be billed separately.',
      reading: ['Which follow-up visit is included in the quote?', 'The same fault returns after two weeks', 'A different problem appears the next day', 'The same fault returns after two months'],
      prompt: 'Trước khi đồng ý sửa, hãy xác nhận khoản tiền công và đề nghị chạy thử với đầy tải. Giải thích lý do.',
      sample: 'As the motor is under warranty, could you confirm the total labor charge before I approve the quote? Since the fault only occurs with a full load, I would like the technician to test it under those conditions.',
      phrases: [
        ['under warranty', 'còn trong thời hạn bảo hành', 'ˈʌndɚ ˈwɔɹənti', 'Is the replacement pump still under warranty?', 'Máy bơm thay thế vẫn còn bảo hành chứ?'],
        ['at no additional cost', 'không phát sinh thêm chi phí', 'æt noʊ əˈdɪʃənəl kɔst', 'They fixed the leak at no additional cost.', 'Họ đã sửa chỗ rò rỉ mà không tính thêm phí.'],
      ],
    },
  },
]
