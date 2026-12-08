import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { EntranceHistory } from '@features/entrances/models/entrances.models';
import { EntrancesHistoryService } from '@features/entrances/services/entrances-history/entrances-history.service';
import { provideTranslateService } from '@ngx-translate/core';
import { SvgIconRegistryService } from 'angular-svg-icon';
import { of } from 'rxjs';
import { EntrancesHistoryComponent } from './entrances-history.component';

const mockHistory: EntranceHistory[] = [
  {
    id: 'h1',
    name: 'entrances.names.garageGate',
    action: 'OPEN',
    time: '18:42',
    user: 'Damian',
  },
  {
    id: 'h2',
    name: 'entrances.names.garageGate',
    action: 'CLOSE',
    time: '18:30',
    user: 'System',
  },
];

describe('EntrancesHistoryComponent', () => {
  let component: EntrancesHistoryComponent;
  let fixture: ComponentFixture<EntrancesHistoryComponent>;
  let entrancesHistoryService: EntrancesHistoryService;

  beforeEach(async () => {
    const mockSvgRegistry: Partial<SvgIconRegistryService> = {
      loadSvg: () => of(undefined),
    };

    await TestBed.configureTestingModule({
      imports: [EntrancesHistoryComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideTranslateService(),
        { provide: SvgIconRegistryService, useValue: mockSvgRegistry },
      ],
    }).compileComponents();

    entrancesHistoryService = TestBed.inject(EntrancesHistoryService);
    vi.spyOn(entrancesHistoryService, 'loadHistory').mockImplementation(() => {});

    fixture = TestBed.createComponent(EntrancesHistoryComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should call loadHistory(30) on ngOnInit', () => {
    expect(entrancesHistoryService.loadHistory).toHaveBeenCalledWith(30);
  });

  it('should delegate history signal to EntrancesHistoryService', () => {
    expect(component.history).toBe(entrancesHistoryService.history);
    expect(component.history()).toEqual([]);
  });

  describe('template rendering', () => {
    it('should render empty state when history is empty', () => {
      entrancesHistoryService.history.set([]);
      fixture.detectChanges();

      expect(fixture.nativeElement.textContent).toContain('entrances.history.noHistory');

      const resetBtn = fixture.nativeElement.querySelector('button') as HTMLButtonElement;
      expect(resetBtn.disabled).toBe(true);
    });

    it('should render history items when history is populated', () => {
      entrancesHistoryService.history.set(mockHistory);
      fixture.detectChanges();

      const items = fixture.nativeElement.querySelectorAll('.h-16.px-3.rounded-xl');
      expect(items.length).toBe(2);
    });

    it('should call clearHistory when reset button is clicked', () => {
      const clearSpy = vi.spyOn(component, 'clearHistory');
      entrancesHistoryService.history.set(mockHistory);
      fixture.detectChanges();

      const resetBtn = fixture.nativeElement.querySelector('button') as HTMLButtonElement;
      expect(resetBtn.disabled).toBe(false);
      resetBtn.click();

      expect(clearSpy).toHaveBeenCalled();
    });
  });

  it('should delegate clearHistory to entrancesHistoryService.clearHistory', () => {
    const serviceClearSpy = vi
      .spyOn(entrancesHistoryService, 'clearHistory')
      .mockImplementation(() => {});

    component.clearHistory();

    expect(serviceClearSpy).toHaveBeenCalled();
  });

  describe('error overlay and retry', () => {
    it('should render error overlay when errorMessage is set and trigger loadHistory on retry', () => {
      entrancesHistoryService.errorMessage.set('apiErrors.network');
      fixture.detectChanges();

      const overlay = fixture.nativeElement.querySelector('app-error-overlay');
      expect(overlay).toBeTruthy();

      const retryBtn = overlay.querySelector('button') as HTMLButtonElement;
      retryBtn.click();
      expect(entrancesHistoryService.loadHistory).toHaveBeenCalledWith(30);
    });

    it('should hide error overlay when hideError is true', () => {
      entrancesHistoryService.errorMessage.set('apiErrors.network');
      fixture.componentRef.setInput('hideError', true);
      fixture.detectChanges();

      const overlay = fixture.nativeElement.querySelector('app-error-overlay');
      expect(overlay).toBeNull();
    });
  });
});
