import type { MaintMood, MaintTask } from './types';
import { DAY_MS } from './stats';

export interface TaskStatus { task: MaintTask; mood: MaintMood; daysLeft: number; label: string }

/** Humeur de Lemur-nim : content si fait récemment, inquiet si bientôt dû, en colère si en retard. */
export function taskStatus(t: MaintTask, now: number): TaskStatus {
  const due = t.lastDoneAt + t.everyDays * DAY_MS;
  const daysLeft = Math.ceil((due - now) / DAY_MS);
  const doneToday = now - t.lastDoneAt < DAY_MS * 0.9; // « Fait » juste après le dernier rafraîchissement de l’horloge : lastDoneAt peut être légèrement dans le futur
  if (doneToday) return { task: t, mood: 'happy', daysLeft, label: `Fait aujourd’hui · prochain dans ${Math.max(daysLeft, 0)} jour${daysLeft > 1 ? 's' : ''}` };
  if (daysLeft < 0) return { task: t, mood: 'angry', daysLeft, label: `En retard de ${-daysLeft} jour${daysLeft < -1 ? 's' : ''}` };
  const soon = Math.max(1, Math.min(3, Math.round(t.everyDays * 0.15)));
  if (daysLeft <= soon) return { task: t, mood: 'worry', daysLeft, label: daysLeft <= 0 ? 'À faire aujourd’hui' : `Dans ${daysLeft} jour${daysLeft > 1 ? 's' : ''}` };
  return { task: t, mood: 'ok', daysLeft, label: `Dans ${daysLeft} jours` };
}

export function worstMood(list: TaskStatus[]): MaintMood {
  if (list.some((s) => s.mood === 'angry')) return 'angry';
  if (list.some((s) => s.mood === 'worry')) return 'worry';
  return list.some((s) => s.mood === 'happy') ? 'happy' : 'ok';
}
