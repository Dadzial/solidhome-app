import { Injectable, inject, signal } from '@angular/core';
import { ApiConnectService } from '@core/services/api/api-connect.service';
import { ApiError } from '@core/models/core.models';
import { Observable } from 'rxjs';
import {
  SecuritySensor,
  SecuritySensorItem,
  SecurityUpdatedEvent,
} from '@features/security/models/security.models';
import { SseService } from '@core/services/sse/sse.service';
import { HardwareStatusService } from '@core/services/hardware-status/hardware-status.service';
import { SecurityHistoryService } from '../security-history/security-history.service';

/**
 * Słownik mapujący identyfikatory czujników bezpieczeństwa (klucze API) na klucze i18n tłumaczeń.
 * Używany podczas mapowania danych czujników oraz historii z API na modele widoku.
 * @type {Record<string, string>}
 */
export const SECURITY_NAMES_TRANSLATIONS: Record<string, string> = {
  motion_sensor: 'security.names.motionSensor',
};

/**
 * Serwis odpowiedzialny za pobieranie i aktualizację stanu czujników bezpieczeństwa w aplikacji.
 *
 * Zarządza reaktywnym stanem czujników (`sensors`) oraz komunikatem błędu (`errorMessage`).
 *
 * ### Zasady działania:
 * - Przechowuje listę czujników pobraną z API w sygnale `sensors`.
 * - `loadSensors()` pobiera aktualny stan z API i synchronizuje sygnał `sensors`.
 * - `toggleSensor()` wykonuje optymistyczną aktualizację UI i wysyła zmianę do API z rollbackiem w razie błędu.
 * - Subskrybuje zdarzenia SSE `security:security_updated`, aktualizując stan czujników i historię na żywo.
 */
@Injectable({
  providedIn: 'root',
})
export class SecurityControlService {
  /** Inject ApiConnectService do wykonywania żądań do backendu. */
  private api = inject(ApiConnectService);

  /** Inject SseService do subskrybowania zdarzeń SSE z backendu. */
  private sseService = inject(SseService);

  /** Inject HardwareStatusService do monitorowania stanu fizycznej płytki sterownika. */
  public hardwareStatusService = inject(HardwareStatusService);

  /** Inject SecurityHistoryService do automatycznego odświeżania historii po akcjach użytkownika. */
  private securityHistoryService = inject(SecurityHistoryService);

  /**
   * Sygnał przechowujący listę czujników bezpieczeństwa z aktualnym stanem.
   */
  public readonly sensors = signal<SecuritySensor[]>([]);

  /**
   * Klucz błędu translacji i18n otrzymany z API/interceptora (lub null w przypadku braku błędu).
   */
  public readonly errorMessage = signal<string | null>(null);

  /**
   * @constructor
   */
  constructor() {
    this.listenToSseUpdates();
  }

  /**
   * Pobiera aktualny stan wszystkich czujników bezpieczeństwa z API i aktualizuje sygnał `sensors`.
   *
   * @returns {void}
   */
  public loadSensors(): void {
    this.getStatus().subscribe({
      next: (items) => {
        const mapped: SecuritySensor[] = items.map((item) => ({
          id: item.name,
          name: SECURITY_NAMES_TRANSLATIONS[item.name] || item.name,
          active: item.state === 1,
          motionDetected: item.motionState === 1,
        }));
        this.sensors.set(mapped);
        this.errorMessage.set(null);
      },
      error: (err: ApiError) => {
        console.error('Failed to load initial security status', err);
        this.errorMessage.set(err?.error ?? 'apiErrors.server');
      },
    });
  }

  /**
   * Przełącza stan aktywności pojedynczego czujnika z optymistyczną aktualizacją UI i rollbackiem w razie błędu.
   *
   * @param {string} id Identyfikator (nazwa) czujnika do przełączenia (np. `'motion_sensor'`).
   * @returns {void}
   */
  public toggleSensor(id: string): void {
    if (!this.hardwareStatusService.isBoardOnline()) {
      return;
    }

    const previousSensors = this.sensors();
    const target = previousSensors.find((s) => s.id === id);
    if (!target) {
      return;
    }

    const newState = !target.active;
    this.sensors.update((sensors) =>
      sensors.map((s) =>
        s.id === id
          ? { ...s, active: newState, motionDetected: newState ? s.motionDetected : false }
          : s,
      ),
    );

    this.updateStatus(id, newState).subscribe({
      next: () => {
        this.errorMessage.set(null);
        this.securityHistoryService.loadHistory();
      },
      error: (err: ApiError) => {
        console.error('Failed to update security sensor status', err);
        this.sensors.set(previousSensors);
        this.errorMessage.set(err?.error ?? 'apiErrors.server');
      },
    });
  }

  /**
   * Pobiera aktualny stan wszystkich czujników bezpieczeństwa z API jako Observable.
   *
   * @returns {Observable<SecuritySensorItem[]>}
   */
  public getStatus(): Observable<SecuritySensorItem[]> {
    return this.api.get<SecuritySensorItem[]>('security/status/app');
  }

  /**
   * Wysyła żądanie HTTP POST do API w celu aktualizacji stanu wybranego czujnika.
   *
   * @param {string} name Identyfikator (nazwa) czujnika (np. `'motion_sensor'`).
   * @param {boolean} state Nowy stan aktywności: `true` — włącz, `false` — wyłącz.
   * @returns {Observable<SecuritySensorItem>}
   */
  public updateStatus(name: string, state: boolean): Observable<SecuritySensorItem> {
    const payload = {
      name,
      state: state ? 1 : 0,
    };
    return this.api.post<SecuritySensorItem>('security/update', payload);
  }

  /**
   * Subskrybuje zdarzenia SSE dla domeny bezpieczeństwa i na bieżąco aktualizuje stan w sygnale `sensors`.
   *
   * @returns {void}
   */
  public listenToSseUpdates(): void {
    this.sseService
      .onEvent<SecurityUpdatedEvent>('security', 'security_updated')
      .subscribe((event) => {
        this.sensors.update((currentSensors) =>
          currentSensors.map((sensor) =>
            sensor.id === event.name
              ? {
                  ...sensor,
                  active: Boolean(event.state),
                  motionDetected:
                    event.motionState !== undefined
                      ? Boolean(event.motionState)
                      : sensor.motionDetected,
                }
              : sensor,
          ),
        );
        this.securityHistoryService.loadHistory();
      });

    this.sseService.onReconnect().subscribe(() => {
      this.loadSensors();
      this.securityHistoryService.loadHistory();
    });

    this.sseService.onDisconnect().subscribe(() => {
      if (!this.errorMessage()) {
        const errorKey =
          typeof navigator !== 'undefined' && !navigator.onLine
            ? 'apiErrors.network'
            : 'apiErrors.server';
        this.errorMessage.set(errorKey);
      }
    });
  }
}
