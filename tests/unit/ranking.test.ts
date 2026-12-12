import { describe, expect, it } from 'vitest';
import { rankBeans, rankPlaces } from '../../src/domain/ranking';
import type { Bean, Entry } from '../../src/domain/types';

const e = (o: Partial<Entry>): Entry => ({ at: 1, drink: 'Latte', cat: 'latte', where: 'out', ...o });

describe('classement', () => {
  it('regroupe les répétitions par lieu et par boisson, avec note moyenne', () => {
    const r = rankPlaces([e({ place: 'Tanat', drink: 'Latte', rating: 5, at: 1 }), e({ place: 'Tanat', drink: 'Latte', rating: 4, at: 2 }), e({ place: 'Tanat', drink: 'Espresso', rating: 3, pastry: 'Cookie', at: 3 }), e({ place: 'Joon', rating: 2 })]);
    expect(r[0].place).toBe('Tanat'); expect(r[0].avgRating).toBe(4);
    const latte = r[0].items.find((i) => i.label === 'Latte')!;
    expect(latte.count).toBe(2); expect(latte.avgRating).toBe(4.5);
    expect(r[0].items.find((i) => i.kind === 'pastry')?.label).toBe('Cookie');
  });
  it('une seule note à 5 ne passe pas devant 40 visites à 4,6', () => {
    const many = Array.from({ length: 40 }, (_, i) => e({ place: 'Rodé', rating: i < 24 ? 5 : 4, at: i + 1 }));
    const r = rankPlaces([...many, e({ place: 'Neuf', rating: 5, at: 99 })]);
    expect(r[0].place).toBe('Rodé');
  });
  it('les invités ne comptent pas', () => { expect(rankPlaces([e({ place: 'X', guest: true })])).toEqual([]); });
  it('sachets : notes, grammes, archivés ou finis', () => {
    const beans = [{ id: 1, family: 'cafe', remainingG: 0, weightG: 250 }, { id: 2, family: 'cafe', remainingG: 100, weightG: 250, archived: true }, { id: 3, family: 'cafe', remainingG: 100, weightG: 250 }] as Bean[];
    const r = rankBeans([e({ beanId: 1, doseG: 18, rating: 5, where: 'home' }), e({ beanId: 1, doseG: 18, rating: 3, where: 'home' })], beans);
    const b1 = r.find((x) => x.bean.id === 1)!;
    expect(b1.gramsUsed).toBe(36); expect(b1.avgRating).toBe(4); expect(b1.archived).toBe(true);
    expect(r.find((x) => x.bean.id === 2)!.archived).toBe(true); expect(r.find((x) => x.bean.id === 3)!.archived).toBe(false);
  });
});
