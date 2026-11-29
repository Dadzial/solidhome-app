import { Component, OnInit, inject, computed } from '@angular/core';
import { SvgIconComponent } from 'angular-svg-icon';
import { TranslateModule } from '@ngx-translate/core';
import { ErrorOverlayComponent } from '@shared/components/error-overlay/error-overlay.component';
import { OutsideDataReadService } from '@features/air/services/outside-data-read/outside-data-read.service';
import { AirDataReadService } from '@features/air/services/air-data-read/air-data-read.service';
import { TimeFormatService } from '@features/settings/services/time-format/time-format.service';
import { TranslationsService } from '@core/services/translations/translations.service';

@Component({
  selector: 'app-outside-data',
  imports: [SvgIconComponent, TranslateModule, ErrorOverlayComponent],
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
  public readonly timeFormatService = inject(TimeFormatService);

  /** Serwis obsługujący aktualny język i translacje. */
  private translate = inject(TranslationsService);

  /** Bieżąca pogoda. */
  public readonly currentWeather = this.outsideDataService.currentWeather;

  /** Elementy prognozy pogody. */
  public readonly forecastItems = this.outsideDataService.forecastItems;

  /** Klucz błędu translacji i18n otrzymany z serwisu pogody. */
  public readonly errorMessage = this.outsideDataService.errorMessage;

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

    const diff = indoor - outdoor;
    const sign = diff > 0 ? '+' : '';
    return `${sign}${diff.toFixed(1)} °C`;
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
   * Ponawia pobranie danych pogodowych po wystąpieniu błędu.
   *
   * @returns {void}
   */
  public onRetry(): void {
    this.outsideDataService.loadOutsideData();
  }

  /**
   * Mapuje kod ikony OpenWeatherMap (np. '01d', '01n', '03d') na ścieżkę lokalnego pliku SVG.
   *
   * @param {string | undefined} iconCode - Kod ikony OpenWeatherMap.
   * @returns {string} Ścieżka do lokalnej ikony SVG odpowiadającej kodowi.
   */
  public getWeatherIcon(iconCode?: string): string {
    if (!iconCode) {
      return 'assets/icons/weather.svg';
    }
    if (iconCode.startsWith('01')) {
      return iconCode.endsWith('n') ? 'assets/icons/moon.svg' : 'assets/icons/sun.svg';
    }
    return 'assets/icons/weather.svg';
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
}
