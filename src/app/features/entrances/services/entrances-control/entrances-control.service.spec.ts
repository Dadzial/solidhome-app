import { TestBed } from '@angular/core/testing';
import { ApiConnectService } from '@core/services/api/api-connect.service';
import { HardwareStatusService } from '@core/services/hardware-status/hardware-status.service';
import { SseService } from '@core/services/sse/sse.service';
import { EntranceItem, EntranceUpdatedEvent } from '@features/entrances/models/entrances.models';
import { EntrancesHistoryService } from '@features/entrances/services/entrances-history/entrances-history.service';
import { of, Subject, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { EntrancesControlService } from './entrances-control.service';

describe('EntrancesControlService', () => {
  let service: EntrancesControlService;
  let apiServiceMock: {
    get: ReturnType<typeof vi.fn>;
    post: ReturnType<typeof vi.fn>;
  };
  let sseServiceMock: {
    onEvent: ReturnType<typeof vi.fn>;
    onReconnect: ReturnType<typeof vi.fn>;
    onDisconnect: ReturnType<typeof vi.fn>;
  };
  let hardwareStatusServiceMock: {
    isBoardOnline: ReturnType<typeof vi.fn>;
  };
  let historyServiceMock: {
    loadHistory: ReturnType<typeof vi.fn>;
  };

  let sseUpdatedSubject: Subject<EntranceUpdatedEvent>;
  let sseReconnectSubject: Subject<void>;
  let sseDisconnectSubject: Subject<void>;

  const mockItems: EntranceItem[] = [
    {
      _id: 'ent-1',
      name: 'gate',
      state: 0,
      updatedAt: '2026-01-01T10:00:00.000Z',
    },
    {
      _id: 'ent-2',
      name: 'garage_gate',
      state: 1,
      updatedAt: '2026-01-01T11:00:00.000Z',
    },
  ];

  beforeEach(() => {
    sseUpdatedSubject = new Subject<EntranceUpdatedEvent>();
    sseReconnectSubject = new Subject<void>();
    sseDisconnectSubject = new Subject<void>();

    apiServiceMock = {
      get: vi.fn().mockReturnValue(of(mockItems)),
      post: vi.fn().mockReturnValue(of({ message: 'Updated' })),
    };

    sseServiceMock = {
      onEvent: vi.fn().mockReturnValue(sseUpdatedSubject.asObservable()),
      onReconnect: vi.fn().mockReturnValue(sseReconnectSubject.asObservable()),
      onDisconnect: vi.fn().mockReturnValue(sseDisconnectSubject.asObservable()),
    };

    hardwareStatusServiceMock = {
      isBoardOnline: vi.fn().mockReturnValue(true),
    };

    historyServiceMock = {
      loadHistory: vi.fn(),
    };

    TestBed.configureTestingModule({
      providers: [
        EntrancesControlService,
        { provide: ApiConnectService, useValue: apiServiceMock },
        { provide: SseService, useValue: sseServiceMock },
        { provide: HardwareStatusService, useValue: hardwareStatusServiceMock },
        { provide: EntrancesHistoryService, useValue: historyServiceMock },
      ],
    });

    service = TestBed.inject(EntrancesControlService);
  });

  it('should be created with empty entrances and null errorMessage', () => {
    expect(service).toBeTruthy();
    expect(service.entrances()).toEqual([]);
    expect(service.errorMessage()).toBeNull();
  });

  describe('getStatus & updateStatus', () => {
    it('should call GET entrances/status/app', () => {
      service.getStatus().subscribe();
      expect(apiServiceMock.get).toHaveBeenCalledWith('entrances/status/app');
    });

    it('should call POST entrances/update with numeric state 1 or 0', () => {
      service.updateStatus('gate', true).subscribe();
      expect(apiServiceMock.post).toHaveBeenCalledWith('entrances/update', {
        name: 'gate',
        state: 1,
      });

      service.updateStatus('gate', false).subscribe();
      expect(apiServiceMock.post).toHaveBeenCalledWith('entrances/update', {
        name: 'gate',
        state: 0,
      });
    });
  });

  describe('loadEntrances', () => {
    it('should load entrances from API and map state to open boolean', () => {
      service.loadEntrances();

      expect(apiServiceMock.get).toHaveBeenCalledWith('entrances/status/app');
      expect(service.entrances()).toEqual([
        {
          id: 'gate',
          name: 'gate',
          open: false,
        },
        {
          id: 'garage_gate',
          name: 'entrances.names.garageGate',
          open: true,
        },
      ]);
      expect(service.errorMessage()).toBeNull();
    });

    it('should set errorMessage on load failure', () => {
      apiServiceMock.get.mockReturnValue(throwError(() => ({ error: 'apiErrors.server' })));

      service.loadEntrances();

      expect(service.errorMessage()).toBe('apiErrors.server');
    });
  });

  describe('toggleEntrance', () => {
    beforeEach(() => {
      service.loadEntrances();
    });

    it('should optimistically toggle open state, call updateStatus, and reload history on success', () => {
      service.toggleEntrance('gate');

      expect(service.entrances().find((e) => e.id === 'gate')?.open).toBe(true);
      expect(apiServiceMock.post).toHaveBeenCalledWith('entrances/update', {
        name: 'gate',
        state: 1,
      });
      expect(historyServiceMock.loadHistory).toHaveBeenCalled();
      expect(service.errorMessage()).toBeNull();
    });

    it('should rollback open state and set errorMessage when updateStatus fails', () => {
      apiServiceMock.post.mockReturnValue(throwError(() => ({ error: 'apiErrors.updateFailed' })));

      service.toggleEntrance('gate');

      expect(service.entrances().find((e) => e.id === 'gate')?.open).toBe(false);
      expect(service.errorMessage()).toBe('apiErrors.updateFailed');
    });

    it('should not call updateStatus when board is offline', () => {
      hardwareStatusServiceMock.isBoardOnline.mockReturnValue(false);

      service.toggleEntrance('gate');

      expect(apiServiceMock.post).not.toHaveBeenCalled();
      expect(service.entrances().find((e) => e.id === 'gate')?.open).toBe(false);
    });
  });

  describe('SSE updates', () => {
    it('should update entrance state on entrance_updated, reload on reconnect, and set error on disconnect', () => {
      service.loadEntrances();

      expect(sseServiceMock.onEvent).toHaveBeenCalledWith('entrances', 'entrance_updated');
      expect(sseServiceMock.onReconnect).toHaveBeenCalled();
      expect(sseServiceMock.onDisconnect).toHaveBeenCalled();

      sseUpdatedSubject.next({
        name: 'gate',
        state: 1,
      });

      const gate = service.entrances().find((e) => e.name === 'gate');
      expect(gate?.open).toBe(true);
      expect(historyServiceMock.loadHistory).toHaveBeenCalled();

      apiServiceMock.get.mockClear();
      historyServiceMock.loadHistory.mockClear();

      sseReconnectSubject.next();
      expect(apiServiceMock.get).toHaveBeenCalledWith('entrances/status/app');
      expect(historyServiceMock.loadHistory).toHaveBeenCalled();

      sseDisconnectSubject.next();
      expect(service.errorMessage()).toBeTruthy();
    });
  });
});
