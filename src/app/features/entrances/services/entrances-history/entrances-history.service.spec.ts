import { TestBed } from '@angular/core/testing';
import { ApiConnectService } from '@core/services/api/api-connect.service';
import { SseService } from '@core/services/sse/sse.service';
import { EntranceHistoryItem } from '@features/entrances/models/entrances.models';
import { of, Subject, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { EntrancesHistoryService } from './entrances-history.service';

describe('EntrancesHistoryService', () => {
  let service: EntrancesHistoryService;
  let apiServiceMock: {
    get: ReturnType<typeof vi.fn>;
    delete: ReturnType<typeof vi.fn>;
  };
  let sseServiceMock: {
    onEvent: ReturnType<typeof vi.fn>;
    onReconnect: ReturnType<typeof vi.fn>;
    onDisconnect: ReturnType<typeof vi.fn>;
  };
  let sseHistorySubject: Subject<EntranceHistoryItem[]>;
  let sseReconnectSubject: Subject<void>;
  let sseDisconnectSubject: Subject<void>;

  const mockApiItems: EntranceHistoryItem[] = [
    {
      _id: 'hist-1',
      name: 'gate',
      state: 1,
      userId: { _id: 'user-1', userName: 'Damian', email: 'damian@example.com' },
      createdAt: '2026-01-01T10:00:00.000Z',
    },
    {
      _id: 'hist-2',
      name: 'garage_gate',
      state: 0,
      createdAt: '2026-01-01T11:00:00.000Z',
    },
  ];

  beforeEach(() => {
    sseHistorySubject = new Subject<EntranceHistoryItem[]>();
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
        EntrancesHistoryService,
        { provide: ApiConnectService, useValue: apiServiceMock },
        { provide: SseService, useValue: sseServiceMock },
      ],
    });

    service = TestBed.inject(EntrancesHistoryService);
  });

  it('should be created with empty history', () => {
    expect(service).toBeTruthy();
    expect(service.history()).toEqual([]);
  });

  describe('getHistory', () => {
    it('should call GET entrances/history without params when limit is undefined', () => {
      service.getHistory().subscribe();
      expect(apiServiceMock.get).toHaveBeenCalledWith('entrances/history', {});
    });

    it('should call GET entrances/history with params when limit is provided', () => {
      service.getHistory(10).subscribe();
      expect(apiServiceMock.get).toHaveBeenCalledWith('entrances/history', {
        params: { limit: '10' },
      });
    });
  });

  describe('resetHistory', () => {
    it('should call DELETE entrances/history/reset', () => {
      service.resetHistory().subscribe();
      expect(apiServiceMock.delete).toHaveBeenCalledWith('entrances/history/reset');
    });
  });

  describe('loadHistory', () => {
    it('should fetch and map history items with default limit 20', () => {
      service.loadHistory();

      expect(apiServiceMock.get).toHaveBeenCalledWith('entrances/history', {
        params: { limit: '20' },
      });

      const history = service.history();
      expect(history).toHaveLength(2);
      expect(history[0]).toMatchObject({
        id: 'hist-1',
        name: 'gate',
        action: 'OPEN',
        user: 'Damian',
      });
      expect(history[0].time).toBeTruthy();

      expect(history[1]).toMatchObject({
        id: 'hist-2',
        name: 'entrances.names.garageGate',
        action: 'CLOSE',
        user: 'System',
      });
      expect(history[1].time).toBeTruthy();
    });

    it('should pass custom limit to getHistory', () => {
      service.loadHistory(5);
      expect(apiServiceMock.get).toHaveBeenCalledWith('entrances/history', {
        params: { limit: '5' },
      });
    });

    it('should set errorMessage when loadHistory fails', () => {
      apiServiceMock.get.mockReturnValue(throwError(() => ({ error: 'apiErrors.server' })));

      service.loadHistory();

      expect(service.errorMessage()).toBe('apiErrors.server');
    });
  });

  describe('clearHistory', () => {
    it('should reset history via API and clear history signal', () => {
      service.loadHistory();
      expect(service.history().length).toBe(2);

      service.clearHistory();

      expect(apiServiceMock.delete).toHaveBeenCalledWith('entrances/history/reset');
      expect(service.history()).toEqual([]);
    });
  });

  describe('listenToSseUpdates', () => {
    it('should subscribe to entrances history_updated, reconnect, and disconnect SSE events', () => {
      expect(sseServiceMock.onEvent).toHaveBeenCalledWith('entrances', 'history_updated');
      expect(sseServiceMock.onReconnect).toHaveBeenCalled();
      expect(sseServiceMock.onDisconnect).toHaveBeenCalled();

      sseHistorySubject.next([mockApiItems[0]]);

      const history = service.history();
      expect(history).toHaveLength(1);
      expect(history[0]).toMatchObject({
        id: 'hist-1',
        name: 'gate',
        action: 'OPEN',
        user: 'Damian',
      });

      sseDisconnectSubject.next();
      expect(service.errorMessage()).toBeTruthy();

      apiServiceMock.get.mockClear();
      sseReconnectSubject.next();
      expect(apiServiceMock.get).toHaveBeenCalledWith('entrances/history', {
        params: { limit: '20' },
      });
    });
  });
});
