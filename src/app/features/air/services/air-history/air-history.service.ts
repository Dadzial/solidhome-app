import { Injectable, inject, signal } from '@angular/core';
import { ApiConnectService } from '@core/services/api/api-connect.service';
import { SseService } from '@core/services/sse/sse.service';
import { ApiError } from '@core/models/core.models';
import { Observable } from 'rxjs';
import {
  AirTimeframe,
  AirMetric,
  AirHistoryData,
  AirMeasurement,
  ClearAirHistoryResponse,
} from '@features/air/models/air.models';
import { HttpParams } from '@angular/common/http';

/**
 * Serwis odpowiedzialny za pobieranie i zarządzanie historią pomiarów powietrza w systemie SolidHome.
 *
 * ### Zasady działania:
 * - Utrzymuje reaktywny sygnał `historyData` zawierający zagregowane dane dla wykresów
 *   temperatury, wilgotności oraz ciśnienia.
 * - Zapamiętuje aktywne filtry okresu czasu (`currentTimeframe`) oraz metryki (`currentMetric`).
 * - Subskrybuje zdarzenia SSE `air:air_updated` oraz `air:history_cleared`, aktualizując widok na żywo.
 */
@Injectable({
  providedIn: 'root',
})
export class AirHistoryService {
  /** Inject ApiConnectService do wykonywania żądań do backendu. */
  private api = inject(ApiConnectService);

  /** Inject SseService do odbierania aktualizacji statystyk powietrza na żywo przez SSE. */
  private sseService = inject(SseService);

  /**
   * Sygnał przechowujący bieżące dane powietrza pobrane z API.
   * @type {signal<AirHistoryData | null>}
   */
  public readonly historyData = signal<AirHistoryData | null>(null);

  /** Bieżący aktywny filtr okresu czasu */
  public readonly currentTimeframe = signal<AirTimeframe>('today');

  /** Bieżący aktywny filtr metryki */
  public readonly currentMetric = signal<AirMetric>('temperature');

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
   * Subskrybuje zdarzenia SSE dla domeny powietrza (`air_updated`, `history_cleared`)
   * oraz obsługuje utratę połączenia SSE.
   * Dla widoku `today` bezpośrednio aktualizuje sygnał `historyData` bez zapytania HTTP.
   *
   * @returns {void}
   */
  public listenToSseUpdates(): void {
    this.sseService.onEvent<AirMeasurement>('air', 'air_updated').subscribe((measurement) => {
      if (this.currentTimeframe() !== 'today') {
        return;
      }

      const currentData = this.historyData();
      if (!currentData) {
        this.loadAirHistory();
        return;
      }

      const date = measurement.createdAt ? new Date(measurement.createdAt) : new Date();
      const timeLabel = `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
      const lastIndex = currentData.categories.length - 1;

      if (lastIndex >= 0 && currentData.categories[lastIndex] === timeLabel) {
        const temperature = [...currentData.temperature];
        const humidity = [...currentData.humidity];
        const pressure = [...currentData.pressure];
        temperature[lastIndex] = measurement.temperature;
        humidity[lastIndex] = measurement.humidity;
        pressure[lastIndex] = measurement.pressure;

        this.historyData.set({
          ...currentData,
          temperature,
          humidity,
          pressure,
        });
      } else {
        this.historyData.set({
          ...currentData,
          categories: [...currentData.categories, timeLabel].slice(-60),
          temperature: [...currentData.temperature, measurement.temperature].slice(-60),
          humidity: [...currentData.humidity, measurement.humidity].slice(-60),
          pressure: [...currentData.pressure, measurement.pressure].slice(-60),
        });
      }
      this.errorMessage.set(null);
    });

    this.sseService.onEvent<{ deletedCount: number }>('air', 'history_cleared').subscribe(() => {
      this.historyData.set({
        timeframe: this.currentTimeframe(),
        categories: [],
        temperature: [],
        humidity: [],
        pressure: [],
      });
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
  }

  /**
   * Pobiera historię pomiarów powietrza z API i aktualizuje sygnał `historyData`.
   * Jeśli parametr `timeframe` nie zostanie przekazany, używa bieżącego zapamiętanego filtru.
   *
   * @param {AirTimeframe} [timeframe] Wybrany przedział czasu ('today', 'week', 'month').
   * @returns {void}
   */
  public loadAirHistory(timeframe?: AirTimeframe): void {
    const tf = timeframe ?? this.currentTimeframe();
    this.currentTimeframe.set(tf);

    this.getAirHistory(tf).subscribe({
      next: (data) => {
        this.historyData.set(data);
        this.errorMessage.set(null);
      },
      error: (err: ApiError) => {
        console.error('Failed to load air history', err);
        this.errorMessage.set(err?.error ?? 'apiErrors.server');
      },
    });
  }

  /**
   * Pobiera historię pomiarów powietrza z endpointu GET /api/air/history jako Observable.
   *
   * @param {AirTimeframe} [timeframe='today'] Wybrany przedział czasu ('today', 'week', 'month').
   * @returns {Observable<AirHistoryData>}
   */
  public getAirHistory(timeframe: AirTimeframe = 'today'): Observable<AirHistoryData> {
    const params = new HttpParams().set('timeframe', timeframe);

    return this.api.get<AirHistoryData>('air/history', { params });
  }

  /**
   * Czyści historię pomiarów powietrza z endpointu DELETE /api/air/history/clear
   * i zwraca Observable.
   *
   * @returns {Observable<ClearAirHistoryResponse>}
   */
  public clearAirHistory(): Observable<ClearAirHistoryResponse> {
    return this.api.delete<ClearAirHistoryResponse>('air/history/clear');
  }
}
