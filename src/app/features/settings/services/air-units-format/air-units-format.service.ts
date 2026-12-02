import { Injectable, signal } from '@angular/core';
import {
  TemperatureUnit,
  PressureUnit,
  HumidityUnit,
} from '@features/settings/models/settings.models';
import { AirMetric } from '@features/air/models/air.models';

/**
 * Serwis odpowiedzialny za zarządzanie jednostkami pomiarowymi (temperatura, ciśnienie, wilgotność) w aplikacji.
 *
 * ### Zasady działania:
 * - Przechowuje aktualne jednostki pomiarowe w reaktywnych sygnałach `temperatureFormat`, `pressureFormat` i `humidityFormat`.
 * - Odczytuje zapisane jednostki z `localStorage` lub ustawia domyślne jednostki: `'C'` dla temperatury, `'hPa'` dla ciśnienia i `'%'` dla wilgotności.
 * - Udostępnia metody do ustawiania nowych jednostek pomiarowych i zapisywania ich w pamięci lokalnej przeglądarki (`localStorage`).
 */
@Injectable({
  providedIn: 'root',
})
export class AirUnitsFormatService {
  /**
   * Klucz używany do przechowywania jednostki temperatury w localStorage.
   */
  private readonly temperatureStorageKey = 'solidhome-temperature-unit';

  /**
   * Klucz używany do przechowywania jednostki ciśnienia w localStorage.
   */
  private readonly pressureStorageKey = 'solidhome-pressure-unit';

  /**
   * Klucz używany do przechowywania jednostki wilgotności w localStorage.
   */
  private readonly humidityStorageKey = 'solidhome-humidity-unit';

  /**
   * Sygnał przechowujący aktualną jednostkę temperatury.
   * @type {signal}
   */
  public readonly temperatureFormat = signal<TemperatureUnit>(this.getSavedTemperatureFormat());

  /**
   * Sygnał przechowujący aktualną jednostkę ciśnienia.
   * @type {signal}
   */
  public readonly pressureFormat = signal<PressureUnit>(this.getSavedPressureFormat());

  /**
   * Sygnał przechowujący aktualną jednostkę wilgotności.
   * @type {signal}
   */
  public readonly humidityFormat = signal<HumidityUnit>(this.getSavedHumidityFormat());

  /**
   * Ustawia nowy format temperatury i zapisuje go w pamięci lokalnej przeglądarki (`localStorage`).
   *
   * @param {TemperatureUnit} unit Nowa jednostka temperatury do ustawienia (`'C'` lub `'F'`).
   * @returns {void}
   */
  public setTemperatureFormat(unit: TemperatureUnit): void {
    this.temperatureFormat.set(unit);
    localStorage.setItem(this.temperatureStorageKey, unit);
  }

  /**
   * Ustawia nowy format ciśnienia i zapisuje go w pamięci lokalnej przeglądarki (`localStorage`).
   *
   * @param {PressureUnit} unit Nowa jednostka ciśnienia do ustawienia (`'hPa'` lub `'mmHg'`).
   * @returns {void}
   */
  public setPressureFormat(unit: PressureUnit): void {
    this.pressureFormat.set(unit);
    localStorage.setItem(this.pressureStorageKey, unit);
  }

  /**
   * Ustawia nowy format wilgotności i zapisuje go w pamięci lokalnej przeglądarki (`localStorage`).
   *
   * @param {HumidityUnit} unit Nowa jednostka wilgotności do ustawienia (`'%'` lub `'g/m³'`).
   * @returns {void}
   */
  public setHumidityFormat(unit: HumidityUnit): void {
    this.humidityFormat.set(unit);
    localStorage.setItem(this.humidityStorageKey, unit);
  }

