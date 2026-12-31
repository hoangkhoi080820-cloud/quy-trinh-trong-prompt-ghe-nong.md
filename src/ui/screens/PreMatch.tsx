import { useState } from 'react';
import { autoSheet } from '../../ai/coach';
import { bestLineup } from '../../ai/lineup';
import { clubById } from '../../data/clubs';
import { POS_CODE, POS_NAME } from '../../data/positions';
import { squadOf } from '../../data/squads';
import { FORMATIONS } from '../../engine/formations';
import { overall, positionFit, ratingIn } from '../../engine/ratings';
import type { Player, Pos, Tactics, TeamSheet } from '../../engine/types';
import { kitsFor } from '../../render/color';
import { myFixture, playerStats, tableOf } from '../../store/season';
import { useGame } from '../../store/game';
import { Head, TacticsForm } from '../bits';
import { Crest } from '../Crest';
import { Form } from '../league';
import { Options } from '../Options';
import { BackBar } from '../Shell';

/** Đổi chỗ hai người bất kỳ trong danh sách: trên sân với nhau, hoặc trên sân với dự bị. */
export function swapPlayers(s: TeamSheet, a: string, b: string): TeamSheet {
  const f = (id: string) => (id === a ? b : id === b ? a : id);
  return { ...s, starters: s.starters.map(f), bench: s.bench.map(f) };
}

/** Đổi sơ đồ: giữ nguyên 11 người, xếp lại vào các ô hợp nhất. */
export function changeTactics(s: TeamSheet, t: Tactics, players: Record<string, Player>): TeamSheet {
  if (t.formation === s.tactics.formation) return { ...s, tactics: t };
  return { ...s, tactics: t, starters: bestLineup(s.starters.map((id) => players[id]!), t.formation).starters };
}

/** Ba tiền vệ giữa của 3-5-2 đứng sát nhau, giãn ra một chút để nhãn tên không chồng lên nhau. */
const spread = (v: number) => (v === 0.33 ? 0.29 : v === 0.67 ? 0.71 : v);

