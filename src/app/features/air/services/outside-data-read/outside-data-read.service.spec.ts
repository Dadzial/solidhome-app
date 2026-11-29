import { TestBed } from '@angular/core/testing';
import { OutsideDataReadService } from './outside-data-read.service';
import { ApiConnectService } from '@core/services/api/api-connect.service';
import { SseService } from '@core/services/sse/sse.service';
import { WeatherCurrent, WeatherForecast } from '@features/air/models/air.models';
import { of, throwError, Subject } from 'rxjs';

describe('OutsideDataReadService', () => {
  let service: OutsideDataReadService;
  let reconnectSubject: Subject<void>;
  let disconnectSubject: Subject<void>;
  let sseEventSubject: Subject<any>;
  let sseServiceMock: {
    onEvent: ReturnType<typeof vi.fn>;
    onReconnect: ReturnType<typeof vi.fn>;
    onDisconnect: ReturnType<typeof vi.fn>;
  };
  let apiServiceMock: {
    get: ReturnType<typeof vi.fn>;
  };

  const mockCurrentWeather: WeatherCurrent = {
    temperature: 14.3,
    feelsLike: 12.8,
    humidity: 62,
    pressure: 1016,
    windSpeed: 14.4,
    clouds: 40,
    condition: 'Clouds',
    description: 'zachmurzenie umiarkowane',
    icon: '03d',
    updatedAt: '2026-11-28T12:00:00.000Z',
  };

  const mockWeatherForecast: WeatherForecast = {
    items: [
      {
        timestamp: 1700010800,
        dateTime: '2026-11-28 15:00:00',
        temperature: 15.4,
        condition: 'Rain',
        icon: '10d',
      },
      {
        timestamp: 1700021600,
        dateTime: '2026-11-28 18:00:00',
        temperature: 13.0,
        condition: 'Clouds',
        icon: '03n',
      },
    ],
    updatedAt: '2026-11-28T12:00:00.000Z',
  };

  beforeEach(() => {
    reconnectSubject = new Subject<void>();
    disconnectSubject = new Subject<void>();
    sseEventSubject = new Subject<any>();
    sseServiceMock = {
      onEvent: vi.fn().mockReturnValue(sseEventSubject.asObservable()),
      onReconnect: vi.fn().mockReturnValue(reconnectSubject.asObservable()),
      onDisconnect: vi.fn().mockReturnValue(disconnectSubject.asObservable()),
    };

    apiServiceMock = {
      get: vi.fn(),
    };

    TestBed.configureTestingModule({
      providers: [
        OutsideDataReadService,
        { provide: ApiConnectService, useValue: apiServiceMock },
        { provide: SseService, useValue: sseServiceMock },
      ],
    });

    service = TestBed.inject(OutsideDataReadService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should have initial null/empty values for signals', () => {
    expect(service.currentWeather()).toBeNull();
    expect(service.weatherForecast()).toBeNull();
    expect(service.forecastItems()).toEqual([]);
    expect(service.errorMessage()).toBeNull();
  });

  it('should load current weather and forecast in parallel and update signals on success', () => {
    service.errorMessage.set('apiErrors.server');
    apiServiceMock.get.mockImplementation((endpoint: string) => {
      if (endpoint === 'weather/current') return of(mockCurrentWeather);
      if (endpoint === 'weather/forecast') return of(mockWeatherForecast);
      return throwError(() => new Error(`Unexpected endpoint: ${endpoint}`));
    });

    service.loadOutsideData();

    expect(apiServiceMock.get).toHaveBeenCalledWith('weather/current');
    expect(apiServiceMock.get).toHaveBeenCalledWith('weather/forecast');
    expect(service.currentWeather()).toEqual(mockCurrentWeather);
    expect(service.weatherForecast()).toEqual(mockWeatherForecast);
    expect(service.forecastItems()).toEqual(mockWeatherForecast.items);
    expect(service.errorMessage()).toBeNull();
  });

  it('should set errorMessage on loadOutsideData failure', () => {
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    apiServiceMock.get.mockReturnValue(throwError(() => ({ error: 'apiErrors.timeout' })));

    service.loadOutsideData();

    expect(service.errorMessage()).toBe('apiErrors.timeout');
    consoleErrorSpy.mockRestore();
  });

  it('should fallback to apiErrors.server when error payload has no error key', () => {
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    apiServiceMock.get.mockReturnValue(throwError(() => ({})));

    service.loadOutsideData();

    expect(service.errorMessage()).toBe('apiErrors.server');
    consoleErrorSpy.mockRestore();
  });

  it('should reload outside weather data when SSE reconnects', () => {
    apiServiceMock.get.mockImplementation((endpoint: string) => {
      if (endpoint === 'weather/current') return of(mockCurrentWeather);
      return of(mockWeatherForecast);
    });

    reconnectSubject.next();

    expect(apiServiceMock.get).toHaveBeenCalledWith('weather/current');
    expect(apiServiceMock.get).toHaveBeenCalledWith('weather/forecast');
    expect(service.currentWeather()).toEqual(mockCurrentWeather);
    expect(service.weatherForecast()).toEqual(mockWeatherForecast);
  });

  it('should set server errorMessage when SSE disconnects while online', () => {
    const onLineSpy = vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(true);
    disconnectSubject.next();
    expect(service.errorMessage()).toBe('apiErrors.server');
    onLineSpy.mockRestore();
  });

  it('should set network errorMessage when SSE disconnects while offline', () => {
    const onLineSpy = vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
    disconnectSubject.next();
    expect(service.errorMessage()).toBe('apiErrors.network');
    onLineSpy.mockRestore();
  });

  it('should not overwrite existing errorMessage when SSE disconnects', () => {
    service.errorMessage.set('apiErrors.unauthorized');
    disconnectSubject.next();
    expect(service.errorMessage()).toBe('apiErrors.unauthorized');
  });

  describe('SSE air:weather_updated', () => {
    it('should subscribe to air:weather_updated on creation', () => {
      expect(sseServiceMock.onEvent).toHaveBeenCalledWith('air', 'weather_updated');
    });

    it('should update signals and clear errorMessage on valid SSE weather update', () => {
      service.errorMessage.set('apiErrors.server');

      sseEventSubject.next({
        current: mockCurrentWeather,
        forecast: mockWeatherForecast,
      });

      expect(service.currentWeather()).toEqual(mockCurrentWeather);
      expect(service.weatherForecast()).toEqual(mockWeatherForecast);
      expect(service.forecastItems()).toEqual(mockWeatherForecast.items);
      expect(service.errorMessage()).toBeNull();
    });

    it('should ignore invalid or incomplete SSE payload', () => {
      service.currentWeather.set(mockCurrentWeather);
      service.errorMessage.set('apiErrors.server');

      sseEventSubject.next({ current: null, forecast: null });

      expect(service.currentWeather()).toEqual(mockCurrentWeather);
      expect(service.errorMessage()).toBe('apiErrors.server');
    });
  });
});
