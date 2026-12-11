import { describe, it, expect } from 'vitest';
import { getExpirationStatus } from './expiration';

describe('getExpirationStatus', () => {
  const ref = new Date('2026-06-10T18:30:00.000Z');

  it('retorna none cuando expiresAt es null o undefined', () => {
    expect(getExpirationStatus(null, ref).status).toBe('none');
    expect(getExpirationStatus(undefined, ref).status).toBe('none');
  });

  it('retorna expired para fechas anteriores a hoy', () => {
    const res = getExpirationStatus('2026-06-09', ref);
    expect(res.status).toBe('expired');
    expect(res.daysRemaining).toBe(-1);
    expect(res.label).toBe('Venció ayer');
  });

  it('retorna expiring_soon para hoy (0 días)', () => {
    const res = getExpirationStatus('2026-06-10', ref);
    expect(res.status).toBe('expiring_soon');
    expect(res.daysRemaining).toBe(0);
    expect(res.label).toBe('Vence hoy');
  });

  it('retorna expiring_soon en el límite exacto de +7 días', () => {
    const res = getExpirationStatus('2026-06-17', ref);
    expect(res.status).toBe('expiring_soon');
    expect(res.daysRemaining).toBe(7);
  });

  it('retorna fresh para +8 días', () => {
    const res = getExpirationStatus('2026-06-18', ref);
    expect(res.status).toBe('fresh');
    expect(res.daysRemaining).toBe(8);
  });
});
