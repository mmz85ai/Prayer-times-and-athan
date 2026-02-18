
import { CalculationMethod, Madhab, UserSettings } from './types';

export const DEFAULT_SETTINGS: UserSettings = {
  method: CalculationMethod.ISNA,
  madhab: Madhab.Shafi,
  highLatitudeRule: 'AngleBased',
  notifications: {
    fajr: true,
    sunrise: false,
    dhuhr: true,
    maghrib: true,
    isha: true
  },
  adhanSound: 'Makkah'
};

export const ADHAN_SOUNDS = [
  { id: 'Makkah', label: 'Mecca', src: '/audio/Adhan-Makkah.mp3' },
  { id: 'Madina', label: 'Medina', src: '/audio/Adhan-Madina.mp3' }
];

export const PRAYER_NAMES = [
  { id: 'fajr', label: 'Fajr', icon: '🌅' },
  { id: 'sunrise', label: 'Sunrise', icon: '☀️' },
  { id: 'dhuhr', label: 'Dhuhr', icon: '🌤️' },
  { id: 'asr', label: 'Asr', icon: '⛅' },
  { id: 'maghrib', label: 'Maghrib', icon: '🌇' },
  { id: 'isha', label: 'Isha', icon: '🌙' }
];

// Calculation Method Parameters (Fajr/Isha Angles)
export const METHOD_PARAMS: Record<CalculationMethod, { fajr: number; isha: number }> = {
  [CalculationMethod.MWL]: { fajr: 18, isha: 17 },
  [CalculationMethod.ISNA]: { fajr: 15, isha: 15 },
  [CalculationMethod.Egypt]: { fajr: 19.5, isha: 17.5 },
  [CalculationMethod.Makkah]: { fajr: 18.5, isha: 90 }, // 90 min after maghrib usually
  [CalculationMethod.Karachi]: { fajr: 18, isha: 18 },
  [CalculationMethod.Tehran]: { fajr: 17.7, isha: 14 },
  [CalculationMethod.Jafari]: { fajr: 16, isha: 14 }
};
