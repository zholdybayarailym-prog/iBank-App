const BASE_URL = 'https://api.frankfurter.dev/v1';

export interface ExchangeRatesResponse {
  amount: number;
  base: string;
  date: string;
  rates: Record<string, number>;
}

export interface HistoricalRatesResponse {
  amount: number;
  base: string;
  start_date: string;
  end_date: string;
  rates: Record<string, Record<string, number>>;
}

// 1. Ағымдағы соңғы бағамдар
export const getLatestRates = async (baseCurrency: string = 'USD'): Promise<ExchangeRatesResponse> => {
  const response = await fetch(`${BASE_URL}/latest?base=${baseCurrency}`);
  if (!response.ok) {
    throw new Error('Валюта бағамдарын жүктеу сәтсіз аяқталды');
  }
  return await response.json();
};

// 2. Ағайыңыз жіберген тарихи кезең API-і (мысалы: /v1/2026-11-10..2026-11-23)
export const getHistoricalRates = async (
  startDate: string,
  endDate: string,
  baseCurrency: string = 'EUR',
  symbols: string = 'USD,GBP,JPY,CHF,CAD'
): Promise<HistoricalRatesResponse> => {
  const response = await fetch(
    `${BASE_URL}/${startDate}..${endDate}?base=${baseCurrency}&symbols=${symbols}`
  );
  if (!response.ok) {
    throw new Error('Тарихи бағамдарды жүктеу сәтсіз аяқталды');
  }
  return await response.json();
};