import { describe, it, expect } from 'vitest';
import { diasAte, urgencia, hojeEmPortugal } from '../src/urgencia.js';

const HOJE = '2026-11-01';
const em = (dias) => new Date(Date.UTC(2026, 10, 1 + dias)).toISOString().slice(0, 10);

describe('urgencia', () => {
  it('limites 0, 14, 15, 30 e 31 dias', () => {
    expect(urgencia({ prazo: em(-1) }, HOJE)).toEqual({ nivel: 'atrasado', dias: -1 });
    expect(urgencia({ prazo: em(0) }, HOJE)).toEqual({ nivel: 'urgente', dias: 0 });
    expect(urgencia({ prazo: em(14) }, HOJE).nivel).toBe('urgente');
    expect(urgencia({ prazo: em(15) }, HOJE).nivel).toBe('proximo');
    expect(urgencia({ prazo: em(30) }, HOJE).nivel).toBe('proximo');
    expect(urgencia({ prazo: em(31) }, HOJE).nivel).toBe('distante');
  });
  it('tratada e sem prazo', () => {
    expect(urgencia({ prazo: em(-5), tratada: true }, HOJE)).toEqual({ nivel: 'tratada', dias: null });
    expect(urgencia({ prazo: null }, HOJE)).toEqual({ nivel: 'sem_prazo', dias: null });
    expect(urgencia({ prazo: 'lixo' }, HOJE).nivel).toBe('sem_prazo');
  });
  it('conta por data de calendário, sem fuso', () => {
    expect(diasAte('2026-11-02', '2026-11-01')).toBe(1);
    expect(diasAte('2026-03-29', '2026-03-28')).toBe(1);
    expect(diasAte('2026-11-02T23:59:00Z', '2026-11-01')).toBe(1);
  });
  it('hojeEmPortugal usa a data de Lisboa', () => {
    expect(hojeEmPortugal(new Date('2026-07-01T23:30:00Z'))).toBe('2026-07-02');
    expect(hojeEmPortugal(new Date('2026-12-01T23:30:00Z'))).toBe('2026-12-01');
  });
});
