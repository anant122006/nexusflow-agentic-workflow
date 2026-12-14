import type { Ticket } from './engine';
export type Step = 'Requested' | 'Approved' | 'Rejected' | 'Withdrawn';
export type Entry = { step: Step; actor: string; time: string; revision: number };
export type Journal = { entries: Entry[]; actor: string; digest: string };
export async function hash(value: string) {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
  return Array.from(new Uint8Array(bytes), (v) => v.toString(16).padStart(2, '0')).join('');
}
export function fingerprint(rows: Ticket[]) {
  return hash(
    JSON.stringify(
      rows
        .map((t) => [t.key, t.title, t.updated, t.done, t.critical, [...t.blockers].sort()])
        .sort(([a], [b]) => String(a).localeCompare(String(b), 'en'))
    )
  );
}
export function transition(
  entries: Entry[],
  step: Step,
  actor: string,
  revision: number,
  ready: boolean
) {
  const last = entries[0];
  if (!actor || revision !== (last?.revision ?? 0)) throw Error('Review changed. Refresh first.');
  if (step === 'Requested') {
    if (last?.step === 'Requested' || last?.step === 'Approved')
      throw Error('Already requested or approved.');
  } else {
    if (last?.step !== 'Requested') throw Error('No active request.');
    if (step === 'Withdrawn') {
      if (actor !== last.actor) throw Error('Only the requester may withdraw.');
    } else if ((step !== 'Approved' && step !== 'Rejected') || last.actor === actor)
      throw Error('A different reviewer is required.');
    if (step === 'Approved' && !ready) throw Error('Release checks are incomplete.');
  }
  return { step, actor, time: new Date().toISOString(), revision: revision + 1 };
}
