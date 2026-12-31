/** Kiểu dữ liệu dùng chung. Mọi thứ ở đây đều là JSON thuần để lưu và phát lại được. */

export type Side = 0 | 1; // 0 = chủ nhà, 1 = khách
export type Level = 0 | 1 | 2; // thấp / vừa / cao

export type Pos = 'TM' | 'TRV' | 'HVT' | 'HVP' | 'TVP' | 'TVG' | 'TVC' | 'CT' | 'CP' | 'TD';

export interface Attrs {
  pace: number; // Tốc độ
  shoot: number; // Dứt điểm
  pass: number; // Chuyền
  dribble: number; // Rê bóng
  defend: number; // Phòng ngự
  physical: number; // Thể chất
  keeping: number; // Bắt bóng (chỉ có nghĩa với thủ môn)
}
export type AttrKey = keyof Attrs;

export interface Player {
  id: string;
  clubId: string;
  name: string;
  short: string;
  age: number;
  number: number;
  pos: Pos;
  alt: Pos[];
  attrs: Attrs;
}

export type FormationId = '4-4-2' | '4-3-3' | '4-2-3-1' | '3-5-2' | '5-3-2';

export interface Tactics {
  formation: FormationId;
  mentality: Level; // Tâm thế: phòng ngự / cân bằng / tấn công
  pressing: Level;
  tempo: Level; // Nhịp độ
}

/** Thông số hành vi của một đội. Chiến thuật, chỉ đạo và quyết định chỉ tác động lên trận đấu qua đây. */
export interface Params {
  line: number; // dịch khối đội hình lên (+) / xuống (-), mét
  width: number; // độ rộng khi có bóng, 1 = chuẩn
  press: number; // 0..1.3 cường độ áp sát
  tempo: number; // 0..1.3 tốc độ xử lý
  risk: number; // -1..1 ưa đường chuyền mạo hiểm về phía trước
  cross: number; // -1..1 ưa tạt
  long: number; // -1..1 ưa bóng dài
  shoot: number; // -1..1 ưa sút xa
  dribble: number; // -1..1 ưa rê
  aggression: number; // -1..1 độ quyết liệt khi tranh chấp
  marking: number; // -0.5..1.5 kèm chặt, 0.5 = chuẩn. Giới hạn rộng để các đánh đổi cộng dồn đủ
  push: number; // -1..1 số người dâng lên khi tấn công
  waste: number; // 0..1 câu giờ
  flank: number; // -1 trái .. 1 phải
  trap: number; // 0..1 bẫy việt vị
  morale: number; // -0.06..0.06 tinh thần, có thời hạn
}

export interface ClubStyle {
  label: string;
  desc: string;
  tactics: Tactics;
  /** Sơ đồ HLV này quen dùng, theo thứ tự ưu tiên. */
  formations: FormationId[];
  bias: Partial<Params>;
  /** 0 = bảo thủ, 1 = liều lĩnh khi điều chỉnh. */
  boldness: number;
}

export type CrestShape = 'khien' | 'tron' | 'thoi' | 'co' | 'lucgiac';
export type CrestIcon =
  | 'mai' | 'haiau' | 'che' | 'nui' | 'vuongmien' | 'hoa' | 'voi' | 'thuyen' | 'cheo' | 'duoc';

export interface Club {
  id: string;
  name: string;
  short: string;
  code: string;
  province: string;
  stadium: string;
  capacity: number;
  coach: string;
  colors: [string, string];
  crest: { shape: CrestShape; icon: CrestIcon };
  rating: number;
  difficulty: 'Dễ' | 'Vừa' | 'Khó';
  intro: string;
  style: ClubStyle;
}

export interface TeamSheet {
  clubId: string;
  tactics: Tactics;
  /** 11 id theo đúng thứ tự ô của sơ đồ. */
  starters: string[];
  bench: string[];
}

export interface Fixture {
  id: string;
  round: number; // 1..18
  home: string;
  away: string;
}

/* ------------------------------ Trận đấu ------------------------------ */

export interface PlayerMatchStats {
  goals: number;
  assists: number;
  shots: number;
  onTarget: number;
  passes: number;
  passesOk: number;
  keyPasses: number;
  tackles: number;
  interceptions: number;
  saves: number;
  fouls: number;
  dribbles: number;
  minutes: number;
}

