export type ExpirationStatus = 'expired' | 'expiring_soon' | 'fresh' | 'none';

export interface ExpirationInfo {
  status: ExpirationStatus;
  daysRemaining: number | null;
  label: string;
}

const MS_PER_DAY = 24 * 60 * 60 * 1000;

function toUtcDayTimestamp(dateInput: string | Date): number | null {
  if (typeof dateInput === 'string') {
    const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(dateInput.trim());
    if (!match) return null;
    const year = Number(match[1]);
    const month = Number(match[2]) - 1;
    const day = Number(match[3]);
    return Date.UTC(year, month, day);
  }

  return Date.UTC(
    dateInput.getUTCFullYear(),
    dateInput.getUTCMonth(),
    dateInput.getUTCDate(),
  );
}

/**
 * Calcula el estado de frescura comparando fechas calendario en UTC para evitar
 * desfases por zona horaria local.
 */
export function getExpirationStatus(
  expiresAt?: string | Date | null,
  referenceDate: Date = new Date(),
  thresholdDays = 7,
): ExpirationInfo {
  if (!expiresAt) {
    return { status: 'none', daysRemaining: null, label: '' };
  }

  const targetDay = toUtcDayTimestamp(expiresAt);
  const refDay = toUtcDayTimestamp(referenceDate);
  if (targetDay === null || refDay === null) {
    return { status: 'none', daysRemaining: null, label: '' };
  }

  const daysRemaining = Math.round((targetDay - refDay) / MS_PER_DAY);

  if (daysRemaining < 0) {
    return {
      status: 'expired',
      daysRemaining,
      label:
        daysRemaining === -1
          ? 'Venció ayer'
          : `Venció hace ${Math.abs(daysRemaining)}d`,
    };
  }

  if (daysRemaining === 0) {
    return {
      status: 'expiring_soon',
      daysRemaining: 0,
      label: 'Vence hoy',
    };
  }

  if (daysRemaining <= thresholdDays) {
    return {
      status: 'expiring_soon',
      daysRemaining,
      label: `Vence en ${daysRemaining}d`,
    };
  }

  return {
    status: 'fresh',
    daysRemaining,
    label: `Vence en ${daysRemaining}d`,
  };
}
