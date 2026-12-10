import { NgClass } from '@angular/common';
import { Component, inject, input, OnInit, signal } from '@angular/core';
import { SecuritySensor } from '@features/security/models/security.models';
import { SecurityControlService } from '@features/security/services/security-control/security-control.service';
import { TranslatePipe } from '@ngx-translate/core';
import { ErrorOverlayComponent } from '@shared/components/error-overlay/error-overlay.component';
import { SvgIconComponent } from 'angular-svg-icon';

/**
 * Komponent widgetu sterowania systemem bezpieczeństwa.
 *
 * Wyświetla listę dostępnych czujników bezpieczeństwa z ich aktualnym stanem
 * (aktywny/nieaktywny oraz detekcja ruchu) i umożliwia ich przełączanie.
 *
 * ### Zasady działania:
 * - Deleguje zarządzanie stanem i komunikację z API do serwisu `SecurityControlService`.
 * - Przy inicjalizacji (`ngOnInit`) wywołuje pobranie aktualnego stanu czujników.
 * - Udostępnia sygnały serwisu bezpośrednio dla szablonu HTML (`sensors`, `errorMessage`, `isBoardOnline`).
 */
@Component({
  selector: 'app-security-widget',
  imports: [SvgIconComponent, TranslatePipe, NgClass, ErrorOverlayComponent],
  standalone: true,
  templateUrl: './security-widget.component.html',
  styles: ``,
})
export class SecurityWidgetComponent implements OnInit {
  /** Serwis odpowiedzialny za sterowanie czujnikami bezpieczeństwa. */
  public securityControlService = inject(SecurityControlService);

  /** Klucz i18n tytułu widgetu wyświetlanego w nagłówku. */
  public titleKey = input<string>('security.widget.title');

  /** Flaga wymuszająca ukrycie lokalnej nakładki błędu. */
  public hideError = input<boolean>(false);

  /** Sygnał przechowujący listę czujników bezpieczeństwa. */
  public readonly sensors = this.securityControlService.sensors;

  /** Sygnał określający dostępność fizycznej płytki sterownika. */
  public readonly isBoardOnline = this.securityControlService.hardwareStatusService.isBoardOnline;

  /** Klucz błędu translacji i18n otrzymany z serwisu bezpieczeństwa. */
  public readonly errorMessage = this.securityControlService.errorMessage;

  /** Flaga opóźniająca włączenie animacji CSS przełącznika. */
  public isLoaded = signal(false);

  /**
   * Inicjalizuje komponent — pobiera aktualny stan czujników z API.
   *
   * @returns {void}
   */
  public ngOnInit(): void {
    this.securityControlService.loadSensors();
    setTimeout(() => {
      this.isLoaded.set(true);
    }, 50);
  }

  /**
   * Przełącza stan aktywności pojedynczego czujnika za pośrednictwem `SecurityControlService`.
   *
   * @param {string} id Identyfikator czujnika (np. `'motion_sensor'`).
   * @returns {void}
   */
  public toggleSensor(id: string): void {
    if (!this.isBoardOnline()) {
      return;
    }
    this.securityControlService.toggleSensor(id);
  }

  /**
   * Ponawia pobranie stanu czujników po wystąpieniu błędu.
   *
   * @returns {void}
   */
  public onRetry(): void {
    this.securityControlService.loadSensors();
  }

  /**
   * Zwraca ścieżkę ikony SVG odpowiednią dla danego czujnika bezpieczeństwa.
   *
   * @param {SecuritySensor} sensor Model czujnika bezpieczeństwa.
   * @returns {string} Ścieżka do pliku ikony SVG.
   */
  public getSensorIcon(sensor: SecuritySensor): string {
    if (sensor.id === 'motion_sensor' || sensor.type === 'motion') {
      return 'assets/icons/motion_sensor.svg';
    }
    return 'assets/icons/security.svg';
  }

  /**
   * Zwraca klucz i18n etykiety stanu dla czujników bez bezpośredniego odczytu `value`.
   *
   * @param {SecuritySensor} sensor Model czujnika bezpieczeństwa.
   * @returns {string} Klucz tłumaczenia i18n.
   */
  public getSensorStatusKey(sensor: SecuritySensor): string {
    if (sensor.motionDetected) {
      return 'security.widget.motionDetected';
    }
    if (sensor.triggered) {
      return 'security.widget.triggered';
    }
    if (sensor.controllable === false && !sensor.active) {
      return 'security.widget.monitoring';
    }
    return sensor.active ? 'security.widget.active' : 'security.widget.inactive';
  }
}
