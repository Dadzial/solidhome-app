import { TestBed } from '@angular/core/testing';
import { AirHistoryService } from './air-history.service';
import { ApiConnectService } from '@core/services/api/api-connect.service';
import { SseService } from '@core/services/sse/sse.service';
import {
  AirHistoryData,
  AirMeasurement,
  ClearAirHistoryResponse,
} from '@features/air/models/air.models';
import { of, throwError, Subject } from 'rxjs';

describe('AirHistoryService', () => {
  let service: AirHistoryService;
  let sseAirUpdatedSubject: Subject<AirMeasurement>;
  let sseHistoryClearedSubject: Subject<{ deletedCount: number }>;
  let disconnectSubject: Subject<void>;
  let apiServiceMock: {
    get: ReturnType<typeof vi.fn>;
    delete: ReturnType<typeof vi.fn>;
  };
  let sseServiceMock: {
    onEvent: ReturnType<typeof vi.fn>;
    onDisconnect: ReturnType<typeof vi.fn>;
  };

  const mockHistoryData: AirHistoryData = {
    timeframe: 'today',
    categories: ['18:00', '18:01', '18:02'],
    temperature: [21.5, 21.6, 21.7],
    humidity: [45.0, 45.2, 45.5],
    pressure: [1013.2, 1013.4, 1013.5],
  };

  beforeEach(() => {
    sseAirUpdatedSubject = new Subject<AirMeasurement>();
    sseHistoryClearedSubject = new Subject<{ deletedCount: number }>();
    disconnectSubject = new Subject<void>();

    apiServiceMock = {
      get: vi.fn(),
      delete: vi.fn(),
    };
    sseServiceMock = {
      onEvent: vi.fn().mockImplementation((_domain: string, event: string) => {
        if (event === 'air_updated') {
          return sseAirUpdatedSubject.asObservable();
        }
        if (event === 'history_cleared') {
          return sseHistoryClearedSubject.asObservable();
        }
        return of(null);
      }),
      onDisconnect: vi.fn().mockReturnValue(disconnectSubject.asObservable()),
    };

    TestBed.configureTestingModule({
      providers: [
        AirHistoryService,
        { provide: ApiConnectService, useValue: apiServiceMock },
        { provide: SseService, useValue: sseServiceMock },
      ],
    });

    service = TestBed.inject(AirHistoryService);
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  describe('initial signals state', () => {
    it('should initialize historyData signal with null', () => {
      expect(service.historyData()).toBeNull();
    });

    it('should initialize currentTimeframe signal with "today"', () => {
      expect(service.currentTimeframe()).toBe('today');
    });

    it('should initialize currentMetric signal with "temperature"', () => {
      expect(service.currentMetric()).toBe('temperature');
    });

    it('should initialize errorMessage signal with null', () => {
      expect(service.errorMessage()).toBeNull();
    });
  });

  describe('getAirHistory', () => {
    it('should send a GET request with default params when none are provided', () => {
      apiServiceMock.get.mockReturnValue(of(mockHistoryData));
      let responseData: AirHistoryData | undefined;

      service.getAirHistory().subscribe((res) => {
        responseData = res;
      });

      expect(apiServiceMock.get).toHaveBeenCalledWith(
        'air/history',
        expect.objectContaining({
          params: expect.anything(),
        }),
      );
      expect(responseData).toEqual(mockHistoryData);
    });

    it('should send a GET request with custom timeframe params', () => {
      const customResponse: AirHistoryData = { ...mockHistoryData, timeframe: 'week' };
      apiServiceMock.get.mockReturnValue(of(customResponse));
      let responseData: AirHistoryData | undefined;

      service.getAirHistory('week').subscribe((res) => {
        responseData = res;
      });

      expect(apiServiceMock.get).toHaveBeenCalledWith(
        'air/history',
        expect.objectContaining({
          params: expect.anything(),
        }),
      );
      expect(responseData?.timeframe).toBe('week');
    });

    it('should propagate error when getAirHistory request fails', () => {
      const mockError = new Error('Server Error');
      apiServiceMock.get.mockReturnValue(throwError(() => mockError));
      let capturedError: unknown;

      service.getAirHistory().subscribe({
        next: () => {},
        error: (err) => {
          capturedError = err;
        },
      });

      expect(apiServiceMock.get).toHaveBeenCalledWith('air/history', expect.anything());
      expect(capturedError).toBe(mockError);
    });
  });

  describe('loadAirHistory', () => {
    it('should update historyData signal and clear errorMessage on success', () => {
      service.errorMessage.set('apiErrors.server');
      apiServiceMock.get.mockReturnValue(of(mockHistoryData));

      service.loadAirHistory('today');

      expect(apiServiceMock.get).toHaveBeenCalledWith('air/history', expect.anything());
      expect(service.errorMessage()).toBeNull();
      expect(service.historyData()).toEqual(mockHistoryData);
    });

    it('should update currentTimeframe signal when argument is provided', () => {
      const customResponse: AirHistoryData = { ...mockHistoryData, timeframe: 'month' };
      apiServiceMock.get.mockReturnValue(of(customResponse));

      service.loadAirHistory('month');

      expect(service.currentTimeframe()).toBe('month');
      expect(service.historyData()?.timeframe).toBe('month');
    });

    it('should use current signal value when argument is omitted', () => {
      service.currentTimeframe.set('week');
      const customResponse: AirHistoryData = { ...mockHistoryData, timeframe: 'week' };
      apiServiceMock.get.mockReturnValue(of(customResponse));

      service.loadAirHistory();

      expect(apiServiceMock.get).toHaveBeenCalledWith('air/history', expect.anything());
    });

    it('should set errorMessage and keep historyData unchanged on error', () => {
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      const mockError = new Error('Failed');
      apiServiceMock.get.mockReturnValue(throwError(() => mockError));

      service.loadAirHistory('today');

      expect(service.errorMessage()).toBe('apiErrors.server');
      expect(service.historyData()).toBeNull();
      expect(consoleSpy).toHaveBeenCalledWith('Failed to load air history', expect.anything());
    });
  });

  describe('clearAirHistory', () => {
    it('should send a DELETE request to air/history/clear and return response', () => {
      const mockResponse: ClearAirHistoryResponse = {
        message: 'History cleared successfully',
        deletedCount: 10,
      };
      apiServiceMock.delete.mockReturnValue(of(mockResponse));
      let response: ClearAirHistoryResponse | undefined;

      service.clearAirHistory().subscribe((res) => {
        response = res;
      });

      expect(apiServiceMock.delete).toHaveBeenCalledWith('air/history/clear');
      expect(response).toEqual(mockResponse);
    });

    it('should propagate error when clearAirHistory request fails', () => {
      const mockError = new Error('Clear Failed');
      apiServiceMock.delete.mockReturnValue(throwError(() => mockError));
      let capturedError: unknown;

      service.clearAirHistory().subscribe({
        next: () => {},
        error: (err) => {
          capturedError = err;
        },
      });

      expect(apiServiceMock.delete).toHaveBeenCalledWith('air/history/clear');
      expect(capturedError).toBe(mockError);
    });
  });

  describe('listenToSseUpdates', () => {
    it('should subscribe to air:air_updated and air:history_cleared events on SseService', () => {
      expect(sseServiceMock.onEvent).toHaveBeenCalledWith('air', 'air_updated');
      expect(sseServiceMock.onEvent).toHaveBeenCalledWith('air', 'history_cleared');
    });

    it('should append measurement and clear errorMessage for today when historyData exists', () => {
      service.currentTimeframe.set('today');
      service.historyData.set(mockHistoryData);
      service.errorMessage.set('apiErrors.server');

      const measurement: AirMeasurement = {
        temperature: 22.1,
        humidity: 46.0,
        pressure: 1014.0,
        createdAt: '2026-12-01T18:03:00.000Z',
      };

      sseAirUpdatedSubject.next(measurement);

      const updated = service.historyData();
      expect(updated?.categories.length).toBe(4);
      expect(updated?.temperature[3]).toBe(22.1);
      expect(updated?.humidity[3]).toBe(46.0);
      expect(updated?.pressure[3]).toBe(1014.0);
      expect(service.errorMessage()).toBeNull();
      expect(apiServiceMock.get).not.toHaveBeenCalled();
    });

    it('should overwrite last measurement when air_updated arrives in the same minute', () => {
      const now = new Date('2026-12-01T18:02:30');
      const hh = String(now.getHours()).padStart(2, '0');
      const mm = String(now.getMinutes()).padStart(2, '0');
      const sameMinuteLabel = `${hh}:${mm}`;

      service.currentTimeframe.set('today');
      service.historyData.set({
        timeframe: 'today',
        categories: ['18:00', '18:01', sameMinuteLabel],
        temperature: [21.5, 21.6, 21.7],
        humidity: [45.0, 45.2, 45.5],
        pressure: [1013.2, 1013.4, 1013.5],
      });

      sseAirUpdatedSubject.next({
        temperature: 22.9,
        humidity: 47.0,
        pressure: 1015.0,
        createdAt: now.toISOString(),
      });

      const updated = service.historyData();
      expect(updated?.categories.length).toBe(3);
      expect(updated?.temperature[2]).toBe(22.9);
      expect(updated?.humidity[2]).toBe(47.0);
      expect(updated?.pressure[2]).toBe(1015.0);
    });

    it('should call loadAirHistory for today when historyData is null', () => {
      service.currentTimeframe.set('today');
      service.historyData.set(null);
      const loadSpy = vi.spyOn(service, 'loadAirHistory').mockImplementation(() => {});

      sseAirUpdatedSubject.next({
        temperature: 22.1,
        humidity: 46.0,
        pressure: 1014.0,
      });

      expect(loadSpy).toHaveBeenCalledTimes(1);
    });

    it('should ignore SSE air_updated events when timeframe is not today', () => {
      service.currentTimeframe.set('week');
      service.historyData.set(null);

      sseAirUpdatedSubject.next({
        temperature: 22.1,
        humidity: 46.0,
        pressure: 1014.0,
      });

      expect(service.historyData()).toBeNull();
      expect(apiServiceMock.get).not.toHaveBeenCalled();
    });

    it('should reset historyData and clear errorMessage when air:history_cleared arrives', () => {
      service.currentTimeframe.set('today');
      service.historyData.set(mockHistoryData);
      service.errorMessage.set('apiErrors.server');

      sseHistoryClearedSubject.next({ deletedCount: 5 });

      expect(service.historyData()).toEqual({
        timeframe: 'today',
        categories: [],
        temperature: [],
        humidity: [],
        pressure: [],
      });
      expect(service.errorMessage()).toBeNull();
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
  });
});
