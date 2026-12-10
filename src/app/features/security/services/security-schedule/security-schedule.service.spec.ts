import { TestBed } from '@angular/core/testing';
import { ApiConnectService } from '@core/services/api/api-connect.service';
import { HardwareStatusService } from '@core/services/hardware-status/hardware-status.service';
import { SseService } from '@core/services/sse/sse.service';
import {
  CreateSecurityScheduleRulePayload,
  SecurityScheduleRuleItem,
} from '@features/security/models/security.models';
import { of, Subject, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SecurityScheduleService } from './security-schedule.service';

describe('SecurityScheduleService', () => {
  let service: SecurityScheduleService;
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

  let sseScheduleSubject: Subject<SecurityScheduleRuleItem[]>;
  let sseDisconnectSubject: Subject<void>;
  let sseReconnectSubject: Subject<void>;

  const mockRuleItems: SecurityScheduleRuleItem[] = [
    {
      _id: 'rule-1',
      name: 'Ochrona nocna',
      days: [0, 1, 2, 3, 4, 5, 6],
      startTime: '23:00',
      endTime: '06:00',
      sensors: ['motion_sensor'],
      active: true,
    },
    {
      _id: 'rule-2',
      name: 'Wyjazd do pracy',
      days: [0, 1, 2, 3, 4],
      startTime: '08:00',
      endTime: '16:00',
      sensors: ['motion_sensor'],
      active: false,
    },
  ];

  beforeEach(() => {
    sseScheduleSubject = new Subject<SecurityScheduleRuleItem[]>();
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
        SecurityScheduleService,
        { provide: ApiConnectService, useValue: apiServiceMock },
        { provide: HardwareStatusService, useValue: hardwareStatusServiceMock },
        { provide: SseService, useValue: sseServiceMock },
      ],
    });

    service = TestBed.inject(SecurityScheduleService);
  });

  it('should be created with empty schedule and empty computed true', () => {
    expect(service).toBeTruthy();
    expect(service.schedule()).toEqual([]);
    expect(service.empty()).toBe(true);
    expect(service.errorMessage()).toBeNull();
  });

  it('should loadRules and update empty computed', () => {
    service.loadRules();

    expect(apiServiceMock.get).toHaveBeenCalledWith('security/rules');
    expect(service.schedule()).toHaveLength(2);
    expect(service.empty()).toBe(false);
  });

  it('should createRule online and deactivate created rule when offline', () => {
    const payload: CreateSecurityScheduleRulePayload = {
      name: 'Ochrona nocna',
      days: [0, 1, 2, 3, 4, 5, 6],
      startTime: '23:00',
      endTime: '06:00',
      sensors: ['motion_sensor'],
    };

    service.createRule(payload).subscribe();
    expect(apiServiceMock.post).toHaveBeenCalledWith('security/rules', payload);
    expect(apiServiceMock.put).not.toHaveBeenCalled();

    hardwareStatusServiceMock.isBoardOnline.mockReturnValue(false);
    service.createRule(payload).subscribe();
    expect(apiServiceMock.put).toHaveBeenCalledWith('security/rules/rule-1', { active: false });
  });

  it('should toggleRuleActive optimistically and rollback on error', () => {
    service.loadRules();
    service.toggleRuleActive('rule-1');
    expect(service.schedule().find((r) => r.id === 'rule-1')?.active).toBe(false);

    apiServiceMock.put.mockReturnValue(throwError(() => ({ error: 'apiErrors.updateFailed' })));
    service.toggleRuleActive('rule-1');
    expect(service.schedule().find((r) => r.id === 'rule-1')?.active).toBe(false);
    expect(service.errorMessage()).toBe('apiErrors.updateFailed');
  });

  it('should deleteRule optimistically and rollback on error', () => {
    service.loadRules();
    service.deleteRule('rule-1');
    expect(service.schedule().find((r) => r.id === 'rule-1')).toBeUndefined();

    apiServiceMock.delete.mockReturnValue(throwError(() => ({ error: 'apiErrors.deleteFailed' })));
    service.deleteRule('rule-2');
    expect(service.schedule().find((r) => r.id === 'rule-2')).toBeDefined();
    expect(service.errorMessage()).toBe('apiErrors.deleteFailed');
  });

  it('should handle SSE schedule_updated, disconnect, and reconnect', () => {
    sseScheduleSubject.next([mockRuleItems[0]]);
    expect(service.schedule()).toHaveLength(1);

    sseDisconnectSubject.next();
    expect(service.errorMessage()).toBeTruthy();

    apiServiceMock.get.mockClear();
    sseReconnectSubject.next();
    expect(apiServiceMock.get).toHaveBeenCalledWith('security/rules');
  });
});
