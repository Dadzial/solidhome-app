import { Component, signal, computed, inject, OnInit, input } from '@angular/core';
import { SvgIconComponent } from 'angular-svg-icon';
import { TranslateModule } from '@ngx-translate/core';
import { TranslationsService } from '@core/services/translations/translations.service';
import { TimeUnitsFormatService } from '@features/settings/services/time-units-format/time-units-format.service';
import { AirUnitsFormatService } from '@features/settings/services/air-units-format/air-units-format.service';
import {
  ChartComponent,
  ApexAxisChartSeries,
  ApexChart,
  ApexXAxis,
  ApexYAxis,
  ApexGrid,
  ApexStroke,
  ApexFill,
  ApexDataLabels,
  ApexTooltip,
} from 'ng-apexcharts';
import { AirHistoryService } from '@features/air/services/air-history/air-history.service';
import { AirTimeframe, AirMetric } from '@features/air/models/air.models';
import { ErrorOverlayComponent } from '@shared/components/error-overlay/error-overlay.component';

/**
 * Etykiety dni tygodnia w zależności od wybranego języka interfejsu.
 */
const WEEKDAYS = {
  pl: ['Pn', 'Wt', 'Śr', 'Cz', 'Pt', 'Sb', 'Nd'],
  en: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
} as const;

/**
 * Etykiety tygodni miesiąca w zależności od wybranego języka interfejsu.
 */
const MONTH_WEEKS = {
  pl: ['Tydz 1', 'Tydz 2', 'Tydz 3', 'Tydz 4'],
  en: ['Wk 1', 'Wk 2', 'Wk 3', 'Wk 4'],
} as const;

/**
 * Komponent wyświetlający wykresy historii jakości powietrza w systemie SolidHome.
 *
 * Wyświetla interaktywny wykres liniowo-obszarowy ApexCharts ze średnimi pomiarami
 * temperatury, wilgotności oraz ciśnienia w wybranym przedziale czasu.
 *
 * ### Zasady działania:
 * - Pobiera dane historyczne z API za pośrednictwem `AirHistoryService`.
 * - W widoku dziennym wykres prezentuje bufor minutowy (format `HH:mm`) aktualizowany w czasie rzeczywistym przez SSE.
 * - Umożliwia filtrowanie po przedziale czasowym ('today', 'week', 'month') oraz po metryce ('temperature', 'humidity', 'pressure').
 * - Oś Y dynamicznie dostosowuje zakres i formatowanie do wybranego parametru powietrza.
 * - Udostępnia czyszczenie historii oraz eksport danych wykresu do pliku CSV.
 */
@Component({
  selector: 'app-air-charts',
  imports: [SvgIconComponent, TranslateModule, ChartComponent, ErrorOverlayComponent],
  standalone: true,
  templateUrl: './air-charts.component.html',
  styles: ``,
})
export class AirChartsComponent implements OnInit {
  /** Serwis obsługujący aktualny język i translacje. */
  private translationsService = inject(TranslationsService);

  /** Serwis obsługujący preferencje formatowania czasu. */
  private timeFormatService = inject(TimeUnitsFormatService);

  /** Serwis formatujący jednostki parametrów powietrza. */
  public readonly airUnitsFormatService = inject(AirUnitsFormatService);

  /** Serwis zarządzający pobieraniem i historią danych jakości powietrza. */
  private airHistoryService = inject(AirHistoryService);

  /** Klucz błędu translacji i18n otrzymany z serwisu historii powietrza. */
  public readonly errorMessage = this.airHistoryService.errorMessage;

  /**
   * Flaga wymuszająca ukrycie lokalnej nakładki błędu (np. gdy aktywna jest globalna nakładka strony).
   */
  public hideError = input<boolean>(false);

  /**
   * Sygnał wskazujący, które menu rozwijane (dropdown) jest aktualnie otwarte.
   * @type {signal<'metric' | 'timeframe' | null>}
   */
  public activeDropdown = signal<'metric' | 'timeframe' | null>(null);

  /** Sygnał reprezentujący wybrany przedział czasu (delegowany z serwisu). */
  public selectedTimeframe = this.airHistoryService.currentTimeframe;

  /** Sygnał reprezentujący wybrany parametr (delegowany z serwisu). */
  public selectedMetric = this.airHistoryService.currentMetric;

