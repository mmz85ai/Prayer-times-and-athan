
import { CalculationMethod, Madhab, UserSettings, PrayerTimes } from '../types';
import * as adhan from 'adhan';

export class PrayerService {
  static getTimes(
    lat: number,
    lon: number,
    date: Date,
    settings: UserSettings
  ): PrayerTimes {
    // Robust import handling for Adhan
    // esm.sh sometimes bundles adhan as a default export, sometimes named
    const lib: any = adhan;
    
    const Coordinates = lib.Coordinates || (lib.default && lib.default.Coordinates);
    const AdhanMethod = lib.CalculationMethod || (lib.default && lib.default.CalculationMethod);
    const AdhanTimes = lib.PrayerTimes || (lib.default && lib.default.PrayerTimes);
    const AdhanMadhab = lib.Madhab || (lib.default && lib.default.Madhab);

    if (!Coordinates || !AdhanTimes) {
      console.error("Adhan library failed to load. Exports available:", lib);
      throw new Error("Prayer time library unavailable");
    }

    const coordinates = new Coordinates(lat, lon);
    
    let params;
    // Default fallback
    if (!AdhanMethod.NorthAmerica) {
       console.error("Adhan methods missing");
       throw new Error("Calculation methods unavailable");
    }

    switch (settings.method) {
      case CalculationMethod.MWL: params = AdhanMethod.MuslimWorldLeague(); break;
      case CalculationMethod.Egypt: params = AdhanMethod.Egyptian(); break;
      case CalculationMethod.Karachi: params = AdhanMethod.Karachi(); break;
      case CalculationMethod.Makkah: params = AdhanMethod.UmmAlQura(); break;
      case CalculationMethod.Tehran: params = AdhanMethod.Tehran(); break;
      case CalculationMethod.Jafari: params = AdhanMethod.MoonsightingCommittee(); break;
      case CalculationMethod.ISNA: params = AdhanMethod.NorthAmerica(); break;
      default: params = AdhanMethod.NorthAmerica(); break;
    }

    params.madhab = settings.madhab === Madhab.Hanafi ? AdhanMadhab.Hanafi : AdhanMadhab.Shafi;
    
    const prayerTimes = new AdhanTimes(coordinates, date, params);
    
    const format = (time: Date | null) => {
      if (!time) return '--:--';
      try {
        return time.toLocaleTimeString('en-US', { 
          hour: '2-digit', 
          minute: '2-digit', 
          hour12: true 
        });
      } catch (e) {
        return '--:--';
      }
    };

    return {
      fajr: format(prayerTimes.fajr),
      sunrise: format(prayerTimes.sunrise),
      dhuhr: format(prayerTimes.dhuhr),
      asr: format(prayerTimes.asr),
      maghrib: format(prayerTimes.maghrib),
      isha: format(prayerTimes.isha)
    };
  }

  static getNextPrayer(times: PrayerTimes): { name: string; time: string } | null {
    if (!times) return null;
    const now = new Date();
    
    const parse = (t: string) => {
      if (!t || t === '--:--') return new Date(0);
      const d = new Date();
      const parts = t.split(' ');
      if (parts.length < 2) return new Date(0);
      
      const timePart = parts[0];
      const modifier = parts[1];
      let [hours, minutes] = timePart.split(':').map(Number);
      
      if (modifier === 'PM' && hours < 12) hours += 12;
      if (modifier === 'AM' && hours === 12) hours = 0;
      
      d.setHours(hours, minutes, 0, 0);
      return d;
    };

    const prayers = [
      { name: 'Fajr', time: times.fajr },
      { name: 'Sunrise', time: times.sunrise },
      { name: 'Dhuhr', time: times.dhuhr },
      { name: 'Asr', time: times.asr },
      { name: 'Maghrib', time: times.maghrib },
      { name: 'Isha', time: times.isha }
    ];

    for (const prayer of prayers) {
      if (parse(prayer.time) > now) {
        return prayer;
      }
    }

    return { name: 'Fajr', time: times.fajr };
  }

  static calculateQibla(lat: number, lon: number): number {
    try {
      const lib: any = adhan;
      const Coordinates = lib.Coordinates || (lib.default && lib.default.Coordinates);
      const Qibla = lib.Qibla || (lib.default && lib.default.Qibla);

      if (!Coordinates || !Qibla) return 0;

      const coordinates = new Coordinates(lat, lon);
      return Qibla(coordinates);
    } catch (e) {
      return 0;
    }
  }
}
