import { inject, Injectable, signal } from '@angular/core';
import { ApiError } from '@core/models/core.models';
import { ApiConnectService } from '@core/services/api/api-connect.service';
import { SseService } from '@core/services/sse/sse.service';
import { Observable } from 'rxjs';
import {
  ResetSecurityHistoryResponse,
  SecurityHistory,
  SecurityHistoryItem,
} from '@features/security/models/security.models';
import { SECURITY_NAMES_TRANSLATIONS } from '../security-control/security-control.service';

/**
 * Serwis odpowiedzialny za pobieranie, przetwarzanie i resetowanie historii zdarzeń bezpieczeństwa.
 *
 * Zarządza reaktywnym stanem historii za pomocą Angular Signals (`history`) oraz komunikatem błędu (`errorMessage`).
 *
 * ### Zasady działania:
 * - Przechowuje listę przetworzonych wpisów historii w sygnale `history`.
 * - `loadHistory()` pobiera listę zdarzeń z API, mapuje akcję oraz formatuje czas.
 * - `clearHistory()` usuwa historię w bazie przez API i natychmiast czyści lokalny sygnał `history`.
 * - Subskrybuje zdarzenia SSE `security:history_updated`, aktualizując historię na żywo.
 */
@Injectable({
  providedIn: 'root',
})
export class SecurityHistoryService {
  /** Inject ApiConnectService do wykonywania żądań do backendu. */
  private api = inject(ApiConnectService);

  /** Inject SseService do subskrybowania zdarzeń SSE z backendu. */
  private sseService = inject(SseService);

  /**
   * Sygnał przechowujący przetworzone wpisy historii bezpieczeństwa do wyświetlenia w widoku.
   */
  public readonly history = signal<SecurityHistory[]>([]);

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
   * Subskrybuje zdarzenia SSE `security:history_updated`, ponowne połączenie oraz rozłączenie.
   *
   * @returns {void}
   */
  public listenToSseUpdates(): void {
    this.sseService
      .onEvent<SecurityHistoryItem[]>('security', 'history_updated')
      .subscribe((items) => {
        this.history.set(this.mapHistoryItems(items));
        this.errorMessage.set(null);
      });

    this.sseService.onReconnect().subscribe(() => {
      this.loadHistory();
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

  /**
   * Pobiera historię zdarzeń bezpieczeństwa z API, mapuje ją na model widoku `SecurityHistory`
   * i aktualizuje sygnał `history`.
   *
   * @param {number} [limit=20] Opcjonalna maksymalna liczba wpisów do pobrania (domyślnie 20).
   * @returns {void}
   */
  public loadHistory(limit = 20): void {
    this.getHistory(limit).subscribe({
      next: (items) => {
        this.history.set(this.mapHistoryItems(items));
        this.errorMessage.set(null);
      },
      error: (err: ApiError) => {
        console.error('Failed to load security history', err);
        this.errorMessage.set(err?.error ?? 'apiErrors.server');
      },
    });
  }

  /**
   * Mapuje surowe wpisy historii z API na model widoku `SecurityHistory`.
   *
   * @param {SecurityHistoryItem[]} items Lista wpisów z API.
   * @returns {SecurityHistory[]} Przetworzona lista wpisów historii.
   */
  private mapHistoryItems(items: SecurityHistoryItem[]): SecurityHistory[] {
    return items.map((item) => ({
      id: item._id,
      name: SECURITY_NAMES_TRANSLATIONS[item.name] || item.name,
      action: item.state === 1 ? 'ON' : 'OFF',
      time: new Date(item.createdAt).toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      }),
      user: item.userId?.userName || 'System',
    }));
  }

  /**
   * Usuwa całą historię zdarzeń bezpieczeństwa przez API i czyści lokalny sygnał `history`.
   *
   * @returns {void}
   */
  public clearHistory(): void {
    this.resetHistory().subscribe({
      next: () => {
        this.history.set([]);
        this.errorMessage.set(null);
      },
      error: (err: ApiError) => {
        console.error('Failed to reset security history', err);
        this.errorMessage.set(err?.error ?? 'apiErrors.server');
      },
    });
  }

  /**
   * Pobiera surową historię zdarzeń bezpieczeństwa z API jako Observable.
   *
   * @param {number} [limit] Opcjonalna maksymalna liczba zwracanych wpisów historii.
   * @returns {Observable<SecurityHistoryItem[]>}
   */
  public getHistory(limit?: number): Observable<SecurityHistoryItem[]> {
    const options = limit ? { params: { limit: limit.toString() } } : {};
    return this.api.get<SecurityHistoryItem[]>('security/history', options);
  }

  /**
   * Wysyła żądanie HTTP DELETE do API w celu usunięcia całej historii zdarzeń bezpieczeństwa.
   *
   * @returns {Observable<ResetSecurityHistoryResponse>}
   */
  public resetHistory(): Observable<ResetSecurityHistoryResponse> {
    return this.api.delete<ResetSecurityHistoryResponse>('security/history/reset');
  }
}
