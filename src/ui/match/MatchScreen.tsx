import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { setupFixture } from '../../ai/fixture';
import { clubById } from '../../data/clubs';
import { POS_CODE } from '../../data/positions';
import { generateLeague } from '../../data/squads';
import { B } from '../../engine/balance';
import { toResult } from '../../engine/result';
import { minuteLabel } from '../../engine/state';
import type { OrderId } from '../../engine/types';
import { useGame } from '../../store/game';
import { ENGINE_VERSION } from '../../store/storage';
import { setSound } from '../audio';
import { LEVEL_TEXT, Stamina, TacticsForm } from '../bits';
import { Crest } from '../Crest';
import { MatchController } from './controller';
import { DecisionCard } from './DecisionCard';
import { Feed } from './Feed';
import { StatsView } from './StatsView';
import { SubSheet } from './SubSheet';

type Tab = 'dienbien' | 'chienthuat' | 'thongke';
const ORDERS: [OrderId, string, string][] = [['up', 'Dâng cao', 'Q'], ['back', 'Lùi sâu', 'W'], ['press', 'Pressing', 'E']];

/** Dựng trận từ bản lưu (trận mùa giải) hoặc từ trận giao hữu AI. */
function build(): { c: MatchController; why: [string, string]; restarted: boolean } | null {
  const { save, friendly } = useGame.getState();
  if (friendly) {
    const { setup, why } = setupFixture(generateLeague(friendly.seed), friendly.fixture, friendly.seed);
    return { c: new MatchController(setup), why, restarted: false };
  }
  const live = save?.live;
  const f = live && save.fixtures.find((x) => x.id === live.fixtureId);
  if (!save || !live || !f) return null;
  const { setup, why } = setupFixture(save.players, f, live.seed, { sheet: live.sheet, recent: live.recent });
  const same = live.engine === ENGINE_VERSION;
  return { c: new MatchController(setup, same ? { log: live.log, tick: live.tick } : undefined), why, restarted: !same };
}

export function MatchScreen() {
  const [m] = useState(build);
  const go = useGame((g) => g.go);
  useEffect(() => {
    if (!m) go('trangchu');
  }, [m, go]);
  return m ? <Match {...m} /> : null;
}

