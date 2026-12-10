import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideTranslateService } from '@ngx-translate/core';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { SvgIconRegistryService } from 'angular-svg-icon';
import { signal } from '@angular/core';
import { of } from 'rxjs';
import { EntrancesWidgetComponent } from './entrances-widget.component';
import { EntrancesControlService } from '@features/entrances/services/entrances-control/entrances-control.service';
import { HardwareStatusService } from '@core/services/hardware-status/hardware-status.service';
import { Entrance } from '@features/entrances/models/entrances.models';

const mockEntrances: Entrance[] = [
  { id: 'garage_gate', name: 'garage_gate', open: true },
  { id: 'main_gate', name: 'main_gate', open: false },
];

describe('EntrancesWidgetComponent', () => {
  let component: EntrancesWidgetComponent;
  let fixture: ComponentFixture<EntrancesWidgetComponent>;
  let entrancesControlService: EntrancesControlService;
  let isBoardOnlineSignal: ReturnType<typeof signal<boolean>>;

  beforeEach(async () => {
    const mockSvgRegistry: Partial<SvgIconRegistryService> = {
      loadSvg: () => of(undefined),
    };
    isBoardOnlineSignal = signal(true);

    await TestBed.configureTestingModule({
      imports: [EntrancesWidgetComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideTranslateService(),
        { provide: SvgIconRegistryService, useValue: mockSvgRegistry },
        { provide: HardwareStatusService, useValue: { isBoardOnline: isBoardOnlineSignal } },
      ],
    }).compileComponents();

    entrancesControlService = TestBed.inject(EntrancesControlService);
    vi.spyOn(entrancesControlService, 'loadEntrances').mockImplementation(() => {});

    fixture = TestBed.createComponent(EntrancesWidgetComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  describe('initial state and signal delegation', () => {
    it('should delegate entrances signal to EntrancesControlService', () => {
      expect(component.entrances).toBe(entrancesControlService.entrances);
      expect(component.entrances()).toEqual([]);
    });

    it('should delegate errorMessage signal to EntrancesControlService', () => {
      expect(component.errorMessage).toBe(entrancesControlService.errorMessage);
      expect(component.errorMessage()).toBeNull();
    });

    it('should delegate isBoardOnline signal to HardwareStatusService', () => {
      expect(component.isBoardOnline).toBe(isBoardOnlineSignal);
      expect(component.isBoardOnline()).toBe(true);
    });
  });

  describe('template rendering', () => {
    it('should render error overlay when errorMessage is set and trigger reload on retry', () => {
      entrancesControlService.errorMessage.set('apiErrors.network');
      fixture.detectChanges();

      const errorOverlay = fixture.nativeElement.querySelector('app-error-overlay');
      expect(errorOverlay).toBeTruthy();

      const onRetrySpy = vi.spyOn(component, 'onRetry');
      const retryBtn = errorOverlay.querySelector('button') as HTMLButtonElement;
      retryBtn.click();

      expect(onRetrySpy).toHaveBeenCalled();
      expect(entrancesControlService.loadEntrances).toHaveBeenCalled();
    });

    it('should not render error overlay when hideError is true', () => {
      entrancesControlService.errorMessage.set('apiErrors.network');
      fixture.componentRef.setInput('hideError', true);
      fixture.detectChanges();

      const errorOverlay = fixture.nativeElement.querySelector('app-error-overlay');
      expect(errorOverlay).toBeNull();
    });

    it('should render entrances list when entrances signal is populated', () => {
      entrancesControlService.entrances.set(mockEntrances);
      fixture.detectChanges();

      const cards = fixture.nativeElement.querySelectorAll('.h-16.px-4.rounded-2xl');
      expect(cards.length).toBe(2);

      const openTextBlock = cards[0].querySelector('.flex.flex-col.min-w-0');
      const closedTextBlock = cards[1].querySelector('.flex.flex-col.min-w-0');
      expect(openTextBlock?.classList.contains('opacity-50')).toBe(false);
      expect(closedTextBlock?.classList.contains('opacity-50')).toBe(true);
    });

    it('should render empty state when entrances signal is empty', () => {
      entrancesControlService.entrances.set([]);
      fixture.detectChanges();

      expect(fixture.nativeElement.textContent).toContain('entrances.widget.empty');
    });

    it('should call toggleEntrance when clicking entrance switch button', () => {
      entrancesControlService.entrances.set(mockEntrances);
      fixture.detectChanges();

      const toggleSpy = vi.spyOn(component, 'toggleEntrance');
      const switchBtns = fixture.nativeElement.querySelectorAll('button.w-10.h-5');
      expect(switchBtns.length).toBe(2);

      (switchBtns[0] as HTMLButtonElement).click();
      expect(toggleSpy).toHaveBeenCalledWith('garage_gate');
    });

    it('should disable switch buttons when board is offline', () => {
      isBoardOnlineSignal.set(false);
      entrancesControlService.entrances.set(mockEntrances);
      fixture.detectChanges();

      const switchBtns = Array.from(
        fixture.nativeElement.querySelectorAll('button.w-10.h-5'),
      ) as HTMLButtonElement[];
      expect(switchBtns.every((btn) => btn.disabled)).toBe(true);
    });
  });

  describe('ngOnInit and service methods delegation', () => {
    it('should call loadEntrances on ngOnInit', () => {
      const loadSpy = vi.spyOn(entrancesControlService, 'loadEntrances');

      component.ngOnInit();

      expect(loadSpy).toHaveBeenCalled();
    });

    it('should delegate toggleEntrance to entrancesControlService.toggleEntrance when online', () => {
      const toggleSpy = vi.spyOn(entrancesControlService, 'toggleEntrance');

      component.toggleEntrance('garage_gate');

      expect(toggleSpy).toHaveBeenCalledWith('garage_gate');
    });

    it('should not call entrancesControlService.toggleEntrance when board is offline', () => {
      isBoardOnlineSignal.set(false);
      const toggleSpy = vi.spyOn(entrancesControlService, 'toggleEntrance');

      component.toggleEntrance('garage_gate');

      expect(toggleSpy).not.toHaveBeenCalled();
    });

    it('should delegate onRetry to entrancesControlService.loadEntrances', () => {
      const loadSpy = vi.spyOn(entrancesControlService, 'loadEntrances');

      component.onRetry();

      expect(loadSpy).toHaveBeenCalled();
    });

    it('should return door icon for door entrances and gate icon for gates', () => {
      expect(component.getEntranceIcon({ id: 'front_door', name: 'Front door', open: false })).toBe(
        'assets/icons/door.svg',
      );
      expect(
        component.getEntranceIcon({ id: 'custom', name: 'Custom', open: false, type: 'door' }),
      ).toBe('assets/icons/door.svg');
      expect(
        component.getEntranceIcon({ id: 'garage_gate', name: 'Garage gate', open: false }),
      ).toBe('assets/icons/garage_gate.svg');
    });
  });
});
