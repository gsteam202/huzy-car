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

export const VALID_CAR_TYPES = ['ALL', 'NEW', 'USED'] as const;
export type ValidCarType = (typeof VALID_CAR_TYPES)[number];
const CAR_TYPE_SET = new Set<string>(VALID_CAR_TYPES);

export const CATALOG_PAGE_SIZE = 30;
export const MAX_CATALOG_PAGE = 500;
export const MAX_SEARCH_PAGE = 200;
export const MAX_SEARCH_LIMIT = 50;
/**
 * Prisma price columns (`CarTrim.price`, `UsedCarListing.price`, `CarModel.minPrice/maxPrice`)
 * store prices directly in KRW won (원 단위; `car-catalog-data.ts` ranges 13,150,000 ~ 362,400,000).
 * Cap at 2,000,000,000 KRW (20억 원) — covers domestic/imported/luxury vehicle prices while staying
 * safely below MariaDB signed 32-bit INT max (2,147,483,647) to prevent DB integer overflow.
 */
export const MAX_PRICE_KRW = 2_000_000_000;
export const MAX_MILEAGE_KM = 5_000_000;
export const MIN_CAR_YEAR = 1950;
export const MAX_CAR_YEAR = 2100;

export type ParsedParam<T> =
  | { status: 'absent' }
  | { status: 'valid'; value: T }
  | { status: 'invalid' };

export function parseSingleStringParam(value: unknown, maxLength = 100): ParsedParam<string> {
  if (value === undefined || value === null) return { status: 'absent' };
  if (typeof value !== 'string') return { status: 'invalid' };
  const trimmed = value.trim();
  if (!trimmed) return { status: 'absent' };
  if (trimmed.length > maxLength) return { status: 'invalid' };
  return { status: 'valid', value: trimmed };
}

export function getSingleSearchParam(
  searchParams: URLSearchParams,
  key: string,
  maxLength = 100
): ParsedParam<string> {
  const all = searchParams.getAll(key);
  if (all.length === 0) return { status: 'absent' };
  if (all.length > 1) return { status: 'invalid' };
  const trimmed = all[0].trim();
  if (!trimmed) return { status: 'absent' };
  if (trimmed.length > maxLength) return { status: 'invalid' };
  return { status: 'valid', value: trimmed };
}

export function parseIntParamStrict(
  raw: ParsedParam<string>,
  opts: { min: number; max: number }
): ParsedParam<number> {
  if (raw.status !== 'valid') return raw;
  const pattern = opts.min === 0 ? /^(0|[1-9]\d*)$/ : /^[1-9]\d*$/;
  if (!pattern.test(raw.value)) return { status: 'invalid' };
  const num = Number(raw.value);
  if (!Number.isSafeInteger(num) || num < opts.min || num > opts.max) {
    return { status: 'invalid' };
  }
  return { status: 'valid', value: num };
}

export function parseFuelTypeParamStrict(raw: ParsedParam<string>): ParsedParam<ValidFuelType> {
  if (raw.status !== 'valid') return raw;
  const normalized = raw.value.toUpperCase();
  if (FUEL_TYPE_SET.has(normalized)) return { status: 'valid', value: normalized as ValidFuelType };
  const aliased = FUEL_TYPE_ALIASES[normalized];
  return aliased ? { status: 'valid', value: aliased } : { status: 'invalid' };
}

export function parseVehicleTypeParamStrict(raw: ParsedParam<string>): ParsedParam<ValidVehicleType> {
  if (raw.status !== 'valid') return raw;
  const normalized = raw.value.toUpperCase();
  return VEHICLE_TYPE_SET.has(normalized)
    ? { status: 'valid', value: normalized as ValidVehicleType }
    : { status: 'invalid' };
}

export function parseCarTypeParamStrict(raw: ParsedParam<string>): ParsedParam<ValidCarType> {
  if (raw.status !== 'valid') return raw;
  const normalized = raw.value.toUpperCase();
  return CAR_TYPE_SET.has(normalized)
    ? { status: 'valid', value: normalized as ValidCarType }
    : { status: 'invalid' };
}

