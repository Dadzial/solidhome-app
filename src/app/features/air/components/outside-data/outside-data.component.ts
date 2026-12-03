import { Component, OnInit, inject, computed, input } from '@angular/core';
import { SvgIconComponent } from 'angular-svg-icon';
import { TranslateModule } from '@ngx-translate/core';
import { ErrorOverlayComponent } from '@shared/components/error-overlay/error-overlay.component';
import { OutsideDataReadService } from '@features/air/services/outside-data-read/outside-data-read.service';
import { AirDataReadService } from '@features/air/services/air-data-read/air-data-read.service';
import { TimeUnitsFormatService } from '@features/settings/services/time-units-format/time-units-format.service';
import { AirUnitsFormatService } from '@features/settings/services/air-units-format/air-units-format.service';
import { TranslationsService } from '@core/services/translations/translations.service';
import { AirFormatPipe } from '@shared/pipes/air-format/air-format.pipe';

/**
 * Komponent wyświetlający dane o pogodzie zewnętrznej w aplikacji.
 *
 * ### Zasady działania:
 * - Pobiera bieżącą pogodę i prognozę z serwisu `OutsideDataReadService`.
 * - Wyświetla ikonę, temperaturę, opis warunków pogodowych oraz prognozę na najbliższe sloty czasowe.
 * - Obsługuje błędy i umożliwia ponowne pobranie danych po wystąpieniu błędu.
 */
@Component({
  selector: 'app-outside-data',
  imports: [SvgIconComponent, TranslateModule, ErrorOverlayComponent, AirFormatPipe],
  standalone: true,
  templateUrl: './outside-data.component.html',
  styles: ``,
})
export class OutsideDataComponent implements OnInit {
  /** Serwis pobierający bieżącą pogodę i prognozę zewnętrzną. */
  public readonly outsideDataService = inject(OutsideDataReadService);

  /** Serwis do pobierania danych o jakości powietrza. */
  public readonly airDataService = inject(AirDataReadService);

  /** Serwis obsługujący format czasu w aplikacji. */
  public readonly timeFormatService = inject(TimeUnitsFormatService);

  /** Serwis formatujący jednostki parametrów powietrza. */
  public readonly airUnitsFormatService = inject(AirUnitsFormatService);

  /** Serwis obsługujący aktualny język i translacje. */
  private translate = inject(TranslationsService);

  /** Bieżąca pogoda. */
  public readonly currentWeather = this.outsideDataService.currentWeather;

  /** Elementy prognozy pogody. */
  public readonly forecastItems = this.outsideDataService.forecastItems;

  /** Klucz błędu translacji i18n otrzymany z serwisu pogody. */
  public readonly errorMessage = this.outsideDataService.errorMessage;

  /**
   * Flaga wymuszająca ukrycie lokalnej nakładki błędu (np. gdy aktywna jest globalna nakładka strony).
   */
  public hideError = input<boolean>(false);

  /**
   * Ścieżka do lokalnej ikony SVG dla aktualnych warunków pogodowych.
   * @type {computed}
   */
  public readonly currentWeatherIcon = computed<string>(() =>
    this.getWeatherIcon(this.currentWeather()?.icon),
  );

  /**
   * Sformatowana różnica temperatur między wnętrzem domu a zewnętrzem (np. '+8.1 °C' lub '--').
   * @type {computed}
   */
  public readonly temperatureDifference = computed<string>(() => {
    const indoor = this.airDataService.temperature();
    const outdoor = this.currentWeather()?.temperature;

    if (indoor === null || outdoor === undefined) {
      return '--';
    }

    const isF = this.airUnitsFormatService.temperatureFormat() === 'F';
    const rawDiff = indoor - outdoor;
    const diff = isF ? (rawDiff * 9) / 5 : rawDiff;
    const sign = diff > 0 ? '+' : '';
    const unit = isF ? '°F' : '°C';
    return `${sign}${diff.toFixed(1)} ${unit}`;
  });

  /**
   * Inicjalizuje komponent — pobiera aktualną pogodę i prognozę.
   *
   * @returns {void}
   */
  public ngOnInit(): void {
    this.outsideDataService.loadOutsideData();
  }

  /**
   * Mapuje kod ikony OpenWeatherMap (np. '01d', '02d', '10n') na ścieżkę lokalnego pliku SVG.
   *
   * @param {string | undefined} iconCode - Kod ikony OpenWeatherMap.
   * @returns {string} Ścieżka do lokalnej ikony SVG odpowiadającej kodowi.
   */
  public getWeatherIcon(iconCode?: string): string {
    if (!iconCode) {
      return 'assets/icons/weather.svg';
    }

    const code = iconCode.slice(0, 2);
    const isNight = iconCode.endsWith('n');

    switch (code) {
      case '01':
        return isNight ? 'assets/icons/weather_moon.svg' : 'assets/icons/weather_sun.svg';
      case '02':
        return isNight ? 'assets/icons/cloud_moon.svg' : 'assets/icons/cloud_sun.svg';
      case '03':
        return 'assets/icons/cloud.svg';
      case '04':
        return 'assets/icons/cloudy.svg';
      case '09':
        return 'assets/icons/drizzle.svg';
      case '10':
        return isNight ? 'assets/icons/cloud_moon_rain.svg' : 'assets/icons/cloud_sun_rain.svg';
      case '11':
        return 'assets/icons/thunderstorm.svg';
      case '13':
        return 'assets/icons/snow.svg';
      case '50':
        return 'assets/icons/mist.svg';
      default:
        return 'assets/icons/weather.svg';
    }
  }

  /**
   * Pobiera opis warunków pogodowych i tłumaczy go.
   *
   * @param {string | undefined} desc - Opis warunków pogodowych.
   * @returns {string} Przetłumaczony opis lub oryginalny opis, jeśli tłumaczenie nie jest dostępne.
   */
  public getWeatherDescription(desc?: string): string {
    if (!desc) return '--';
    const key = `outsideData.weatherDesc.${desc.toLowerCase()}`;
    const translated = this.translate.instant(key);
    return translated !== key ? translated : desc;
  }

  /**
   * Wyciąga godzinę z pola `dateTime` ('YYYY-MM-DD HH:mm:ss') i formatuje ją z ustawieniem 12h/24h.
   *
   * @param {string} dateTime - Ciąg daty i czasu w formacie 'YYYY-MM-DD HH:mm:ss'.
   * @returns {string} Sformatowany czas (np. '15:00' lub '3:00 PM').
   */
  public formatForecastTime(dateTime: string): string {
    const timePart = dateTime.slice(11, 16);
    return this.timeFormatService.formatTimeString(timePart);
  }

  /**
   * Ponawia pobranie danych pogodowych po wystąpieniu błędu.
   *
   * @returns {void}
   */
  public onRetry(): void {
    this.outsideDataService.loadOutsideData();
  }
}