function Match({ c, why, restarted }: { c: MatchController; why: [string, string]; restarted: boolean }) {
  useSyncExternalStore(c.subscribe, c.getVersion);
  const settings = useGame((g) => g.settings);
  const setSettings = useGame((g) => g.setSettings);
  const friendly = useGame((g) => g.friendly);
  const [tab, setTab] = useState<Tab>('dienbien');
  const [sub, setSub] = useState<{ off: string | null } | null>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const wide = useMedia('(min-width: 1024px)');
  const view = wide ? 'ngang' : settings.view;

  const s = c.live.state;
  const [home, away] = s.teams;
  const clubs = useMemo(() => [clubById(home.clubId), clubById(away.clubId)] as const, [home.clubId, away.clubId]);
  const me = c.human;
  const mine = me === null ? null : s.teams[me];
  const foe = me === null ? null : s.teams[me === 0 ? 1 : 0];
  const busy = c.mode === 'decision' || c.mode === 'done';

  useEffect(() => {
    c.speed = settings.speed;
    c.useCountdown = settings.countdown;
    setSound(settings.sound);
  }, [c, settings]);

  useEffect(() => {
    if (!friendly) c.onSave = useGame.getState().saveLive;
    c.attach(canvas.current!);
    return () => c.detach();
  }, [c, friendly]);

  useLayoutEffect(() => {
    const el = frame.current!;
    const ro = new ResizeObserver(() => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      const cv = canvas.current!;
      cv.style.width = `${w}px`;
      cv.style.height = `${h}px`;
      c.resize(w, h, view);
    });
    ro.observe(el);
    // Phông số áo tải xong thì vẽ lại cho đúng.
    void document.fonts?.ready.then(() => c.resize(el.clientWidth, el.clientHeight, view));
    return () => ro.disconnect();
  }, [c, view]);

  const resume = useRef(false);
  const openSub = useCallback((off: string | null) => {
    resume.current = c.mode === 'playing';
    c.pause();
    setSub({ off });
  }, [c]);

  const closeSub = () => {
    setSub(null);
    if (resume.current) c.play();
  };

  // Đá nhanh không hoàn tác được nên cần chạm lần hai để xác nhận.
  const [sure, setSure] = useState(false);
  useEffect(() => {
    if (!sure) return;
    const t = setTimeout(() => setSure(false), 3500);
    return () => clearTimeout(t);
  }, [sure]);

  const leave = () => {
    const f = friendly?.fixture ?? useGame.getState().save!.fixtures.find((x) => x.id === useGame.getState().save!.live!.fixtureId)!;
    const r = toResult(s, f);
    if (friendly) useGame.getState().finishFriendly(r);
    else useGame.getState().finishMatch(r, s.decisions);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || sub) return;
      const k = e.key.toLowerCase();
      if (c.mode === 'decision') {
        if (k >= '1' && k <= '3' && Number(k) <= (s.pending?.options.length ?? 0)) {
          e.preventDefault();
          c.choose(Number(k) - 1);
        }
        return;
      }
      if (k === ' ' && !(e.target instanceof HTMLButtonElement)) {
        e.preventDefault();
        c.toggle();
      } else if (k === '1' || k === '2' || k === '4') setSettings({ speed: Number(k) as 1 | 2 | 4 });
      else if (me !== null) {
        const o = ORDERS.find((x) => x[2].toLowerCase() === k);
        if (o) c.command({ t: 'order', side: me, order: o[0] });
        else if (k === 'r' && c.mode !== 'done') openSub(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [c, me, s, sub, setSettings, openSub]);

  const wait = mine ? Math.max(0, mine.orderReadyAt - s.time) : 0;
  const active = mine?.mods.find((x) => x.source === 'order');
  const goalClub = c.goal ? clubs[c.goal.side] : null;

  return (
    <div className="mx-auto flex h-dvh max-w-[1500px] flex-col overflow-hidden bg-paper lg:grid lg:grid-cols-[minmax(0,1fr)_420px] lg:grid-rows-[auto_minmax(0,1fr)_auto_auto]">
      {/* Bảng tỉ số */}
      <header className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center bg-ink text-white lg:col-span-2">
        {([0, 1] as const).map((i) => (
          <div key={i} className={`flex min-w-0 items-center gap-2 py-1.5 ${i ? 'order-3 flex-row-reverse pr-3 text-right' : 'pl-3'}`}>
            <Crest club={clubs[i]} size={34} />
            <span className="min-w-0">
              <span className="poster block truncate text-[17px] sm:text-[21px]">{clubs[i].short}</span>
              <i className="block h-1.5 w-full max-w-24 border border-white/40" style={{ background: c.kits[i].main, marginLeft: i ? 'auto' : 0 }} />
            </span>
          </div>
        ))}
        <div className="order-2 px-2 text-center" aria-live="polite">
          <span className="poster text-[31px] leading-[1.15] whitespace-nowrap">{home.stats.goals} - {away.stats.goals}</span>
          <span className="num -mt-1 block text-[17px] leading-none text-white/85">{c.mode === 'done' ? 'Hết giờ' : c.mode === 'halftime' ? 'Nghỉ giữa giờ' : `${minuteLabel(s)}'`}</span>
        </div>
      </header>

      {/* Sân */}
      <div ref={frame} className={`relative shrink-0 overflow-hidden bg-[#2f6d36] lg:h-auto lg:min-h-0 ${view === 'doc' ? 'h-[41dvh]' : 'aspect-[112/75] max-h-[46dvh]'} lg:aspect-auto lg:max-h-none`}>
        <canvas ref={canvas} className="absolute inset-0 block" aria-label="Sân bóng" role="img" />
        {c.mode === 'goal' && c.goal && goalClub && (
          <button type="button" onClick={() => c.skip()} className="absolute inset-0 grid place-items-center overflow-hidden" aria-label="Bỏ qua">
            <span className="slam px-6 py-3 text-center" style={{ background: c.kits[c.goal.side].main, color: c.kits[c.goal.side].text, boxShadow: '0 0 0 5px #15110c' }}>
              <span className="poster block text-[64px] leading-[1.15] lg:text-[104px]">Vào!</span>
              <span className="block text-[17px] font-extrabold">{s.setup.players[c.goal.scorer]!.short} {c.goal.minute}'</span>
            </span>
          </button>
        )}
        {c.mode === 'replay' && (
          <button type="button" onClick={() => c.skip()} className="absolute inset-0 flex items-start justify-between p-2">
            <span className="poster bg-bad px-3 text-lg text-white">Chiếu lại</span>
            <span className="bg-ink px-3 py-1 text-sm font-semibold text-white">Chạm để bỏ qua</span>
          </button>
        )}
        {(c.mode === 'paused' || c.mode === 'halftime') && !sub && (
          <button type="button" onClick={() => c.play()} className="absolute inset-0 grid place-items-center bg-ink/35">
            <span className="grid place-items-center gap-2 text-center">
              <span className="poster bg-white px-6 py-2 text-[26px] text-ink">
                {c.mode === 'halftime' ? 'Vào hiệp hai' : s.tick === 0 ? 'Bắt đầu' : 'Đá tiếp'}
              </span>
              {c.mode === 'halftime' && <span className="max-w-72 bg-ink px-3 py-1 text-sm text-white">Giờ nghỉ là lúc tốt nhất để chỉnh chiến thuật.</span>}
              {s.tick === 0 && <span className="max-w-80 bg-ink px-3 py-1 text-sm text-white">{restarted ? 'Trò chơi vừa cập nhật nên trận này đá lại từ đầu.' : me === null ? why[0] : why[me === 0 ? 1 : 0]}</span>}
            </span>
          </button>
        )}
        {c.mode === 'done' && (
          <div className="absolute inset-0 grid place-items-center bg-ink/55 p-4">
            <button type="button" autoFocus onClick={leave} className="btn-main max-w-72 bg-white! text-ink!">Xem kết quả</button>
          </div>
        )}
      </div>

      {/* Tốc độ */}
      <div className="flex shrink-0 items-stretch border-b-2 border-ink lg:col-start-1 lg:row-start-3 lg:border-t-2 lg:border-b-0">
        <button type="button" disabled={busy} onClick={() => c.toggle()} className="grid h-11 w-13 place-items-center disabled:opacity-40" aria-label={c.mode === 'playing' ? 'Tạm dừng' : 'Chạy tiếp'}>
          <svg viewBox="0 0 20 20" width="20" height="20" fill="currentColor">{c.mode === 'playing' ? <path d="M4 3h4v14H4zM12 3h4v14h-4z" /> : <path d="M5 2l13 8-13 8z" />}</svg>
        </button>
        {([1, 2, 4] as const).map((v) => (
          <button key={v} type="button" aria-pressed={settings.speed === v} onClick={() => setSettings({ speed: v })} className="num w-11 border-l border-rule text-lg aria-pressed:bg-ink aria-pressed:text-white">{v}x</button>
        ))}
        <button type="button" disabled={c.mode === 'done'} onClick={() => (sure ? c.finishNow() : setSure(true))} className={`min-w-0 flex-1 border-l border-rule px-2 text-sm leading-tight font-semibold disabled:opacity-40 ${sure ? 'bg-bad text-white' : ''}`}>
          {sure ? (me === null ? 'Chạm lần nữa để tới kết quả' : 'Chạm lần nữa, trợ lý cầm nốt') : <>Đá nhanh<span className="max-[380px]:hidden"> đến hết trận</span></>}
        </button>
        {!wide && (
          <button type="button" onClick={() => setSettings({ view: view === 'doc' ? 'ngang' : 'doc' })} className="grid w-11 place-items-center border-l border-rule" aria-label={view === 'doc' ? 'Xem toàn sân nằm ngang' : 'Xem sân dọc theo bóng'}>
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2">{view === 'doc' ? <path d="M2 6h20v12H2zM12 6v12" /> : <path d="M6 2h12v20H6zM6 12h12" />}</svg>
          </button>
        )}
        <button type="button" onClick={() => setSettings({ sound: !settings.sound })} className="grid w-11 place-items-center border-l border-rule" aria-label={settings.sound ? 'Tắt âm thanh' : 'Bật âm thanh'}>
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor" />{settings.sound ? <path d="M16 9c1.500 1.800 1.500 4.200 0 6M19 6.500c3 3.200 3 7.800 0 11" /> : <path d="M16 9l6 6M22 9l-6 6" />}</svg>
        </button>
      </div>

      {/* Ba thẻ thông tin */}
      <section className="relative flex min-h-0 flex-1 flex-col lg:col-start-2 lg:row-span-3 lg:row-start-2 lg:border-l-4 lg:border-ink">
        <div role="tablist" className="grid shrink-0 grid-cols-3 border-b-2 border-ink">
          {([['dienbien', 'Diễn biến'], ['chienthuat', 'Chiến thuật'], ['thongke', 'Thống kê']] as const).map(([k, t]) => (
            <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className="h-11 font-semibold text-mute aria-selected:bg-club aria-selected:text-on-club">{t}</button>
          ))}
        </div>
        <div role="tabpanel" className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
          {tab === 'dienbien' && <Feed lines={c.lines} count={c.lines.length} kits={c.kits} human={me} />}
          {tab === 'thongke' && <StatsView stats={[home.stats, away.stats]} kits={c.kits} names={s.setup.names} />}
          {tab === 'chienthuat' && (
            <div className="grid gap-5 p-3">
              {me !== null && mine && foe ? (
                <>
                  <p className="bg-wash p-3 text-[15px]">
                    <b>{s.setup.names[me === 0 ? 1 : 0]}</b> đang đá {foe.tactics.formation}, {(['mentality', 'pressing', 'tempo'] as const).map((k) => `${LEVEL_TEXT[k].name.toLowerCase()} ${LEVEL_TEXT[k].items[foe.tactics[k]].toLowerCase()}`).join(', ')}.
                  </p>
                  <TacticsForm value={mine.tactics} onChange={(tactics) => c.command({ t: 'tactics', side: me, tactics })} />
                  <div>
                    <p className="mb-1 flex justify-between font-semibold"><span>Trên sân</span><span className="text-mute">Đã thay {mine.subsUsed}/{B.subs.max}</span></p>
                    {[...mine.on].sort((a, b) => a.slot - b.slot).map((p) => {
                      const d = s.setup.players[p.id]!;
                      return (
                        <div key={p.id} className="grid min-h-12 grid-cols-[30px_38px_minmax(0,1fr)_auto_auto] items-center gap-2 border-b border-rule">
                          <span className="num text-lg">{d.number}</span>
                          <span className="num text-mute">{POS_CODE[p.role]}</span>
                          <span className="truncate font-semibold">{d.short}{p.yellow > 0 && <i className="ml-1.5 inline-block h-3.5 w-2.5 translate-y-0.5 bg-[#f5c518]" title="Thẻ vàng" />}</span>
                          <Stamina v={p.stamina} />
                          <button type="button" disabled={mine.subsUsed >= B.subs.max || c.mode === 'done'} onClick={() => openSub(p.id)} className="min-h-11 px-2 text-sm font-semibold text-club-ink underline underline-offset-4 disabled:opacity-40">Thay</button>
                        </div>
                      );
                    })}
                  </div>
                </>
              ) : (
                ([0, 1] as const).map((i) => (
                  <div key={i}>
                    <p className="poster text-xl">{s.setup.names[i]}: {s.teams[i].tactics.formation}</p>
                    <p>{(['mentality', 'pressing', 'tempo'] as const).map((k) => `${LEVEL_TEXT[k].name} ${LEVEL_TEXT[k].items[s.teams[i].tactics[k]].toLowerCase()}`).join('. ')}.</p>
                    <p className="text-mute">HLV {clubs[i].coach}: {why[i]}</p>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
        {c.mode === 'decision' && s.pending && (
          <DecisionCard key={s.decisions.length} q={s.pending} minute={minuteLabel(s)} countdown={c.countdown} onPick={(i) => c.choose(i)} />
        )}
      </section>

      {/* Chỉ đạo nhanh */}
      {me !== null && (
        <div className="grid shrink-0 grid-cols-4 border-t-2 border-ink pb-[env(safe-area-inset-bottom)] lg:col-start-1 lg:row-start-4">
          {ORDERS.map(([id, name, key]) => {
            const isOn = active?.id === `order-${id}`;
            const left = isOn ? Math.max(0, active.until - s.time) / B.order.duration : 0;
            return (
              <button
                key={id} type="button" disabled={busy || wait > 0} onClick={() => c.command({ t: 'order', side: me, order: id })}
                className={`relative h-15 overflow-hidden border-r-2 border-ink px-1 leading-tight font-extrabold ${isOn ? 'bg-club text-on-club' : wait > 0 ? 'text-mute' : 'bg-white hover:bg-wash'}`}
              >
                {wait > 0 && !isOn && <span className="absolute inset-y-0 left-0 bg-rule" style={{ width: `${(wait / B.order.cooldown) * 100}%` }} />}
                {isOn && <span className="absolute bottom-0 left-0 h-1.5 bg-on-club" style={{ width: `${left * 100}%` }} />}
                <span className="relative block text-[15px] whitespace-nowrap max-[380px]:text-[13.500px]">{name}</span>
                <span className="relative block text-xs font-semibold">{isOn ? `còn ${Math.ceil((active.until - s.time) / 60)} phút` : wait > 0 ? `chờ ${Math.ceil(wait / 60)} phút` : wide ? `phím ${key}` : 'sẵn sàng'}</span>
              </button>
            );
          })}
          <button type="button" disabled={busy || mine!.subsUsed >= B.subs.max} onClick={() => openSub(null)} className="h-15 bg-ink px-1 leading-tight font-extrabold text-white disabled:opacity-50">
            <span className="block text-[15px] whitespace-nowrap max-[380px]:text-[13.500px]">Thay người</span>
            <span className="block text-xs font-semibold">còn {B.subs.max - mine!.subsUsed}{wide ? ', phím R' : ''}</span>
          </button>
        </div>
      )}

      {sub && me !== null && (
        <SubSheet
          s={s} side={me} start={sub.off} onClose={closeSub}
          onSub={(off, on) => {
            c.command({ t: 'sub', side: me, off, on });
            closeSub();
          }}
        />
      )}
    </div>
  );
}

export function useMedia(q: string): boolean {
  const mq = useMemo(() => window.matchMedia(q), [q]);
  return useSyncExternalStore(
    (f) => {
      mq.addEventListener('change', f);
      return () => mq.removeEventListener('change', f);
    },
    () => mq.matches,
  );
}