  /**
   * Dostępne opcje wyboru przedziału czasowego wraz z kluczami translacji i18n.
   */
  public readonly timeframeOptions = [
    { value: 'today', labelKey: 'lightsPage.today' },
    { value: 'week', labelKey: 'lightsPage.week' },
    { value: 'month', labelKey: 'lightsPage.month' },
  ] as const;

  /**
   * Dostępne opcje wyboru parametru wraz z kluczami translacji i18n.
   */
  public readonly metricOptions = [
    { value: 'temperature', labelKey: 'temperatureDisplay.title' },
    { value: 'humidity', labelKey: 'humidityDisplay.title' },
    { value: 'pressure', labelKey: 'pressureDisplay.title' },
  ] as const;

  /** Sygnał przechowujący pobrane dane historii powietrza z serwisu. */
  public readonly historyData = this.airHistoryService.historyData;

  /**
   * Sygnał obliczeniowy pobierający tablicę wartości punktów wykresu dla aktywnej metryki.
   * @type {computed}
   */
  public chartData = computed<(number | null)[]>(() => {
    const data = this.historyData();
    const metric = this.selectedMetric();
    return data?.[metric] ?? [];
  });

  /**
   * Sygnał obliczeniowy wyliczający etykiety osi X (kategorie) z uwzględnieniem danych API i i18n.
   * Dla widoku dziennego wykorzystuje kategorie czasowe z API (bufor minutowy).
   * Dla widoku tygodniowego i miesięcznego stosuje zlokalizowane skróty dni i tygodni.
   * @type {computed}
   */
  public translatedCategories = computed<string[]>(() => {
    const timeframe = this.selectedTimeframe();
    const dataLen = this.chartData().length;

    if (timeframe === 'today') {
      const data = this.historyData();
      return data?.categories ?? [];
    }

    const lang = this.translationsService.currentLang();
    const fullList: readonly string[] = timeframe === 'month' ? MONTH_WEEKS[lang] : WEEKDAYS[lang];

    return dataLen > 0 ? fullList.slice(0, dataLen) : [...fullList];
  });

  /**
   * Statyczna konfiguracja wykresu ApexCharts zapobiegająca niszczeniu i ponownemu tworzeniu kontenera DOM.
   */
  public readonly chartConfig: ApexChart = {
    type: 'area',
    height: '100%',
    width: '100%',
    toolbar: {
      show: false,
      tools: {
        download: false,
        selection: false,
        zoom: false,
        zoomin: false,
        zoomout: false,
        pan: false,
        reset: false,
      },
    },
    zoom: { enabled: false },
    selection: { enabled: false },
    fontFamily: 'inherit',
    animations: {
      enabled: false,
      dynamicAnimation: {
        enabled: true,
        speed: 350,
      },
    },
  };

  /**
   * Sygnał obliczeniowy osi poziomej X.
   * Reaguje na zmianę języka oraz formatu czasu i aktualizuje etykiety w ng-apexcharts.
   * @type {computed}
   */
  public readonly xaxisConfig = computed<ApexXAxis>(() => {
    this.translationsService.currentLang();
    this.timeFormatService.timeFormat();
    const timeframe = this.selectedTimeframe();

    return {
      type: 'category',
      tickPlacement: 'on',
      tickAmount: timeframe === 'today' ? 5 : undefined,
      labels: {
        rotate: 0,
        rotateAlways: false,
        hideOverlappingLabels: true,
        trim: false,
        formatter: (val: string) => {
          return timeframe === 'today' ? this.timeFormatService.formatTimeString(val) : val;
        },
        style: {
          colors: 'var(--text-primary)',
          fontSize: '11px',
          fontFamily: 'inherit',
        },
      },
    };
  });

  /**
   * Sygnał obliczeniowy osi pionowej Y dostosowujący zakres do wybranego parametru powietrza.
   * @type {computed}
   */
  public readonly yaxisConfig = computed<ApexYAxis>(() => {
    const metric = this.selectedMetric();
    const unit = this.getActiveUnit(metric);

    let min: number;
    let max: number;
    if (metric === 'temperature') {
      min = unit === '°F' ? 32 : 0;
      max = unit === '°F' ? 104 : 40;
    } else if (metric === 'pressure') {
      min = unit === 'mmHg' ? 720 : 960;
      max = unit === 'mmHg' ? 790 : 1050;
    } else {
      min = 0;
      max = unit === 'g/m³' ? 30 : 100;
    }

    const tickAmount = metric === 'pressure' ? 5 : 4;

    return {
      min,
      max,
      tickAmount,
      labels: {
        minWidth: 40,
        maxWidth: 40,
        formatter: (val: number) =>
          typeof val === 'number'
            ? metric === 'pressure'
              ? val.toFixed(0)
              : val.toFixed(1)
            : String(val),
        style: {
          colors: 'var(--text-primary)',
          fontSize: '12px',
          fontFamily: 'inherit',
        },
      },
    };
  });