  /**
   * Przelicza wartość wybranego parametru powietrza z jednostki bazowej API (°C, hPa, %)
   * na aktualnie wybraną jednostkę użytkownika i zwraca ją jako sformatowany ciąg tekstowy.
   *
   * ### Zasady działania:
   * - `'temperature'`: konwertuje z `°C` na `°F`, jeśli aktywna jednostka to `'F'`.
   * - `'pressure'`: konwertuje z `hPa` na `mmHg`, jeśli aktywna jednostka to `'mmHg'`.
   * - `'humidity'`: konwertuje z `%` na `g/m³` (wzór Magnusa, wymaga `tempC` w °C), jeśli aktywna jednostka to `'g/m³'`.
   * - Gdy `value` ma wartość `null`, `undefined` lub `NaN` (albo brak `tempC` przy konwersji na `g/m³`), zwraca `'--'`.
   *
   * @param {AirMetric} metric Rodzaj parametru powietrza (`'temperature' | 'pressure' | 'humidity'`).
   * @param {number | null | undefined} value Wartość pomiaru w jednostce bazowej z API (`°C`, `hPa` lub `%`).
   * @param {boolean} [withUnit=true] Określa, czy do wyniku ma zostać doklejony symbol jednostki (np. `' °C'`).
   * @param {number | null} [tempC] Opcjonalna temperatura w `°C` wymagana do przeliczenia wilgotności względnej na `g/m³`.
   * @returns {string} Przeliczona wartość jako ciąg znaków (np. `"77 °F"`, `"77"` lub `"--"`).
   */
  public formatAirString(
    metric: AirMetric,
    value: number | null | undefined,
    withUnit = true,
    tempC?: number | null,
  ): string {
    if (value === null || value === undefined || Number.isNaN(value)) {
      return '--';
    }

    let converted = value;
    let unit: string;

    if (metric === 'temperature') {
      const tempUnit = this.temperatureFormat();
      unit = tempUnit === 'F' ? '°F' : '°C';
      if (tempUnit === 'F') {
        converted = (value * 9) / 5 + 32;
      }
    } else if (metric === 'pressure') {
      const pressUnit = this.pressureFormat();
      unit = pressUnit;
      if (pressUnit === 'mmHg') {
        converted = value * 0.750062;
      }
    } else {
      const humUnit = this.humidityFormat();
      unit = humUnit;
      if (humUnit === 'g/m³') {
        if (tempC === undefined || tempC === null || Number.isNaN(tempC)) {
          return '--';
        }
        const saturationVaporPressure = 6.112 * Math.exp((17.67 * tempC) / (tempC + 243.5));
        converted = (saturationVaporPressure * value * 2.1674) / (273.15 + tempC);
      }
    }

    const formattedNumber = String(Number(converted.toFixed(1)));
    return withUnit ? `${formattedNumber} ${unit}` : formattedNumber;
  }

  /**
   * Odczytuje zapisany format temperatury z pamięci lokalnej przeglądarki (`localStorage`).
   *
   * Sprawdza poprawność odczytanej wartości. Jeśli w pamięci brak klucza lub zawiera
   * nieobsługiwaną wartość, domyślnie zwraca format `'C'`.
   *
   * @returns {TemperatureUnit} Odczytany lub domyślny format temperatury (`'C'` albo `'F'`).
   */
  private getSavedTemperatureFormat(): TemperatureUnit {
    const saved = localStorage.getItem(this.temperatureStorageKey);
    return saved === 'F' ? 'F' : 'C';
  }

  /**
   * Odczytuje zapisany format ciśnienia z pamięci lokalnej przeglądarki (`localStorage`).
   *
   * Sprawdza poprawność odczytanej wartości. Jeśli w pamięci brak klucza lub zawiera
   * nieobsługiwaną wartość, domyślnie zwraca format `'hPa'`.
   *
   * @returns {PressureUnit} Odczytany lub domyślny format ciśnienia (`'hPa'` albo `'mmHg'`).
   */
  private getSavedPressureFormat(): PressureUnit {
    const saved = localStorage.getItem(this.pressureStorageKey);
    return saved === 'mmHg' ? 'mmHg' : 'hPa';
  }

  /**
   * Odczytuje zapisany format wilgotności z pamięci lokalnej przeglądarki (`localStorage`).
   *
   * Sprawdza poprawność odczytanej wartości. Jeśli w pamięci brak klucza lub zawiera
   * nieobsługiwaną wartość, domyślnie zwraca format `'%'`.
   *
   * @returns {HumidityUnit} Odczytany lub domyślny format wilgotności (`'%'` albo `'g/m³'`).
   */
  private getSavedHumidityFormat(): HumidityUnit {
    const saved = localStorage.getItem(this.humidityStorageKey);
    return saved === 'g/m³' ? 'g/m³' : '%';
  }
}
