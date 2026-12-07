import { TestBed } from '@angular/core/testing';
import { ApiConnectService } from '@core/services/api/api-connect.service';
import { HardwareStatusService } from '@core/services/hardware-status/hardware-status.service';
import { SseService } from '@core/services/sse/sse.service';
import {
  CreateEntranceScheduleRulePayload,
  EntranceScheduleRuleItem,
} from '@features/entrances/models/entrances.models';
import { of, Subject, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { EntrancesScheduleService } from './entrances-schedule.service';

describe('EntrancesScheduleService', () => {
  let service: EntrancesScheduleService;
  let apiServiceMock: {
    get: ReturnType<typeof vi.fn>;
    post: ReturnType<typeof vi.fn>;
    put: ReturnType<typeof vi.fn>;
    delete: ReturnType<typeof vi.fn>;
  };
  let hardwareStatusServiceMock: {
    isBoardOnline: ReturnType<typeof vi.fn>;
  };
  let sseServiceMock: {
    onEvent: ReturnType<typeof vi.fn>;
    onDisconnect: ReturnType<typeof vi.fn>;
    onReconnect: ReturnType<typeof vi.fn>;
  };

  let sseScheduleSubject: Subject<EntranceScheduleRuleItem[]>;
  let sseDisconnectSubject: Subject<void>;
  let sseReconnectSubject: Subject<void>;

  const mockRuleItems: EntranceScheduleRuleItem[] = [
    {
      _id: 'rule-1',
      name: 'Poranny wyjazd',
      days: [0, 1, 2, 3, 4],
      startTime: '07:30',
      endTime: '08:00',
      entrances: ['gate'],
      active: true,
      createdAt: '2026-01-01T10:00:00.000Z',
    },
    {
      _id: 'rule-2',
      name: 'Weekend',
      days: [5, 6],
      startTime: '10:00',
      endTime: '18:00',
      entrances: ['garage_gate'],
      active: false,
      createdAt: '2026-01-01T11:00:00.000Z',
    },
  ];

  beforeEach(() => {
    sseScheduleSubject = new Subject<EntranceScheduleRuleItem[]>();
    sseDisconnectSubject = new Subject<void>();
    sseReconnectSubject = new Subject<void>();

    apiServiceMock = {
      get: vi.fn().mockReturnValue(of(mockRuleItems)),
      post: vi.fn().mockReturnValue(of(mockRuleItems[0])),
      put: vi.fn().mockReturnValue(of({ ...mockRuleItems[0], active: false })),
      delete: vi.fn().mockReturnValue(of({ message: 'Deleted', deletedCount: 1 })),
    };

    hardwareStatusServiceMock = {
      isBoardOnline: vi.fn().mockReturnValue(true),
    };

    sseServiceMock = {
      onEvent: vi.fn().mockReturnValue(sseScheduleSubject.asObservable()),
      onDisconnect: vi.fn().mockReturnValue(sseDisconnectSubject.asObservable()),
      onReconnect: vi.fn().mockReturnValue(sseReconnectSubject.asObservable()),
    };

    TestBed.configureTestingModule({
      providers: [
        EntrancesScheduleService,
        { provide: ApiConnectService, useValue: apiServiceMock },
        { provide: HardwareStatusService, useValue: hardwareStatusServiceMock },
        { provide: SseService, useValue: sseServiceMock },
      ],
    });

    service = TestBed.inject(EntrancesScheduleService);
  });

  it('should be created with empty schedule and empty computed true', () => {
    expect(service).toBeTruthy();
    expect(service.schedule()).toEqual([]);
    expect(service.empty()).toBe(true);
    expect(service.errorMessage()).toBeNull();
  });

  describe('API helper methods', () => {
    it('getRules should call GET entrances/rules', () => {
      service.getRules().subscribe();
      expect(apiServiceMock.get).toHaveBeenCalledWith('entrances/rules');
    });

    it('postRule should call POST entrances/rules with payload', () => {
      const payload: CreateEntranceScheduleRulePayload = {
        name: 'Poranny wyjazd',
        days: [0, 1, 2, 3, 4],
        startTime: '07:30',
        endTime: '08:00',
        entrances: ['gate'],
      };
      service.postRule(payload).subscribe();
      expect(apiServiceMock.post).toHaveBeenCalledWith('entrances/rules', payload);
    });

    it('putRuleActive should call PUT entrances/rules/:id with body', () => {
      service.putRuleActive('rule-1', true).subscribe();
      expect(apiServiceMock.put).toHaveBeenCalledWith('entrances/rules/rule-1', { active: true });

      service.putRuleActive('rule-1').subscribe();
      expect(apiServiceMock.put).toHaveBeenCalledWith('entrances/rules/rule-1', {});
    });

    it('deleteRuleApi should call DELETE entrances/rules/:id', () => {
      service.deleteRuleApi('rule-1').subscribe();
      expect(apiServiceMock.delete).toHaveBeenCalledWith('entrances/rules/rule-1');
    });
  });

  describe('loadRules', () => {
    it('should load and map rules and update empty computed', () => {
      service.loadRules();

      expect(apiServiceMock.get).toHaveBeenCalledWith('entrances/rules');
      expect(service.schedule()).toEqual([
        {
          id: 'rule-1',
          name: 'Poranny wyjazd',
          days: [0, 1, 2, 3, 4],
          startTime: '07:30',
          endTime: '08:00',
          entrances: ['gate'],
          active: true,
          createdAt: '2026-01-01T10:00:00.000Z',
        },
        {
          id: 'rule-2',
          name: 'Weekend',
          days: [5, 6],
          startTime: '10:00',
          endTime: '18:00',
          entrances: ['garage_gate'],
          active: false,
          createdAt: '2026-01-01T11:00:00.000Z',
        },
      ]);
      expect(service.empty()).toBe(false);
    });

    it('should set errorMessage on loadRules failure', () => {
      apiServiceMock.get.mockReturnValue(throwError(() => ({ error: 'apiErrors.server' })));

      service.loadRules();

      expect(service.errorMessage()).toBe('apiErrors.server');
    });
  });

  describe('createRule', () => {
    const payload: CreateEntranceScheduleRulePayload = {
      name: 'Poranny wyjazd',
      days: [0, 1, 2, 3, 4],
      startTime: '07:30',
      endTime: '08:00',
      entrances: ['gate'],
    };

    it('should create rule and reload schedule when board is online', () => {
      hardwareStatusServiceMock.isBoardOnline.mockReturnValue(true);

      service.createRule(payload).subscribe();

      expect(apiServiceMock.post).toHaveBeenCalledWith('entrances/rules', payload);
      expect(apiServiceMock.put).not.toHaveBeenCalled();
      expect(apiServiceMock.get).toHaveBeenCalledWith('entrances/rules');
    });

    it('should deactivate created rule with putRuleActive(id, false) when board is offline', () => {
      hardwareStatusServiceMock.isBoardOnline.mockReturnValue(false);

      service.createRule(payload).subscribe();

      expect(apiServiceMock.post).toHaveBeenCalledWith('entrances/rules', payload);
      expect(apiServiceMock.put).toHaveBeenCalledWith('entrances/rules/rule-1', { active: false });
      expect(apiServiceMock.get).toHaveBeenCalledWith('entrances/rules');
    });
  });

  describe('toggleRuleActive', () => {
    beforeEach(() => {
      service.loadRules();
    });

    it('should optimistically toggle active state and persist via API when online', () => {
      service.toggleRuleActive('rule-1');

      expect(service.schedule().find((r) => r.id === 'rule-1')?.active).toBe(false);
      expect(apiServiceMock.put).toHaveBeenCalledWith('entrances/rules/rule-1', { active: false });
    });

    it('should rollback active state and set errorMessage when putRuleActive fails', () => {
      apiServiceMock.put.mockReturnValue(throwError(() => ({ error: 'apiErrors.updateFailed' })));

      service.toggleRuleActive('rule-1');

      expect(service.schedule().find((r) => r.id === 'rule-1')?.active).toBe(true);
      expect(service.errorMessage()).toBe('apiErrors.updateFailed');
    });

    it('should block activation when board is offline', () => {
      hardwareStatusServiceMock.isBoardOnline.mockReturnValue(false);

      service.toggleRuleActive('rule-2', true);

      expect(apiServiceMock.put).not.toHaveBeenCalled();
      expect(service.schedule().find((r) => r.id === 'rule-2')?.active).toBe(false);
    });
  });

  describe('deleteRule', () => {
    beforeEach(() => {
      service.loadRules();
    });

    it('should optimistically remove rule and call deleteRuleApi', () => {
      service.deleteRule('rule-1');

      expect(service.schedule().find((r) => r.id === 'rule-1')).toBeUndefined();
      expect(apiServiceMock.delete).toHaveBeenCalledWith('entrances/rules/rule-1');
    });

    it('should rollback deleted rule and set errorMessage on API failure', () => {
      apiServiceMock.delete.mockReturnValue(
        throwError(() => ({ error: 'apiErrors.deleteFailed' })),
      );

      service.deleteRule('rule-1');

      expect(service.schedule().find((r) => r.id === 'rule-1')).toBeDefined();
      expect(service.errorMessage()).toBe('apiErrors.deleteFailed');
    });
  });

  describe('listenToSseUpdates', () => {
    it('should handle schedule_updated, disconnect, and reconnect SSE events', () => {
      expect(sseServiceMock.onEvent).toHaveBeenCalledWith('entrances', 'schedule_updated');
      expect(sseServiceMock.onDisconnect).toHaveBeenCalled();
      expect(sseServiceMock.onReconnect).toHaveBeenCalled();

      sseScheduleSubject.next([mockRuleItems[0]]);
      expect(service.schedule()).toHaveLength(1);
      expect(service.schedule()[0].id).toBe('rule-1');

      sseDisconnectSubject.next();
      expect(service.errorMessage()).toBeTruthy();

      apiServiceMock.get.mockClear();
      sseReconnectSubject.next();
      expect(apiServiceMock.get).toHaveBeenCalledWith('entrances/rules');
    });
  });
});
