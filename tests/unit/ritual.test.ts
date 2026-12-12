import { describe, expect, it } from 'vitest';
import { addLane, applyToEntry, finish, lanesFor, laneMs, newRitual, readRitual, running, startLane, stopLane, toRecipeSteps, toTimings, totalMs } from '../../src/domain/ritual';
import type { Entry } from '../../src/domain/types';

const base: Entry = { at: 0, drink: 'Latte', cat: 'latte', where: 'home' };
describe('rituel à voies', () => {
  it('latte : moudre, shot et lait ; le chrono total démarre au premier geste', () => {
    let r = newRitual('Latte', 'latte', false, lanesFor('latte'));
    expect(r.lanes.map((l) => l.kind)).toEqual(['moudre', 'shot', 'lait']);
    expect(totalMs(r, 5000)).toBe(0);
    r = startLane(r, 'moudre', 1000);
    expect(r.startAt).toBe(1000);
    expect(totalMs(r, 4000)).toBe(3000);
  });
  it('voies parallèles : lait pendant le shot, temps de chacune et total', () => {
    let r = newRitual('Latte', 'latte', false, lanesFor('latte'));
    r = startLane(r, 'moudre', 0); r = stopLane(r, 'moudre', 20_000);
    r = startLane(r, 'shot', 25_000); r = startLane(r, 'lait', 30_000);
    expect(r.lanes.filter(running).map((l) => l.id)).toEqual(['shot', 'lait']);
    r = stopLane(r, 'shot', 55_000);
    r = finish(r, 80_000);
    expect(r.lanes.every((l) => !running(l))).toBe(true);
    expect(toTimings(r, 99).map((t) => [t.kind, t.ms])).toEqual([['moudre', 20_000], ['shot', 30_000], ['lait', 50_000]]);
    expect(totalMs(r, 999_999)).toBe(80_000);
    const e = applyToEntry(base, r, 99);
    expect(e.timeS).toBe(30); expect(e.totalMs).toBe(80_000); expect(e.timings).toHaveLength(3);
  });
  it('une voie jamais lancée n’est pas enregistrée', () => {
    let r = newRitual('Espresso', 'espresso', false, lanesFor('espresso'));
    r = startLane(r, 'shot', 0); r = finish(r, 28_000);
    expect(toTimings(r, 0).map((t) => t.kind)).toEqual(['shot']);
    expect(laneMs(r.lanes[0], 0)).toBe(0);
  });
  it('mode libre : voies ajoutées à la volée, converties en étapes avec « en même temps »', () => {
    let r = newRitual('Chai', 'autre', false, [], true);
    r = addLane(r, 'libre', 'Faire bouillir', {}); r = addLane(r, 'libre', 'Râper le gingembre', { noTimer: true }); r = addLane(r, 'libre', 'Faire bouillir');
    expect(new Set(r.lanes.map((l) => l.id)).size).toBe(3);
    r = startLane(r, r.lanes[0].id, 0); r = startLane(r, r.lanes[1].id, 10_000);
    r = stopLane(r, r.lanes[1].id, 20_000); r = stopLane(r, r.lanes[0].id, 60_000);
    r = startLane(r, r.lanes[2].id, 70_000); r = finish(r, 100_000);
    const steps = toRecipeSteps(r, 0);
    expect(steps.map((s) => s.text)).toEqual(['Faire bouillir', 'Râper le gingembre', 'Faire bouillir']);
    expect(steps.map((s) => !!s.withPrev)).toEqual([false, true, false]);
    expect(steps[0].timerS).toBe(60); expect(steps[1].timerS).toBeUndefined();
  });
  it('reprise : session récente reprise, vieille ou terminée ignorée', () => {
    let r = newRitual('Latte', 'latte', false, lanesFor('latte')); r = startLane(r, 'moudre', 1000);
    expect(readRitual(JSON.stringify(r), 5000)?.name).toBe('Latte');
    expect(readRitual(JSON.stringify(r), 1000 + 7 * 3_600_000)).toBeNull();
    expect(readRitual(JSON.stringify(finish(r, 2000)), 3000)?.endAt).toBe(2000);
    expect(readRitual(JSON.stringify(finish(r, 2000)), 2000 + 7 * 3_600_000)).toBeNull();
    expect(readRitual('pas du json', 0)).toBeNull();
  });
});
