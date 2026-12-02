import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideTranslateService } from '@ngx-translate/core';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { SvgIconRegistryService } from 'angular-svg-icon';
import { of, throwError } from 'rxjs';
import { signal } from '@angular/core';
import { AirChartsComponent } from './air-charts.component';
import { AirHistoryService } from '@features/air/services/air-history/air-history.service';
import { TranslationsService } from '@core/services/translations/translations.service';
import { TimeUnitsFormatService } from '@features/settings/services/time-units-format/time-units-format.service';
import { AirHistoryData, AirMetric, AirTimeframe } from '@features/air/models/air.models';

describe('AirChartsComponent', () => {
  let component: AirChartsComponent;
  let fixture: ComponentFixture<AirChartsComponent>;

  let historyDataSignal: ReturnType<typeof signal<AirHistoryData | null>>;
  let currentTimeframeSignal: ReturnType<typeof signal<AirTimeframe>>;
  let currentMetricSignal: ReturnType<typeof signal<AirMetric>>;
  let errorMessageSignal: ReturnType<typeof signal<string | null>>;
  let currentLangSignal: ReturnType<typeof signal<'pl' | 'en'>>;
  let timeFormatSignal: ReturnType<typeof signal<'24h' | '12h'>>;

  let airHistoryServiceMock: {
    historyData: typeof historyDataSignal;
    currentTimeframe: typeof currentTimeframeSignal;
    currentMetric: typeof currentMetricSignal;
    errorMessage: typeof errorMessageSignal;
    loadAirHistory: ReturnType<typeof vi.fn>;
    clearAirHistory: ReturnType<typeof vi.fn>;
  };

  let translationsServiceMock: {
    currentLang: typeof currentLangSignal;
    instant: ReturnType<typeof vi.fn>;
  };

  let timeFormatServiceMock: {
    timeFormat: typeof timeFormatSignal;
    formatTimeString: ReturnType<typeof vi.fn>;
  };

  const mockHistoryData: AirHistoryData = {
    timeframe: 'today',
    categories: ['12:00', '13:00', '14:00'],
    temperature: [20.5, 21.0, 22.5],
    humidity: [50.0, 52.5, 55.0],
    pressure: [1012, 1013, 1014],
  };

  beforeEach(async () => {
    historyDataSignal = signal<AirHistoryData | null>(mockHistoryData);
    currentTimeframeSignal = signal<AirTimeframe>('today');
    currentMetricSignal = signal<AirMetric>('temperature');
    errorMessageSignal = signal<string | null>(null);
    currentLangSignal = signal<'pl' | 'en'>('pl');
    timeFormatSignal = signal<'24h' | '12h'>('24h');

    airHistoryServiceMock = {
      historyData: historyDataSignal,
      currentTimeframe: currentTimeframeSignal,
      currentMetric: currentMetricSignal,
      errorMessage: errorMessageSignal,
      loadAirHistory: vi.fn(),
      clearAirHistory: vi.fn().mockReturnValue(of({ message: 'Cleared', deletedCount: 5 })),
    };

    translationsServiceMock = {
      currentLang: currentLangSignal,
      instant: vi.fn((key: string) => key),
    };

    timeFormatServiceMock = {
      timeFormat: timeFormatSignal,
      formatTimeString: vi.fn((val: string) => val),
    };

    const mockSvgRegistry: Partial<SvgIconRegistryService> = {
      loadSvg: () => of(undefined),
    };

    await TestBed.configureTestingModule({
      imports: [AirChartsComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideTranslateService(),
        { provide: AirHistoryService, useValue: airHistoryServiceMock },
        { provide: TranslationsService, useValue: translationsServiceMock },
        { provide: TimeUnitsFormatService, useValue: timeFormatServiceMock },
        { provide: SvgIconRegistryService, useValue: mockSvgRegistry },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(AirChartsComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.clearAllMocks();
  });

  it('should create and call loadAirHistory on init', () => {
    expect(component).toBeTruthy();
    expect(airHistoryServiceMock.loadAirHistory).toHaveBeenCalledWith('today');
  });

  it('should initialize with default dropdown state and labels', () => {
    expect(component.activeDropdown()).toBeNull();
    expect(component.selectedTimeframe()).toBe('today');
    expect(component.selectedMetric()).toBe('temperature');
    expect(component.selectedTimeframeLabel()).toBe('lightsPage.today');
    expect(component.selectedMetricLabel()).toBe('temperatureDisplay.title');
  });

  describe('dropdown interactions', () => {
    it('should toggle timeframe and metric dropdowns', () => {
      component.toggleDropdown('timeframe');
      expect(component.activeDropdown()).toBe('timeframe');

      component.toggleDropdown('metric');
      expect(component.activeDropdown()).toBe('metric');

      component.toggleDropdown('metric');
      expect(component.activeDropdown()).toBeNull();
    });

    it('should select timeframe, call loadAirHistory and close dropdown', () => {
      component.toggleDropdown('timeframe');
      component.selectTimeframe('week');

      expect(airHistoryServiceMock.loadAirHistory).toHaveBeenCalledWith('week');
      expect(component.activeDropdown()).toBeNull();
    });

    it('should select metric, update computed label and close dropdown', () => {
      component.toggleDropdown('metric');
      component.selectMetric('humidity');

      expect(component.selectedMetric()).toBe('humidity');
      expect(component.selectedMetricLabel()).toBe('humidityDisplay.title');
      expect(component.activeDropdown()).toBeNull();

      component.selectMetric('pressure');
      expect(component.selectedMetric()).toBe('pressure');
      expect(component.selectedMetricLabel()).toBe('pressureDisplay.title');
    });

    it('should render dropdown menu options in DOM when opened and close on option click', () => {
      fixture.detectChanges();
      const buttons = fixture.nativeElement.querySelectorAll(
        'button',
      ) as NodeListOf<HTMLButtonElement>;

      buttons[0].click();
      fixture.detectChanges();
      expect(component.activeDropdown()).toBe('timeframe');

      const dropdownOptions = fixture.nativeElement.querySelectorAll(
        '.z-50 button',
      ) as NodeListOf<HTMLButtonElement>;
      expect(dropdownOptions.length).toBe(3);

      dropdownOptions[1].click();
      fixture.detectChanges();
      expect(airHistoryServiceMock.loadAirHistory).toHaveBeenCalledWith('week');
      expect(component.activeDropdown()).toBeNull();
    });
  });

  describe('chartSeries and translatedCategories', () => {
    it('should compute chartSeries as { x, y } points for selected metric', () => {
      const series = component.chartSeries();
      expect(series).toEqual([
        {
          name: 'temperatureDisplay.title',
          data: [
            { x: '12:00', y: 20.5 },
            { x: '13:00', y: 21.0 },
            { x: '14:00', y: 22.5 },
          ],
        },
      ]);

      component.selectMetric('humidity');
      expect(component.chartSeries()[0].data).toEqual([
        { x: '12:00', y: 50.0 },
        { x: '13:00', y: 52.5 },
        { x: '14:00', y: 55.0 },
      ]);
    });

    it('should return empty data array when historyData is null', () => {
      historyDataSignal.set(null);
      expect(component.chartSeries()[0].data).toEqual([]);
    });

    it('should translate week and month categories based on currentLang', () => {
      currentTimeframeSignal.set('week');
      historyDataSignal.set({
        ...mockHistoryData,
        timeframe: 'week',
        categories: ['Pn', 'Wt'],
        temperature: [null, 22.0],
      });

      expect(component.translatedCategories()).toEqual(['Pn', 'Wt']);

      currentLangSignal.set('en');
      expect(component.translatedCategories()).toEqual(['Mon', 'Tue']);

      currentTimeframeSignal.set('month');
      historyDataSignal.set({
        ...mockHistoryData,
        timeframe: 'month',
        categories: ['Tydz 1'],
        temperature: [21.5],
      });
      expect(component.translatedCategories()).toEqual(['Wk 1']);

      currentLangSignal.set('pl');
      expect(component.translatedCategories()).toEqual(['Tydz 1']);
    });
  });

  describe('chart configuration', () => {
    it('should set tickAmount to 5 on today and undefined on week/month in xaxisConfig', () => {
      expect(component.xaxisConfig().tickAmount).toBe(5);

      currentTimeframeSignal.set('week');
      expect(component.xaxisConfig().tickAmount).toBeUndefined();

      currentTimeframeSignal.set('month');
      expect(component.xaxisConfig().tickAmount).toBeUndefined();
    });

    it('should update yaxisConfig range and formatter when metric changes', () => {
      expect(component.yaxisConfig().min).toBe(0);
      expect(component.yaxisConfig().max).toBe(40);
      expect(component.yaxisConfig().tickAmount).toBe(4);
      const tempFormatter = component.yaxisConfig().labels?.formatter;
      expect(tempFormatter?.(22.5)).toBe('22.5');

      component.selectMetric('humidity');
      expect(component.yaxisConfig().min).toBe(0);
      expect(component.yaxisConfig().max).toBe(100);
      expect(component.yaxisConfig().tickAmount).toBe(4);
      const humFormatter = component.yaxisConfig().labels?.formatter;
      expect(humFormatter?.(55)).toBe('55.0');

      component.selectMetric('pressure');
      expect(component.yaxisConfig().min).toBe(960);
      expect(component.yaxisConfig().max).toBe(1050);
      expect(component.yaxisConfig().tickAmount).toBe(5);
      const pressFormatter = component.yaxisConfig().labels?.formatter;
      expect(pressFormatter?.(1013.4)).toBe('1013');
    });

    it('should hide x header and format y unit in tooltipConfig', () => {
      const tooltip = component.tooltipConfig();
      expect(tooltip.x).toEqual({ show: false });

      const getYFormatter = () =>
        (component.tooltipConfig().y as { formatter?: (val: number) => string })?.formatter;

      expect(getYFormatter()?.(21.5)).toBe('21.5°C');

      component.selectMetric('humidity');
      expect(getYFormatter()?.(60)).toBe('60.0%');

      component.selectMetric('pressure');
      expect(getYFormatter()?.(1013)).toBe('1013 hPa');
    });

    it('should render apx-chart element in template', () => {
      fixture.detectChanges();
      const chartEl = fixture.nativeElement.querySelector('apx-chart');
      expect(chartEl).toBeTruthy();
    });
  });

  describe('actions and error overlay', () => {
    it('should call clearAirHistory and reload on clearData', () => {
      airHistoryServiceMock.loadAirHistory.mockClear();
      component.clearData();

      expect(airHistoryServiceMock.clearAirHistory).toHaveBeenCalledTimes(1);
      expect(airHistoryServiceMock.loadAirHistory).toHaveBeenCalledWith('today');
    });

    it('should log error when clearAirHistory fails', () => {
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      airHistoryServiceMock.clearAirHistory.mockReturnValue(throwError(() => new Error('Failed')));

      component.clearData();

      expect(consoleSpy).toHaveBeenCalledWith('Error:', expect.anything());
    });

    it('should export CSV when data is available and skip when empty', () => {
      const createObjectURLSpy = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:mock-url');
      const revokeObjectURLSpy = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
      const anchorMock = {
        href: '',
        download: '',
        click: vi.fn(),
      } as unknown as HTMLAnchorElement;
      const createElementSpy = vi.spyOn(document, 'createElement').mockReturnValue(anchorMock);

      component.exportData();

      expect(createElementSpy).toHaveBeenCalledWith('a');
      expect(anchorMock.click).toHaveBeenCalledTimes(1);
      expect(anchorMock.download).toContain('solidhome-powietrze-temperature-today-');
      expect(revokeObjectURLSpy).toHaveBeenCalledWith('blob:mock-url');

      createObjectURLSpy.mockClear();
      historyDataSignal.set(null);
      component.exportData();
      expect(createObjectURLSpy).not.toHaveBeenCalled();
    });

    it('should call loadAirHistory on onRetry', () => {
      airHistoryServiceMock.loadAirHistory.mockClear();
      component.onRetry();
      expect(airHistoryServiceMock.loadAirHistory).toHaveBeenCalledWith('today');
    });

    it('should show error overlay when errorMessage is set and hide when hideError is true', () => {
      errorMessageSignal.set('apiErrors.server');
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelector('app-error-overlay')).toBeTruthy();

      fixture.componentRef.setInput('hideError', true);
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelector('app-error-overlay')).toBeFalsy();
    });
  });

  describe('air units formatting', () => {
    it('should convert chartSeries, yaxisConfig and tooltipConfig when units change', () => {
      const getYFormatter = () =>
        (component.tooltipConfig().y as { formatter?: (val: number) => string })?.formatter;

      component.airUnitsFormatService.setTemperatureFormat('F');
      expect(component.yaxisConfig().min).toBe(32);
      expect(component.yaxisConfig().max).toBe(104);
      expect(getYFormatter()?.(77)).toBe('77.0°F');
      const tempData = component.chartSeries()[0].data as { x: string; y: number | null }[];
      expect(tempData[0].y).toBe(68.9);

      component.selectMetric('pressure');
      component.airUnitsFormatService.setPressureFormat('mmHg');
      expect(component.yaxisConfig().min).toBe(720);
      expect(component.yaxisConfig().max).toBe(790);
      expect(getYFormatter()?.(760)).toBe('760 mmHg');

      component.selectMetric('humidity');
      component.airUnitsFormatService.setHumidityFormat('g/m³');
      expect(component.yaxisConfig().min).toBe(0);
      expect(component.yaxisConfig().max).toBe(30);
      expect(getYFormatter()?.(8.6)).toBe('8.6 g/m³');

      component.airUnitsFormatService.setTemperatureFormat('C');
      component.airUnitsFormatService.setPressureFormat('hPa');
      component.airUnitsFormatService.setHumidityFormat('%');
    });
  });
});
