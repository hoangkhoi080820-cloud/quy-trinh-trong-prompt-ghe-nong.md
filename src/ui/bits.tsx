import type { ReactNode } from 'react';
import { ATTR_NAME, POS_CODE } from '../data/positions';
import { overall } from '../engine/ratings';
import type { Level, Player, Tactics } from '../engine/types';
import { FORMATION_IDS } from '../engine/formations';

export const LEVEL_TEXT: Record<'mentality' | 'pressing' | 'tempo', { name: string; items: [string, string, string]; hint: [string, string, string] }> = {
  mentality: {
    name: 'Tâm thế', items: ['Phòng ngự', 'Cân bằng', 'Tấn công'],
    hint: ['Đứng thấp, ít người dâng, khó bị xuyên thủng.', 'Không nghiêng về bên nào.', 'Đông người dâng lên, phía sau thưa hơn.'],
  },
  pressing: {
    name: 'Pressing', items: ['Thấp', 'Vừa', 'Cao'],
    hint: ['Giữ vị trí, đỡ tốn sức, nhường bóng ở xa.', 'Áp sát từ giữa sân.', 'Đoạt bóng sớm nhưng tốn sức và hở phía sau.'],
  },
  tempo: {
    name: 'Nhịp độ', items: ['Chậm', 'Vừa', 'Nhanh'],
    hint: ['Chuyền chắc, giữ sức, ít bất ngờ.', 'Nhịp bình thường.', 'Lên bóng nhanh, chuyền dễ sai, mau mệt.'],
  },
};

export function Seg<T extends string | number>({ label, value, items, onPick, disabled }: {
  label: string; value: T; items: readonly (readonly [T, string])[]; onPick: (v: T) => void; disabled?: boolean;
}) {
  return (
    <div role="group" aria-label={label} className="seg">
      {items.map(([v, text]) => (
        <button key={String(v)} type="button" aria-pressed={v === value} disabled={disabled} onClick={() => onPick(v)}>{text}</button>
      ))}
    </div>
  );
}

/** Bộ chọn chiến thuật, dùng chung cho màn trước trận và trong trận. */
export function TacticsForm({ value, onChange }: { value: Tactics; onChange: (t: Tactics) => void }) {
  return (
    <div className="grid gap-4">
      <div>
        <p className="mb-1 font-semibold">Sơ đồ</p>
        <Seg label="Sơ đồ" value={value.formation} items={FORMATION_IDS.map((f) => [f, f] as const)} onPick={(formation) => onChange({ ...value, formation })} />
      </div>
      {(['mentality', 'pressing', 'tempo'] as const).map((k) => {
        const T = LEVEL_TEXT[k];
        return (
          <div key={k}>
            <p className="mb-1 font-semibold">{T.name}</p>
            <Seg label={T.name} value={value[k]} items={T.items.map((n, i) => [i as Level, n] as const)} onPick={(v) => onChange({ ...value, [k]: v })} />
            <p className="mt-1 text-sm text-mute">{T.hint[value[k]]}</p>
          </div>
        );
      })}
    </div>
  );
}

export function Stamina({ v }: { v: number }) {
  const c = v > 70 ? '#17663a' : v > 52 ? '#b06a00' : '#b3201c';
  return (
    <span className="inline-flex items-center gap-1.5" title={`Thể lực ${Math.round(v)}`}>
      <span className="block h-2 w-10 bg-rule"><span className="block h-full" style={{ width: `${v}%`, background: c }} /></span>
      <span className="num w-6 text-right text-[15px]">{Math.round(v)}</span>
    </span>
  );
}

export function Head({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return (
    <div className="head flex items-baseline justify-between gap-3">
      <h2>{children}</h2>
      {right}
    </div>
  );
}

export const PosTag = ({ p }: { p: Player }) => <span className="num inline-block w-9 text-[15px] text-mute">{POS_CODE[p.pos]}</span>;

export function AttrBars({ p }: { p: Player }) {
  const keys = (['pace', 'shoot', 'pass', 'dribble', 'defend', 'physical'] as const).map((k) => [k, p.attrs[k]] as const);
  const list = p.pos === 'TM' ? [['keeping', p.attrs.keeping] as const, ...keys] : keys;
  return (
    <dl className="grid gap-2">
      {list.map(([k, v]) => (
        <div key={k} className="grid grid-cols-[88px_minmax(0,1fr)_32px] items-center gap-3">
          <dt className="text-sm">{ATTR_NAME[k]}</dt>
          <div className="h-3 bg-wash"><div className="h-full bg-club-ink" style={{ width: `${v}%` }} /></div>
          <dd className="num text-right text-lg leading-none">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

export const Ovr = ({ p }: { p: Player }) => <span className="num text-xl leading-none">{overall(p)}</span>;

/** Hộp thoại phủ, đóng bằng Esc hoặc chạm ra ngoài. */
export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-ink/55 md:items-center"
      onClick={(e) => e.target === e.currentTarget && onClose()}
      onKeyDown={(e) => {
        if (e.key === 'Escape') onClose();
        e.stopPropagation();
      }}
    >
      <div role="dialog" aria-modal="true" aria-label={title} className="rise flex max-h-[88dvh] w-full max-w-lg flex-col bg-paper">
        <div className="flex items-center justify-between border-b-4 border-ink pl-4">
          <h2 className="poster text-[22px]">{title}</h2>
          <button type="button" autoFocus onClick={onClose} className="grid size-12 place-items-center text-2xl" aria-label="Đóng">✕</button>
        </div>
        <div className="overflow-y-auto overscroll-contain p-4 pb-[max(16px,env(safe-area-inset-bottom))]">{children}</div>
      </div>
    </div>
  );
}
