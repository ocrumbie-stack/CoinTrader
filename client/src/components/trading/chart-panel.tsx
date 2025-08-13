import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { TrendingUp, BarChart3 } from 'lucide-react';
import { ComposedChart, Bar, Line, XAxis, YAxis, ResponsiveContainer, Tooltip, Cell } from 'recharts';
import { useTrading } from '@/contexts/trading-context';
import { useWebSocket } from '@/hooks/use-websocket';
import type { CandlestickData } from '@shared/schema';
import { cn } from '@/lib/utils';

interface ChartPanelProps {
  className?: string;
}

export function ChartPanel({ className }: ChartPanelProps) {
  const [timeframe, setTimeframe] = useState('1m');
  const [showIndicators, setShowIndicators] = useState(false);
  const { selectedSymbol, getCurrentCrypto } = useTrading();
  const { priceUpdates } = useWebSocket();
  
  const currentCrypto = getCurrentCrypto();
  const priceUpdate = priceUpdates.find(p => p.symbol === selectedSymbol);
  
  // Encode the symbol for URL - replace / with encoded version
  const encodedSymbol = selectedSymbol.replace('/', '%2F');
  
  // Use timeframe in API query to get different data based on selection
  const { data: candlestickData = [], isLoading, error } = useQuery<CandlestickData[]>({
    queryKey: ['/api/candlestick', encodedSymbol, timeframe],
    enabled: !!selectedSymbol,
    refetchInterval: 30000, // Refresh every 30 seconds
  });

  // Convert candlestick data for proper OHLC visualization
  const chartData = candlestickData.map((candle, index) => {
    const open = parseFloat(candle.open);
    const close = parseFloat(candle.close);
    const high = parseFloat(candle.high);
    const low = parseFloat(candle.low);
    const isGreen = close >= open;
    
    // Simple moving average calculation for last 20 periods
    const sma20 = index >= 19 ? 
      candlestickData.slice(index - 19, index + 1)
        .reduce((sum, c) => sum + parseFloat(c.close), 0) / 20 : 
      null;
    
    // Format time based on timeframe
    const timeFormat = timeframe === '1m' || timeframe === '5m' || timeframe === '15m' 
      ? { hour: '2-digit' as const, minute: '2-digit' as const }
      : timeframe === '1h' || timeframe === '4h'
      ? { month: 'short' as const, day: '2-digit' as const, hour: '2-digit' as const }
      : { month: 'short' as const, day: '2-digit' as const };
    
    return {
      time: new Date(candle.timestamp).toLocaleString('en-US', timeFormat),
      timestamp: candle.timestamp,
      open,
      high,
      low,
      close,
      volume: parseFloat(candle.volume),
      isGreen,
      // Technical indicators
      sma20: sma20,
    };
  });

  // Debug logging
  useEffect(() => {
    if (error) {
      console.log('Chart error:', {
        selectedSymbol,
        encodedSymbol,
        url: `/api/candlestick/${encodedSymbol}`,
        error: error.message,
        candlestickDataLength: candlestickData.length
      });
    } else if (candlestickData.length > 0) {
      console.log('Candlestick chart loaded:', {
        selectedSymbol,
        encodedSymbol,
        timeframe,
        candlestickDataLength: candlestickData.length,
        chartDataLength: chartData.length,
        showIndicators
      });
    }
  }, [error, candlestickData, chartData, selectedSymbol, encodedSymbol]);

  const getCryptoIcon = (symbol: string) => {
    const colors: Record<string, string> = {
      'BTC/USDT': 'bg-orange-500',
      'ETH/USDT': 'bg-blue-600',
      'ADA/USDT': 'bg-blue-500',
      'DOT/USDT': 'bg-pink-500',
    };
    
    const icons: Record<string, string> = {
      'BTC/USDT': '₿',
      'ETH/USDT': 'Ξ',
      'ADA/USDT': '₳',
      'DOT/USDT': '•',
    };
    
    return {
      color: colors[symbol] || 'bg-gray-500',
      icon: icons[symbol] || symbol.charAt(0),
    };
  };

  const formatPrice = (price?: string) => {
    if (!price) return '0.00';
    const num = parseFloat(price);
    return num.toLocaleString('en-US', { 
      minimumFractionDigits: 2, 
      maximumFractionDigits: 2 
    });
  };

  const formatChange = (change?: string) => {
    if (!change) return '+0.0%';
    const changeNum = parseFloat(change);
    const sign = changeNum >= 0 ? '+' : '';
    return `${sign}${changeNum.toFixed(1)}%`;
  };

  const { color, icon } = getCryptoIcon(selectedSymbol);
  const changeNum = parseFloat(priceUpdate?.priceChange24h || currentCrypto?.priceChange24h || '0');

  return (
    <div className={cn("flex-1 bg-trading-bg flex flex-col", className)}>
      {/* Chart Header */}
      <div className="h-12 bg-trading-panel border-b border-trading-border flex items-center justify-between px-4">
        <div className="flex items-center space-x-4">
          <div className="flex items-center space-x-2">
            <div className={cn("w-6 h-6 rounded-full flex items-center justify-center", color)}>
              <span className="text-xs font-bold text-white">{icon}</span>
            </div>
            <h2 className="text-lg font-semibold">{selectedSymbol}</h2>
            <div className={cn(
              "text-sm",
              changeNum >= 0 ? "text-profit" : "text-loss"
            )}>
              {formatChange(priceUpdate?.priceChange24h || currentCrypto?.priceChange24h || undefined)}
            </div>
          </div>
          
          <div className="flex items-center space-x-4 text-sm">
            <div>
              <span className="text-text-secondary">24h High:</span>
              <span className="font-mono ml-1">
                {formatPrice(priceUpdate?.high24h || currentCrypto?.high24h || undefined)}
              </span>
            </div>
            <div>
              <span className="text-text-secondary">24h Low:</span>
              <span className="font-mono ml-1">
                {formatPrice(priceUpdate?.low24h || currentCrypto?.low24h || undefined)}
              </span>
            </div>
            <div>
              <span className="text-text-secondary">Volume:</span>
              <span className="font-mono ml-1">
                {formatPrice(priceUpdate?.volume24h || currentCrypto?.volume24h || undefined)}
              </span>
            </div>
          </div>
        </div>
        
        <div className="flex items-center space-x-2">
          <div className="flex bg-trading-border rounded-lg p-1">
            {['1m', '5m', '15m', '1h', '4h', '1d'].map((tf) => (
              <button
                key={tf}
                onClick={() => setTimeframe(tf)}
                className={cn(
                  "px-3 py-1 text-xs rounded",
                  timeframe === tf 
                    ? "bg-trading-buy text-white" 
                    : "text-text-secondary hover:text-text-primary"
                )}
              >
                {tf}
              </button>
            ))}
          </div>
          
          <button 
            onClick={() => setShowIndicators(!showIndicators)}
            className={cn(
              "px-3 py-1 text-xs rounded flex items-center space-x-1",
              showIndicators 
                ? "bg-trading-buy text-white" 
                : "bg-trading-border hover:bg-trading-border/80"
            )}
          >
            <BarChart3 className="w-3 h-3" />
            <span>Indicators</span>
          </button>
        </div>
      </div>
      
      {/* Chart Area */}
      <div className="flex-1 relative bg-trading-bg">
        {isLoading ? (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="text-center">
              <TrendingUp className="w-12 h-12 text-text-muted mx-auto mb-4 animate-pulse" />
              <p className="text-text-secondary">Loading chart data...</p>
            </div>
          </div>
        ) : error ? (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="text-center">
              <TrendingUp className="w-12 h-12 text-red-500 mx-auto mb-4" />
              <p className="text-red-400">Chart data temporarily unavailable</p>
              <p className="text-text-muted text-sm mt-2">Other features are working normally</p>
            </div>
          </div>
        ) : chartData.length > 0 ? (
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={chartData} margin={{ top: 20, right: 30, left: 20, bottom: 20 }}>
              <XAxis 
                dataKey="time" 
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 12, fill: '#9ca3af' }}
                interval="preserveStartEnd"
              />
              <YAxis 
                domain={['dataMin - 10', 'dataMax + 10']}
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 12, fill: '#9ca3af' }}
                tickFormatter={(value) => `$${value.toLocaleString()}`}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#2d2d2d',
                  border: '1px solid #374151',
                  borderRadius: '8px',
                  color: '#ffffff'
                }}
                labelFormatter={(label) => `Time: ${label}`}
                content={({ active, payload, label }) => {
                  if (active && payload && payload.length > 0) {
                    const data = payload[0].payload;
                    return (
                      <div className="bg-gray-800 border border-gray-600 rounded p-3 text-white text-sm">
                        <p className="font-medium mb-2">{`Time: ${label}`}</p>
                        <div className="space-y-1">
                          <p><span className="text-gray-400">Open:</span> ${data.open.toFixed(2)}</p>
                          <p><span className="text-gray-400">High:</span> ${data.high.toFixed(2)}</p>
                          <p><span className="text-gray-400">Low:</span> ${data.low.toFixed(2)}</p>
                          <p><span className="text-gray-400">Close:</span> ${data.close.toFixed(2)}</p>
                          <p className={data.isGreen ? 'text-green-400' : 'text-red-400'}>
                            <span className="text-gray-400">Change:</span> {data.isGreen ? '+' : ''}${(data.close - data.open).toFixed(2)}
                          </p>
                          {showIndicators && data.sma20 && (
                            <p><span className="text-gray-400">SMA20:</span> ${data.sma20.toFixed(2)}</p>
                          )}
                        </div>
                      </div>
                    );
                  }
                  return null;
                }}
              />
              
              {/* Price area chart for visual appeal */}
              <defs>
                <linearGradient id="priceGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#22c55e" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="#22c55e" stopOpacity={0.05}/>
                </linearGradient>
              </defs>
              
              {/* High line - lighter stroke */}
              <Line 
                type="linear" 
                dataKey="high" 
                stroke="#10b981" 
                strokeWidth={1}
                strokeOpacity={0.6}
                dot={false}
                isAnimationActive={false}
                connectNulls={false}
                name="High"
              />
              
              {/* Low line - lighter stroke */}
              <Line 
                type="linear" 
                dataKey="low" 
                stroke="#ef4444" 
                strokeWidth={1}
                strokeOpacity={0.6}
                dot={false}
                isAnimationActive={false}
                connectNulls={false}
                name="Low"
              />
              
              {/* Main close price line */}
              <Line 
                type="linear" 
                dataKey="close" 
                stroke="#22c55e" 
                strokeWidth={2}
                dot={false}
                isAnimationActive={false}
                name="Close Price"
              />
              
              {/* Open price line - thinner */}
              <Line 
                type="linear" 
                dataKey="open" 
                stroke="#64748b" 
                strokeWidth={1}
                strokeOpacity={0.7}
                dot={false}
                isAnimationActive={false}
                strokeDasharray="2 2"
                name="Open"
              />
              
              {/* SMA20 indicator line */}
              {showIndicators && (
                <Line 
                  type="linear" 
                  dataKey="sma20" 
                  stroke="#f59e0b" 
                  strokeWidth={2}
                  dot={false}
                  isAnimationActive={false}
                  name="SMA20"
                />
              )}
            </ComposedChart>
          </ResponsiveContainer>
        ) : (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="text-center">
              <TrendingUp className="w-12 h-12 text-text-muted mx-auto mb-4" />
              <p className="text-text-secondary">No chart data available</p>
            </div>
          </div>
        )}
        
        {/* Current Price Line */}
        {priceUpdate && chartData.length > 0 && (
          <div className="absolute right-4 top-1/2 transform -translate-y-1/2 bg-profit text-white text-xs px-2 py-1 rounded-l font-mono">
            ${formatPrice(priceUpdate.price)}
          </div>
        )}
      </div>
    </div>
  );
}