export interface MatchPlayer {
  id: string;
  side: Side;
  slot: number;
  role: Pos;
  fit: number; // hệ số đúng / trái vị trí
  x: number;
  y: number;
  vx: number;
  vy: number;
  tx: number;
  ty: number;
  urge: number; // 0..1 mức gấp gáp khi chạy tới đích
  stamina: number;
  eff: Attrs; // chỉ số hiệu dụng tại thời điểm này
  yellow: number;
  red: boolean;
  stun: number; // số bước bị loại khỏi tranh chấp
  cool: number; // số bước chờ trước lần vào bóng kế tiếp
  run: number; // số bước còn chạy chỗ sau lưng hàng thủ
  moraleUntil: number;
  morale: number;
  tight: number; // -1..1: chỉ đạo riêng về độ quyết liệt của cầu thủ
  tightUntil: number;
  stats: PlayerMatchStats;
}

export interface TeamStats {
  goals: number;
  shots: number;
  onTarget: number;
  xg: number;
  corners: number;
  fouls: number;
  yellows: number;
  reds: number;
  offsides: number;
  passes: number;
  passesOk: number;
  tackles: number;
  saves: number;
  crosses: number;
  possTicks: number;
  highWins: number; // đoạt bóng bên phần sân đối phương
}

export type SetPieceMode = 'bigmen' | 'short' | 'safe' | 'direct' | 'crossed' | 'routine';

export interface Modifier {
  id: string;
  source: 'order' | 'decision';
  until: number; // giây đồng hồ trận (đơn điệu, xem MatchState.time)
  params: Partial<Params>;
}

export type OrderId = 'up' | 'back' | 'press';

export interface MatchTeam {
  clubId: string;
  tactics: Tactics;
  style: Partial<Params>;
  on: MatchPlayer[];
  bench: MatchPlayer[];
  gone: MatchPlayer[]; // đã thay ra hoặc bị đuổi
  subsUsed: number;
  mods: Modifier[];
  params: Params;
  stats: TeamStats;
  orderReadyAt: number;
  penTaker: string | null;
  setPiece: SetPieceMode | null;
  focus: string | null; // cầu thủ được ưu tiên chuyền tới
  focusUntil: number;
  mark: string | null; // đối thủ bị kèm riêng
  markUntil: number;
  /** thời điểm đổi sơ đồ gần nhất (giây), để đối phương phản ứng */
  shapeChangedAt: number;
}

export type RestartKind = 'kickoff' | 'throw' | 'goalkick' | 'corner' | 'freekick' | 'penalty';

export interface Restart {
  kind: RestartKind;
  side: Side;
  x: number;
  y: number;
  wait: number; // số bước còn lại
  taker: string | null;
}

export interface Flight {
  kind: 'pass' | 'cross' | 'clear' | 'shot';
  fx: number;
  fy: number;
  tx: number;
  ty: number;
  t: number;
  dur: number;
  loft: number; // độ cao đỉnh, mét
  from: string;
  to: string | null;
  tried: string[]; // cầu thủ đã thử cắt đường bóng này
  offside: boolean;
  shot?: ShotPlan;
}

export type ShotOutcome = 'goal' | 'save' | 'parry' | 'wide' | 'post' | 'block';

export interface ShotPlan {
  outcome: ShotOutcome;
  xg: number;
  header: boolean;
  penalty: boolean;
  freekick: boolean;
  blocker: string | null;
  assist: string | null;
}

export interface Ball {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  owner: string | null;
  flight: Flight | null;
}

export type EventType =
  | 'kickoff' | 'halftime' | 'secondhalf' | 'fulltime'
  | 'goal' | 'save' | 'wide' | 'post' | 'block' | 'bigmiss'
  | 'corner' | 'foul' | 'yellow' | 'secondyellow' | 'red' | 'offside'
  | 'penalty' | 'penmiss' | 'freekick' | 'sub'
  | 'tackle' | 'interception' | 'dribble' | 'cross' | 'longball' | 'through'
  | 'buildup' | 'counter' | 'highwin' | 'claim' | 'clear'
  | 'aichange' | 'order' | 'tactics' | 'decision' | 'feedback';

