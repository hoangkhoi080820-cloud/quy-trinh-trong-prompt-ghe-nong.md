import type { ReactNode } from 'react';
import { clubById } from '../data/clubs';
import { useGame, type Screen } from '../store/game';
import { Crest } from './Crest';

const ITEMS: [Screen, string, string][] = [
  ['trangchu', 'Trang chủ', 'M3 11.500 12 4l9 7.500V20h-6v-5H9v5H3z'],
  ['giaidau', 'Giải đấu', 'M6 4h12v3h3v2c0 2.500-1.500 4-4 4.300A5 5 0 0 1 13 16v2h4v2H7v-2h4v-2a5 5 0 0 1-4-2.700C4.500 13 3 11.500 3 9V7h3zm0 5H5c0 1.200.4 2 1.300 2.200zm12 0c0 .8-.1 1.600-.3 2.200C18.600 11 19 10.200 19 9z'],
  ['doibong', 'Đội bóng', 'M8 3 2 6.500 4 11l2.500-1V21h11V10l2.500 1 2-4.500L16 3c-.5 1.700-2 3-4 3S8.500 4.700 8 3z'],
];

/** Khung chung các màn quản lý: điều hướng dưới đáy trên điện thoại, trên đầu ở màn rộng. */
export function Shell({ children }: { children: ReactNode }) {
  const screen = useGame((g) => g.screen);
  const go = useGame((g) => g.go);
  const clubId = useGame((g) => g.save!.clubId);
  const club = clubById(clubId);
  return (
    <div className="flex min-h-dvh flex-col md:pt-16">
      <nav aria-label="Chính" className="fixed inset-x-0 bottom-0 z-30 border-t-4 border-ink bg-paper pb-[env(safe-area-inset-bottom)] md:top-0 md:bottom-auto md:border-t-0 md:border-b-4 md:pb-0">
        <div className="mx-auto flex max-w-6xl items-stretch md:h-15 md:px-6">
          <button type="button" onClick={() => go('batdau')} className="hidden items-center gap-3 pr-8 md:flex" aria-label="Về màn bắt đầu">
            <Crest club={club} size={38} />
            <span className="poster text-2xl">Ghế Nóng</span>
          </button>
          {ITEMS.map(([id, name, d]) => (
            <button
              key={id} type="button" aria-current={screen === id ? 'page' : undefined} onClick={() => go(id)}
              className="flex h-14 flex-1 flex-col items-center justify-center text-[13px] font-semibold text-mute aria-[current=page]:bg-club aria-[current=page]:text-on-club md:h-auto md:flex-none md:flex-row md:gap-2 md:px-6 md:text-base"
            >
              <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" fillRule="evenodd" aria-hidden="true"><path d={d} /></svg>
              {name}
            </button>
          ))}
        </div>
      </nav>
      <main className="flex-1 pb-[calc(76px+env(safe-area-inset-bottom))] md:pb-16">{children}</main>
    </div>
  );
}

export const Wrap = ({ children, className = '' }: { children: ReactNode; className?: string }) => <div className={`mx-auto w-full max-w-6xl px-4 md:px-6 ${className}`}>{children}</div>;

/** Thanh trên cùng cho các màn phụ có nút quay lại. */
export function BackBar({ title, to, right }: { title: string; to: Screen; right?: ReactNode }) {
  const go = useGame((g) => g.go);
  return (
    <header className="sticky top-0 z-20 border-b-4 border-ink bg-paper">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-1 pr-4 md:px-6">
        <button type="button" onClick={() => go(to)} className="grid size-14 place-items-center" aria-label="Quay lại">
          <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="3"><path d="M14 4l-8 8 8 8M6 12h15" /></svg>
        </button>
        <h1 className="poster min-w-0 flex-1 truncate text-2xl">{title}</h1>
        {right}
      </div>
    </header>
  );
}
