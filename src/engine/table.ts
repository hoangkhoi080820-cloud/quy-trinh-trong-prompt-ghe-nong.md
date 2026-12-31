import type { MatchResult, TableRow } from './types';

type Scored = Pick<MatchResult, 'home' | 'away' | 'score' | 'round'>;

/**
 * Xếp hạng: điểm, hiệu số, bàn thắng, đối đầu (điểm rồi hiệu số trong nhóm bằng nhau), cuối cùng là mã đội
 * để thứ tự luôn xác định.
 */
export function buildTable(clubIds: readonly string[], results: readonly Scored[]): TableRow[] {
  const rows = tally(clubIds, results);
  const list = [...rows.values()];
  const base = (a: TableRow, b: TableRow) => b.points - a.points || b.gd - a.gd || b.gf - a.gf;
  list.sort((a, b) => base(a, b) || a.clubId.localeCompare(b.clubId));

  const out: TableRow[] = [];
  for (let i = 0; i < list.length; ) {
    let j = i + 1;
    while (j < list.length && base(list[i]!, list[j]!) === 0) j++;
    const group = list.slice(i, j);
    if (group.length > 1) {
      const ids = group.map((g) => g.clubId);
      const mini = tally(ids, results.filter((r) => ids.includes(r.home) && ids.includes(r.away)));
      group.sort((a, b) => base(mini.get(a.clubId)!, mini.get(b.clubId)!) || a.clubId.localeCompare(b.clubId));
    }
    out.push(...group);
    i = j;
  }
  return out;
}

function tally(clubIds: readonly string[], results: readonly Scored[]): Map<string, TableRow> {
  const rows = new Map<string, TableRow>();
  for (const id of clubIds) {
    rows.set(id, { clubId: id, played: 0, won: 0, drawn: 0, lost: 0, gf: 0, ga: 0, gd: 0, points: 0, form: [] });
  }
  for (const r of [...results].sort((a, b) => a.round - b.round)) {
    apply(rows.get(r.home), r.score[0], r.score[1]);
    apply(rows.get(r.away), r.score[1], r.score[0]);
  }
  return rows;
}

function apply(row: TableRow | undefined, gf: number, ga: number): void {
  if (!row) return;
  row.played++;
  row.gf += gf;
  row.ga += ga;
  row.gd = row.gf - row.ga;
  if (gf > ga) {
    row.won++;
    row.points += 3;
    row.form.push('T');
  } else if (gf === ga) {
    row.drawn++;
    row.points += 1;
    row.form.push('H');
  } else {
    row.lost++;
    row.form.push('B');
  }
}
