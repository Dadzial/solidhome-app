import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideTranslateService } from '@ngx-translate/core';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { SvgIconRegistryService } from 'angular-svg-icon';
import { SecurityPageComponent } from './security-page.component';
import { of } from 'rxjs';
import { SecurityControlService } from '@features/security/services/security-control/security-control.service';
import { SecurityScheduleService } from '@features/security/services/security-schedule/security-schedule.service';
import { SecurityHistoryService } from '@features/security/services/security-history/security-history.service';

describe('SecurityPageComponent', () => {
  let component: SecurityPageComponent;
  let fixture: ComponentFixture<SecurityPageComponent>;
  let httpMock: HttpTestingController;
  let controlService: SecurityControlService;
  let scheduleService: SecurityScheduleService;
  let historyService: SecurityHistoryService;

  const mockMatchMedia = (matches: boolean) => {
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      configurable: true,
      value: vi.fn().mockImplementation((query: string) => ({
        matches,
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    });
  };

  beforeEach(async () => {
    mockMatchMedia(false);

    const mockSvgRegistry: Partial<SvgIconRegistryService> = {
      loadSvg: () => of(undefined),
    };

    await TestBed.configureTestingModule({
      imports: [SecurityPageComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        provideTranslateService(),
        { provide: SvgIconRegistryService, useValue: mockSvgRegistry },
      ],
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
    controlService = TestBed.inject(SecurityControlService);
    scheduleService = TestBed.inject(SecurityScheduleService);
    historyService = TestBed.inject(SecurityHistoryService);

    fixture = TestBed.createComponent(SecurityPageComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();

    httpMock.match((req) => req.url.includes('/api/security/')).forEach((req) => req.flush([]));
    await fixture.whenStable();
  });

  afterEach(() => {
    httpMock.verify();
    vi.clearAllMocks();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should show page-level error overlay when all 3 modules fail', () => {
    expect(component.allFailed()).toBe(false);
    expect(fixture.nativeElement.querySelector('[data-testid="page-error-overlay"]')).toBeNull();

    controlService.errorMessage.set('apiErrors.network');
    scheduleService.errorMessage.set('apiErrors.network');
    historyService.errorMessage.set('apiErrors.network');
    fixture.detectChanges();

    expect(component.allFailed()).toBe(true);
    expect(component.globalErrorMessage()).toBe('apiErrors.network');
    expect(fixture.nativeElement.querySelector('[data-testid="page-error-overlay"]')).toBeTruthy();
  });

  it('should call loadSensors, loadRules, and loadHistory(30) on retryAll', () => {
    const loadSensorsSpy = vi.spyOn(controlService, 'loadSensors').mockImplementation(() => {});
    const loadRulesSpy = vi.spyOn(scheduleService, 'loadRules').mockImplementation(() => {});
    const loadHistorySpy = vi.spyOn(historyService, 'loadHistory').mockImplementation(() => {});

    component.retryAll();

    expect(loadSensorsSpy).toHaveBeenCalled();
    expect(loadRulesSpy).toHaveBeenCalled();
    expect(loadHistorySpy).toHaveBeenCalledWith(30);
  });
});
