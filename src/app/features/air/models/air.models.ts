/**
 * Odpowiedz zawierająca pomiar powietrza
 *
 * @interface AirMeasurement
 * @property _id Opcjonalny identyfikator pomiaru w bazie danych.
 * @property temperature Temperatura powietrza w stopniach Celsjusza.
 * @property humidity Wilgotność powietrza w procentach.
 * @property pressure Ciśnienie atmosferyczne w hPa.
 * @property createdAt Opcjonalna data i czas utworzenia pomiaru w formacie ISO 8601.
 */
export interface AirMeasurement {
  _id?: string;
  temperature: number;
  humidity: number;
  pressure: number;
  createdAt?: string;
}

/**
 * Odpowiedź zawierająca aktualne dane pogodowe
 *
 * @interface WeatherCurrent
 * @property temperature Temperatura powietrza w stopniach Celsjusza.
 * @property feelsLike Temperatura odczuwalna w stopniach Celsjusza.
 * @property humidity Wilgotność powietrza w procentach.
 * @property pressure Ciśnienie atmosferyczne w hPa.
 * @property windSpeed Prędkość wiatru w m/s.
 * @property clouds Zachmurzenie w procentach.
 * @property condition Ogólna kondycja pogodowa (np. "Clear", "Clouds").
 * @property description Szczegółowy opis warunków pogodowych (np. "clear sky").
 * @property icon Kod ikony reprezentującej warunki pogodowe.
 * @property updatedAt Data i czas ostatniej aktualizacji danych pogodowych w formacie ISO 8601.
 */
export interface WeatherCurrent {
  temperature: number;
  feelsLike: number;
  humidity: number;
  pressure: number;
  windSpeed: number;
  clouds: number;
  condition: string;
  description: string;
  icon: string;
  updatedAt: string;
}

/**
 * Pojedynczy slot prognozy pogody (co 3 godziny).
 *
 * @interface WeatherForecastItem
 * @property timestamp Znacznik czasu w formacie UNIX (sekundy od 1970-01-01).
 * @property dateTime Data i czas prognozy w formacie ISO 8601.
 * @property temperature Temperatura powietrza w stopniach Celsjusza.
 * @property condition Ogólna kondycja pogodowa (np. "Clear", "Clouds").
 * @property icon Kod ikony reprezentującej warunki pogodowe.
 */
export interface WeatherForecastItem {
  timestamp: number;
  dateTime: string;
  temperature: number;
  condition: string;
  icon: string;
}

/**
 * Prognoza pogody (4 najbliższe sloty) z endpointu GET /api/weather/forecast.
 *
 * @interface WeatherForecast
 * @property items Tablica obiektów typu WeatherForecastItem reprezentujących prognozę pogody dla kolejnych 4 slotów co 3 godziny.
 * @property updatedAt Data i czas ostatniej aktualizacji prognozy pogody w formacie ISO 8601.
 */
export interface WeatherForecast {
  items: WeatherForecastItem[];
  updatedAt: string;
}

/**
 * Zdarzenie rozgłoszenia aktualizacji pogody przez SSE (air:weather_updated).
 *
 * @interface WeatherUpdatedEvent
 * @property current Aktualne dane pogodowe.
 * @property forecast Prognoza pogody na najbliższe sloty.
 */
export interface WeatherUpdatedEvent {
  current: WeatherCurrent;
  forecast: WeatherForecast;
}

/**
 * Opcje okresu dla historii pomiarów powietrza.
 */
export type AirTimeframe = 'today' | 'week' | 'month';

/**
 * Dostępne parametry (metryki) jakości powietrza wyświetlane na wykresie.
 */
export type AirMetric = 'temperature' | 'humidity' | 'pressure';

/**
 * Model danych historii pomiarów powietrza zwracany przez endpoint GET /api/air/history.
 *
 * @interface AirHistoryData
 * @property timeframe Wybrany przedział czasu ('today', 'week', 'month').
 * @property categories Etykiety osi X wykresu (godziny 'HH:mm', dni tygodnia lub tygodnie miesiąca).
 * @property temperature Zagregowane wartości temperatury (°C) dla kolejnych kategorii.
 * @property humidity Zagregowane wartości wilgotności (%) dla kolejnych kategorii.
 * @property pressure Zagregowane wartości ciśnienia (hPa) dla kolejnych kategorii.
 */
export interface AirHistoryData {
  timeframe: AirTimeframe;
  categories: string[];
  temperature: (number | null)[];
  humidity: (number | null)[];
  pressure: (number | null)[];
}

/**
 * Odpowiedź serwera po pomyślnym wyczyszczeniu historii pomiarów powietrza.
 *
 * @interface ClearAirHistoryResponse
 * @property message Komunikat potwierdzający operację (np. 'History cleared successfully').
 * @property deletedCount Liczba usuniętych rekordów z bazy danych.
 */
export interface ClearAirHistoryResponse {
  message: string;
  deletedCount: number;
}

