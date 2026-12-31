import { hashSeed, makeRng, rand, type Rng } from '../engine/rng';
import type { EventType, MatchEvent, OrderId, Player } from '../engine/types';

/**
 * Câu bình luận theo loại sự kiện. {a} = cầu thủ chính, {b} = cầu thủ liên quan,
 * {doi} = đội thực hiện, {doiKia} = đội còn lại, {ts} = tỉ số.
 */
type Key =
  | 'kickoff' | 'halftime' | 'secondhalf' | 'fulltime'
  | 'goal' | 'goalAssist' | 'goalHeader' | 'goalPen' | 'goalFree' | 'goalLate'
  | 'save' | 'wide' | 'widefar' | 'post' | 'block' | 'bigmiss' | 'corner' | 'foul' | 'yellow' | 'secondyellow' | 'red'
  | 'offside' | 'penalty' | 'penmiss' | 'freekick' | 'sub' | 'tackle' | 'interception' | 'dribble' | 'cross'
  | 'longball' | 'through' | 'buildup' | 'counter' | 'highwin' | 'claim' | 'clear';

export const LINES: Record<Key, string[]> = {
  kickoff: [
    'Trọng tài thổi còi, trận đấu bắt đầu!',
    'Bóng đã lăn! {doi} giao bóng trước.',
    'Trống nổi lên, cờ phất, và chúng ta vào trận!',
  ],
  halftime: [
    'Hết hiệp một, tỉ số là {ts}. Hai đội vào phòng thay đồ.',
    'Còi nghỉ giữa giờ vang lên. Tạm thời {ts}.',
    'Bốn mươi lăm phút đầu khép lại với tỉ số {ts}.',
  ],
  secondhalf: [
    'Hiệp hai bắt đầu. Bốn mươi lăm phút để định đoạt tất cả.',
    'Hai đội trở lại sân, {doi} giao bóng.',
    'Bóng lăn trở lại, ai cũng nóng lòng.',
  ],
  fulltime: [
    'Hết giờ! Tỉ số chung cuộc {ts}.',
    'Ba tiếng còi kết thúc trận đấu. {ts}!',
    'Trận đấu khép lại, bảng điện tử ghi {ts}.',
  ],
  goal: [
    'VÀOOO! {a} ghi bàn cho {doi}! {ts}!',
    'Lưới đã rung! {a} không bỏ lỡ! {ts}.',
    '{a} dứt điểm lạnh lùng, thủ môn chỉ biết đứng nhìn. {ts}!',
    'Bóng nằm gọn trong lưới! {a}, một mình một cõi! {ts}.',
    'Khán đài nổ tung! {a} đưa {doi} tới tỉ số {ts}!',
  ],
  goalAssist: [
    '{b} dọn cỗ, {a} chỉ việc xơi! VÀO! {ts}!',
    'Đường chuyền như đặt của {b}, và {a} kết thúc gọn gàng. {ts}!',
    '{b} nhìn thấy điều không ai thấy, {a} làm điều ai cũng mong. {ts}!',
    'Phối hợp mẫu mực! {b} chuyền, {a} ghi bàn. {ts}!',
    '{a} đón bóng từ {b} rồi sút tung lưới! {ts}!',
  ],
  goalHeader: [
    '{a} bay lên đánh đầu, VÀO! {ts}!',
    'Cú lắc đầu của {a} hạ gục thủ môn! {ts}!',
    '{a} cao hơn tất cả, bóng găm vào lưới! {ts}!',
  ],
  goalPen: [
    '{a} lạnh như băng trên chấm phạt đền. {ts}!',
    'Thủ môn bay một góc, bóng đi góc kia. {a}! {ts}!',
    '{a} sút phạt đền thành công. {ts}!',
  ],
  goalFree: [
    'Siêu phẩm đá phạt của {a}! Bóng vượt hàng rào vào lưới! {ts}!',
    '{a} vẽ một đường cong tuyệt đẹp từ quả đá phạt. {ts}!',
  ],
  goalLate: [
    'Không thể tin nổi! {a} ghi bàn ở phút {phut}! {ts}!',
    'Phút {phut}, tim ngừng đập, {a} ghi bàn! {ts}!',
  ],
  save: [
    'Thủ môn {b} cứu thua! {a} ôm đầu tiếc nuối.',
    '{b} đổ người cản cú sút của {a}. Tuyệt vời!',
    '{a} sút hiểm, nhưng {b} còn hiểm hơn.',
    'Đôi tay của {b} vừa giữ lại một bàn thua trông thấy.',
    '{a} dứt điểm trúng đích, {b} đã đọc được ý đồ.',
    '{b} bay người, bóng bật ra! Hú vía cho {doiKia}.',
  ],
  wide: [
    '{a} dứt điểm chệch cột dọc.',
    'Cú sút của {a} đi ra ngoài trong tiếng thở dài.',
    '{a} tung chân sút, bóng sượt khung thành.',
    'Bóng đi vọt xà. {a} nhìn xuống mặt cỏ như muốn hỏi tội.',
    '{a} có góc sút nhưng không có độ chính xác.',
  ],
  widefar: [
    '{a} thử vận may từ xa, bóng bay lên khán đài.',
    'Sút xa! Nhưng {a} chỉ làm khổ cậu bé nhặt bóng.',
    '{a} nã đại bác từ ngoài vòng cấm, không trúng đích.',
  ],
  post: [
    'CỘT DỌC! {a} suýt nữa thì ghi bàn!',
    'Bóng đập khung gỗ! Cả sân ồ lên!',
    'Khung thành rung lên bần bật sau cú sút của {a}. Tiếc quá!',
  ],
  block: [
    '{b} lao ra chặn cú sút của {a}.',
    'Cú sút của {a} trúng người {b}.',
    '{b} lấy thân mình che khung thành. Dũng cảm!',
  ],
  bigmiss: [
    'Trời ơi! {a} bỏ lỡ cơ hội mười mươi!',
    'Không thể tin được! Trước khung thành rộng mở, {a} sút ra ngoài!',
    '{a} quỳ xuống cỏ. Cơ hội ấy mà cũng trượt!',
  ],
  corner: [
    '{doi} được hưởng phạt góc.',
    'Phạt góc cho {doi}, {a} ra cột cờ.',
    'Bóng hết đường biên ngang. {a} chuẩn bị treo bóng.',
  ],
  foul: [
    '{a} phạm lỗi với {b}.',
    '{b} ngã xuống sau pha vào bóng của {a}. Có lỗi.',
    'Còi vang lên, {a} đã đi hơi quá.',
    '{a} kéo áo {b}, trọng tài nhìn thấy hết.',
  ],
  yellow: [
    'Thẻ vàng cho {a}!',
    '{a} nhận thẻ vàng và lắc đầu quay đi.',
    'Trọng tài rút thẻ vàng. {a} phải cẩn thận từ giờ.',
    '{a} bị ghi tên vào sổ.',
  ],
  secondyellow: [
    'Thẻ vàng thứ hai! {a} phải rời sân!',
    'Hai vàng thành đỏ! {doi} mất {a}!',
  ],
  red: [
    'THẺ ĐỎ trực tiếp! {a} bị truất quyền thi đấu!',
    'Trọng tài rút thẻ đỏ không do dự. {a} cúi đầu vào đường hầm.',
  ],
  offside: [
    'Cờ biên căng lên, {a} đã việt vị.',
    '{a} băng xuống hơi sớm. Việt vị!',
    'Việt vị rồi! {a} xuất phát trước nửa nhịp.',
  ],
  penalty: [
    'PHẠT ĐỀN! {b} phạm lỗi với {a} trong vòng cấm!',
    'Trọng tài chỉ tay vào chấm 11 mét! {doi} được hưởng phạt đền!',
  ],
  penmiss: [
    '{a} đá hỏng phạt đền! Không thể tin nổi!',
    'Quả phạt đền không thành công! {a} chết lặng!',
  ],
  freekick: [
    'Đá phạt ở vị trí rất đẹp cho {doi}.',
    '{a} bị phạm lỗi ngay trước vòng cấm. Hàng rào đang được dựng lên.',
  ],
  sub: [
    '{doi} thay người: {a} vào, {b} ra.',
    '{b} rời sân nhường chỗ cho {a}.',
    '{a} chạy vào sân thay {b}.',
  ],
  tackle: [
    '{a} xoạc bóng gọn gàng.',
    '{a} đoạt bóng trong chân đối thủ.',
    'Pha lấy bóng sạch sẽ của {a}.',
    '{a} đứng đúng chỗ và lấy được bóng.',
  ],
  interception: [
    '{a} đọc tình huống, cắt đường chuyền.',
    'Đường chuyền bị {a} bắt bài.',
    '{a} xuất hiện đúng lúc, bóng về chân {doi}.',
    '{doiKia} chuyền hỏng, {a} cảm ơn và nhận bóng.',
  ],
  dribble: [
    '{a} lách qua một người!',
    '{a} đảo chân, hậu vệ đứng hình.',
    'Kỹ thuật quá! {a} đi bóng như múa.',
    '{a} bỏ lại đối thủ phía sau.',
  ],
  cross: [
    '{a} tạt bóng vào vòng cấm!',
    'Bóng bổng từ chân {a} hướng tới {b}.',
    '{a} xuống biên rồi treo bóng vào trong.',
  ],
  longball: [
    '{a} phất dài lên cho {b}.',
    'Đường bóng dài vượt tuyến của {a}.',
    '{a} đổi hướng tấn công bằng một đường bóng dài.',
  ],
  through: [
    '{a} chọc khe cho {b}!',
    'Đường chọc khe xé hàng thủ của {a}!',
    '{b} băng xuống, {a} thả bóng đúng tầm!',
  ],
  buildup: [
    '{doi} luân chuyển bóng kiên nhẫn.',
    'Bóng qua chân {a}, {doi} đang tìm khoảng trống.',
    '{doi} cầm bóng chắc, đối thủ chạy theo.',
  ],
  counter: [
    '{doi} phản công nhanh! {a} dẫn bóng!',
    'Khoảng trống mênh mông! {doi} lao lên!',
    '{doi} thoát lên rất nhanh sau khi đoạt bóng!',
  ],
  highwin: [
    '{a} cướp bóng ngay gần khung thành đối phương!',
    'Pressing hiệu quả! {a} đoạt bóng ở phần sân {doiKia}.',
    '{doiKia} loạng choạng, {a} cướp được bóng!',
  ],
  claim: [
    'Thủ môn {a} ôm gọn quả tạt.',
    '{a} băng ra bắt bóng bổng, chắc chắn.',
  ],
  clear: [
    '{a} phá bóng giải nguy.',
    '{a} đá bóng ra xa cho an toàn.',
    'Hàng thủ {doi} giải vây nhờ {a}.',
  ],
};

