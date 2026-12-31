import { useGame } from '../store/game';

/** Hai tùy chọn của người chơi, đặt ở các màn có liên quan thay vì một màn cài đặt riêng. */
export function Options({ only }: { only?: 'countdown' }) {
  const s = useGame((g) => g.settings);
  const set = useGame((g) => g.setSettings);
  const row = (on: boolean, name: string, note: string, flip: () => void) => (
    <button type="button" role="switch" aria-checked={on} onClick={flip} className="flex min-h-13 w-full items-center gap-3 border-b border-rule py-1.5 text-left">
      <span className="min-w-0 flex-1"><b className="block text-[15px]">{name}</b><span className="block text-sm leading-snug text-mute">{note}</span></span>
      <span className={`relative h-7 w-13 shrink-0 border-2 border-ink ${on ? 'bg-ink' : 'bg-white'}`}><i className={`absolute top-0.5 bottom-0.5 w-5 ${on ? 'right-0.5 bg-white' : 'left-0.5 bg-ink'}`} /></span>
    </button>
  );
  return (
    <div>
      {only !== 'countdown' && row(s.sound, 'Âm thanh', 'Tiếng còi, tiếng khán đài.', () => set({ sound: !s.sound }))}
      {row(s.countdown, 'Đếm ngược 10 giây', 'Hết giờ mà chưa chọn thì trợ lý chọn thay bạn.', () => set({ countdown: !s.countdown }))}
    </div>
  );
}
