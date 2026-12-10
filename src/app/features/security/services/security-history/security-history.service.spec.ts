import { TestBed } from '@angular/core/testing';
import { ApiConnectService } from '@core/services/api/api-connect.service';
import { SseService } from '@core/services/sse/sse.service';
import { SecurityHistoryItem } from '@features/security/models/security.models';
import { of, Subject, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SecurityHistoryService } from './security-history.service';

describe('SecurityHistoryService', () => {
  let service: SecurityHistoryService;
  let apiServiceMock: {
    get: ReturnType<typeof vi.fn>;
    delete: ReturnType<typeof vi.fn>;
  };
  let sseServiceMock: {
    onEvent: ReturnType<typeof vi.fn>;
    onReconnect: ReturnType<typeof vi.fn>;
    onDisconnect: ReturnType<typeof vi.fn>;
  };
  let sseHistorySubject: Subject<SecurityHistoryItem[]>;
  let sseReconnectSubject: Subject<void>;
  let sseDisconnectSubject: Subject<void>;

  const mockApiItems: SecurityHistoryItem[] = [
    {
      _id: 'hist-1',
      name: 'motion_sensor',
      state: 1,
      userId: { _id: 'user-1', userName: 'Damian', email: 'damian@example.com' },
      createdAt: '2026-12-10T18:00:00.000Z',
    },
    {
      _id: 'hist-2',
      name: 'motion_sensor',
      state: 0,
      createdAt: '2026-12-10T19:00:00.000Z',
    },
  ];

  beforeEach(() => {
    sseHistorySubject = new Subject<SecurityHistoryItem[]>();
    sseReconnectSubject = new Subject<void>();
    sseDisconnectSubject = new Subject<void>();

    apiServiceMock = {
      get: vi.fn().mockReturnValue(of(mockApiItems)),
      delete: vi.fn().mockReturnValue(of({ message: 'Cleared', deletedCount: 2 })),
    };

    sseServiceMock = {
      onEvent: vi.fn().mockReturnValue(sseHistorySubject.asObservable()),
      onReconnect: vi.fn().mockReturnValue(sseReconnectSubject.asObservable()),
      onDisconnect: vi.fn().mockReturnValue(sseDisconnectSubject.asObservable()),
    };

    TestBed.configureTestingModule({
      providers: [
        SecurityHistoryService,
        { provide: ApiConnectService, useValue: apiServiceMock },
        { provide: SseService, useValue: sseServiceMock },
      ],
    });

    service = TestBed.inject(SecurityHistoryService);
  });

  it('should be created with empty history', () => {
    expect(service).toBeTruthy();
    expect(service.history()).toEqual([]);
  });

  it('should call GET security/history with and without limit', () => {
    service.getHistory().subscribe();
    expect(apiServiceMock.get).toHaveBeenCalledWith('security/history', {});

    service.getHistory(10).subscribe();
    expect(apiServiceMock.get).toHaveBeenCalledWith('security/history', {
      params: { limit: '10' },
    });
  });

  it('should loadHistory and map translation key and user fallback', () => {
    service.loadHistory();

    expect(apiServiceMock.get).toHaveBeenCalledWith('security/history', {
      params: { limit: '20' },
    });
    expect(service.history()).toHaveLength(2);
    expect(service.history()[0]).toMatchObject({
      id: 'hist-1',
      name: 'security.names.motionSensor',
      action: 'ON',
      user: 'Damian',
    });
    expect(service.history()[1]).toMatchObject({
      id: 'hist-2',
      name: 'security.names.motionSensor',
      action: 'OFF',
      user: 'System',
    });
  });

  it('should set errorMessage when loadHistory fails', () => {
    apiServiceMock.get.mockReturnValue(throwError(() => ({ error: 'apiErrors.server' })));

    service.loadHistory();

    expect(service.errorMessage()).toBe('apiErrors.server');
  });

  it('should clearHistory via DELETE security/history/reset', () => {
    service.loadHistory();
    service.clearHistory();

    expect(apiServiceMock.delete).toHaveBeenCalledWith('security/history/reset');
    expect(service.history()).toEqual([]);
  });

  it('should handle SSE history_updated, reconnect, and disconnect', () => {
    sseHistorySubject.next([mockApiItems[0]]);
    expect(service.history()).toHaveLength(1);

    sseDisconnectSubject.next();
    expect(service.errorMessage()).toBeTruthy();

    apiServiceMock.get.mockClear();
    sseReconnectSubject.next();
    expect(apiServiceMock.get).toHaveBeenCalledWith('security/history', {
      params: { limit: '20' },
    });
  });
});