export const LINE_COUNT = Object.values(LINES).reduce((n, l) => n + l.length, 0);

const ORDER_TEXT: Record<OrderId, string> = {
  up: 'Bạn khoát tay: cả đội dâng cao!',
  back: 'Bạn ra hiệu lùi sâu, giữ khoảng cách.',
  press: 'Bạn hét lớn: pressing ngay!',
};

export type Tone = 'goal' | 'chance' | 'card' | 'you' | 'good' | 'bad' | 'flat' | 'coach' | 'plain' | 'whistle';

export interface Line {
  n: number;
  minute: string;
  tick: number;
  side: 0 | 1;
  text: string;
  tone: Tone;
  type: EventType;
}

const TONE: Partial<Record<EventType, Tone>> = {
  goal: 'goal', save: 'chance', wide: 'chance', post: 'chance', block: 'chance', bigmiss: 'chance', penalty: 'card', penmiss: 'chance',
  yellow: 'card', secondyellow: 'card', red: 'card', kickoff: 'whistle', halftime: 'whistle', secondhalf: 'whistle', fulltime: 'whistle',
};
/** Sự kiện nhỏ chỉ được kể khi đã yên ắng một lúc, tính theo số bước. */
const QUIET: Partial<Record<EventType, number>> = {
  tackle: 34, interception: 34, dribble: 30, longball: 46, buildup: 40, counter: 26, highwin: 22, claim: 26, clear: 34, foul: 16, cross: 18, through: 18,
};

