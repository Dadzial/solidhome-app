import { Injectable, inject, signal, computed } from '@angular/core';
import { ApiConnectService } from '@core/services/api/api-connect.service';
import { ApiError } from '@core/models/core.models';
import { Observable, tap, switchMap, map, catchError, of } from 'rxjs';
import { HardwareStatusService } from '@core/services/hardware-status/hardware-status.service';
import { SseService } from '@core/services/sse/sse.service';
import {
  CreateSecurityScheduleRulePayload,
  DeleteSecurityScheduleRuleResponse,
  SecurityScheduleRule,
  SecurityScheduleRuleItem,
} from '@features/security/models/security.models';

/**
 * Serwis odpowiedzialny za zarządzanie regułami harmonogramu bezpieczeństwa w systemie SolidHome.
 *
 * Utrzymuje reaktywny sygnał `schedule`, błąd `errorMessage` oraz stan pustej listy `empty`.
 *
 * ### Zasady działania:
 * - `loadRules()` pobiera listę reguł z API, mapuje na model widoku `SecurityScheduleRule` i aktualizuje sygnał `schedule`.
 * - `createRule()` wysyła nową regułę do API i po sukcesie automatycznie odświeża listę reguł.
 * - `toggleRuleActive()` wykonuje optymistyczną aktualizację stanu `active` w UI i wysyła PUT do API z obsługą wycofania zmian (rollback).
 * - `deleteRule()` wykonuje optymistyczne usunięcie reguły z UI i wysyła DELETE do API z obsługą wycofania zmian (rollback).
 * - Subskrybuje zdarzenia SSE `security:schedule_updated`, aktualizując listę reguł na żywo.
 */
@Injectable({
  providedIn: 'root',
})
export class SecurityScheduleService {
  /** Inject ApiConnectService do wykonywania żądań do backendu. */
  private api = inject(ApiConnectService);

  /** Inject HardwareStatusService do monitorowania stanu fizycznej płytki sterownika. */
  public hardwareStatusService = inject(HardwareStatusService);

  /** Inject SseService do subskrybowania zdarzeń SSE z backendu. */
  private sseService = inject(SseService);

  /**
   * Sygnał przechowujący listę zdefiniowanych reguł harmonogramu bezpieczeństwa.
   */
  public readonly schedule = signal<SecurityScheduleRule[]>([]);

