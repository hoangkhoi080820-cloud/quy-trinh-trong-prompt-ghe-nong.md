import type { FormationId, OrderId, Params } from './types';

/** MỌI hằng số cân bằng nằm ở đây. Sửa xong chạy `npm run sim` để kiểm tra. */
export const B = {
  dt: 0.1, // giây mô phỏng mỗi bước
  clockPerTick: 2.25, // giây đồng hồ trận mỗi bước: 90 phút ≈ 240 giây ở 1x
  halfSeconds: 2700,
  added: { base1: 45, base2: 110, perStop: 7, max: 330 }, // bù giờ (giây)

  /** Lợi thế sân nhà, áp dụng như nhau cho mọi đội: hệ số nhân chỉ số hiệu dụng. */
  home: { attrs: 1.021, away: 0.985 },
  /** Mức trình độ chuẩn: chỉ số bằng mức này thì cú sút, cú sút phạt đền… đúng bằng xG. */
  pivot: 65,

  move: {
    base: 6.2, // m/s chạy tối đa khi Tốc độ = 0
    perPace: 0.042, // cộng thêm cho mỗi điểm Tốc độ
    accel: 24,
    jog: 0.62,
    carry: 0.86, // dẫn bóng chậm hơn chạy không bóng
    breakaway: 1, // trừ khi đã thoát xuống, trước mặt không còn hậu vệ
    deadBoost: 1.45, // khi bóng chết, cầu thủ về vị trí nhanh hơn
  },

  shape: {
    attLine: 19, attSlope: 0.52, attMax: 64, attLength: 42,
    defLine: 6, defSlope: 0.3, defMax: 50, defLength: 31,
    attWidth: 1, defWidth: 0.7,
    shiftAtt: 0.12, shiftDef: 0.3,
    separate: 6,
    support: 0.16, // tiền vệ nhích về phía bóng để nhận chuyền
    mark: 0.31,
    markRadius: 11,
    markGap: 3,
    compactLen: 1.2, compactWide: 0.012, // khối phòng ngự co giãn theo `line`
    lineAtt: 0.35, // phần của `line` áp dụng khi có bóng
    runBase: 0.5, runFrom: 24, runSpace: 0.2, // khoảng trống sau lưng hàng thủ kích thích chạy chỗ
    runRate: 0.02, // tần suất chạy chỗ sau lưng hàng thủ
    runStriker: 0.4, runWide: 2.5, runMid: 1.2, // chia phần chạy chỗ: tiền đạo cắm, cánh, tiền vệ giữa
    finalFrom: 60, finalSpan: 22, // từ đây tới khung thành cánh bó vào, tiền vệ băng lên
    inside: 0.9, insideUp: 14, arrive: 11, lateBox: 88,
  },

  press: {
    zone: [44, 60, 105], // độ sâu bắt đầu áp sát theo mức pressing, tính từ khung thành mình
    contain: 4.2,
    secondFrom: 0.42, // từ mức press này có người áp sát thứ hai
    thirdFrom: 0.86,
    secondRange: 17,
    thirdRange: 15,
    reactTicks: 6, // hậu vệ cần thời gian đọc đường chuyền
    chaseRange: 14,
  },

  stamina: {
    base: 0.0062, // mỗi bước
    run: 0.0165, // nhân bình phương tốc độ tương đối
    physPivot: 1.42, // hệ số = physPivot - Thể chất/150
    physDiv: 150,
    press: 0.5,
    tempo: 0.18,
    halftime: 7,
    floor: 22,
    effect: 0.32, // mất tối đa bao nhiêu phần chỉ số khi cạn sức
  },

  /** Giá trị của việc có bóng theo vị trí: càng dốc thì đội càng ham đưa bóng lên. */
  value: { base: 0.008, slope: 0.06, goal: 0.4 },

  think: { base: 5.6, tempo: 2.8, jitter: 4, pressured: 0.6, keeper: 11 },

  pass: {
    noise: 0.115, noiseSkill: 0.00115, noisePressure: 0.035, noiseTempo: 0.013,
    speed: 18.5, speedPerM: 0.4, maxSpeed: 30,
    loftFrom: 27,
    laneWidth: 1.5, lanePerM: 0.05,
    intercept: 0.25, interceptSkill: 0.0075, interceptRadius: 1.1,
    control: 0.94, controlSkill: 0.003,
    controlRadius: 2.4,
    toStriker: 0.36, // giảm việc dồn mọi đường bóng cho tiền đạo cắm
    openFloor: 0.3, // giá trị còn lại của đường chuyền tới người bị kèm sát
    forward: 1, // mức ưu tiên đường chuyền lên phía trước
    earlyRun: 0.2, // khả năng bứt tốc sớm thành việt vị
    offsideBlind: 0.4, // khả năng không nhận ra đồng đội đang việt vị
    throughTime: 0.95, // khớp quãng chạy với thời gian bóng bay
    throughSpace: 0.1, // càng nhiều khoảng trống sau lưng hàng thủ thì càng đáng chọc khe
    turn: 11, turnRadius: 9, // số bước hậu vệ cần để xoay người khi bị chọc khe
    throughLead: 2.2, // mét chọc khe thêm trước mặt người chạy chỗ
  },

  tackle: {
    radius: 1.9,
    rate: 0.19, // xác suất vào bóng mỗi bước khi đủ gần
    rateAggression: 0.09,
    win: 0.32, skill: 0.0105,
    foul: 0.34, foulAggression: 0.12, foulSkill: 0.0025,
    foulInBox: 0.42, // hậu vệ dè chừng trong vòng cấm
    beatStun: 9,
    cool: 7,
    keep: 0.62, // đoạt bóng sạch, còn lại bóng bật ra
  },

  card: { yellow: 0.235, yellowAggression: 0.1, secondYellow: 0.45, red: 0.004, counterFoul: 0.12 },

  shot: {
    maxDist: 31,
    peak: 0.95, d1: 10.6, d2: 20, // hình dạng đường cong xG theo khoảng cách
    header: 0.58,
    pressure: 0.2, // mỗi hậu vệ sát người
    crowd: 0.06, // mỗi hậu vệ đã lùi về trước khung thành làm cú sút khó thêm
    lane: 0.16, // mỗi hậu vệ trên đường bóng
    skill: 0.018, keeper: 0.0145,
    want: 1.7, // độ thèm sút
    longWant: 1,
    block: 0.2,
    onTarget: 0.47, onTargetSkill: 0.004,
    post: 0.035,
    parry: 0.42, parryCorner: 0.8,
    blockCorner: 0.75,
    speed: 30,
    bigChance: 0.28,
  },

  penalty: { base: 0.765, skill: 0.0045, keeper: 0.004, xg: 0.76 },
  freekick: { directDist: 28, xg: 0.062, crossDist: 42 },

  cross: { value: 0.075, skill: 0.0022, noise: 2.6, minDepth: 76, minWide: 13 },
  aerial: { radius: 3.2, defenderEdge: 1.32, keeperClaim: 0.3, skill: 0.02, headShot: 0.72 },

  dribble: { value: 0.9, beat: 0.5, skill: 0.01, cutFrom: 70, cutIn: 1 },
  clearUnder: 24, // mét: phá bóng khi bị ép trong vùng này

  restartWait: { kickoff: 12, afterGoal: 42, throw: 7, goalkick: 13, corner: 22, freekick: 15, penalty: 32 },

  tactics: {
    mentality: [
      { line: -0.7, push: -0.4, risk: -0.06, shoot: -0.04, width: -0.03, marking: 0.19 },
      {},
      { line: 1.5, push: 0.5, risk: 0.06, shoot: 0.04, width: 0.03, marking: -0.27 },
    ] as Partial<Params>[],
    pressing: [{ press: 0.44, line: 0, marking: 0.26 }, { press: 0.55 }, { press: 0.9, line: -0.5, marking: -0.32 }] as Partial<Params>[],
    tempo: [{ tempo: 0.2, risk: -0.08, marking: -0.18 }, { tempo: 0.5 }, { tempo: 0.88, risk: 0.02, long: 0.02, line: 1.5 }] as Partial<Params>[],
  },
  /** Bù nhẹ để không sơ đồ nào trội hẳn. */
  formation: {
    '4-4-2': { marking: 0.18, line: 1 },
    '4-3-3': { marking: 0.27, line: 0.5 },
    '4-2-3-1': { marking: 0.14, line: 1.8 },
    '3-5-2': { marking: -0.26, line: -2 },
    '5-3-2': { marking: -0.12 },
  } as Record<FormationId, Partial<Params>>,

  /** Thứ tự ổn định khi tính hiệu lực từng tổ hợp. */
  order: {
    duration: 480, // giây trận
    cooldown: 420,
    effects: {
      up: { line: 1.8, push: 1.1, risk: 0.25, marking: -0.7 },
      back: { line: -3, push: -0.2, press: 0.2, marking: 0.8, risk: -0.25 },
      press: { press: 0.5, line: 0, aggression: 0.2, marking: -0.12 },
    } as Record<OrderId, Partial<Params>>,
  },

  subs: { max: 5 },
  shorthanded: { line: -4, push: -0.25 }, // khi mất người, khối đội hình co lại

  decision: {
    min: 3, max: 5,
    gap: 600, // giây trận tối thiểu giữa hai lần
    firstFrom: 540, firstTo: 1080,
    lastAt: 5280, // sau phút 88 không hỏi nữa
    lateFrom: 3960, lateSpan: 780, // lần cuối rơi vào phút 66–79
    chancePerMinute: 0.35,
    forceAfter: 300,
    judge: 0.12, // chênh xG đủ để coi là "có tác dụng" / "phản tác dụng"
  },
} as const;