export function PreMatch() {
  const save = useGame((g) => g.save)!;
  const setSheet = useGame((g) => g.setSheet);
  const begin = useGame((g) => g.beginMatch);
  const [sel, setSel] = useState<string | null>(null);
  const f = myFixture(save)!;
  const home = f.home === save.clubId;
  const foe = clubById(home ? f.away : f.home);
  const me = clubById(save.clubId);
  const table = tableOf(save);
  const foeRow = table.find((r) => r.clubId === foe.id)!;
  const sheet = save.sheet;
  const slots = FORMATIONS[sheet.tactics.formation];
  const kits = kitsFor(clubById(f.home).colors, clubById(f.away).colors);
  const kit = kits[home ? 0 : 1];
  const at = (id: string): Pos | null => {
    const i = sheet.starters.indexOf(id);
    return i < 0 ? null : slots[i]!.pos;
  };
  const selSlot = sel ? at(sel) : null;
  const tap = (id: string) => {
    if (!sel) return setSel(id);
    // Hai người cùng ngồi dự bị thì đổi chỗ vô nghĩa, coi như chọn lại.
    if (sel !== id && !(sheet.bench.includes(sel) && sheet.bench.includes(id))) {
      setSheet(swapPlayers(sheet, sel, id));
      return setSel(null);
    }
    setSel(sel === id ? null : id);
  };
  const p = sel ? save.players[sel]! : null;
  const stats = playerStats(save);
  const stars = squadOf(save.players, foe.id).sort((a, b) => overall(b) - overall(a)).slice(0, 3);
  const auto = () => {
    setSheet(autoSheet(save.clubId, squadOf(save.players, save.clubId), sheet.tactics));
    setSel(null);
  };

  return (
    <div className="flex min-h-dvh flex-col">
      <BackBar title={`Vòng ${f.round}, gặp ${foe.short}`} to="trangchu" />
      <div className="mx-auto grid w-full max-w-6xl flex-1 content-start gap-6 px-4 pt-4 pb-28 md:px-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-x-12">
        <section className="lg:col-start-2">
          <div className="flex items-center gap-4">
            <Crest club={foe} size={64} />
            <div className="min-w-0">
              <h2 className="poster text-[26px]">{foe.name}</h2>
              <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[15px]">
                {foeRow.played > 0 && <span>Thứ {table.indexOf(foeRow) + 1}, {foeRow.points} điểm</span>}<Form form={foeRow.form} />
              </p>
            </div>
          </div>
          <p className="mt-3"><b>{foe.style.label}.</b> {foe.style.desc} HLV {foe.coach} hay dùng {foe.style.formations.join(' hoặc ')}.</p>
          <p className="mt-2 text-[15px]">
            <b>Cần để mắt:</b> {stars.map((x) => `${x.short} (${POS_NAME[x.pos].toLowerCase()}${stats.get(x.id)!.goals ? `, ${stats.get(x.id)!.goals} bàn` : ''})`).join(', ')}.
          </p>
          <p className="mt-2 text-[15px] text-mute">Sức mạnh chung: {me.short} {me.rating}, {foe.short} {foe.rating}. {home ? 'Bạn đá sân nhà.' : `Bạn đá trên ${foe.stadium.replace('Sân', 'sân')}.`}</p>
        </section>

        <section className="lg:col-start-1 lg:row-span-3 lg:row-start-1">
          <Head right={<button type="button" className="btn-line -my-1 font-body text-[15px] normal-case" onClick={auto}>Tự xếp</button>}>Đội hình</Head>
          <p className="my-2 min-h-11 text-[15px] leading-snug" aria-live="polite">
            {p ? <><b>{p.number}. {p.short}</b>, {POS_NAME[p.pos].toLowerCase()}{p.alt.length ? `, đá được ${p.alt.map((x) => POS_NAME[x].toLowerCase()).join(', ')}` : ''}. Chạm người khác để đổi chỗ.</> : 'Chạm hai cầu thủ để đổi chỗ. Số nhỏ là sức mạnh ở vị trí đang đứng.'}
          </p>
          <div className="relative aspect-[10/11] w-full overflow-hidden bg-[#2f6d36] lg:max-h-[62dvh]">
            <svg viewBox="0 0 100 110" preserveAspectRatio="none" className="absolute inset-0 size-full" fill="none" stroke="#fff" strokeOpacity=".55" strokeWidth=".6" aria-hidden="true">
              {[0, 1, 2, 3, 4].map((i) => <rect key={i} y={i * 22} width="100" height="11" fill="#29622f" stroke="none" />)}
              <path d="M2 -5V108H98V-5M2 8H98M22 108V88H78V108M37 108V100H63V108M38 88a13 9 0 0 1 24 0" /><ellipse cx="50" cy="8" rx="13" ry="11" />
            </svg>
            {sheet.starters.map((id, i) => {
              const s = slots[i]!;
              const d = save.players[id]!;
              const off = positionFit(d, s.pos) < 0.96;
              return (
                <button
                  key={id} type="button" aria-pressed={sel === id} onClick={() => tap(id)}
                  aria-label={`${POS_NAME[s.pos]}: ${d.short}, ${Math.round(ratingIn(d, s.pos))}${off ? ', trái vị trí' : ''}`}
                  style={{ left: `${8 + spread(s.v) * 84}%`, top: i === 0 ? '91%' : `${74 - s.d * 62}%` }}
                  className="absolute flex w-[17.500%] max-w-22 min-w-14 -translate-x-1/2 -translate-y-1/2 flex-col items-center text-center transition-[left,top] duration-200"
                >
                  <span className="relative grid size-9 place-items-center rounded-full border-2 lg:size-11" style={{ background: i === 0 ? '#15110c' : kit.main, color: i === 0 ? '#fff' : kit.text, borderColor: sel === id ? '#ffd23f' : '#15110c', boxShadow: sel === id ? '0 0 0 4px #ffd23f' : undefined }}>
                    <b className="num text-xl leading-none">{d.number}</b>
                  </span>
                  <span className="mt-0.5 w-full truncate bg-ink px-0.5 text-[11.500px] leading-[1.45] font-semibold text-white lg:text-[13px]">{d.short}</span>
                  <span className={`num px-1.5 text-sm leading-tight ${off ? 'bg-bad text-white' : 'bg-white text-ink'}`}>{POS_CODE[s.pos]} {Math.round(ratingIn(d, s.pos))}</span>
                </button>
              );
            })}
          </div>
          <h3 className="mt-4 mb-1 font-semibold">Dự bị{selSlot && <span className="font-normal text-mute">: sức mạnh nếu đá {POS_NAME[selSlot].toLowerCase()}</span>}</h3>
          <div className="grid grid-cols-2 gap-x-4">
            {sheet.bench.map((id) => {
              const d = save.players[id]!;
              return (
                <button key={id} type="button" aria-pressed={sel === id} onClick={() => tap(id)} className="grid min-h-12 grid-cols-[26px_minmax(0,1fr)_auto] items-center gap-2 border-b border-rule px-1 text-left hover:bg-wash aria-pressed:bg-ink aria-pressed:text-white">
                  <span className="num text-lg">{d.number}</span>
                  <span className="min-w-0 leading-tight"><b className="block truncate text-[15px]">{d.short}</b><span className="text-[13px]">{POS_CODE[d.pos]}</span></span>
                  <span className={`num text-xl ${selSlot && positionFit(d, selSlot) < 0.96 && sel !== id ? 'text-bad' : ''}`}>{Math.round(selSlot ? ratingIn(d, selSlot) : overall(d))}</span>
                </button>
              );
            })}
          </div>
        </section>

        <section className="lg:col-start-2">
          <Head>Chiến thuật</Head>
          <div className="mt-3"><TacticsForm value={sheet.tactics} onChange={(t) => { setSheet(changeTactics(sheet, t, save.players)); setSel(null); }} /></div>
        </section>
        <section className="border-t border-rule lg:col-start-2"><Options only="countdown" /></section>
      </div>
      <div className="fixed inset-x-0 bottom-0 z-20 border-t-4 border-ink bg-paper p-3 pb-[max(12px,env(safe-area-inset-bottom))]">
        <button type="button" className="btn-main mx-auto max-w-md" onClick={begin}>Bóng lăn</button>
      </div>
    </div>
  );
}
