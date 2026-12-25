export const VALID_FUEL_TYPES = [
  'GASOLINE',
  'DIESEL',
  'HYBRID',
  'ELECTRIC',
  'LPG',
  'HYDROGEN',
] as const;
export type ValidFuelType = (typeof VALID_FUEL_TYPES)[number];

const FUEL_TYPE_SET = new Set<string>(VALID_FUEL_TYPES);
const FUEL_TYPE_ALIASES: Record<string, ValidFuelType> = {
  EV: 'ELECTRIC',
};

export const VALID_VEHICLE_TYPES = [
  'SEDAN',
  'SUV',
  'RV',
  'COMPACT',
  'HATCHBACK',
  'WAGON',
  'COUPE',
  'CONVERTIBLE',
  'TRUCK',
  'VAN',
] as const;
export type ValidVehicleType = (typeof VALID_VEHICLE_TYPES)[number];

const VEHICLE_TYPE_SET = new Set<string>(VALID_VEHICLE_TYPES);

export function parseFuelTypeParam(value: unknown): ValidFuelType | null {
  if (typeof value !== 'string') return null;
  const normalized = value.trim().toUpperCase();
  if (!normalized) return null;
  if (FUEL_TYPE_SET.has(normalized)) return normalized as ValidFuelType;
  return FUEL_TYPE_ALIASES[normalized] ?? null;
}

export function parseVehicleTypeParam(value: unknown): ValidVehicleType | null {
  if (typeof value !== 'string') return null;
  const normalized = value.trim().toUpperCase();
  if (!normalized) return null;
  return VEHICLE_TYPE_SET.has(normalized) ? (normalized as ValidVehicleType) : null;
}

export function parsePositiveIntParam(value: unknown): number | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  if (!/^[1-9]\d*$/.test(trimmed)) return undefined;
  const number = Number(trimmed);
  return Number.isSafeInteger(number) && number <= 2147483647 ? number : undefined;
}

export function catalogPage(value: unknown): number | null {
  if (value === undefined) return 1;
  if (typeof value !== 'string' || !/^[1-9]\d*$/.test(value)) return null;
  const number = Number(value);
  return Number.isSafeInteger(number) && number <= Math.floor(2147483647 / 30) ? number : null;
}
export function catalogPageHref(path: string, page: number, filters: Record<string, string | undefined>) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) if (value) query.set(key, value);
  if (page > 1) query.set('page', String(page));
  return path + (query.size ? `?${query}` : '');
}
