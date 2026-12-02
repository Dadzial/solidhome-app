import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideTranslateService } from '@ngx-translate/core';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { SvgIconRegistryService } from 'angular-svg-icon';
import { of } from 'rxjs';
import { OutsideDataComponent } from './outside-data.component';
import { WeatherCurrent, WeatherForecast } from '@features/air/models/air.models';

describe('OutsideDataComponent', () => {
  let component: OutsideDataComponent;
  let fixture: ComponentFixture<OutsideDataComponent>;

  const mockWeather: WeatherCurrent = {
    temperature: 14.3,
    feelsLike: 12.8,
    humidity: 62,
    pressure: 1016,
    windSpeed: 14.4,
    clouds: 40,
    condition: 'Clouds',
    description: 'Zachmurzenie umiarkowane',
    icon: '01d',
    updatedAt: '2026-11-29T12:00:00Z',
  };

  const mockForecast: WeatherForecast = {
    items: [
      {
        timestamp: 1700000000,
        dateTime: '2026-11-29 12:00:00',
        temperature: 14,
        condition: 'Clear',
        icon: '01d',
      },
      {
        timestamp: 1700010800,
        dateTime: '2026-11-29 15:00:00',
        temperature: 16,
        condition: 'Clear',
        icon: '01n',
      },
      {
        timestamp: 1700021600,
        dateTime: '2026-11-29 18:00:00',
        temperature: 13,
        condition: 'Clouds',
        icon: '03d',
      },
    ],
    updatedAt: '2026-11-29T12:00:00Z',
  };

  beforeEach(async () => {
    const mockSvgRegistry: Partial<SvgIconRegistryService> = {
      loadSvg: () => of(undefined),
    };

    await TestBed.configureTestingModule({
      imports: [OutsideDataComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideTranslateService(),
        { provide: SvgIconRegistryService, useValue: mockSvgRegistry },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(OutsideDataComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  describe('lifecycle and retry', () => {
    it('should call loadOutsideData on ngOnInit', () => {
      const spy = vi.spyOn(component.outsideDataService, 'loadOutsideData');
      component.ngOnInit();
      expect(spy).toHaveBeenCalled();
    });

    it('should call loadOutsideData on onRetry', () => {
      const spy = vi.spyOn(component.outsideDataService, 'loadOutsideData');
      component.onRetry();
      expect(spy).toHaveBeenCalled();
    });
  });

  describe('getWeatherIcon and currentWeatherIcon', () => {
    it('should return default weather icon when code is undefined', () => {
      expect(component.getWeatherIcon(undefined)).toBe('assets/icons/weather.svg');
    });

    it('should return default weather icon when code is empty', () => {
      expect(component.getWeatherIcon('')).toBe('assets/icons/weather.svg');
    });

    it('should map OpenWeather codes to dedicated stroke weather icons', () => {
      expect(component.getWeatherIcon('01d')).toBe('assets/icons/weather_sun.svg');
      expect(component.getWeatherIcon('01n')).toBe('assets/icons/weather_moon.svg');
      expect(component.getWeatherIcon('02d')).toBe('assets/icons/cloud_sun.svg');
      expect(component.getWeatherIcon('02n')).toBe('assets/icons/cloud_moon.svg');
      expect(component.getWeatherIcon('03d')).toBe('assets/icons/cloud.svg');
      expect(component.getWeatherIcon('04d')).toBe('assets/icons/cloudy.svg');
      expect(component.getWeatherIcon('09d')).toBe('assets/icons/drizzle.svg');
      expect(component.getWeatherIcon('10d')).toBe('assets/icons/cloud_sun_rain.svg');
      expect(component.getWeatherIcon('10n')).toBe('assets/icons/cloud_moon_rain.svg');
      expect(component.getWeatherIcon('11d')).toBe('assets/icons/thunderstorm.svg');
      expect(component.getWeatherIcon('13d')).toBe('assets/icons/snow.svg');
      expect(component.getWeatherIcon('50d')).toBe('assets/icons/mist.svg');
      expect(component.getWeatherIcon('99d')).toBe('assets/icons/weather.svg');
    });

    it('should compute currentWeatherIcon based on currentWeather', () => {
      component.outsideDataService.currentWeather.set(null);
      expect(component.currentWeatherIcon()).toBe('assets/icons/weather.svg');

      component.outsideDataService.currentWeather.set(mockWeather);
      expect(component.currentWeatherIcon()).toBe('assets/icons/weather_sun.svg');

      component.outsideDataService.currentWeather.set({ ...mockWeather, icon: '01n' });
      expect(component.currentWeatherIcon()).toBe('assets/icons/weather_moon.svg');
    });
  });

  describe('temperatureDifference', () => {
    it('should return -- when indoor temperature is null', () => {
      component.airDataService.currentAir.set(null);
      component.outsideDataService.currentWeather.set(mockWeather);
      expect(component.temperatureDifference()).toBe('--');
    });

    it('should return -- when outdoor weather is null', () => {
      component.airDataService.currentAir.set({
        _id: '1',
        temperature: 22.4,
        humidity: 50,
        pressure: 1013,
        createdAt: '',
      });
      component.outsideDataService.currentWeather.set(null);
      expect(component.temperatureDifference()).toBe('--');
    });

    it('should return positive formatted diff with plus sign when indoor > outdoor', () => {
      component.airDataService.currentAir.set({
        _id: '1',
        temperature: 22.4,
        humidity: 50,
        pressure: 1013,
        createdAt: '',
      });
      component.outsideDataService.currentWeather.set({
        ...mockWeather,
        temperature: 14.3,
      });
      expect(component.temperatureDifference()).toBe('+8.1 °C');
    });

    it('should return negative formatted diff without plus sign when indoor < outdoor', () => {
      component.airDataService.currentAir.set({
        _id: '1',
        temperature: 18.0,
        humidity: 50,
        pressure: 1013,
        createdAt: '',
      });
      component.outsideDataService.currentWeather.set({
        ...mockWeather,
        temperature: 20.5,
      });
      expect(component.temperatureDifference()).toBe('-2.5 °C');
    });

    it('should return 0.0 °C when indoor equals outdoor', () => {
      component.airDataService.currentAir.set({
        _id: '1',
        temperature: 20.0,
        humidity: 50,
        pressure: 1013,
        createdAt: '',
      });
      component.outsideDataService.currentWeather.set({
        ...mockWeather,
        temperature: 20.0,
      });
      expect(component.temperatureDifference()).toBe('0.0 °C');
    });
  });

  describe('formatForecastTime', () => {
    it('should format time string using 24h format by default', () => {
      component.timeFormatService.setTimeFormat('24h');
      expect(component.formatForecastTime('2026-11-29 15:00:00')).toBe('15:00');
    });

    it('should format time string using 12h format when configured', () => {
      component.timeFormatService.setTimeFormat('12h');
      expect(component.formatForecastTime('2026-11-29 15:00:00')).toBe('3:00 PM');
    });

    it('should handle short or empty dateTime gracefully', () => {
      expect(component.formatForecastTime('')).toBe('');
    });
  });

  describe('getWeatherDescription', () => {
    it('should return -- when description is undefined or empty', () => {
      expect(component.getWeatherDescription(undefined)).toBe('--');
      expect(component.getWeatherDescription('')).toBe('--');
    });

    it('should return translated description or fallback', () => {
      expect(component.getWeatherDescription('scattered clouds')).toBeDefined();
      expect(component.getWeatherDescription('custom unknown weather')).toBe(
        'custom unknown weather',
      );
    });
  });

  describe('error overlay', () => {
    it('should not render error overlay when errorMessage is null', () => {
      component.outsideDataService.errorMessage.set(null);
      fixture.detectChanges();

      const overlay = fixture.nativeElement.querySelector('app-error-overlay');
      expect(overlay).toBeNull();
    });

    it('should render error overlay when errorMessage is present and trigger onRetry on click', () => {
      component.outsideDataService.errorMessage.set('apiErrors.server');
      fixture.detectChanges();

      const overlay = fixture.nativeElement.querySelector('app-error-overlay');
      expect(overlay).toBeTruthy();

      const onRetrySpy = vi.spyOn(component, 'onRetry');
      const retryBtn = overlay.querySelector('button') as HTMLButtonElement;
      retryBtn.click();

      expect(onRetrySpy).toHaveBeenCalled();
    });
  });

  describe('DOM rendering', () => {
    it('should render current weather values in DOM', () => {
      component.outsideDataService.currentWeather.set(mockWeather);
      component.airDataService.currentAir.set({
        _id: '1',
        temperature: 22.4,
        humidity: 50,
        pressure: 1013,
        createdAt: '',
      });
      fixture.detectChanges();

      const el: HTMLElement = fixture.nativeElement;
      expect(el.textContent).toContain('14.3');
      expect(el.textContent).toContain('Zachmurzenie umiarkowane');
      expect(el.textContent).toContain('12.8 °C');
      expect(el.textContent).toContain('62');
      expect(el.textContent).toContain('1016');
      expect(el.textContent).toContain('14.4');
      expect(el.textContent).toContain('40');
      expect(el.textContent).toContain('+8.1 °C');
    });

    it('should render fallback values when weather data is null', () => {
      component.outsideDataService.currentWeather.set(null);
      component.airDataService.currentAir.set(null);
      fixture.detectChanges();

      const el: HTMLElement = fixture.nativeElement;
      expect(el.textContent).toContain('--');
    });

    it('should render forecast items in DOM', () => {
      component.outsideDataService.weatherForecast.set(mockForecast);
      fixture.detectChanges();

      const el: HTMLElement = fixture.nativeElement;
      expect(el.textContent).toContain('14°');
      expect(el.textContent).toContain('16°');
      expect(el.textContent).toContain('13°');
    });

    it('should convert weather values and temperatureDifference when air units change', () => {
      component.airUnitsFormatService.setTemperatureFormat('F');
      component.airUnitsFormatService.setPressureFormat('mmHg');
      component.airUnitsFormatService.setHumidityFormat('g/m³');

      component.outsideDataService.currentWeather.set({
        ...mockWeather,
        temperature: 20,
        feelsLike: 20,
        pressure: 1013,
        humidity: 50,
      });
      component.airDataService.currentAir.set({
        _id: '1',
        temperature: 25,
        humidity: 50,
        pressure: 1013,
        createdAt: '',
      });
      fixture.detectChanges();

      const el: HTMLElement = fixture.nativeElement;
      expect(el.textContent).toContain('68');
      expect(el.textContent).toContain('°F');
      expect(el.textContent).toContain('759.8');
      expect(el.textContent).toContain('mmHg');
      expect(el.textContent).toContain('8.6');
      expect(el.textContent).toContain('g/m³');
      expect(component.temperatureDifference()).toBe('+9.0 °F');

      component.airUnitsFormatService.setTemperatureFormat('C');
      component.airUnitsFormatService.setPressureFormat('hPa');
      component.airUnitsFormatService.setHumidityFormat('%');
    });
  });
});
