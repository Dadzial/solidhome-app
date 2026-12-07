import { inject, Injectable, signal } from '@angular/core';
import { ApiConnectService } from '@core/services/api/api-connect.service';
import { SseService } from '@core/services/sse/sse.service';
import { Observable } from 'rxjs';
import {
  EntranceHistory,
  EntranceHistoryItem,
  ResetEntranceHistoryResponse,
} from '@features/entrances/models/entrances.models';
import { ENTRANCES_NAMES_TRANSLATIONS } from '../entrances-control/entrances-control.service';

/**
 * Serwis odpowiedzialny za pobieranie, przetwarzanie i resetowanie historii zmian stanu wejść.
 *
 * Zarządza reaktywnym stanem historii za pomocą Angular Signals (`history`).
 *
 * ### Zasady działania:
 * - Przechowuje listę przetworzonych wpisów historii w sygnale `history`.
 * - `loadHistory()` pobiera listę zdarzeń z API, mapuje akcję oraz formatuje czas.
 * - `clearHistory()` usuwa historię w bazie przez API i natychmiast czyści lokalny sygnał `history`.
 * - Subskrybuje zdarzenia SSE `entrances:history_updated`, aktualizując historię na żywo.
 * - Udostępnia również niskopoziomowe metody `getHistory()` oraz `resetHistory()` zwracające `Observable`.
 */
@Injectable({
  providedIn: 'root',
})
export class EntrancesHistoryService {
  /** Inject ApiConnectService do wykonywania żądań do backendu. */
  private api = inject(ApiConnectService);

  /** Inject SseService do subskrybowania zdarzeń SSE z backendu. */
  private sseService = inject(SseService);

  /**
   * Sygnał przechowujący przetworzone wpisy historii zmian wejść do wyświetlenia w widoku.
   */
  public readonly history = signal<EntranceHistory[]>([]);

  /**
   * @constructor
   */
  constructor() {
    this.listenToSseUpdates();
  }

  /**
   * Subskrybuje zdarzenia SSE `entrances:history_updated` i aktualizuje sygnał `history` na żywo
   * (zarówno przy nowych wpisach, jak i po wyczyszczeniu historii na innym urządzeniu).
   *
   * @returns {void}
   */
  public listenToSseUpdates(): void {
    this.sseService
      .onEvent<EntranceHistoryItem[]>('entrances', 'history_updated')
      .subscribe((items) => {
        this.history.set(this.mapHistoryItems(items));
      });
  }

  /**
   * Pobiera historię zmian wejść z API, mapuje ją na model widoku `EntranceHistory`
   * i aktualizuje sygnał `history`.
   *
   * Czas zdarzenia jest formatowany do formatu `HH:MM`.
   * Gdy użytkownik jest nieznany, wyświetlana jest wartość domyślna `'System'`.
   *
   * @param {number} [limit=20] Opcjonalna maksymalna liczba wpisów do pobrania (domyślnie 20).
   * @returns {void}
   */
  public loadHistory(limit = 20): void {
    this.getHistory(limit).subscribe({
      next: (items) => {
        this.history.set(this.mapHistoryItems(items));
      },
      error: (err) => {
        console.error('Failed to load entrances history', err);
      },
    });
  }

  /**
   * Mapuje surowe wpisy historii z API na model widoku `EntranceHistory`.
   *
   * @param {EntranceHistoryItem[]} items Lista wpisów z API.
   * @returns {EntranceHistory[]} Przetworzona lista wpisów historii.
   */
  private mapHistoryItems(items: EntranceHistoryItem[]): EntranceHistory[] {
    return items.map((item) => ({
      id: item._id,
      name: ENTRANCES_NAMES_TRANSLATIONS[item.name] || item.name,
      action: item.state === 1 ? 'OPEN' : 'CLOSE',
      time: new Date(item.createdAt).toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      }),
      user: item.userId?.userName || 'System',
    }));
  }

  /**
   * Usuwa całą historię zmian wejść przez API i czyści lokalny sygnał `history`.
   *
   * @returns {void}
   */
  public clearHistory(): void {
    this.resetHistory().subscribe({
      next: () => {
        this.history.set([]);
      },
      error: (err) => {
        console.error('Failed to reset entrances history', err);
      },
    });
  }

  /**
   * Pobiera surową historię zmian stanu wejść z API jako Observable.
   *
   * @param {number} [limit] Opcjonalna maksymalna liczba zwracanych wpisów historii.
   * @returns {Observable<EntranceHistoryItem[]>} Obserwowalny obiekt zawierający listę wpisów historii.
   */
  public getHistory(limit?: number): Observable<EntranceHistoryItem[]> {
    const options = limit ? { params: { limit: limit.toString() } } : {};
    return this.api.get<EntranceHistoryItem[]>('entrances/history', options);
  }

  /**
   * Wysyła żądanie HTTP DELETE do API w celu usunięcia całej historii zmian wejść.
   *
   * @returns {Observable<ResetEntranceHistoryResponse>} Obserwowalny obiekt zawierający odpowiedź z liczbą usuniętych wpisów.
   */
  public resetHistory(): Observable<ResetEntranceHistoryResponse> {
    return this.api.delete<ResetEntranceHistoryResponse>('entrances/history/reset');
  }
}
