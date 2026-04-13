export type CanadaTaxRate = {
  stateCode: string;
  gstRate: number;
  qstRate: number;
  hstRate: number;
  pstRate: number;
  zohoTaxId: string;
  zohoTaxName: string;
};

export const DEFAULT_CANADA_TAX_RATE: CanadaTaxRate = {
  stateCode: 'DEFAULT',
  gstRate: 5,
  qstRate: 0,
  hstRate: 0,
  pstRate: 0,
  zohoTaxId: '30379000000251047', // GST
  zohoTaxName: 'GST',
};

// Source of truth mapped from the Zoho taxes JSON provided by the user.
export const CANADA_TAX_RATES_BY_PROVINCE: Record<string, CanadaTaxRate> = {
  AB: { stateCode: 'AB', gstRate: 5, qstRate: 0, hstRate: 0, pstRate: 0, zohoTaxId: '30379000001529498', zohoTaxName: 'CEN AB GST' },
  BC: { stateCode: 'BC', gstRate: 5, qstRate: 0, hstRate: 0, pstRate: 7, zohoTaxId: '30379000001529382', zohoTaxName: 'CEN BC' },
  MB: { stateCode: 'MB', gstRate: 5, qstRate: 0, hstRate: 0, pstRate: 7, zohoTaxId: '30379000001529516', zohoTaxName: 'CEN MB' },
  NB: { stateCode: 'NB', gstRate: 0, qstRate: 0, hstRate: 15, pstRate: 0, zohoTaxId: '30379000001529548', zohoTaxName: 'CEN NB HST' },
  NL: { stateCode: 'NL', gstRate: 0, qstRate: 0, hstRate: 15, pstRate: 0, zohoTaxId: '30379000001529596', zohoTaxName: 'CEN NL HST' },
  NS: { stateCode: 'NS', gstRate: 0, qstRate: 0, hstRate: 14, pstRate: 0, zohoTaxId: '30379000001529564', zohoTaxName: 'CEN NS HST' },
  NT: { stateCode: 'NT', gstRate: 5, qstRate: 0, hstRate: 0, pstRate: 0, zohoTaxId: '30379000001529580', zohoTaxName: 'CEN NT GST' },
  NU: { stateCode: 'NU', gstRate: 5, qstRate: 0, hstRate: 0, pstRate: 0, zohoTaxId: '30379000000251047', zohoTaxName: 'GST' },
  ON: { stateCode: 'ON', gstRate: 0, qstRate: 0, hstRate: 13, pstRate: 0, zohoTaxId: '30379000000251051', zohoTaxName: 'ON HST' },
  PE: { stateCode: 'PE', gstRate: 0, qstRate: 0, hstRate: 15, pstRate: 0, zohoTaxId: '30379000001529572', zohoTaxName: 'CEN PE HST' },
  QC: { stateCode: 'QC', gstRate: 5, qstRate: 9.975, hstRate: 0, pstRate: 0, zohoTaxId: '30379000001529532', zohoTaxName: 'CEN QC' },
  SK: { stateCode: 'SK', gstRate: 5, qstRate: 0, hstRate: 0, pstRate: 6, zohoTaxId: '30379000001529524', zohoTaxName: 'CEN SK' },
  YT: { stateCode: 'YT', gstRate: 5, qstRate: 0, hstRate: 0, pstRate: 0, zohoTaxId: '30379000001529588', zohoTaxName: 'CEN YT GST' },
};

const PROVINCE_NAME_TO_CODE: Record<string, string> = {
  ALBERTA: 'AB',
  'BRITISH COLUMBIA': 'BC',
  MANITOBA: 'MB',
  'NEW BRUNSWICK': 'NB',
  'NEWFOUNDLAND AND LABRADOR': 'NL',
  NEWFOUNDLAND: 'NL',
  LABRADOR: 'NL',
  'NOVA SCOTIA': 'NS',
  'NORTHWEST TERRITORIES': 'NT',
  NUNAVUT: 'NU',
  ONTARIO: 'ON',
  'PRINCE EDWARD ISLAND': 'PE',
  QUEBEC: 'QC',
  SASKATCHEWAN: 'SK',
  YUKON: 'YT',
};

export function normalizeProvinceToCode(province: string | undefined | null): string {
  const raw = String(province || '').trim().toUpperCase();
  if (!raw) return '';
  if (CANADA_TAX_RATES_BY_PROVINCE[raw]) return raw;
  return PROVINCE_NAME_TO_CODE[raw] || raw.slice(0, 2);
}
