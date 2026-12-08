import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HardwareStatusService } from '@core/services/hardware-status/hardware-status.service';
import { EntrancesScheduleService } from '@features/entrances/services/entrances-schedule/entrances-schedule.service';
import { provideTranslateService } from '@ngx-translate/core';
import { SvgIconRegistryService } from 'angular-svg-icon';
import { of, throwError } from 'rxjs';
import { EntrancesScheduleComponent } from './entrances-schedule.component';

describe('EntrancesScheduleComponent', () => {
  let component: EntrancesScheduleComponent;
  let fixture: ComponentFixture<EntrancesScheduleComponent>;
  let entrancesScheduleService: EntrancesScheduleService;
  let isBoardOnlineMock: ReturnType<typeof signal<boolean>>;

  beforeEach(async () => {
    isBoardOnlineMock = signal<boolean>(true);
    const mockSvgRegistry: Partial<SvgIconRegistryService> = {
      loadSvg: () => of(undefined),
    };

    await TestBed.configureTestingModule({
      imports: [EntrancesScheduleComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideTranslateService(),
        { provide: SvgIconRegistryService, useValue: mockSvgRegistry },
        { provide: HardwareStatusService, useValue: { isBoardOnline: isBoardOnlineMock } },
      ],
    }).compileComponents();

    entrancesScheduleService = TestBed.inject(EntrancesScheduleService);
    vi.spyOn(entrancesScheduleService, 'loadRules').mockImplementation(() => {});

    fixture = TestBed.createComponent(EntrancesScheduleComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should call loadRules on ngOnInit', () => {
    expect(entrancesScheduleService.loadRules).toHaveBeenCalled();
  });

  describe('signal delegation to service', () => {
    it('should delegate schedule signal', () => {
      expect(component.schedule).toBe(entrancesScheduleService.schedule);
    });

    it('should delegate errorMessage signal', () => {
      expect(component.errorMessage).toBe(entrancesScheduleService.errorMessage);
    });

    it('should delegate empty signal and evaluate emptiness correctly', () => {
      expect(component.empty).toBe(entrancesScheduleService.empty);
      expect(component.empty()).toBe(true);

      entrancesScheduleService.schedule.set([
        {
          id: 'r1',
          name: 'Poranny wyjazd',
          days: [0, 1],
          startTime: '07:00',
          endTime: '08:00',
          entrances: ['garage_gate'],
          active: true,
        },
      ]);
      expect(component.empty()).toBe(false);
    });
  });

  describe('format and duration', () => {
    it('should format decimal hours to HH:MM format', () => {
      expect(component.format(7.5)).toBe('07:30');
      expect(component.format(18.25)).toBe('18:15');
      expect(component.format(0)).toBe('00:00');
    });

    it('should compute duration correctly for same-day window', () => {
      component.start.set(7);
      component.end.set(8);
      expect(component.duration()).toBe('1h');

      component.start.set(7.5);
      component.end.set(9);
      expect(component.duration()).toBe('1h 30m');
    });

    it('should compute duration correctly when window crosses midnight', () => {
      component.start.set(22);
      component.end.set(2);
      expect(component.duration()).toBe('4h');
    });
  });

  describe('toggleAddSchedule and resetForm', () => {
    it('should toggle enableAddSchedule flag', () => {
      expect(component.enableAddSchedule()).toBe(false);

      component.toggleAddSchedule();
      expect(component.enableAddSchedule()).toBe(true);

      component.toggleAddSchedule();
      expect(component.enableAddSchedule()).toBe(false);
    });

    it('should reset form fields when toggleAddSchedule closes the form', () => {
      component.enableAddSchedule.set(true);
      component.ruleName.set('Poranny wyjazd');
      component.selectedDays.set([0, 2]);
      component.start.set(10);
      component.end.set(14);

      component.toggleAddSchedule();

      expect(component.enableAddSchedule()).toBe(false);
      expect(component.ruleName()).toBe('');
      expect(component.selectedDays()).toEqual([]);
      expect(component.selectedEntrances()).toEqual(['garage_gate']);
      expect(component.start()).toBe(7);
      expect(component.end()).toBe(8);
    });
  });

  describe('day and entrance selection', () => {
    it('should toggle day selection and report isDaySelected', () => {
      expect(component.isDaySelected(0)).toBe(false);

      component.toggleDay(0);
      expect(component.isDaySelected(0)).toBe(true);

      component.toggleDay(0);
      expect(component.isDaySelected(0)).toBe(false);
    });

    it('should keep at least one entrance selected when toggling', () => {
      expect(component.isEntranceSelected('garage_gate')).toBe(true);

      component.toggleEntrance('garage_gate');
      expect(component.selectedEntrances()).toEqual(['garage_gate']);

      component.toggleEntrance('main_gate');
      expect(component.selectedEntrances()).toEqual(['garage_gate', 'main_gate']);

      component.toggleEntrance('garage_gate');
      expect(component.selectedEntrances()).toEqual(['main_gate']);
    });

    it('should evaluate canSave based on ruleName and selectedDays', () => {
      expect(component.canSave()).toBe(false);

      component.ruleName.set('Poranny wyjazd');
      expect(component.canSave()).toBe(false);

      component.toggleDay(0);
      expect(component.canSave()).toBe(true);
    });
  });

  describe('saveRule, toggleRuleActive, deleteRule, and onRetry', () => {
    it('should not call createRule when canSave is false', () => {
      const createSpy = vi.spyOn(entrancesScheduleService, 'createRule');

      component.saveRule();

      expect(createSpy).not.toHaveBeenCalled();
    });

    it('should call createRule, reset form, and close form on success', () => {
      const createSpy = vi.spyOn(entrancesScheduleService, 'createRule').mockReturnValue(
        of({
          _id: 'r1',
          name: 'Poranny wyjazd',
          days: [0],
          startTime: '07:00',
          endTime: '08:00',
          entrances: ['garage_gate'],
          active: true,
        }),
      );

      component.enableAddSchedule.set(true);
      component.ruleName.set(' Poranny wyjazd ');
      component.selectedDays.set([0]);
      component.saveRule();

      expect(createSpy).toHaveBeenCalledWith({
        name: 'Poranny wyjazd',
        days: [0],
        startTime: '07:00',
        endTime: '08:00',
        entrances: ['garage_gate'],
      });
      expect(component.enableAddSchedule()).toBe(false);
      expect(component.ruleName()).toBe('');
    });

    it('should keep form open when createRule fails', () => {
      vi.spyOn(entrancesScheduleService, 'createRule').mockReturnValue(
        throwError(() => new Error('Save failed')),
      );

      component.enableAddSchedule.set(true);
      component.ruleName.set('Poranny wyjazd');
      component.selectedDays.set([0]);
      component.saveRule();

      expect(component.enableAddSchedule()).toBe(true);
    });

    it('should delegate toggleRuleActive when online and block when offline', () => {
      const toggleSpy = vi
        .spyOn(entrancesScheduleService, 'toggleRuleActive')
        .mockImplementation(() => {});

      component.toggleRuleActive('r1', false);
      expect(toggleSpy).toHaveBeenCalledWith('r1', false);

      toggleSpy.mockClear();
      isBoardOnlineMock.set(false);

      component.toggleRuleActive('r1', true);
      expect(toggleSpy).not.toHaveBeenCalled();
    });

    it('should delegate deleteRule and onRetry to service', () => {
      const deleteSpy = vi
        .spyOn(entrancesScheduleService, 'deleteRule')
        .mockImplementation(() => {});

      component.deleteRule('r1');
      expect(deleteSpy).toHaveBeenCalledWith('r1');

      component.onRetry();
      expect(entrancesScheduleService.loadRules).toHaveBeenCalled();
    });
  });

  describe('template rendering', () => {
    it('should render error overlay when errorMessage is set and trigger onRetry', () => {
      entrancesScheduleService.errorMessage.set('apiErrors.server');
      fixture.detectChanges();

      const overlay = fixture.nativeElement.querySelector('app-error-overlay');
      expect(overlay).toBeTruthy();

      const retryBtn = overlay.querySelector('button') as HTMLButtonElement;
      retryBtn.click();
      expect(entrancesScheduleService.loadRules).toHaveBeenCalled();
    });

    it('should render empty state when schedule is empty', () => {
      expect(fixture.nativeElement.textContent).toContain('entrances.schedule.noRules');
    });

    it('should render rules list and dim inactive rules', () => {
      entrancesScheduleService.schedule.set([
        {
          id: 'r1',
          name: 'Aktywna',
          days: [0],
          startTime: '07:00',
          endTime: '08:00',
          entrances: ['garage_gate'],
          active: true,
        },
        {
          id: 'r2',
          name: 'Nieaktywna',
          days: [5],
          startTime: '18:00',
          endTime: '19:00',
          entrances: ['garage_gate'],
          active: false,
        },
      ]);
      fixture.detectChanges();

      const rows = fixture.nativeElement.querySelectorAll('.p-3.rounded-2xl.bg-background-primary');
      expect(rows.length).toBe(2);
      expect(rows[0].querySelector('.min-w-0')?.classList.contains('opacity-50')).toBe(false);
      expect(rows[1].querySelector('.min-w-0')?.classList.contains('opacity-50')).toBe(true);
    });
  });
});
