import type { Club, CrestIcon, CrestShape } from '../engine/types';
import { distance, onColor } from '../render/color';

const SHAPE: Record<CrestShape, string> = {
  khien: 'M8 7h48v27c0 13-11 20-24 26C19 54 8 47 8 34z',
  tron: 'M32 4a28 28 0 1 1 0 56a28 28 0 1 1 0-56z',
  thoi: 'M32 2l27 30-27 30L5 32z',
  co: 'M9 5h46v53L32 47 9 58z',
  lucgiac: 'M32 3l26 14.5v29L32 61 6 46.500v-29z',
};

/** Hình vẽ tay đơn giản, mỗi CLB một biểu tượng gắn với địa phương. */
const ICON: Record<CrestIcon, React.ReactNode> = {
  // Mái ngói phố cổ
  mai: <path d="M14 27c7 0 13-4 18-10 5 6 11 10 18 10l-3 5H17zM20 34h24v11h-7v-7H27v7h-7z" />,
  haiau: <path d="M10 27c8-7 15-6 22 3 7-9 14-10 22-3-8-1-13 2-17 8l-5 8-5-8c-4-6-9-9-17-8z" />,
  // Búp chè một tôm hai lá
  che: <path d="M32 13c5 6 5 13 0 19-5-6-5-13 0-19zM30 35c-9 1-15-4-17-12 9 0 15 4 17 12zM34 35c2-8 8-12 17-12-2 8-8 13-17 12zM30.500 36h3v14h-3z" />,
  nui: <path d="M9 41l14-21 8 11 6-8 18 18zM14 45h36v3H14zM21 50h22v3H21z" />,
  // Cổng thành nhiều tầng mái
  vuongmien: <path d="M32 11l7 7H25zM20 20h24l4 6H16zM19 28h26v4H19zM14 34h36v15H39v-7a7 7 0 0 0-14 0v7H14z" />,
  hoa: (
    <>
      {Array.from({ length: 10 }, (_, i) => <ellipse key={i} cx="32" cy="16.500" rx="3.600" ry="8.500" transform={`rotate(${i * 36} 32 28)`} />)}
      <circle cx="32" cy="28" r="5.500" className="crest-hole" />
    </>
  ),
  voi: <path d="M18 18c5-5 18-6 24-1 7 0 10 6 7 14-2 4-5 5-8 4-1 5-3 8-5 9l-1 8c-1 4-7 4-8 0h4l-1-9c-6 1-9-3-10-8-6-3-7-11-2-17z" />,
  // Thuyền buồm trên bến
  thuyen: <path d="M31 11v25H16c3-11 8-19 15-25zM34 15c7 5 11 12 12 21H34zM11 39h42c-3 7-8 10-14 10H25c-6 0-11-3-14-10z" />,
  // Hai mái chèo và ghe chợ nổi
  cheo: <path d="M16 13l4-1 12 17 12-17 4 1 1 5-14 15 8 11-3 2-8-10-8 10-3-2 8-11-14-15zM12 46c13 5 27 5 40 0l-4 8H16z" />,
  // Cây đước rễ chùm
  duoc: <path d="M32 9c10 0 16 5 16 11s-6 9-14 9v7c7 1 12 6 14 15h-4c-1-6-5-10-9-11l1 11h-3l-1-12-1 12h-3l1-11c-4 1-8 5-9 11h-4c2-9 7-14 14-15v-7c-8 0-14-3-14-9S22 9 32 9z" />,
};

export function Crest({ club, size = 48, className = '' }: { club: Club; size?: number; className?: string }) {
  const [a, b] = club.colors;
  const mark = distance(a, b) > 160 ? b : onColor(a);
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} className={`shrink-0 ${className}`} role="img" aria-label={`Huy hiệu ${club.name}`}>
      <path d={SHAPE[club.crest.shape]} fill={mark} stroke="#15110c" strokeWidth="2" />
      <path d={SHAPE[club.crest.shape]} fill={a} transform="translate(3.200 3.200) scale(.9)" />
      <g fill={mark} transform={club.crest.shape === 'co' ? 'translate(3.200 -1) scale(.9)' : 'translate(3.200 3) scale(.9)'}>
        <g style={{ ['--hole' as string]: a }}>{ICON[club.crest.icon]}</g>
      </g>
    </svg>
  );
}
