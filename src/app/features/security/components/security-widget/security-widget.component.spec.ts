import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HardwareStatusService } from '@core/services/hardware-status/hardware-status.service';
import { SecuritySensor } from '@features/security/models/security.models';
import { SecurityControlService } from '@features/security/services/security-control/security-control.service';
import { provideTranslateService } from '@ngx-translate/core';
import { SvgIconRegistryService } from 'angular-svg-icon';
import { of } from 'rxjs';
import { SecurityWidgetComponent } from './security-widget.component';

const mockSensors: SecuritySensor[] = [
  { id: 'motion_sensor', name: 'security.names.motionSensor', active: true, motionDetected: false },
];

describe('SecurityWidgetComponent', () => {
  let component: SecurityWidgetComponent;
  let fixture: ComponentFixture<SecurityWidgetComponent>;
  let securityControlService: SecurityControlService;
  let isBoardOnlineSignal: ReturnType<typeof signal<boolean>>;

  beforeEach(async () => {
    const mockSvgRegistry: Partial<SvgIconRegistryService> = {
      loadSvg: () => of(undefined),
    };
    isBoardOnlineSignal = signal(true);

    await TestBed.configureTestingModule({
      imports: [SecurityWidgetComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideTranslateService(),
        { provide: SvgIconRegistryService, useValue: mockSvgRegistry },
        { provide: HardwareStatusService, useValue: { isBoardOnline: isBoardOnlineSignal } },
      ],
    }).compileComponents();

    securityControlService = TestBed.inject(SecurityControlService);
    vi.spyOn(securityControlService, 'loadSensors').mockImplementation(() => {});

    fixture = TestBed.createComponent(SecurityWidgetComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('should create and call loadSensors on ngOnInit', () => {
    expect(component).toBeTruthy();
    expect(securityControlService.loadSensors).toHaveBeenCalled();
  });

  it('should render sensors list, empty state, and error overlay', () => {
    expect(fixture.nativeElement.textContent).toContain('security.widget.empty');

    securityControlService.sensors.set(mockSensors);
    fixture.detectChanges();

    const cards = fixture.nativeElement.querySelectorAll('.h-16.px-4.rounded-2xl');
    expect(cards.length).toBe(1);

    const toggleSpy = vi.spyOn(securityControlService, 'toggleSensor').mockImplementation(() => {});
    const switchBtn = fixture.nativeElement.querySelector('button.w-10.h-5') as HTMLButtonElement;
    switchBtn.click();
    expect(toggleSpy).toHaveBeenCalledWith('motion_sensor');

    securityControlService.errorMessage.set('apiErrors.network');
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('app-error-overlay')).toBeTruthy();
  });

  it('should not toggle sensor when board is offline', () => {
    isBoardOnlineSignal.set(false);
    const toggleSpy = vi.spyOn(securityControlService, 'toggleSensor');

    component.toggleSensor('motion_sensor');

    expect(toggleSpy).not.toHaveBeenCalled();
  });

  it('should render extensible read-only sensor with value, fallback icon, and no toggle button', () => {
    const readOnlySensor: SecuritySensor = {
      id: 'smoke_sensor',
      name: 'Smoke sensor',
      active: true,
      motionDetected: false,
      type: 'smoke',
      value: 42,
      unit: 'ppm',
      triggered: true,
      controllable: false,
      room: 'lights.widget.rooms.garage',
    };
    securityControlService.sensors.set([readOnlySensor]);
    fixture.detectChanges();

    expect(component.getSensorIcon(readOnlySensor)).toBe('assets/icons/security.svg');
    expect(fixture.nativeElement.textContent).toContain('42 ppm');
    expect(fixture.nativeElement.textContent).toContain('lights.widget.rooms.garage •');
    expect(fixture.nativeElement.querySelector('button')).toBeNull();
  });
});
