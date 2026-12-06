import { Injectable, inject, signal, computed } from '@angular/core';
import { ApiConnectService } from '@core/services/api/api-connect.service';
import { ApiError } from '@core/models/core.models';
import { Observable, tap, switchMap, map, catchError, of } from 'rxjs';
import { HardwareStatusService } from '@core/services/hardware-status/hardware-status.service';
import { SseService } from '@core/services/sse/sse.service';
import {
  LightScheduleRule,
  LightScheduleRuleItem,
  CreateScheduleRulePayload,
  DeleteScheduleRuleResponse,
} from '@features/lights/models/lights.models';

/**
 * Serwis odpowiedzialny za zarządzanie regułami harmonogramu oświetlenia w systemie SolidHome.
 *
 * Utrzymuje reaktywny sygnał `schedule` z listą zdefiniowanych reguł oświetlenia,
 * błąd `errorMessage` oraz stan pustej listy `empty`.
 *
 * ### Zasady działania:
 * - `loadRules()` pobiera listę reguł z API, mapuje na model widoku `LightScheduleRule` i aktualizuje sygnał `schedule`.
 * - `createRule()` wysyła nową regułę do API i po sukcesie automatycznie odświeża listę reguł.
 * - `toggleRuleActive()` wykonuje optymistyczną aktualizację stanu `active` w UI i wysyła PUT do API z obsługą wycofania zmian (rollback).
 * - `deleteRule()` wykonuje optymistyczne usunięcie reguły z UI i wysyła DELETE do API z obsługą wycofania zmian (rollback).
 * - Udostępnia również niskopoziomowe metody `getRules()`, `postRule()`, `putRuleActive()` oraz `deleteRuleApi()` zwracające `Observable`.
 */
@Injectable({
  providedIn: 'root',
})
export class LightsScheduleService {
  /** Inject ApiConnectService do wykonywania żądań do backendu. */
  private api = inject(ApiConnectService);

  /** Inject HardwareStatusService do monitorowania stanu fizycznej płytki sterownika. */
  public hardwareStatusService = inject(HardwareStatusService);

  /** Inject SseService do synchronizacji stanu połączenia z backendem. */
  private sseService = inject(SseService);

  /**
   * Sygnał przechowujący wpisy harmonogramu zmian świateł do wyświetlenia w widoku.
   * @type {signal}
   */
  public readonly schedule = signal<LightScheduleRule[]>([]);

  /**
   * Sygnał obliczeniowy informujący, czy lista reguł harmonogramu jest pusta.
   * @type {computed<boolean>}
   */
  public readonly empty = computed(() => this.schedule().length === 0);

  /**
   * Klucz błędu translacji i18n otrzymany z API/interceptora.
   * @type {signal<string | null>}
   */
  public readonly errorMessage = signal<string | null>(null);

  /**
   * @constructor
   */
  constructor() {
    this.listenToSseUpdates();
  }

  /**
   * Subskrybuje zdarzenia SSE `lights:schedule_updated` oraz utratę/przywrócenie połączenia SSE.
   *
   * @returns {void}
   */
  public listenToSseUpdates(): void {
    this.sseService
      .onEvent<LightScheduleRuleItem[]>('lights', 'schedule_updated')
      .subscribe((items) => {
        const mapped: LightScheduleRule[] = items.map((item) => ({
          id: item._id,
          name: item.name,
          days: item.days,
          startTime: item.startTime,
          endTime: item.endTime,
          rooms: item.rooms,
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
   * Pobiera listę wszystkich reguł harmonogramu z API, mapuje je na model widoku `LightScheduleRule`
   * i aktualizuje sygnał `schedule`.
   *
   * @returns {void}
   */
  public loadRules(): void {
    this.getRules().subscribe({
      next: (items) => {
        const mapped: LightScheduleRule[] = items.map((item) => ({
          id: item._id,
          name: item.name,
          days: item.days,
          startTime: item.startTime,
          endTime: item.endTime,
          rooms: item.rooms,
          active: item.active,
          createdAt: item.createdAt,
        }));
        this.schedule.set(mapped);
        this.errorMessage.set(null);
      },
      error: (err: ApiError) => {
        console.error('Failed to load schedule rules', err);
        this.errorMessage.set(err?.error ?? 'apiErrors.server');
      },
    });
  }

  /**
   * Tworzy nową regułę harmonogramu oświetlenia w API i po sukcesie odświeża sygnał `schedule`.
   * Jeśli płytka sterownika jest offline, nowo utworzona reguła zostaje natychmiast dezaktywowana (active: false).
   *
   * @param {CreateScheduleRulePayload} payload Dane nowej reguły harmonogramu.
   * @returns {Observable<LightScheduleRuleItem>} Obserwowalny obiekt zawierający utworzoną regułę.
   */
  public createRule(payload: CreateScheduleRulePayload): Observable<LightScheduleRuleItem> {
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
          console.error('Failed to create schedule rule', err);
          this.errorMessage.set(err?.error ?? 'apiErrors.server');
        },
      }),
    );
  }

  /**
   * Przełącza stan aktywności reguły z optymistyczną aktualizacją w sygnale `schedule` i rollbackiem w razie błędu.
   * Jeśli płytka sterownika jest offline, operacja przełączenia zostaje zablokowana.
   *
   * @param {string} id Identyfikator reguły.
   * @param {boolean} [active] Opcjonalny zadany stan aktywności (jeśli brak, odwraca obecny stan).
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
        console.error(`Failed to toggle active state for rule ${id}`, err);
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
        console.error(`Failed to delete schedule rule ${id}`, err);
        this.schedule.set(previousRules);
        this.errorMessage.set(err?.error ?? 'apiErrors.server');
      },
    });
  }

  /**
   * Pobiera surową listę reguł harmonogramu z endpointu GET /api/lights/rules jako Observable.
   *
   * @returns {Observable<LightScheduleRuleItem[]>}
   */
  public getRules(): Observable<LightScheduleRuleItem[]> {
    return this.api.get<LightScheduleRuleItem[]>('lights/rules');
  }

  /**
   * Wysyła żądanie HTTP POST do endpointu /api/lights/rules w celu dodania nowej reguły.
   *
   * @param {CreateScheduleRulePayload} payload Dane do utworzenia nowej reguły.
   * @returns {Observable<LightScheduleRuleItem>}
   */
  public postRule(payload: CreateScheduleRulePayload): Observable<LightScheduleRuleItem> {
    return this.api.post<LightScheduleRuleItem>('lights/rules', payload);
  }

  /**
   * Wysyła żądanie HTTP PUT do endpointu /api/lights/rules/:id w celu aktualizacji statusu aktywności reguły.
   *
   * @param {string} id Identyfikator reguły.
   * @param {boolean} [active] Opcjonalna flaga stanu aktywności.
   * @returns {Observable<LightScheduleRuleItem>}
   */
  public putRuleActive(id: string, active?: boolean): Observable<LightScheduleRuleItem> {
    const body = typeof active === 'boolean' ? { active } : {};
    return this.api.put<LightScheduleRuleItem>(`lights/rules/${id}`, body);
  }

  /**
   * Wysyła żądanie HTTP DELETE do endpointu /api/lights/rules/:id w celu usunięcia reguły.
   *
   * @param {string} id Identyfikator usuwanej reguły.
   * @returns {Observable<DeleteScheduleRuleResponse>}
   */
  public deleteRuleApi(id: string): Observable<DeleteScheduleRuleResponse> {
    return this.api.delete<DeleteScheduleRuleResponse>(`lights/rules/${id}`);
  }
}