export function parseBooleanParamStrict(raw: ParsedParam<string>): ParsedParam<boolean> {
  if (raw.status !== 'valid') return raw;
  const normalized = raw.value.toLowerCase();
  if (normalized === 'true') return { status: 'valid', value: true };
  if (normalized === 'false') return { status: 'valid', value: false };
  return { status: 'invalid' };
}

export function parseFuelTypeParam(value: unknown): ValidFuelType | null {
  const res = parseFuelTypeParamStrict(parseSingleStringParam(value));
  return res.status === 'valid' ? res.value : null;
}

export function parseVehicleTypeParam(value: unknown): ValidVehicleType | null {
  const res = parseVehicleTypeParamStrict(parseSingleStringParam(value));
  return res.status === 'valid' ? res.value : null;
}

export function parsePositiveIntParam(value: unknown): number | undefined {
  const res = parseIntParamStrict(parseSingleStringParam(value), { min: 1, max: 2147483647 });
  return res.status === 'valid' ? res.value : undefined;
}

export interface ParsedUsedCarSearchQuery {
  brand?: string;
  model?: string;
  minYear?: number;
  maxYear?: number;
  minPrice?: number;
  maxPrice?: number;
  maxMileage?: number;
  fuel?: ValidFuelType;
  certifiedOnly: boolean;
  page: number;
  limit: number;
}

export function parseUsedCarSearchParams(
  searchParams: URLSearchParams
): { ok: true; value: ParsedUsedCarSearchQuery } | { ok: false; error: string } {
  const brand = getSingleSearchParam(searchParams, 'brand');
  if (brand.status === 'invalid') return { ok: false, error: '유효하지 않은 brand 파라미터입니다.' };

  const model = getSingleSearchParam(searchParams, 'model');
  if (model.status === 'invalid') return { ok: false, error: '유효하지 않은 model 파라미터입니다.' };

  const minYear = parseIntParamStrict(getSingleSearchParam(searchParams, 'minYear'), {
    min: MIN_CAR_YEAR,
    max: MAX_CAR_YEAR,
  });
  if (minYear.status === 'invalid') return { ok: false, error: '유효하지 않은 minYear 파라미터입니다.' };

  const maxYear = parseIntParamStrict(getSingleSearchParam(searchParams, 'maxYear'), {
    min: MIN_CAR_YEAR,
    max: MAX_CAR_YEAR,
  });
  if (maxYear.status === 'invalid') return { ok: false, error: '유효하지 않은 maxYear 파라미터입니다.' };

  const minPrice = parseIntParamStrict(getSingleSearchParam(searchParams, 'minPrice'), {
    min: 0,
    max: MAX_PRICE_KRW,
  });
  if (minPrice.status === 'invalid') return { ok: false, error: '유효하지 않은 minPrice 파라미터입니다.' };

  const maxPrice = parseIntParamStrict(getSingleSearchParam(searchParams, 'maxPrice'), {
    min: 0,
    max: MAX_PRICE_KRW,
  });
  if (maxPrice.status === 'invalid') return { ok: false, error: '유효하지 않은 maxPrice 파라미터입니다.' };

  const maxMileage = parseIntParamStrict(getSingleSearchParam(searchParams, 'maxMileage'), {
    min: 0,
    max: MAX_MILEAGE_KM,
  });
  if (maxMileage.status === 'invalid') return { ok: false, error: '유효하지 않은 maxMileage 파라미터입니다.' };

  const fuel = parseFuelTypeParamStrict(getSingleSearchParam(searchParams, 'fuel'));
  if (fuel.status === 'invalid') return { ok: false, error: '유효하지 않은 fuel 파라미터입니다.' };

  const certified = parseBooleanParamStrict(getSingleSearchParam(searchParams, 'certified'));
  if (certified.status === 'invalid') return { ok: false, error: '유효하지 않은 certified 파라미터입니다.' };

  const page = parseIntParamStrict(getSingleSearchParam(searchParams, 'page'), {
    min: 1,
    max: MAX_SEARCH_PAGE,
  });
  if (page.status === 'invalid') return { ok: false, error: '유효하지 않은 page 파라미터입니다.' };

  const limit = parseIntParamStrict(getSingleSearchParam(searchParams, 'limit'), {
    min: 1,
    max: MAX_SEARCH_LIMIT,
  });
  if (limit.status === 'invalid') return { ok: false, error: '유효하지 않은 limit 파라미터입니다.' };

  if (minYear.status === 'valid' && maxYear.status === 'valid' && minYear.value > maxYear.value) {
    return { ok: false, error: 'minYear는 maxYear보다 클 수 없습니다.' };
  }
  if (minPrice.status === 'valid' && maxPrice.status === 'valid' && minPrice.value > maxPrice.value) {
    return { ok: false, error: 'minPrice는 maxPrice보다 클 수 없습니다.' };
  }

  return {
    ok: true,
    value: {
      brand: brand.status === 'valid' ? brand.value : undefined,
      model: model.status === 'valid' ? model.value : undefined,
      minYear: minYear.status === 'valid' ? minYear.value : undefined,
      maxYear: maxYear.status === 'valid' ? maxYear.value : undefined,
      minPrice: minPrice.status === 'valid' ? minPrice.value : undefined,
      maxPrice: maxPrice.status === 'valid' ? maxPrice.value : undefined,
      maxMileage: maxMileage.status === 'valid' ? maxMileage.value : undefined,
      fuel: fuel.status === 'valid' ? fuel.value : undefined,
      certifiedOnly: certified.status === 'valid' ? certified.value : false,
      page: page.status === 'valid' ? page.value : 1,
      limit: limit.status === 'valid' ? limit.value : 20,
    },
  };
}

