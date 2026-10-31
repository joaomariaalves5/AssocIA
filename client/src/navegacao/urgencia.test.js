import { describe, expect, it } from 'vitest';
import { diasAte, urgencia } from './urgencia.js';

const HOJE = new Date(2026, 9, 31, 23, 59);
const t = (prazo, extra = {}) => ({ prazo, tratada: false, ...extra });

describe('urgencia', () => {
  it.each([
    ['2026-10-31', 0, 'urgente'],
    ['2026-11-14', 14, 'urgente'],
    ['2026-11-15', 15, 'proximo'],
    ['2026-11-30', 30, 'proximo'],
    ['2026-12-01', 31, 'distante'],
    ['2026-10-30', -1, 'atrasado'],
  ])('prazo %s (%i dias) é %s', (prazo, dias, nivel) => {
    expect(diasAte(prazo, HOJE)).toBe(dias);
    expect(urgencia(t(prazo), HOJE).nivel).toBe(nivel);
  });
  it('rotula atrasado', () => {
    expect(urgencia(t('2026-01-01'), HOJE).rotulo).toBe('Atrasado');
  });
  it('tarefa tratada não tem urgência', () => {
    expect(urgencia(t('2026-01-01', { tratada: true }), HOJE)).toMatchObject({ nivel: 'tratada', rotulo: 'Tratada' });
  });
  it('atravessa a mudança de hora sem erro', () => {
    expect(diasAte('2026-10-26', new Date(2026, 9, 24, 0, 30))).toBe(2);
  });
});
