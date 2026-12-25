import { deck } from './cards.js'

// Each theme is a reading lens, with a relationship, work, money and reflection prompt.
const themes = {
  A: [
    'khởi đầu',
    'Một lời mời nhỏ sẽ giúp bạn biết người kia có muốn tiến gần hơn.',
    'Thử làm bản đầu tiên thật gọn trước khi nghĩ đến kết quả cuối.',
    'Nếu định thử điều mới, hãy xác định trước khoản bạn thoải mái dành cho nó.',
    'Thử một điều bạn tò mò trong 15 phút.',
  ],
  B: [
    'hành động',
    'Nói điều bạn muốn bằng một lời đề nghị cụ thể để người kia dễ đáp lại.',
    'Dành khoảng tập trung đầu tiên trong ngày cho việc có sức ảnh hưởng lớn nhất.',
    'Chọn một khoản đã trì hoãn và kiểm tra thời hạn của nó.',
    'Chọn đúng một việc và làm ngay bước đầu tiên.',
  ],
  C: [
    'lắng nghe',
    'Thử nghe hết câu chuyện mà chưa vội đưa ra cách giải quyết.',
    'Ghi lại linh cảm về một điểm chưa ổn và tìm cách kiểm chứng nó.',
    'Trước một món đồ hấp dẫn, thử gọi tên cảm xúc đang thôi thúc bạn.',
    'Đặt điện thoại xuống vài phút và viết điều đầu tiên hiện lên trong đầu.',
  ],
  D: [
    'chăm sóc',
    'Một câu hỏi chân thành về ngày hôm nay có thể đem lại sự an ủi.',
    'Sắp xếp một góc làm việc để khi ngồi xuống bạn thấy dễ thở hơn.',
    'Nhìn lại khoản chi nào thực sự giúp cuộc sống thường ngày dễ chịu hơn.',
    'Làm một việc nhỏ bạn vẫn hay làm cho người khác, lần này dành cho mình.',
  ],
  E: [
    'nền tảng',
    'Thống nhất một điều cả hai có thể đều đặn làm cho nhau.',
    'Chia mục tiêu thành các mốc rõ ràng và xác định ai phụ trách từng mốc.',
    'Ghi lại những khoản cố định cần có trước kỳ thanh toán tới.',
    'Viết ra ba điều quan trọng theo thứ tự và bảo vệ thời gian cho điều đầu tiên.',
  ],
  F: [
    'thích nghi',
    'Cho người kia cơ hội nói xem nhu cầu của họ đã thay đổi ra sao.',
    'Giữ mục tiêu nhưng thử một cách làm khác ở khâu đang bế tắc.',
    'Xem lại một khoản định kỳ không còn phù hợp với nhịp sống của bạn.',
    'Đổi một chi tiết trong thói quen và quan sát sự khác biệt.',
  ],
  G: [
    'sáng tỏ',
    'Hỏi lại điều mình chưa hiểu thay vì đoán ý qua một tin nhắn ngắn.',
    'Tách điều có bằng chứng khỏi điều mới chỉ là giả định.',
    'Đọc lại chi phí đi kèm và điều kiện trước khi đồng ý.',
    'Chia tờ giấy làm hai cột, điều mình biết và điều mình đang đoán.',
  ],
  H: [
    'ranh giới',
    'Bạn có thể quan tâm đến một người mà vẫn giữ thời gian riêng.',
    'Nêu rõ giới hạn thời gian trước khi nhận thêm việc.',
    'Phân biệt khoản muốn tự nguyện chia sẻ với khoản khiến bạn thấy bị ép buộc.',
    'Thử nói một lời từ chối ngắn gọn và tử tế.',
  ],
  I: [
    'kết nối',
    'Chia sẻ một mong muốn của mình rồi dành chỗ để nghe mong muốn của họ.',
    'Tìm người có thế mạnh bổ sung cho phần việc bạn đang gặp khó.',
    'Nếu có khoản dùng chung, hãy làm rõ cách chia sao cho cả hai thấy công bằng.',
    'Nhắn cho một người bạn muốn cùng chia sẻ niềm vui hoặc khó khăn.',
  ],
  J: [
    'đối thoại',
    'Bắt đầu từ cảm giác của bạn thay vì gán động cơ cho người kia.',
    'Để mỗi bên nói mục tiêu của mình trước khi so sánh phương án.',
    'Nói rõ kỳ vọng về tiền bạc trước một kế hoạch chung.',
    'Hỏi người đối diện xem bạn đã hiểu đúng ý họ chưa.',
  ],
  K: [
    'kiên trì',
    'Giữ một lời hứa nhỏ là cách bồi đắp sự tin tưởng qua thời gian.',
    'Đừng đánh giá cả hành trình chỉ bằng một buổi làm việc khó khăn.',
    'Xem lại tiến bộ từng tuần thay vì chỉ nhìn vào một ngày bất thường.',
    'Hoàn thành phần nhỏ nhất mà bạn có thể lặp lại vào ngày mai.',
  ],
  L: [
    'học hỏi',
    'Hỏi người thân điều gì giúp họ cảm nhận được sự quan tâm.',
    'Xin một góp ý cụ thể về kỹ năng bạn đang muốn cải thiện.',
    'Tìm hiểu một thuật ngữ chưa rõ trên hóa đơn hoặc hợp đồng.',
    'Ghi lại một điều mới học được và áp dụng nó vào một việc thật.',
  ],
  M: [
    'buông bỏ',
    'Để câu chuyện cũ ở đúng thời điểm của nó khi bắt đầu cuộc trò chuyện mới.',
    'Xác định việc nào có thể kết thúc mà vẫn giữ được phần giá trị đã tạo ra.',
    'Rà lại dịch vụ đã lâu không dùng nhưng vẫn trả tiền.',
    'Gạch khỏi danh sách một việc không còn ý nghĩa với bạn.',
  ],
  N: [
    'cân bằng',
    'Tìm một nhịp gặp gỡ cho phép cả hai có đủ thời gian riêng.',
    'Xen một khoảng nghỉ ngắn giữa hai nhiệm vụ cần nhiều tập trung.',
    'Đối chiếu chi phí thiết yếu với phần dành cho niềm vui trong tháng.',
    'Điều chỉnh lịch hôm nay để có một khoảng trống sau việc khó nhất.',
  ],
  O: [
    'niềm vui',
    'Nói rõ một điều bạn trân trọng ở người vẫn thường bên cạnh mình.',
    'Chia sẻ một kết quả tốt và ghi nhận người đã hỗ trợ.',
    'Tìm một niềm vui nhỏ phù hợp với khoản đã dành cho bản thân.',
    'Ghi lại một khoảnh khắc đẹp trước khi ngày hôm nay kết thúc.',
  ],
  P: [
    'nghỉ ngơi',
    'Nếu cả hai đang căng thẳng, hẹn một lúc bình tĩnh hơn để nói tiếp.',
    'Đặt một mốc xem lại vấn đề sau khi đã nghỉ ngơi.',
    'Cho mình thêm một đêm suy nghĩ trước món đồ không cấp thiết.',
    'Dành mười phút không thông báo, không màn hình và không thêm nhiệm vụ.',
  ],
  Q: [
    'thành quả',
    'Nhìn lại một khó khăn hai người đã cùng nhau đi qua.',
    'Lưu lại bài học và những gì có thể dùng tiếp từ dự án vừa kết thúc.',
    'So sánh kết quả hiện tại với mục tiêu ban đầu của chính bạn.',
    'Kể tên một điều từng rất khó mà giờ bạn đã có thể tự làm.',
  ],
  T: [
    'trách nhiệm',
    'Nếu lỡ lời, hãy xin lỗi về hành động cụ thể và hỏi cách bù đắp.',
    'Chủ động cập nhật tiến độ thực tế với người đang chờ kết quả.',
    'Kiểm tra lại con số và các cam kết được ghi trong thỏa thuận.',
    'Chọn một lời hứa còn dang dở và xác định lúc có thể hoàn thành.',
  ],
}
const short = ['Hiện tại', 'Thử thách', 'Điểm tựa', 'Lời khuyên', 'Hướng đi']
const long = [
  'Hiện tại',
  'Thử thách',
  'Gốc rễ',
  'Quá khứ',
  'Mong muốn',
  'Sắp tới',
  'Bản thân',
  'Xung quanh',
  'Nỗi niềm',
  'Hướng đi',
]
export const positions = (n) => (n === 5 ? short : long)

