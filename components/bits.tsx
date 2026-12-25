import { bn, pct, PRIORITY, SIGN, STATUS, tone, type Priority, type Status } from "@/lib/meta";
import type { Tally } from "@/lib/data";

export function StatusTag({ status, negative }: { status: Status | null; negative: boolean }) {
  const t = tone(status, negative);
  return <span className={`tag ${t}`}><i aria-hidden="true">{SIGN[t]}</i>{status ? STATUS[status] : "উত্তর নেই"}</span>;
}
export const PriorityTag = ({ p }: { p: Priority | null }) => p ? <span className={`prio ${p}`}>{PRIORITY[p]}</span> : null;

/** Yes / partial / no / not applicable as one stacked bar, with the counts written out. */
export function AnswerBar({ t, negative, compact }: { t: Record<Status, number>; negative: boolean; compact?: boolean }) {
  const none = t.na + t.not_observed, total = t.yes + t.partial + t.no + none;
  const parts = [
    { k: negative ? "bad" : "good", n: t.yes, l: negative ? "হ্যাঁ" : "আছে" }, { k: "mid", n: t.partial, l: "আংশিক" },
    { k: negative ? "good" : "bad", n: t.no, l: negative ? "না" : "নেই" }, { k: "none", n: none, l: "প্রযোজ্য নয়" },
  ].filter((p) => p.n > 0);
  return (
    <div className="abar">
      <div className="track" role="img" aria-label={parts.map((p) => `${p.l} ${bn(p.n)}`).join(", ")}>
        {parts.map((p) => <span key={p.l} className={p.k} style={{ flexGrow: p.n }} title={`${p.l}: ${bn(p.n)}টি বিদ্যালয় (${bn(pct(p.n, total))}%)`} />)}
      </div>
      {!compact && <ul>{parts.map((p) => <li key={p.l}><i className={p.k} aria-hidden="true" />{p.l} <b>{bn(p.n)}</b></li>)}</ul>}
    </div>
  );
}
export const emptyTally = (): Tally => ({ yes: 0, partial: 0, no: 0, not_observed: 0, na: 0, critical: 0, high: 0 });

/** Girls and boys side by side for each class or group. */
export function GirlsBoys({ labels, now, before }: { labels: string[]; now: [number, number][]; before?: [number, number][] }) {
  const max = Math.max(1, ...now.flat());
  return (
    <div className="gb">
      <ul className="key"><li><i className="s1" />ছাত্রী</li><li><i className="s2" />ছাত্র</li></ul>
      <table><thead><tr><th scope="col">শ্রেণি</th><th scope="col">ছাত্রী ও ছাত্র</th><th scope="col">মোট</th>{before && <th scope="col">২০২৫</th>}</tr></thead>
        <tbody>{labels.map((l, i) => { const [b, g] = now[i]; return (
          <tr key={l}><th scope="row">{l}</th>
            <td><span className="hb s1" title={`${l}, ছাত্রী: ${bn(g)}`}><i style={{ width: `${(g / max) * 100}%` }} />{bn(g)}</span><span className="hb s2" title={`${l}, ছাত্র: ${bn(b)}`}><i style={{ width: `${(b / max) * 100}%` }} />{bn(b)}</span></td>
            <td className="n">{bn(b + g)}</td>{before && <td className="n soft">{bn(before[i][0] + before[i][1])}</td>}</tr>); })}</tbody></table>
    </div>
  );
}