  /**
   * Konfiguracja siatki wykresu z bezpiecznym marginesem zapobiegającym nachodzeniu osi X na oś Y.
   */
  public readonly gridConfig: ApexGrid = {
    borderColor: 'color-mix(in srgb, var(--text-primary) 20%, transparent)',
    padding: {
      left: 20,
      right: 25,
    },
    xaxis: {
      lines: {
        show: false,
      },
    },
    yaxis: {
      lines: {
        show: true,
      },
    },
  };

  /** Konfiguracja stylu linii wykresu (wygładzona krzywa). */
  public readonly strokeConfig: ApexStroke = {
    curve: 'smooth',
    width: 2,
  };

  /** Konfiguracja wypełnienia obszaru pod wykresem. */
  public readonly fillConfig: ApexFill = {
    type: 'solid',
    opacity: 0.1,
  };

  /** Konfiguracja etykiet danych (wyłączone dla czystości wykresu). */
  public readonly dataLabelsConfig: ApexDataLabels = {
    enabled: false,
  };

  /** Kolorystyka serii wykresu oparta na zmiennej CSS akcentu aplikacji. */
  public readonly colorsConfig: string[] = ['var(--color-accent, #00C7CE)'];

  /**
   * Sygnał obliczeniowy konfiguracji tooltipa z formatowaniem wartości oraz jednostki.
   * Tworzy nową referencję przy zmianie języka lub metryki, co wymusza natychmiastowe przerysowanie tooltipa w ApexCharts.
   * @type {computed}
   */
  public readonly tooltipConfig = computed<ApexTooltip>(() => {
    this.translationsService.currentLang();
    this.timeFormatService.timeFormat();
    const metric = this.selectedMetric();
    const unit = this.getActiveUnit(metric);
    const unitSuffix = metric === 'pressure' || unit === 'g/m³' ? ` ${unit}` : unit;

    return {
      theme: 'dark',
      x: {
        show: false,
      },
      y: {
        formatter: (val: number) =>
          typeof val === 'number'
            ? `${metric === 'pressure' ? val.toFixed(0) : val.toFixed(1)}${unitSuffix}`
            : '',
      },
    };
  });

  /**
   * Sygnał obliczeniowy serii danych wykresu mapujący punkty { x, y } z wartościami i etykietami.
   * @type {computed}
   */
  public readonly chartSeries = computed<ApexAxisChartSeries>(() => {
    const metric = this.selectedMetric();
    const chartData = this.chartData();
    const temps = this.historyData()?.temperature;
    const categories = this.translatedCategories();

    const points = chartData.map((val, idx) => ({
      x: categories[idx] ?? `P${idx}`,
      y: this.convertChartValue(metric, val, temps?.[idx]),
    }));

    const seriesName = this.translationsService.instant(this.selectedMetricLabel());

    return [
      {
        name: seriesName,
        data: points,
      },
    ];
  });

  /**
   * Sygnał obliczeniowy zwracający etykietę dla wybranego przedziału czasowego.
   * @type {computed}
   */
  public selectedTimeframeLabel = computed(
    () =>
      this.timeframeOptions.find((t) => t.value === this.selectedTimeframe())?.labelKey ??
      'lightsPage.today',
  );

  /**
   * Sygnał obliczeniowy zwracający etykietę dla wybranego parametru.
   * @type {computed}
   */
  public selectedMetricLabel = computed(
    () =>
      this.metricOptions.find((m) => m.value === this.selectedMetric())?.labelKey ??
      'temperatureDisplay.title',
  );

  /**
   * Inicjalizuje komponent — pobiera początkowe dane historii powietrza z API.
   *
   * @returns {void}
   */
  public ngOnInit(): void {
    this.airHistoryService.loadAirHistory(this.selectedTimeframe());
  }