export interface MatchEvent {
  n: number;
  type: EventType;
  tick: number;
  minute: string; // "45+2"
  side: Side;
  player?: string;
  other?: string;
  text?: string; // chỉ dùng cho nội dung đã soạn sẵn (phản hồi, lời giải thích)
  xg?: number;
  score?: [number, number];
  flags?: { header?: boolean; penalty?: boolean; freekick?: boolean };
  tone?: 'good' | 'bad' | 'flat';
}

export interface GoalRecord {
  minute: string;
  side: Side;
  scorer: string;
  assist: string | null;
  penalty: boolean;
}

export interface PendingDecision {
  situationId: string;
  title: string;
  text: string;
  subject: string | null; // cầu thủ của mình
  rival: string | null; // cầu thủ đối phương
  options: { label: string; gain: string; cost: string; player?: string }[];
}

export interface DecisionRecord {
  situationId: string;
  title: string;
  choice: number;
  label: string;
  minute: string;
  auto: boolean;
  start: number;
  until: number;
  player: string | null;
  subject: string | null;
  rival: string | null;
  base: { xgFor: number; xgAgainst: number; goalsFor: number; goalsAgainst: number };
  outcome: string | null; // câu phản hồi
  tone: 'good' | 'bad' | 'flat';
  closedAt: string | null;
}

export type Command =
  | { t: 'tactics'; side: Side; tactics: Tactics; why?: string }
  | { t: 'sub'; side: Side; off: string; on: string; why?: string }
  | { t: 'swap'; side: Side; a: string; b: string }
  | { t: 'order'; side: Side; order: OrderId }
  | { t: 'decide'; side: Side; choice: number; auto?: boolean };

export interface LoggedCommand {
  tick: number;
  cmd: Command;
}

export interface MatchSetup {
  seed: number;
  sheets: [TeamSheet, TeamSheet];
  styles: [Partial<Params>, Partial<Params>];
  players: Record<string, Player>;
  names: [string, string]; // tên ngắn hai đội, dùng cho thẻ tình huống
  /** Phía do người chơi dẫn dắt; null = hai HLV AI. */
  human: Side | null;
  /** Tình huống vừa gặp ở các trận trước, giảm khả năng lặp lại. */
  recentSituations?: string[];
}

export type Phase = 'dead' | 'play' | 'full';

export interface MatchState {
  setup: MatchSetup;
  byId: Map<string, MatchPlayer>;
  rng: { s: number };
  tick: number;
  half: 1 | 2;
  clock: number; // giây trên đồng hồ, dừng ở 45:00 / 90:00 khi bù giờ
  added: number; // giây bù giờ đã trôi qua trong hiệp này
  addedTotal: number;
  time: number; // giây đơn điệu = clock + bù giờ các hiệp; dùng cho mọi thời hạn
  phase: Phase;
  restart: Restart | null;
  ball: Ball;
  possSide: Side;
  possSince: number; // tick bắt đầu lượt kiểm soát hiện tại
  possFrom: number; // vị trí dọc sân lúc đoạt bóng (hệ của đội có bóng)
  lastTouch: string | null;
  lastPass: { from: string; to: string | null; side: Side; tick: number } | null;
  think: number; // số bước trước quyết định kế tiếp của người giữ bóng
  teams: [MatchTeam, MatchTeam];
  events: MatchEvent[];
  goals: GoalRecord[];
  pending: PendingDecision | null;
  decisions: DecisionRecord[];
  director: { target: number; nextOpen: number; last: number; lastCheck: number; used: string[]; hint: string | null; hintPlayer: string | null };
}

/** Bản tóm tắt sau trận, đủ dùng cho bảng xếp hạng và thống kê mùa. */
export interface MatchResult {
  fixtureId: string;
  round: number;
  home: string;
  away: string;
  score: [number, number];
  goals: GoalRecord[];
  yellows: string[];
  reds: string[];
  played: string[];
  motm: string;
  ratings: Record<string, number>;
  stats: [TeamStats, TeamStats];
}

export interface TableRow {
  clubId: string;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  gf: number;
  ga: number;
  gd: number;
  points: number;
  form: ('T' | 'H' | 'B')[];
}
