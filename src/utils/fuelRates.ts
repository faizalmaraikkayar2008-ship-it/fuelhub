import type { AppLanguage, FuelPrices } from '../types/fuelHub';

export type FuelRateCityId =
  | 'tn_default'
  | 'chennai'
  | 'coimbatore'
  | 'erode'
  | 'tiruppur';

export const FUEL_RATE_CITY_STORAGE_KEY = 'fuel_hub_rate_city_v1';

export interface FuelRateCityOption {
  id: FuelRateCityId;
  nameEn: string;
  nameTa: string;
  rates: FuelPrices;
}

export const FUEL_RATE_CITIES: FuelRateCityOption[] = [
  {
    id: 'tn_default',
    nameEn: 'Tamil Nadu (Default)',
    nameTa: 'தமிழ்நாடு (பொது)',
    rates: {
      petrol: '101.15',
      diesel: '92.75',
      powerPetrol: '108.85',
    },
  },
  {
    id: 'chennai',
    nameEn: 'Chennai',
    nameTa: 'சென்னை',
    rates: {
      petrol: '100.80',
      diesel: '92.39',
      powerPetrol: '108.50',
    },
  },
  {
    id: 'coimbatore',
    nameEn: 'Coimbatore',
    nameTa: 'கோயம்புத்தூர்',
    rates: {
      petrol: '101.48',
      diesel: '93.08',
      powerPetrol: '109.20',
    },
  },
  {
    id: 'erode',
    nameEn: 'Erode',
    nameTa: 'ஈரோடு',
    rates: {
      petrol: '101.66',
      diesel: '93.26',
      powerPetrol: '109.40',
    },
  },
  {
    id: 'tiruppur',
    nameEn: 'Tiruppur',
    nameTa: 'திருப்பூர்',
    rates: {
      petrol: '101.72',
      diesel: '93.31',
      powerPetrol: '109.45',
    },
  },
];

export function loadSavedRateCity(): FuelRateCityId {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return 'tn_default';
    const val = window.localStorage.getItem(FUEL_RATE_CITY_STORAGE_KEY);
    if (
      val === 'tn_default' ||
      val === 'chennai' ||
      val === 'coimbatore' ||
      val === 'erode' ||
      val === 'tiruppur'
    ) {
      return val;
    }
    return 'tn_default';
  } catch {
    return 'tn_default';
  }
}

export function saveSelectedRateCity(cityId: FuelRateCityId): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(FUEL_RATE_CITY_STORAGE_KEY, cityId);
  } catch {
    // Ignore storage errors
  }
}

export async function fetchEstimatedDailyRates(
  cityId: FuelRateCityId,
  language: AppLanguage = 'en'
): Promise<{
  rates: FuelPrices;
  cityName: string;
  dateLabel: string;
}> {
  const city =
    FUEL_RATE_CITIES.find((c) => c.id === cityId) || FUEL_RATE_CITIES[0];

  // Brief natural UI delay so the worker sees live fetch feedback
  await new Promise((resolve) => window.setTimeout(resolve, 320));

  const dateLabel = new Date().toLocaleDateString(
    language === 'ta' ? 'ta-IN' : 'en-IN',
    { day: '2-digit', month: 'short', year: 'numeric' }
  );

  return {
    rates: { ...city.rates },
    cityName: language === 'ta' ? city.nameTa : city.nameEn,
    dateLabel,
  };
}