  /**
   * Przełącza widoczność menu rozwijanego (timeframe lub metric).
   *
   * @param {'timeframe' | 'metric'} type Typ menu do przełączenia.
   * @returns {void}
   */
  public toggleDropdown(type: 'timeframe' | 'metric'): void {
    this.activeDropdown.update((current) => (current === type ? null : type));
  }

  /**
   * Ustawia wybrany przedział czasu, zamyka dropdown i odświeża historię pomiarów.
   *
   * @param {AirTimeframe} timeframe Wybrany przedział czasu ('today', 'week', 'month').
   * @returns {void}
   */
  public selectTimeframe(timeframe: AirTimeframe): void {
    this.activeDropdown.set(null);
    this.airHistoryService.loadAirHistory(timeframe);
  }

  /**
   * Ustawia wybrany parametr powietrza i zamyka dropdown.
   *
   * @param {AirMetric} metric Wybrany parametr ('temperature', 'humidity', 'pressure').
   * @returns {void}
   */
  public selectMetric(metric: AirMetric): void {
    this.activeDropdown.set(null);
    this.selectedMetric.set(metric);
  }

  /**
   * Eksportuje dane wybranej metryki powietrza do pliku CSV dla aktualnego przedziału czasu.
   *
   * @returns {void}
   */
  public exportData(): void {
    const categories = this.translatedCategories();
    const data = this.chartData();
    const timeframe = this.selectedTimeframe();
    const metric = this.selectedMetric();

    if (!data || data.length === 0) return;

    const unit = this.getActiveUnit(metric);
    const temps = this.historyData()?.temperature;
    const headers = [
      `"${this.translationsService.instant('lightsPage.time')}"`,
      `"${this.translationsService.instant(this.selectedMetricLabel())} (${unit})"`,
    ];

    const rows = categories.map((label, index) => [
      `"${timeframe === 'today' ? this.timeFormatService.formatTimeString(label) : label}"`,
      this.convertChartValue(metric, data[index] ?? null, temps?.[index]) ?? '',
    ]);

    const csvContent =
      '\uFEFF' + [headers.join(','), ...rows.map((row) => row.join(','))].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');

    const today = new Date().toISOString().split('T')[0];
    anchor.href = url;
    anchor.download = `solidhome-powietrze-${metric}-${timeframe}-${today}.csv`;
    anchor.click();

    URL.revokeObjectURL(url);
  }

  /**
   * Czyści dane wykresu historii powietrza i odświeża widok.
   *
   * @returns {void}
   */
  public clearData(): void {
    this.airHistoryService.clearAirHistory().subscribe({
      next: () => {
        this.airHistoryService.loadAirHistory(this.selectedTimeframe());
      },
      error: (err) => console.error('Error:', err),
    });
  }

  /**
   * Ponawia pobranie danych historii powietrza po wystąpieniu błędu.
   *
   * @returns {void}
   */
  public onRetry(): void {
    this.airHistoryService.loadAirHistory(this.selectedTimeframe());
  }

  /**
   * Zwraca aktywną etykietę jednostki dla wybranej metryki powietrza.
   *
   * @param {AirMetric} metric - Metryka powietrza.
   * @returns {string} Etykieta jednostki (np. '°C', '°F', 'hPa', 'mmHg', '%', 'g/m³').
   */
  private getActiveUnit(metric: AirMetric): string {
    if (metric === 'temperature') {
      return this.airUnitsFormatService.temperatureFormat() === 'F' ? '°F' : '°C';
    }
    if (metric === 'pressure') {
      return this.airUnitsFormatService.pressureFormat();
    }
    return this.airUnitsFormatService.humidityFormat();
  }

  /**
   * Konwertuje pojedynczą wartość historyczną na aktywną jednostkę użytkownika.
   *
   * @param {AirMetric} metric - Metryka powietrza.
   * @param {number | null} val - Surowa wartość bazowa (°C, hPa, %).
   * @param {number | null | undefined} tempC - Temperatura w °C dla tego samego punktu (wymagana dla g/m³).
   * @returns {number | null} Skonwertowana wartość liczbowa lub null.
   */
  private convertChartValue(
    metric: AirMetric,
    val: number | null,
    tempC?: number | null,
  ): number | null {
    if (val === null) {
      return null;
    }
    const formatted = this.airUnitsFormatService.formatAirString(metric, val, false, tempC);
    if (formatted === '--') {
      return null;
    }
    const num = Number(formatted);
    return Number.isNaN(num) ? null : num;
  }
}