export interface ParsedCarSearchQuery {
  query: string;
  brand?: string;
  vehicleType?: ValidVehicleType;
  fuelType?: ValidFuelType;
  carType: ValidCarType;
  minPrice?: number;
  maxPrice?: number;
  page: number;
  limit: number;
}

export function parseCarSearchParams(
  searchParams: URLSearchParams
): { ok: true; value: ParsedCarSearchQuery } | { ok: false; error: string } {
  const q = getSingleSearchParam(searchParams, 'q');
  if (q.status === 'invalid') return { ok: false, error: '유효하지 않은 q 파라미터입니다.' };

  const brand = getSingleSearchParam(searchParams, 'brand');
  if (brand.status === 'invalid') return { ok: false, error: '유효하지 않은 brand 파라미터입니다.' };

  const vehicleType = parseVehicleTypeParamStrict(getSingleSearchParam(searchParams, 'type'));
  if (vehicleType.status === 'invalid') return { ok: false, error: '유효하지 않은 type 파라미터입니다.' };

  const fuelType = parseFuelTypeParamStrict(getSingleSearchParam(searchParams, 'fuel'));
  if (fuelType.status === 'invalid') return { ok: false, error: '유효하지 않은 fuel 파라미터입니다.' };

  const carType = parseCarTypeParamStrict(getSingleSearchParam(searchParams, 'carType'));
  if (carType.status === 'invalid') return { ok: false, error: '유효하지 않은 carType 파라미터입니다.' };

  const minPrice = parseIntParamStrict(getSingleSearchParam(searchParams, 'minPrice'), {
    min: 0,
    max: MAX_PRICE_KRW,
  });
  if (minPrice.status === 'invalid') return { ok: false, error: '유효하지 않은 minPrice 파라미터입니다.' };

  const maxPrice = parseIntParamStrict(getSingleSearchParam(searchParams, 'maxPrice'), {
    min: 0,
    max: MAX_PRICE_KRW,
  });
  if (maxPrice.status === 'invalid') return { ok: false, error: '유효하지 않은 maxPrice 파라미터입니다.' };

  const page = parseIntParamStrict(getSingleSearchParam(searchParams, 'page'), {
    min: 1,
    max: MAX_SEARCH_PAGE,
  });
  if (page.status === 'invalid') return { ok: false, error: '유효하지 않은 page 파라미터입니다.' };

  const limit = parseIntParamStrict(getSingleSearchParam(searchParams, 'limit'), {
    min: 1,
    max: MAX_SEARCH_LIMIT,
  });
  if (limit.status === 'invalid') return { ok: false, error: '유효하지 않은 limit 파라미터입니다.' };

  if (minPrice.status === 'valid' && maxPrice.status === 'valid' && minPrice.value > maxPrice.value) {
    return { ok: false, error: 'minPrice는 maxPrice보다 클 수 없습니다.' };
  }

  return {
    ok: true,
    value: {
      query: q.status === 'valid' ? q.value : '',
      brand: brand.status === 'valid' ? brand.value : undefined,
      vehicleType: vehicleType.status === 'valid' ? vehicleType.value : undefined,
      fuelType: fuelType.status === 'valid' ? fuelType.value : undefined,
      carType: carType.status === 'valid' ? carType.value : 'ALL',
      minPrice: minPrice.status === 'valid' ? minPrice.value : undefined,
      maxPrice: maxPrice.status === 'valid' ? maxPrice.value : undefined,
      page: page.status === 'valid' ? page.value : 1,
      limit: limit.status === 'valid' ? limit.value : 20,
    },
  };
}

