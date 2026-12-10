import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { SecurityHistory } from '@features/security/models/security.models';
import { SecurityHistoryService } from '@features/security/services/security-history/security-history.service';
import { provideTranslateService } from '@ngx-translate/core';
import { SvgIconRegistryService } from 'angular-svg-icon';
import { of } from 'rxjs';
import { SecurityHistoryComponent } from './security-history.component';

const mockHistory: SecurityHistory[] = [
  {
    id: 'h1',
    name: 'security.names.motionSensor',
    action: 'ON',
    time: '21:15',
    user: 'Damian',
  },
  {
    id: 'h2',
    name: 'security.names.motionSensor',
    action: 'OFF',
    time: '18:05',
    user: 'System',
  },
];

describe('SecurityHistoryComponent', () => {
  let component: SecurityHistoryComponent;
  let fixture: ComponentFixture<SecurityHistoryComponent>;
  let securityHistoryService: SecurityHistoryService;

  beforeEach(async () => {
    const mockSvgRegistry: Partial<SvgIconRegistryService> = {
      loadSvg: () => of(undefined),
    };

    await TestBed.configureTestingModule({
      imports: [SecurityHistoryComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideTranslateService(),
        { provide: SvgIconRegistryService, useValue: mockSvgRegistry },
      ],
    }).compileComponents();

    securityHistoryService = TestBed.inject(SecurityHistoryService);
    vi.spyOn(securityHistoryService, 'loadHistory').mockImplementation(() => {});

    fixture = TestBed.createComponent(SecurityHistoryComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('should create and call loadHistory(30) on ngOnInit', () => {
    expect(component).toBeTruthy();
    expect(securityHistoryService.loadHistory).toHaveBeenCalledWith(30);
  });

  it('should render empty state, history items, clearHistory, and error overlay', () => {
    expect(fixture.nativeElement.textContent).toContain('security.history.noHistory');

    securityHistoryService.history.set(mockHistory);
    fixture.detectChanges();

    const items = fixture.nativeElement.querySelectorAll('.h-16.px-3.rounded-xl');
    expect(items.length).toBe(2);

    const clearSpy = vi.spyOn(securityHistoryService, 'clearHistory').mockImplementation(() => {});
    const resetBtn = fixture.nativeElement.querySelector('button') as HTMLButtonElement;
    resetBtn.click();
    expect(clearSpy).toHaveBeenCalled();

    securityHistoryService.errorMessage.set('apiErrors.network');
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('app-error-overlay')).toBeTruthy();
  });
});
