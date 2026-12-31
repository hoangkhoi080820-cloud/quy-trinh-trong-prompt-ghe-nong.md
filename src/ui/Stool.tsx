/** Biểu tượng của game: chiếc ghế nhựa quán cóc đang bốc lửa. */
export function Stool({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 300 300" className={className} aria-hidden="true">
      {/* Lửa */}
      <path fill="var(--on-club)" d="M66 132C40 96 66 70 72 40c20 14 26 32 26 48 14-20 14-52 40-82 0 34 26 44 28 78 12-10 14-24 12-38 26 22 24 44 20 58 14-4 20-14 22-26 20 24 16 40 8 54z" />
      <path fill="var(--club2)" d="M88 132c-12-18 0-32 4-46 12 8 14 18 14 26 16-12 14-36 34-54-2 26 22 34 22 58 8-6 12-14 12-24 16 14 14 28 8 40z" />
      {/* Ghế */}
      <g stroke="#15110c" strokeWidth="6" strokeLinejoin="round">
        <path fill="var(--club2)" d="M80 158h140l34 134h-34l-14-52H94l-14 52H46z" />
        <path fill="var(--on-club)" d="M56 126h188l8 34H48z" />
      </g>
      <g fill="#15110c">
        <path d="M108 182h84l10 40H98z" />
        <rect x="92" y="138" width="22" height="9" /><rect x="124" y="138" width="22" height="9" /><rect x="156" y="138" width="22" height="9" /><rect x="188" y="138" width="22" height="9" />
      </g>
    </svg>
  );
}
