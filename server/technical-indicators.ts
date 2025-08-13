// Technical indicator calculations for crypto screener
export interface PriceData {
  timestamp: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface TechnicalIndicators {
  rsi: number;
  macd: number;
  macdSignal: number;
  ma20: number;
  ma50: number;
  ma200: number;
  bollingerUpper: number;
  bollingerLower: number;
}

// Simple Moving Average
export function calculateSMA(prices: number[], period: number): number {
  if (prices.length < period) return prices[prices.length - 1] || 0;
  const sum = prices.slice(-period).reduce((a, b) => a + b, 0);
  return sum / period;
}

// Exponential Moving Average
export function calculateEMA(prices: number[], period: number): number {
  if (prices.length === 0) return 0;
  if (prices.length < period) return prices[prices.length - 1];
  
  const multiplier = 2 / (period + 1);
  let ema = prices[0];
  
  for (let i = 1; i < prices.length; i++) {
    ema = (prices[i] * multiplier) + (ema * (1 - multiplier));
  }
  
  return ema;
}

// RSI (Relative Strength Index)
export function calculateRSI(prices: number[], period: number = 14): number {
  if (prices.length < period + 1) return 50; // Neutral RSI for insufficient data
  
  const changes = [];
  for (let i = 1; i < prices.length; i++) {
    changes.push(prices[i] - prices[i - 1]);
  }
  
  const gains = changes.map(change => change > 0 ? change : 0);
  const losses = changes.map(change => change < 0 ? Math.abs(change) : 0);
  
  const avgGain = gains.slice(-period).reduce((a, b) => a + b, 0) / period;
  const avgLoss = losses.slice(-period).reduce((a, b) => a + b, 0) / period;
  
  if (avgLoss === 0) return 100;
  
  const rs = avgGain / avgLoss;
  return 100 - (100 / (1 + rs));
}

// MACD (Moving Average Convergence Divergence)
export function calculateMACD(prices: number[]): { macd: number; signal: number } {
  if (prices.length < 26) return { macd: 0, signal: 0 };
  
  const ema12 = calculateEMA(prices, 12);
  const ema26 = calculateEMA(prices, 26);
  const macd = ema12 - ema26;
  
  // For signal line, we'd need historical MACD values, so we'll use a simplified version
  const signal = macd * 0.9; // Simplified signal line
  
  return { macd, signal };
}

// Bollinger Bands
export function calculateBollingerBands(prices: number[], period: number = 20, stdDev: number = 2): { upper: number; lower: number } {
  if (prices.length < period) {
    const currentPrice = prices[prices.length - 1] || 0;
    return { upper: currentPrice * 1.02, lower: currentPrice * 0.98 };
  }
  
  const sma = calculateSMA(prices, period);
  const recentPrices = prices.slice(-period);
  
  const variance = recentPrices.reduce((sum, price) => sum + Math.pow(price - sma, 2), 0) / period;
  const standardDeviation = Math.sqrt(variance);
  
  return {
    upper: sma + (standardDeviation * stdDev),
    lower: sma - (standardDeviation * stdDev)
  };
}

// Generate simulated price history for technical indicators
export function generatePriceHistory(currentPrice: number, days: number = 250): number[] {
  const prices = [];
  let price = currentPrice;
  
  // Generate historical prices with some volatility
  for (let i = 0; i < days; i++) {
    const change = (Math.random() - 0.5) * 0.05; // ±2.5% daily change
    price = price * (1 + change);
    prices.push(price);
  }
  
  return prices;
}

// Calculate all technical indicators for a cryptocurrency
export function calculateTechnicalIndicators(currentPrice: number): TechnicalIndicators {
  // Generate simulated price history with enough data for 200-period moving average
  const priceHistory = generatePriceHistory(currentPrice, 250);
  
  const rsi = calculateRSI(priceHistory);
  const { macd, signal } = calculateMACD(priceHistory);
  const ma20 = calculateSMA(priceHistory, 20);
  const ma50 = calculateSMA(priceHistory, 50);
  const ma200 = calculateSMA(priceHistory, 200);
  const { upper: bollingerUpper, lower: bollingerLower } = calculateBollingerBands(priceHistory);
  
  return {
    rsi: Math.round(rsi * 100) / 100,
    macd: Math.round(macd * 1000000) / 1000000,
    macdSignal: Math.round(signal * 1000000) / 1000000,
    ma20: Math.round(ma20 * 100) / 100,
    ma50: Math.round(ma50 * 100) / 100,
    ma200: Math.round(ma200 * 100) / 100,
    bollingerUpper: Math.round(bollingerUpper * 100) / 100,
    bollingerLower: Math.round(bollingerLower * 100) / 100,
  };
}