// Dữ liệu phục vụ buổi thực hành đầu tiên, tách khỏi kho chính.
export function initial(demo) {
  const nodes = [],
    questions = []
  for (let g = 6; g <= 12; g++)
    nodes.push({ id: 'g' + g, parent: null, name: 'Lớp ' + g, desc: '' })
  function topic(g, path, desc, level, count, type, make) {
    let parent = 'g' + g
    for (const name of path.split('/')) {
      const old = nodes.find((n) => n.parent === parent && n.name === name)
      if (old) parent = old.id
      else {
        const id = 'n' + (nodes.length + 1)
        nodes.push({ id, name, parent, desc: '' })
        parent = id
      }
    }
    nodes.find((n) => n.id === parent).desc = desc
    if (!demo) return
    for (let i = 0; i < count; i++) {
      const x = i + 2,
        [text, key, solution] = make(x)
      const options = [],
        position = (x * 3 + g) % 4
      if (type === 'mc') for (let j = 0; j < 4; j++) options.push(String(key + j - position))
      questions.push({
        id: 'Q' + String(questions.length + 1).padStart(4, '0'),
        node: parent,
        text,
        type,
        level,
        options,
        answer: type === 'mc' ? 'ABCD'[position] : String(key),
        solution,
        source: 'Bài tập mẫu MathBank',
        rights: true,
        state: i === count - 1 ? 'draft' : 'approved',
      })
    }
  }
  const add = topic
  add(
    6,
    'Số học/Số tự nhiên/Ước chung lớn nhất',
    'Tìm ƯCLN của hai số tự nhiên',
    0,
    7,
    'mc',
    (x) => [
      `Tìm ước chung lớn nhất của $${4 * x}$ và $${7 * x}$.`,
      x,
      `Ta có $${4 * x}=4\\cdot ${x}$ và $${7 * x}=7\\cdot ${x}$. Vì 4 và 7 nguyên tố cùng nhau nên ƯCLN là ${x}.`,
    ],
  )
  add(
    6,
    'Hình học/Hình chữ nhật/Diện tích',
    'Tính diện tích hình chữ nhật biết hai cạnh',
    0,
    5,
    'short',
    (x) => [
      `Hình chữ nhật có chiều dài ${x + 5} cm và chiều rộng ${x} cm. Tính diện tích theo cm².`,
      x * (x + 5),
      `Diện tích bằng $${x + 5}\\times ${x}=${x * (x + 5)}$ cm².`,
    ],
  )
  add(
    7,
    'Đại số/Tỉ lệ thức/Tìm số chưa biết',
    'Tìm x từ tỉ lệ thức bằng nhân chéo',
    1,
    8,
    'essay',
    (x) => [
      `Tìm $x$ biết $\\dfrac{x}{3}=\\dfrac{${x * 2}}{6}$.`,
      x,
      `Nhân chéo được $6x=${x * 6}$, suy ra $x=${x}$.`,
    ],
  )
  add(7, 'Hình học/Tam giác/Tổng ba góc', 'Số đo góc còn lại trong tam giác', 0, 6, 'mc', (x) => [
    `Hai góc của một tam giác có số đo $${x * 5}^\\circ$ và $60^\\circ$. Góc còn lại bằng bao nhiêu độ?`,
    120 - x * 5,
    `Tổng ba góc bằng 180°, nên góc còn lại bằng ${120 - x * 5}°.`,
  ])
  add(
    8,
    'Đại số/Hằng đẳng thức/Bình phương của một tổng',
    'Khai triển bình phương tổng hai số',
    1,
    7,
    'essay',
    (x) => [
      `Khai triển biểu thức $(x+${x})^2$.`,
      `$x^2+${x * 2}x+${x * x}$`,
      'Áp dụng $(a+b)^2=a^2+2ab+b^2$.',
    ],
  )
  add(
    8,
    'Đại số/Phương trình bậc nhất/Giải phương trình',
    'Tìm nghiệm phương trình bậc nhất một ẩn',
    0,
    9,
    'mc',
    (x) => [
      `Nghiệm của phương trình $3x+2=${3 * x + 2}$ là bao nhiêu?`,
      x,
      `Trừ 2 hai vế rồi chia cho 3 được $x=${x}$.`,
    ],
  )
  add(
    9,
    'Đại số/Phương trình bậc hai/Hệ thức Viète/Tổng bình phương hai nghiệm',
    'Viète tính x₁² + x₂², biểu thức đối xứng, không giải phương trình',
    1,
    10,
    'essay',
    (x) => [
      `Cho phương trình $x^2-${x + 1}x+${x}=0$ có hai nghiệm $x_1,x_2$. Không giải phương trình, tính $P=x_1^2+x_2^2$.`,
      x * x + 1,
      `Theo Viète, $x_1+x_2=${x + 1}$ và $x_1x_2=${x}$. Suy ra $P=(x_1+x_2)^2-2x_1x_2=${x * x + 1}$.`,
    ],
  )
  add(
    9,
    'Đại số/Phương trình bậc hai/Hệ thức Viète/Tích hai nghiệm',
    'Tìm tích hai nghiệm phương trình bậc hai bằng Viète',
    0,
    8,
    'mc',
    (x) => [
      `Tích hai nghiệm của phương trình $x^2-${x + 2}x+${2 * x}=0$ bằng bao nhiêu?`,
      2 * x,
      `Theo Viète, $x_1x_2=\\dfrac{c}{a}=${2 * x}$.`,
    ],
  )
  add(
    9,
    'Hình học/Đường tròn/Tiếp tuyến/Độ dài tiếp tuyến',
    'Từ điểm ngoài đường tròn tính độ dài đoạn tiếp tuyến',
    2,
    6,
    'essay',
    (x) => [
      `Từ điểm $A$ cách tâm $O$ một khoảng ${5 * x} cm, kẻ tiếp tuyến $AB$ đến đường tròn tâm $O$ bán kính ${3 * x} cm. Tính độ dài $AB$.`,
      `${4 * x} cm`,
      `Vì $OB\\perp AB$ nên $AB=\\sqrt{OA^2-OB^2}=${4 * x}$ cm.`,
    ],
  )
  add(
    10,
    'Đại số/Hàm số bậc hai/Tọa độ đỉnh',
    'Tính hoành độ đỉnh của parabol',
    1,
    9,
    'mc',
    (x) => [
      `Hoành độ đỉnh của parabol $y=x^2-${x * 2}x+1$ bằng bao nhiêu?`,
      x,
      `Áp dụng $x_I=-\\dfrac{b}{2a}=${x}$.`,
    ],
  )
  add(
    10,
    'Tổ hợp và xác suất/Tổ hợp/Chọn hai phần tử',
    'Tính số cách chọn hai học sinh không xét thứ tự',
    1,
    8,
    'short',
    (x) => [
      `Một nhóm có ${x + 4} học sinh. Có bao nhiêu cách chọn hai bạn cùng làm trực nhật?`,
      ((x + 4) * (x + 3)) / 2,
      `Số cách là $C_{${x + 4}}^2=${((x + 4) * (x + 3)) / 2}$.`,
    ],
  )
  add(
    11,
    'Đại số/Dãy số/Cấp số cộng/Số hạng tổng quát',
    'Tìm số hạng thứ n của cấp số cộng khi biết công sai',
    1,
    10,
    'mc',
    (x) => [
      `Cho cấp số cộng có $u_1=${x}$ và công sai $d=3$. Tính $u_6$.`,
      x + 15,
      `$u_6=u_1+5d=${x + 15}$.`,
    ],
  )
  add(
    11,
    'Giải tích/Đạo hàm/Đạo hàm tại một điểm',
    'Tính giá trị đạo hàm đa thức tại điểm',
    0,
    9,
    'short',
    (x) => [
      `Cho hàm số $f(x)=x^2+${x}x$. Tính $f'(2)$.`,
      x + 4,
      `$f'(x)=2x+${x}$ nên $f'(2)=${x + 4}$.`,
    ],
  )
  add(
    12,
    'Giải tích/Tích phân/Tích phân xác định',
    'Tính tích phân xác định của hàm bậc nhất',
    1,
    10,
    'mc',
    (x) => [
      `Tính tích phân $I=\\displaystyle\\int_0^2 (x+${x})\\,dx$.`,
      2 + 2 * x,
      `$I=\\left[\\dfrac{x^2}{2}+${x}x\\right]_0^2=${2 + 2 * x}$.`,
    ],
  )
  add(
    12,
    'Hình học không gian/Tọa độ Oxyz/Mặt phẳng/Khoảng cách từ điểm',
    'Tính khoảng cách từ điểm đến mặt phẳng trong không gian Oxyz',
    2,
    8,
    'short',
    (x) => [
      `Trong không gian $Oxyz$, tính khoảng cách từ $O$ đến mặt phẳng $3x+4y-${5 * x}=0$.`,
      x,
      `$d=\\dfrac{${5 * x}}{\\sqrt{3^2+4^2}}=${x}$.`,
    ],
  )
  add(
    12,
    'Giải tích/Ứng dụng đạo hàm/Tính đơn điệu/Hàm bậc ba',
    'Tìm khoảng nghịch biến hàm số bậc ba bằng đạo hàm',
    1,
    8,
    'essay',
    (x) => [
      `Tìm khoảng nghịch biến của hàm số $y=x^3-${3 * x}x^2+2$.`,
      `$(0;${2 * x})$`,
      `Ta có $y'=3x(x-${2 * x})$. Đạo hàm âm khi $0<x<${2 * x}$.`,
    ],
  )
  const sorted = questions
    .map((q, i) => [q, (i * 59 + 23) % questions.length])
    .sort((a, b) => a[1] - b[1])
    .map(([q]) => q)
  return {
    version: 1,
    scope: demo ? 'demo' : 'main',
    nodes,
    questions: sorted,
    exams: [],
    matrices: [],
  }
}
