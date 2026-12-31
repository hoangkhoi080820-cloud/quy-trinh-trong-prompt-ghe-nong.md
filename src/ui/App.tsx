import { useEffect, useState } from 'react';
import { clubById } from '../data/clubs';
import { themeFor } from '../render/color';
import { useGame } from '../store/game';
import { isOver, myFixture, resultOf } from '../store/season';
import { setSound } from './audio';
import { MatchScreen } from './match/MatchScreen';
import { Home } from './screens/Home';
import { League } from './screens/League';
import { PickClub } from './screens/PickClub';
import { PostMatch } from './screens/PostMatch';
import { PreMatch } from './screens/PreMatch';
import { SeasonEnd } from './screens/SeasonEnd';
import { Squad } from './screens/Squad';
import { Start } from './screens/Start';
import { Watch } from './screens/Watch';
import { Shell } from './Shell';

const POSTER: [string, string] = ['#C8241F', '#FFD23F'];

export function App() {
  const { screen, save, friendly, settings, playOthers } = useGame();
  const [pick, setPick] = useState('bns');

  const neutral = screen === 'batdau' || screen === 'xemai';
  const colors = neutral ? POSTER : screen === 'chonclb' ? clubById(pick).colors : friendly ? clubById(friendly.fixture.home).colors : save ? clubById(save.clubId).colors : POSTER;
  const key = colors.join();
  useEffect(() => {
    const t = themeFor(colors);
    const st = document.documentElement.style;
    for (const [k, v] of Object.entries({ '--club': t.club, '--club-deep': t.clubDeep, '--on-club': t.on, '--club2': t.second, '--on-club2': t.onSecond, '--club-ink': t.clubInk })) st.setProperty(k, v);
  }, [key]);

  useEffect(() => setSound(settings.sound), [settings.sound]);

  // Đã đá xong trận của mình mà vòng chưa khép lại (kể cả khi vừa mở lại trình duyệt) thì đá nốt các sân khác.
  const mine = save && !isOver(save) ? myFixture(save) : undefined;
  const pending = !!save && !!mine && !!resultOf(save, mine.id);
  useEffect(() => {
    if (pending) void playOthers();
  }, [pending, playOthers]);

  return (
    <>
      <Notice />
      {screen === 'batdau' && <Start />}
      {screen === 'chonclb' && <PickClub id={pick} onPick={setPick} />}
      {screen === 'xemai' && <Watch />}
      {screen === 'truoctran' && <PreMatchGate />}
      {screen === 'trandau' && <MatchScreen key={friendly ? friendly.seed : 'mua'} />}
      {screen === 'sautran' && <PostMatch />}
      {save && ['trangchu', 'giaidau', 'doibong', 'hetmua'].includes(screen) && (
        <Shell>
          {screen === 'trangchu' && <Home />}
          {screen === 'giaidau' && <League />}
          {screen === 'doibong' && <Squad />}
          {screen === 'hetmua' && (isOver(save) ? <SeasonEnd /> : <Home />)}
        </Shell>
      )}
    </>
  );
}

/** Nút quay lại của trình duyệt có thể đưa về màn trước trận khi trận đã đá xong. */
function PreMatchGate() {
  const save = useGame((g) => g.save);
  const go = useGame((g) => g.go);
  const f = save && !isOver(save) ? myFixture(save) : undefined;
  const ok = !!save && !!f && !save.live && !resultOf(save, f.id);
  useEffect(() => {
    if (!ok) go('trangchu');
  }, [ok, go]);
  return ok ? <PreMatch /> : null;
}

const NOTICE = {
  corrupt: 'Bản lưu bị hỏng nên không mở được. Bản gốc đã được cất riêng trong trình duyệt, bạn có thể bắt đầu ván mới.',
  newer: 'Bản lưu thuộc về một phiên bản game mới hơn. Hãy tải lại trang để cập nhật, hoặc bắt đầu ván mới.',
  blocked: 'Trình duyệt không cho lưu dữ liệu. Bạn vẫn chơi được, nhưng đóng trang là mất ván.',
  full: 'Không ghi được bản lưu, có thể bộ nhớ trình duyệt đã đầy. Đóng trang lúc này sẽ mất tiến trình mới nhất.',
} as const;

function Notice() {
  const { loadStatus, canSave, dismissNotice } = useGame();
  const [hidden, setHidden] = useState(false);
  const kind = loadStatus === 'corrupt' || loadStatus === 'newer' || loadStatus === 'blocked' ? loadStatus : canSave ? null : 'full';
  if (!kind || hidden) return null;
  return (
    <div role="alert" className="fixed inset-x-0 top-0 z-60 flex items-center gap-3 border-b-4 border-ink bg-[#ffe08a] py-1 pr-1 pl-4 text-[15px] leading-snug">
      <p className="flex-1 py-1">{NOTICE[kind]}</p>
      <button type="button" className="grid size-11 shrink-0 place-items-center text-xl" aria-label="Đóng thông báo" onClick={() => { setHidden(true); if (loadStatus === 'corrupt') dismissNotice(); }}>✕</button>
    </div>
  );
}