  /**
   * Sygnał obliczeniowy informujący, czy lista reguł harmonogramu jest pusta.
   */
  public readonly empty = computed(() => this.schedule().length === 0);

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
   * Subskrybuje zdarzenia SSE dla domeny bezpieczeństwa (`security:schedule_updated`, `onDisconnect`, `onReconnect`).
   *
   * @returns {void}
   */
  public listenToSseUpdates(): void {
    this.sseService
      .onEvent<SecurityScheduleRuleItem[]>('security', 'schedule_updated')
      .subscribe((items) => {
        const mapped: SecurityScheduleRule[] = items.map((item) => ({
          id: item._id,
          name: item.name,
          days: item.days,
          startTime: item.startTime,
          endTime: item.endTime,
          sensors: item.sensors,
          active: item.active,
          createdAt: item.createdAt,
        }));
        this.schedule.set(mapped);
        this.errorMessage.set(null);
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

    this.sseService.onReconnect().subscribe(() => {
      this.loadRules();
    });
  }

  /**
   * Pobiera listę wszystkich reguł harmonogramu z API, mapuje je na `SecurityScheduleRule`
   * i aktualizuje sygnał `schedule`.
   *
   * @returns {void}
   */
  public loadRules(): void {
    this.getRules().subscribe({
      next: (items) => {
        const mapped: SecurityScheduleRule[] = items.map((item) => ({
          id: item._id,
          name: item.name,
          days: item.days,
          startTime: item.startTime,
          endTime: item.endTime,
          sensors: item.sensors,
          active: item.active,
          createdAt: item.createdAt,
        }));
        this.schedule.set(mapped);
        this.errorMessage.set(null);
      },
      error: (err: ApiError) => {
        console.error('Failed to load security schedule rules', err);
        this.errorMessage.set(err?.error ?? 'apiErrors.server');
      },
    });
  }

  /**
   * Tworzy nową regułę harmonogramu bezpieczeństwa w API i po sukcesie odświeża sygnał `schedule`.
   * Jeśli płytka sterownika jest offline, nowo utworzona reguła zostaje natychmiast dezaktywowana (`active: false`).
   *
   * @param {CreateSecurityScheduleRulePayload} payload Dane nowej reguły harmonogramu.
   * @returns {Observable<SecurityScheduleRuleItem>}
   */
  public createRule(
    payload: CreateSecurityScheduleRulePayload,
  ): Observable<SecurityScheduleRuleItem> {
    return this.postRule(payload).pipe(
      switchMap((createdRule) => {
        if (!this.hardwareStatusService.isBoardOnline()) {
          return this.putRuleActive(createdRule._id, false).pipe(
            map(() => ({ ...createdRule, active: false })),
            catchError(() => of(createdRule)),
          );
        }
        return of(createdRule);
      }),
      tap({
        next: () => {
          this.loadRules();
          this.errorMessage.set(null);
        },
        error: (err: ApiError) => {
          console.error('Failed to create security schedule rule', err);
          this.errorMessage.set(err?.error ?? 'apiErrors.server');
        },
      }),
    );
  }

  /**
   * Przełącza stan aktywności reguły z optymistyczną aktualizacją i rollbackiem w razie błędu.
   *
   * @param {string} id Identyfikator reguły.
   * @param {boolean} [active] Opcjonalny zadany stan aktywności.
   * @returns {void}
   */
  public toggleRuleActive(id: string, active?: boolean): void {
    if (!this.hardwareStatusService.isBoardOnline()) {
      return;
    }

    const previousRules = this.schedule();
    const currentRule = previousRules.find((r) => r.id === id);
    if (!currentRule) {
      return;
    }

    const targetActive = active !== undefined ? active : !currentRule.active;

    this.schedule.update((rules) =>
      rules.map((rule) => (rule.id === id ? { ...rule, active: targetActive } : rule)),
    );

    this.putRuleActive(id, targetActive).subscribe({
      next: () => {
        this.errorMessage.set(null);
      },
      error: (err: ApiError) => {
        console.error(`Failed to toggle active state for security rule ${id}`, err);
        this.schedule.set(previousRules);
        this.errorMessage.set(err?.error ?? 'apiErrors.server');
      },
    });
  }

  /**
   * Usuwa regułę harmonogramu z optymistycznym usunięciem w sygnale `schedule` i rollbackiem w razie błędu.
   *
   * @param {string} id Identyfikator usuwanej reguły.
   * @returns {void}
   */
  public deleteRule(id: string): void {
    const previousRules = this.schedule();

    this.schedule.update((rules) => rules.filter((rule) => rule.id !== id));

    this.deleteRuleApi(id).subscribe({
      next: () => {
        this.errorMessage.set(null);
      },
      error: (err: ApiError) => {
        console.error(`Failed to delete security schedule rule ${id}`, err);
        this.schedule.set(previousRules);
        this.errorMessage.set(err?.error ?? 'apiErrors.server');
      },
    });
  }

  /**
   * Pobiera surową listę reguł harmonogramu z endpointu `GET /api/security/rules`.
   *
   * @returns {Observable<SecurityScheduleRuleItem[]>}
   */
  public getRules(): Observable<SecurityScheduleRuleItem[]> {
    return this.api.get<SecurityScheduleRuleItem[]>('security/rules');
  }

  /**
   * Wysyła żądanie HTTP POST do endpointu `/api/security/rules`.
   *
   * @param {CreateSecurityScheduleRulePayload} payload Dane do utworzenia nowej reguły.
   * @returns {Observable<SecurityScheduleRuleItem>}
   */
  public postRule(
    payload: CreateSecurityScheduleRulePayload,
  ): Observable<SecurityScheduleRuleItem> {
    return this.api.post<SecurityScheduleRuleItem>('security/rules', payload);
  }

  /**
   * Wysyła żądanie HTTP PUT do endpointu `/api/security/rules/:id`.
   *
   * @param {string} id Identyfikator reguły.
   * @param {boolean} [active] Opcjonalna flaga stanu aktywności.
   * @returns {Observable<SecurityScheduleRuleItem>}
   */
  public putRuleActive(id: string, active?: boolean): Observable<SecurityScheduleRuleItem> {
    const body = typeof active === 'boolean' ? { active } : {};
    return this.api.put<SecurityScheduleRuleItem>(`security/rules/${id}`, body);
  }

  /**
   * Wysyła żądanie HTTP DELETE do endpointu `/api/security/rules/:id`.
   *
   * @param {string} id Identyfikator usuwanej reguły.
   * @returns {Observable<DeleteSecurityScheduleRuleResponse>}
   */
  public deleteRuleApi(id: string): Observable<DeleteSecurityScheduleRuleResponse> {
    return this.api.delete<DeleteSecurityScheduleRuleResponse>(`security/rules/${id}`);
  }
}
