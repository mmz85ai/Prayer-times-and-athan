
export enum CalculationMethod {
  MWL = 'Muslim World League',
  ISNA = 'Islamic Society of North America',
  Egypt = 'Egyptian General Authority of Survey',
  Makkah = 'Umm al-Qura University, Makkah',
  Karachi = 'University of Islamic Sciences, Karachi',
  Tehran = 'Institute of Geophysics, University of Tehran',
  Jafari = 'Shia Ithna Ashari (Ja`fari)'
}

export enum Madhab {
  Shafi = 'Shafi / Standard',
  Hanafi = 'Hanafi'
}

export interface LocationData {
  latitude: number;
  longitude: number;
  city: string;
}

export interface PrayerTimes {
  fajr: string;
  sunrise: string;
  dhuhr: string;
  asr: string;
  maghrib: string;
  isha: string;
}

export interface UserSettings {
  method: CalculationMethod;
  madhab: Madhab;
  highLatitudeRule: 'None' | 'NightMiddle' | 'AngleBased' | 'OneSeventh';
  notifications: Record<string, boolean>;
  adhanSound: string;
}

export enum AdhanSound {
  Makkah = 'Makkah',
  Madina = 'Madina'
}