export interface ParsedUsedCarsPageParams {
  hasAnyFilter: boolean;
  hasInvalidFilter: boolean;
  brand?: string;
  model?: string;
  q?: string;
  fuel?: ValidFuelType;
  maxPrice?: number;
  paginationFilters: Record<string, string | undefined>;
}

export function parseUsedCarsPageParams(raw: {
  brand?: unknown;
  model?: unknown;
  q?: unknown;
  fuel?: unknown;
  maxPrice?: unknown;
}): ParsedUsedCarsPageParams {
  const brand = parseSingleStringParam(raw.brand);
  const model = parseSingleStringParam(raw.model);
  const q = parseSingleStringParam(raw.q);
  const fuel = parseFuelTypeParamStrict(parseSingleStringParam(raw.fuel));
  const maxPrice = parseIntParamStrict(parseSingleStringParam(raw.maxPrice), {
    min: 0,
    max: MAX_PRICE_KRW,
  });

  const hasAnyFilter =
    brand.status !== 'absent' ||
    model.status !== 'absent' ||
    q.status !== 'absent' ||
    fuel.status !== 'absent' ||
    maxPrice.status !== 'absent';

  const hasInvalidFilter =
    brand.status === 'invalid' ||
    model.status === 'invalid' ||
    q.status === 'invalid' ||
    fuel.status === 'invalid' ||
    maxPrice.status === 'invalid';

  const brandVal = brand.status === 'valid' ? brand.value : undefined;
  const modelVal = model.status === 'valid' ? model.value : undefined;
  const qVal = q.status === 'valid' ? q.value : undefined;
  const fuelVal = fuel.status === 'valid' ? fuel.value : undefined;
  const maxPriceVal = maxPrice.status === 'valid' ? maxPrice.value : undefined;

  return {
    hasAnyFilter,
    hasInvalidFilter,
    brand: brandVal,
    model: modelVal,
    q: qVal,
    fuel: fuelVal,
    maxPrice: maxPriceVal,
    paginationFilters: {
      brand: brandVal,
      model: modelVal,
      q: qVal,
      fuel: fuelVal,
      maxPrice: maxPriceVal !== undefined ? String(maxPriceVal) : undefined,
    },
  };
}

export function catalogTotalPages(total: number): number {
  return Math.min(MAX_CATALOG_PAGE, Math.max(1, Math.ceil(total / CATALOG_PAGE_SIZE)));
}

export function catalogPage(value: unknown): number | null {
  if (value === undefined) return 1;
  if (typeof value !== 'string' || !/^[1-9]\d*$/.test(value)) return null;
  const number = Number(value);
  return Number.isSafeInteger(number) && number <= MAX_CATALOG_PAGE ? number : null;
}

export function catalogPageHref(path: string, page: number, filters: Record<string, string | undefined>) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) if (value) query.set(key, value);
  if (page > 1) query.set('page', String(page));
  return path + (query.size ? `?${query}` : '');
}
