import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideTranslateService } from '@ngx-translate/core';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { SvgIconRegistryService } from 'angular-svg-icon';
import { GatesPageComponent } from './gates-page.component';
import { of } from 'rxjs';
import { EntrancesControlService } from '@features/entrances/services/entrances-control/entrances-control.service';
import { EntrancesScheduleService } from '@features/entrances/services/entrances-schedule/entrances-schedule.service';
import { EntrancesHistoryService } from '@features/entrances/services/entrances-history/entrances-history.service';

describe('GatesPageComponent', () => {
  let component: GatesPageComponent;
  let fixture: ComponentFixture<GatesPageComponent>;
  let httpMock: HttpTestingController;
  let controlService: EntrancesControlService;
  let scheduleService: EntrancesScheduleService;
  let historyService: EntrancesHistoryService;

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
      imports: [GatesPageComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        provideTranslateService(),
        { provide: SvgIconRegistryService, useValue: mockSvgRegistry },
      ],
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
    controlService = TestBed.inject(EntrancesControlService);
    scheduleService = TestBed.inject(EntrancesScheduleService);
    historyService = TestBed.inject(EntrancesHistoryService);

    fixture = TestBed.createComponent(GatesPageComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();

    httpMock.match((req) => req.url.includes('/api/entrances/')).forEach((req) => req.flush([]));
    await fixture.whenStable();
  });

  afterEach(() => {
    httpMock.verify();
    vi.clearAllMocks();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should show page-level error overlay when all 3 modules fail and hide local overlays', () => {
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

  it('should call loadEntrances, loadRules, and loadHistory(30) on retryAll', () => {
    const loadEntrancesSpy = vi.spyOn(controlService, 'loadEntrances').mockImplementation(() => {});
    const loadRulesSpy = vi.spyOn(scheduleService, 'loadRules').mockImplementation(() => {});
    const loadHistorySpy = vi.spyOn(historyService, 'loadHistory').mockImplementation(() => {});

    component.retryAll();

    expect(loadEntrancesSpy).toHaveBeenCalled();
    expect(loadRulesSpy).toHaveBeenCalled();
    expect(loadHistorySpy).toHaveBeenCalledWith(30);
  });
});
