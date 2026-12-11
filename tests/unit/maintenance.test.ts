import { describe, expect, it } from 'vitest';
import { taskStatus, worstMood } from '../../src/domain/maintenance';
import { DAY_MS } from '../../src/domain/stats';

const now = new Date(2026, 11, 11, 12).getTime();
const task = (everyDays: number, ago: number) => ({ key: 'k', title: 't', where: 'w', everyDays, lastDoneAt: now - ago * DAY_MS });

describe('maintenance', () => {
  it('en colère si en retard', () => expect(taskStatus(task(7, 9), now).mood).toBe('angry'));
  it('inquiet si bientôt dû', () => expect(taskStatus(task(30, 28), now).mood).toBe('worry'));
  it('tranquille si dans les temps', () => expect(taskStatus(task(75, 20), now).mood).toBe('ok'));
  it('content quand c’est fait aujourd’hui', () => expect(taskStatus(task(7, 0), now).mood).toBe('happy'));
  it('la pire humeur domine', () => {
    expect(worstMood([taskStatus(task(7, 9), now), taskStatus(task(75, 20), now)])).toBe('angry');
  });
});

describe('maintenance : horloge', () => {
  it('« Fait » reste content même si l\u2019horloge affichée a quelques secondes de retard', () => {
    const t = { key: 'k', title: 't', where: 'w', everyDays: 7, lastDoneAt: now + 30_000 };
    expect(taskStatus(t, now).mood).toBe('happy');
  });
});
