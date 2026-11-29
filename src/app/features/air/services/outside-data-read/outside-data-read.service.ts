import { Injectable, inject, signal, computed } from '@angular/core';
import { ApiConnectService } from '@core/services/api/api-connect.service';
import { SseService } from '@core/services/sse/sse.service';
import {
  WeatherCurrent,
  WeatherForecast,
  WeatherForecastItem,
  WeatherUpdatedEvent,
} from '@features/air/models/air.models';
import { Observable, forkJoin } from 'rxjs';
import { ApiError } from '@core/models/core.models';

/**
 * Serwis odpowiedzialny za pobieranie i przechowywanie danych o pogodzie zewnętrznej w aplikacji.
 *
 * ### Zasady działania:
 * - Pobiera równolegle bieżącą pogodę (`GET /api/weather/current`) oraz prognozę (`GET /api/weather/forecast`).
 * - Udostępnia reaktywne sygnały `currentWeather`, `weatherForecast`, `forecastItems` oraz `errorMessage`.
 * - Reaguje na utratę i przywrócenie połączenia SSE, synchronizując stan nakładki błędu.
 */
@Injectable({
  providedIn: 'root',
})
export class OutsideDataReadService {
  /** Inject ApiConnectService do wykonywania żądań do backendu. */
  private api = inject(ApiConnectService);

  /** Inject SseService do subskrybowania zdarzeń SSE z backendu. */
  private sseService = inject(SseService);

  /**
   * Sygnał przechowujący bieżące dane pogodowe pobrane z API.
   * @type {signal<WeatherCurrent | null>}
   */
  public readonly currentWeather = signal<WeatherCurrent | null>(null);

  /**
   * Sygnał przechowujący prognozę pogody pobraną z API.
   * @type {signal<WeatherForecast | null>}
   */
  public readonly weatherForecast = signal<WeatherForecast | null>(null);

  /**
   * Klucz błędu translacji i18n otrzymany z API/interceptora (lub null w przypadku braku błędu).
   * @type {signal<string | null>}
   */
  public readonly errorMessage = signal<string | null>(null);

  /**
   * Sygnał obliczeniowy zwracający tablicę 4 najbliższych slotów prognozy pogody.
   * @type {computed}
   */
  public readonly forecastItems = computed<WeatherForecastItem[]>(
    () => this.weatherForecast()?.items ?? [],
  );

  /**
   * @constructor
   */
  constructor() {
    this.listenToSseUpdates();
  }

  /**
   * Wysyła żądanie HTTP GET do API w celu pobrania bieżącej pogody.
   *
   * @returns {Observable<WeatherCurrent>}
   */
  public readCurrentWeather(): Observable<WeatherCurrent> {
    return this.api.get<WeatherCurrent>('weather/current');
  }

  /**
   * Wysyła żądanie HTTP GET do API w celu pobrania prognozy pogody na 4 najbliższe sloty.
   *
   * @returns {Observable<WeatherForecast>}
   */
  public readWeatherForecast(): Observable<WeatherForecast> {
    return this.api.get<WeatherForecast>('weather/forecast');
  }

  /**
   * Wysyła równoległe żądania do API w celu pobrania bieżącej pogody i prognozy pogody.
   *
   * @returns {void}
   */
  public loadOutsideData(): void {
    forkJoin({
      currentWeather: this.readCurrentWeather(),
      weatherForecast: this.readWeatherForecast(),
    }).subscribe({
      next: ({ currentWeather, weatherForecast }) => {
        this.currentWeather.set(currentWeather);
        this.weatherForecast.set(weatherForecast);
        this.errorMessage.set(null);
      },
      error: (err: ApiError) => {
        console.error('Failed to load outside weather data', err);
        this.errorMessage.set(err?.error ?? 'apiErrors.server');
      },
    });
  }

  /**
   * Subskrybuje zdarzenia rozgłaszania pogody oraz utraty i przywrócenia połączenia SSE.
   *
   * @returns {void}
   */
  public listenToSseUpdates(): void {
    this.sseService.onEvent<WeatherUpdatedEvent>('air', 'weather_updated').subscribe((data) => {
      if (data?.current && data?.forecast) {
        this.currentWeather.set(data.current);
        this.weatherForecast.set(data.forecast);
        this.errorMessage.set(null);
      }
    });

    this.sseService.onReconnect().subscribe(() => {
      this.loadOutsideData();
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
