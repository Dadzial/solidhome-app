import { Injectable, signal } from '@angular/core';
import {
  TemperatureUnit,
  PressureUnit,
  HumidityUnit,
} from '@features/settings/models/settings.models';

/**
 * Serwis odpowiedzialny za zarządzanie jednostkami pomiarowymi (temperatura, ciśnienie, wilgotność) w aplikacji.
 *
 * ### Zasady działania:
 * - Przechowuje aktualne jednostki pomiarowe w reaktywnych sygnałach `temperatureUnit`, `pressureUnit` i `humidityUnit`.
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
  public readonly temperatureUnit = signal<TemperatureUnit>(this.getSavedTemperatureFormat());

  /**
   * Sygnał przechowujący aktualną jednostkę ciśnienia.
   * @type {signal}
   */
  public readonly pressureUnit = signal<PressureUnit>(this.getSavedPressureFormat());

  /**
   * Sygnał przechowujący aktualną jednostkę wilgotności.
   * @type {signal}
   */
  public readonly humidityUnit = signal<HumidityUnit>(this.getSavedHumidityFormat());

  /**
   * Ustawia nowy format temperatury i zapisuje go w pamięci lokalnej przeglądarki (`localStorage`).
   *
   * @param {TemperatureUnit} unit Nowa jednostka temperatury do ustawienia (`'C'` lub `'F'`).
   * @returns {void}
   */
  public setTemperatureUnit(unit: TemperatureUnit): void {
    this.temperatureUnit.set(unit);
    localStorage.setItem(this.temperatureStorageKey, unit);
  }

  /**
   * Ustawia nowy format ciśnienia i zapisuje go w pamięci lokalnej przeglądarki (`localStorage`).
   *
   * @param {PressureUnit} unit Nowa jednostka ciśnienia do ustawienia (`'hPa'` lub `'mmHg'`).
   * @returns {void}
   */
  public setPressureUnit(unit: PressureUnit): void {
    this.pressureUnit.set(unit);
    localStorage.setItem(this.pressureStorageKey, unit);
  }

  /**
   * Ustawia nowy format wilgotności i zapisuje go w pamięci lokalnej przeglądarki (`localStorage`).
   *
   * @param {HumidityUnit} unit Nowa jednostka wilgotności do ustawienia (`'%'` lub `'g/m³'`).
   * @returns {void}
   */
  public setHumidityUnit(unit: HumidityUnit): void {
    this.humidityUnit.set(unit);
    localStorage.setItem(this.humidityStorageKey, unit);
  }

  /**
   * Konwertuje ciąg temperatury, ciśnienia i wilgotności na odpowiednie jednostki w zależności od aktualnych ustawień.
   *
   * ### Zasady działania:
   * - Dla temperatury: konwertuje z °C na °F, jeśli aktualna jednostka to `'F'`.
   * - Dla ciśnienia: konwertuje z hPa na mmHg, jeśli aktualna jednostka to `'mmHg'`.
   * - Dla wilgotności: konwertuje z % na g/m³, jeśli aktualna jednostka to `'g/m³'`.
   *
   * @param {string} tempStr Ciąg reprezentujący temperaturę w stopniach Celsjusza (np. `"25.0"`).
   * @param {string} pressureStr Ciąg reprezentujący ciśnienie w hPa (np. `"1013"`).
   * @param {string} humidityStr Ciąg reprezentujący wilgotność w procentach (np. `"60"`).
   * @returns {string} Sformatowany ciąg z temperaturą, ciśnieniem i wilgotnością w odpowiednich jednostkach.
   */
  public formatUnitsString(tempStr: string, pressureStr: string, humidityStr: string): string {}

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
