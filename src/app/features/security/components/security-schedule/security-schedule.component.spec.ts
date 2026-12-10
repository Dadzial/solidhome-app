import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HardwareStatusService } from '@core/services/hardware-status/hardware-status.service';
import { SecurityScheduleService } from '@features/security/services/security-schedule/security-schedule.service';
import { provideTranslateService } from '@ngx-translate/core';
import { SvgIconRegistryService } from 'angular-svg-icon';
import { of } from 'rxjs';
import { SecurityScheduleComponent } from './security-schedule.component';

describe('SecurityScheduleComponent', () => {
  let component: SecurityScheduleComponent;
  let fixture: ComponentFixture<SecurityScheduleComponent>;
  let securityScheduleService: SecurityScheduleService;
  let isBoardOnlineMock: ReturnType<typeof signal<boolean>>;

  beforeEach(async () => {
    isBoardOnlineMock = signal<boolean>(true);
    const mockSvgRegistry: Partial<SvgIconRegistryService> = {
      loadSvg: () => of(undefined),
    };

    await TestBed.configureTestingModule({
      imports: [SecurityScheduleComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideTranslateService(),
        { provide: SvgIconRegistryService, useValue: mockSvgRegistry },
        { provide: HardwareStatusService, useValue: { isBoardOnline: isBoardOnlineMock } },
      ],
    }).compileComponents();

    securityScheduleService = TestBed.inject(SecurityScheduleService);
    vi.spyOn(securityScheduleService, 'loadRules').mockImplementation(() => {});

    fixture = TestBed.createComponent(SecurityScheduleComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('should create and call loadRules on ngOnInit', () => {
    expect(component).toBeTruthy();
    expect(securityScheduleService.loadRules).toHaveBeenCalled();
  });

  it('should format hours, compute duration across midnight, and validate canSave', () => {
    expect(component.format(23.5)).toBe('23:30');
    expect(component.duration()).toBe('7h');
    expect(component.canSave()).toBe(false);

    component.ruleName.set('Ochrona nocna');
    component.toggleDay(0);
    expect(component.canSave()).toBe(true);
  });

  it('should save rule, close form, and render rules list with error overlay', () => {
    const createSpy = vi.spyOn(securityScheduleService, 'createRule').mockReturnValue(
      of({
        _id: 'r1',
        name: 'Ochrona nocna',
        days: [0],
        startTime: '23:00',
        endTime: '06:00',
        sensors: ['motion_sensor'],
        active: true,
      }),
    );

    component.enableAddSchedule.set(true);
    component.ruleName.set('Ochrona nocna');
    component.selectedDays.set([0]);
    component.saveRule();

    expect(createSpy).toHaveBeenCalledWith({
      name: 'Ochrona nocna',
      days: [0],
      startTime: '23:00',
      endTime: '06:00',
      sensors: ['motion_sensor'],
    });
    expect(component.enableAddSchedule()).toBe(false);

    securityScheduleService.schedule.set([
      {
        id: 'r1',
        name: 'Ochrona nocna',
        days: [0],
        startTime: '23:00',
        endTime: '06:00',
        sensors: ['motion_sensor'],
        active: false,
      },
    ]);
    fixture.detectChanges();

    const rows = fixture.nativeElement.querySelectorAll('.p-3.rounded-2xl.bg-background-primary');
    expect(rows.length).toBe(1);
    expect(rows[0].querySelector('.min-w-0')?.classList.contains('opacity-50')).toBe(true);

    securityScheduleService.errorMessage.set('apiErrors.server');
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('app-error-overlay')).toBeTruthy();
  });
});