export function interpret({ id, reversed }) {
  const { name, en, keyword, modes, up, down } = deck[id]
  const mode = modes[+reversed]
  const [theme, ...notes] = themes[mode]
  return {
    name,
    en,
    reversed,
    mode,
    theme,
    keyword: keyword + ' · ' + theme,
    meaning: reversed ? down : up,
    notes,
  }
}

export function summary(spread) {
  const cards = spread.map(interpret)
  const counts = new Map()
  for (const c of cards) counts.set(c.mode, (counts.get(c.mode) || 0) + 1)
  const [mode, total] = [...counts].sort((a, b) => b[1] - a[1])[0]
  const dominant = cards.filter((c) => c.mode === mode)
  const [first, challenge] = cards,
    last = cards.at(-1)
  const label = (c) => c.name + (c.reversed ? ' (ngược)' : '')
  const allies = new Intl.ListFormat('vi', { type: 'conjunction' }).format(
    dominant.map(label),
  )
  const title =
    total > 1
      ? 'Chủ đề chính · ' + themes[mode][0]
      : 'Từ ' + first.theme + ' đến ' + last.theme
  const main =
    total > 1
      ? `Trong ${cards.length} lá hôm nay, ${total} lá cùng gợi chủ đề ${themes[mode][0]}. Khi đọc ${allies} cùng nhau, Quyền có thể bắt đầu từ gợi ý này. ${dominant[0].notes[3]}`
      : `Mỗi lá gợi một khía cạnh khác nhau. Ở vị trí hiện tại, ${label(first)} nhắc Quyền chú ý đến chủ đề ${first.theme}. ${first.meaning}`
  const partner = cards[cards.length === 5 ? 2 : 7]
  const advice = cards[cards.length === 5 ? 3 : 6]
  const contrast =
    challenge.mode === partner.mode
      ? 'Cũng với chủ đề này,'
      : 'Để cân bằng điều đó,'
  return [
    [title, main],
    [
      'Điều cần lưu tâm',
      `${label(challenge)} nằm ở vị trí thử thách. ${challenge.meaning} ${contrast} ${label(partner)} gợi ý một cách ứng xử. ${partner.notes[3]}`,
    ],
    [
      'Hướng đi hôm nay',
      `${label(last)} khép lại trải bài. ${last.meaning} Gợi ý từ ${label(advice)} là ${advice.notes[3][0].toLocaleLowerCase('vi') + advice.notes[3].slice(1)}`,
    ],
  ]
}