/** Người viết bình luận: RNG riêng nên không ảnh hưởng kết quả trận, và không lặp lại câu vừa dùng. */
export class Commentator {
  private rng: Rng;
  private recent: string[] = [];
  private lastTick = -99;

  constructor(seed: number, private players: Record<string, Player>, private names: [string, string]) {
    this.rng = makeRng(hashSeed(seed, 'binhluan'));
  }

  private pick(key: Key): string {
    const all = LINES[key];
    const fresh = all.filter((l) => !this.recent.includes(l));
    const list = fresh.length ? fresh : all.filter((l) => l !== this.recent.at(-1));
    const line = list[Math.floor(rand(this.rng) * list.length)] ?? all[0]!;
    this.recent.push(line);
    if (this.recent.length > 40) this.recent.shift();
    return line;
  }

  /** Trả về null nếu sự kiện không đáng kể vào lúc này. */
  tell(e: MatchEvent, score: [number, number]): Line | null {
    const wait = QUIET[e.type];
    if (wait !== undefined && e.tick - this.lastTick < wait) return null;
    const make = (text: string, tone: Tone): Line => {
      this.lastTick = e.tick;
      return { n: e.n, minute: e.minute, tick: e.tick, side: e.side, text, tone, type: e.type };
    };
    switch (e.type) {
      case 'decision':
        return make(`Quyết định của bạn. ${e.text}`, 'you');
      case 'feedback':
        return make(e.text!, e.tone === 'good' ? 'good' : e.tone === 'bad' ? 'bad' : 'flat');
      case 'aichange':
        return make(e.text!, 'coach');
      case 'tactics':
        return make(e.text ? `${this.names[e.side]} chuyển sang sơ đồ ${e.text}.` : `${this.names[e.side]} điều chỉnh lối chơi.`, 'you');
      case 'order':
        return make(ORDER_TEXT[e.text as OrderId], 'you');
      default:
    }
    let key = e.type as Key;
    if (e.type === 'goal') {
      const late = parseInt(e.minute) >= 85;
      key = e.flags?.penalty ? 'goalPen' : e.flags?.freekick ? 'goalFree' : late && rand(this.rng) < 0.6 ? 'goalLate'
        : e.flags?.header ? 'goalHeader' : e.other ? 'goalAssist' : 'goal';
    } else if (e.type === 'wide' && (e.xg ?? 1) < 0.07) key = 'widefar';
    const sc = e.score ?? score;
    const text = this.pick(key)
      .replaceAll('{a}', e.player ? this.players[e.player]!.short : this.names[e.side])
      .replaceAll('{b}', e.other ? this.players[e.other]!.short : 'đồng đội')
      .replaceAll('{doiKia}', this.names[e.side === 0 ? 1 : 0])
      .replaceAll('{doi}', this.names[e.side])
      .replaceAll('{phut}', e.minute)
      .replaceAll('{ts}', `${sc[0]}-${sc[1]}`);
    return make(e.type === 'sub' && e.text ? `${text} ${e.text}` : text, e.type === 'sub' && e.text ? 'coach' : TONE[e.type] ?? 'plain');
  }
}
