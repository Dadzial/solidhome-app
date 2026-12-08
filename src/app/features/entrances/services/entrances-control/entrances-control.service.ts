import { Injectable, inject, signal } from '@angular/core';
import { ApiConnectService } from '@core/services/api/api-connect.service';
import { ApiError } from '@core/models/core.models';
import { Observable } from 'rxjs';
import {
  Entrance,
  EntranceItem,
  EntranceUpdatedEvent,
} from '@features/entrances/models/entrances.models';
import { SseService } from '@core/services/sse/sse.service';
import { HardwareStatusService } from '@core/services/hardware-status/hardware-status.service';
import { EntrancesHistoryService } from '../entrances-history/entrances-history.service';

/**
 * Słownik mapujący identyfikatory wejść (klucze API) na klucze i18n tłumaczeń nazw wejść.
 * Używany podczas mapowania danych wejść oraz historii z API na modele widoku.
 * @type {Record<string, string>}
 */
export const ENTRANCES_NAMES_TRANSLATIONS: Record<string, string> = {
  garage_gate: 'entrances.names.garageGate',
};

/**
 * Serwis odpowiedzialny za pobieranie i aktualizację stanu wejść (bram i drzwi) w aplikacji.
 *
 * Zarządza reaktywnym stanem wejść (`entrances`) oraz komunikatem błędu (`errorMessage`).
 *
 * ### Zasady działania:
 * - Przechowuje listę wejść pobraną z API w sygnale `entrances`.
 * - `loadEntrances()` pobiera aktualny stan z API i synchronizuje sygnał `entrances`.
 * - `toggleEntrance()` wykonuje optymistyczną aktualizację (optimistic update) w UI i wysyła POST do API.
 *   W razie błędu wycofuje zmianę (rollback) i ustawia `errorMessage`.
 * - Subskrybuje zdarzenia SSE `entrances:entrance_updated`, aktualizując stan wejść na żywo.
 */
@Injectable({
  providedIn: 'root',
})
export class EntrancesControlService {
  /** Inject ApiConnectService do wykonywania żądań do backendu. */
  private api = inject(ApiConnectService);

  /** Inject SseService do subskrybowania zdarzeń SSE z backendu. */
  private sseService = inject(SseService);

  /** Inject HardwareStatusService do monitorowania stanu fizycznej płytki sterownika. */
  public hardwareStatusService = inject(HardwareStatusService);

  /** Inject EntrancesHistoryService do automatycznego odświeżania historii po akcjach użytkownika. */
  private entrancesHistoryService = inject(EntrancesHistoryService);

  /**
   * Sygnał przechowujący listę wejść z aktualnym stanem.
   */
  public readonly entrances = signal<Entrance[]>([]);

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
   * Pobiera aktualny stan wszystkich wejść z API i aktualizuje sygnał `entrances`.
   *
   * @returns {void}
   */
  public loadEntrances(): void {
    this.getStatus().subscribe({
      next: (items) => {
        const mapped: Entrance[] = items.map((item) => ({
          id: item.name,
          name: ENTRANCES_NAMES_TRANSLATIONS[item.name] || item.name,
          open: item.state === 1,
        }));
        this.entrances.set(mapped);
        this.errorMessage.set(null);
      },
      error: (err: ApiError) => {
        console.error('Failed to load initial entrances status', err);
        this.errorMessage.set(err?.error ?? 'apiErrors.server');
      },
    });
  }

  /**
   * Przełącza stan pojedynczego wejścia z optymistyczną aktualizacją UI i rollbackiem w razie błędu.
   *
   * @param {string} id Identyfikator (nazwa) wejścia do przełączenia (np. `'garage_gate'`).
   * @returns {void}
   */
  public toggleEntrance(id: string): void {
    if (!this.hardwareStatusService.isBoardOnline()) {
      return;
    }

    this.entrances.update((entrances) =>
      entrances.map((e) => (e.id === id ? { ...e, open: !e.open } : e)),
    );
    const newState = this.entrances().find((e) => e.id === id)?.open ?? false;

    this.updateStatus(id, newState).subscribe({
      next: () => {
        this.errorMessage.set(null);
        this.entrancesHistoryService.loadHistory();
      },
      error: (err: ApiError) => {
        console.error('Failed to update entrance status', err);
        this.entrances.update((entrances) =>
          entrances.map((e) => (e.id === id ? { ...e, open: !newState } : e)),
        );
        this.errorMessage.set(err?.error ?? 'apiErrors.server');
      },
    });
  }

  /**
   * Pobiera aktualny stan wszystkich wejść z API jako Observable.
   *
   * @returns {Observable<EntranceItem[]>} Obserwowalny obiekt zawierający listę wejść z ich aktualnym stanem.
   */
  public getStatus(): Observable<EntranceItem[]> {
    return this.api.get<EntranceItem[]>('entrances/status/app');
  }

  /**
   * Wysyła żądanie HTTP POST do API w celu aktualizacji stanu wybranego wejścia.
   *
   * @param {string} name Identyfikator (nazwa) wejścia do zaktualizowania (np. `'garage_gate'`).
   * @param {boolean} state Nowy stan wejścia: `true` — otwórz, `false` — zamknij.
   * @returns {Observable<EntranceItem>} Obserwowalny obiekt zawierający zaktualizowane dane wejścia.
   */
  public updateStatus(name: string, state: boolean): Observable<EntranceItem> {
    const payload = {
      name,
      state: state ? 1 : 0,
    };
    return this.api.post<EntranceItem>('entrances/update', payload);
  }

  /**
   * Subskrybuje zdarzenia SSE dla domeny wejść i na bieżąco aktualizuje stan w sygnale `entrances`.
   * Po ponownym nawiązaniu połączenia SSE automatycznie resynchronizuje stan wejść.
   *
   * @returns {void}
   */
  public listenToSseUpdates(): void {
    this.sseService
      .onEvent<EntranceUpdatedEvent>('entrances', 'entrance_updated')
      .subscribe((event) => {
        this.entrances.update((currentEntrances) =>
          currentEntrances.map((entrance) =>
            entrance.id === event.name ? { ...entrance, open: Boolean(event.state) } : entrance,
          ),
        );
        this.entrancesHistoryService.loadHistory();
      });

    this.sseService.onReconnect().subscribe(() => {
      this.loadEntrances();
      this.entrancesHistoryService.loadHistory();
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
