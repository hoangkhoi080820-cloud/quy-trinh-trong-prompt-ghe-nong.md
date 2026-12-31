import { clubById } from '../../data/clubs';
import { isOver, ROUNDS } from '../../store/season';
import { useGame } from '../../store/game';
import { Options } from '../Options';
import { Stool } from '../Stool';

export function Start() {
  const save = useGame((g) => g.save);
  const go = useGame((g) => g.go);
  const resume = useGame((g) => g.resume);
  const club = save && clubById(save.clubId);
  const where = save && (save.live ? 'đang đá dở một trận' : isOver(save) ? 'đã đá xong mùa' : `vòng ${save.round}/${ROUNDS}`);
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[minmax(0,1.25fr)_minmax(380px,1fr)]">
      <div className="rays flex flex-col items-center justify-end overflow-hidden px-4 pt-6 max-lg:min-h-[54dvh] lg:min-h-dvh lg:pt-10">
        <h1 className="poster text-center text-[min(25vw,170px)] leading-[1.2] whitespace-nowrap lg:text-[13.500vw]">Ghế Nóng</h1>
        <p className="max-w-md text-center text-balance text-[17px] leading-snug font-semibold lg:text-xl">Mười tám vòng đấu, một chiếc ghế huấn luyện viên và rất nhiều người muốn ngồi vào đó.</p>
        <Stool className="mt-4 -mb-2 min-h-0 w-[min(56vw,250px)] flex-1 lg:w-[min(34vw,440px)]" />
      </div>
      <div className="flex flex-col justify-center gap-3 border-t-4 border-ink px-4 py-5 lg:border-t-0 lg:border-l-4 lg:px-12">
        {save && club ? (
          <>
            <button type="button" className="btn-main" onClick={resume}>Tiếp tục</button>
            <p className="-mt-1 text-[15px]"><b>{club.name}</b>, mùa {save.season}, {where}.</p>
            <button type="button" className="btn-line min-h-13!" onClick={() => go('chonclb')}>Chơi mới</button>
          </>
        ) : (
          <button type="button" className="btn-main" onClick={() => go('chonclb')}>Chơi mới</button>
        )}
        <button type="button" className="btn-line min-h-13!" onClick={() => go('xemai')}>Chỉ xem AI đấu</button>
        <div className="mt-2 border-t border-rule"><Options /></div>
      </div>
    </div>
  );
}
