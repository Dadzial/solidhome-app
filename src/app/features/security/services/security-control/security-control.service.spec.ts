import { TestBed } from '@angular/core/testing';
import { ApiConnectService } from '@core/services/api/api-connect.service';
import { HardwareStatusService } from '@core/services/hardware-status/hardware-status.service';
import { SseService } from '@core/services/sse/sse.service';
import {
  SecuritySensorItem,
  SecurityUpdatedEvent,
} from '@features/security/models/security.models';
import { SecurityHistoryService } from '@features/security/services/security-history/security-history.service';
import { of, Subject, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SecurityControlService } from './security-control.service';

describe('SecurityControlService', () => {
  let service: SecurityControlService;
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

  let sseUpdatedSubject: Subject<SecurityUpdatedEvent>;
  let sseReconnectSubject: Subject<void>;
  let sseDisconnectSubject: Subject<void>;

  const mockItems: SecuritySensorItem[] = [
    {
      _id: 'sec-1',
      name: 'motion_sensor',
      state: 0,
      motionState: 0,
      updatedAt: '2026-12-10T18:00:00.000Z',
    },
  ];

  beforeEach(() => {
    sseUpdatedSubject = new Subject<SecurityUpdatedEvent>();
    sseReconnectSubject = new Subject<void>();
    sseDisconnectSubject = new Subject<void>();

    apiServiceMock = {
      get: vi.fn().mockReturnValue(of(mockItems)),
      post: vi.fn().mockReturnValue(of({ ...mockItems[0], state: 1 })),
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
        SecurityControlService,
        { provide: ApiConnectService, useValue: apiServiceMock },
        { provide: SseService, useValue: sseServiceMock },
        { provide: HardwareStatusService, useValue: hardwareStatusServiceMock },
        { provide: SecurityHistoryService, useValue: historyServiceMock },
      ],
    });

    service = TestBed.inject(SecurityControlService);
  });

  it('should be created with empty sensors and null errorMessage', () => {
    expect(service).toBeTruthy();
    expect(service.sensors()).toEqual([]);
    expect(service.errorMessage()).toBeNull();
  });

  it('should call GET security/status/app and POST security/update', () => {
    service.getStatus().subscribe();
    expect(apiServiceMock.get).toHaveBeenCalledWith('security/status/app');

    service.updateStatus('motion_sensor', true).subscribe();
    expect(apiServiceMock.post).toHaveBeenCalledWith('security/update', {
      name: 'motion_sensor',
      state: 1,
    });
  });

  it('should load sensors and map translation key', () => {
    service.loadSensors();

    expect(service.sensors()).toEqual([
      {
        id: 'motion_sensor',
        name: 'security.names.motionSensor',
        active: false,
        motionDetected: false,
      },
    ]);
    expect(service.errorMessage()).toBeNull();
  });

  it('should set errorMessage on loadSensors failure', () => {
    apiServiceMock.get.mockReturnValue(throwError(() => ({ error: 'apiErrors.server' })));

    service.loadSensors();

    expect(service.errorMessage()).toBe('apiErrors.server');
  });

  it('should toggle sensor optimistically, call API, and reload history on success', () => {
    service.loadSensors();
    service.toggleSensor('motion_sensor');

    expect(service.sensors()[0].active).toBe(true);
    expect(apiServiceMock.post).toHaveBeenCalledWith('security/update', {
      name: 'motion_sensor',
      state: 1,
    });
    expect(historyServiceMock.loadHistory).toHaveBeenCalled();
  });

  it('should rollback sensor state on updateStatus failure', () => {
    service.loadSensors();
    apiServiceMock.post.mockReturnValue(throwError(() => ({ error: 'apiErrors.updateFailed' })));

    service.toggleSensor('motion_sensor');

    expect(service.sensors()[0].active).toBe(false);
    expect(service.errorMessage()).toBe('apiErrors.updateFailed');
  });

  it('should not toggle sensor when board is offline', () => {
    service.loadSensors();
    hardwareStatusServiceMock.isBoardOnline.mockReturnValue(false);

    service.toggleSensor('motion_sensor');

    expect(apiServiceMock.post).not.toHaveBeenCalled();
  });

  it('should handle SSE security_updated, reconnect, and disconnect', () => {
    service.loadSensors();

    sseUpdatedSubject.next({
      name: 'motion_sensor',
      state: 1,
      motionState: 1,
    });

    expect(service.sensors()[0].active).toBe(true);
    expect(service.sensors()[0].motionDetected).toBe(true);
    expect(historyServiceMock.loadHistory).toHaveBeenCalled();

    apiServiceMock.get.mockClear();
    sseReconnectSubject.next();
    expect(apiServiceMock.get).toHaveBeenCalledWith('security/status/app');

    sseDisconnectSubject.next();
    expect(service.errorMessage()).toBeTruthy();
  });

  it('should support extensible non-0/1 and read-only sensors', () => {
    apiServiceMock.get.mockReturnValue(
      of([
        {
          name: 'smoke_sensor',
          state: 'active',
          type: 'smoke',
          value: 42,
          unit: 'ppm',
          triggered: true,
          controllable: false,
          room: 'garage',
        },
      ]),
    );

    service.loadSensors();

    expect(service.sensors()[0]).toEqual({
      id: 'smoke_sensor',
      name: 'smoke_sensor',
      active: true,
      motionDetected: false,
      triggered: true,
      type: 'smoke',
      value: 42,
      unit: 'ppm',
      controllable: false,
      room: 'lights.widget.rooms.garage',
    });

    service.toggleSensor('smoke_sensor');
    expect(apiServiceMock.post).not.toHaveBeenCalled();

    sseUpdatedSubject.next({
      name: 'smoke_sensor',
      state: 'inactive',
      value: 10,
      triggered: false,
    });

    expect(service.sensors()[0].active).toBe(false);
    expect(service.sensors()[0].value).toBe(10);
    expect(service.sensors()[0].triggered).toBe(false);
  });
});
