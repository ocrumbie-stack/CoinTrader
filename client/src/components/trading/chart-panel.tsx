import { useState, useEffect, useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import { TrendingUp, BarChart3 } from 'lucide-react';
import { createChart, ColorType, IChartApi, ISeriesApi } from 'lightweight-charts';
import { useTrading } from '@/contexts/trading-context';
import { useWebSocket } from '@/hooks/use-websocket';
import type { CandlestickData } from '@shared/schema';
import { cn } from '@/lib/utils';

interface ChartPanelProps {
  className?: string;
}

export function ChartPanel({ className }: ChartPanelProps) {
  const [timeframe, setTimeframe] = useState('1m');
  const { selectedSymbol, getCurrentCrypto } = useTrading();
  const { priceUpdates } = useWebSocket();
  const chartContainerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const candlestickSeriesRef = useRef<ISeriesApi<'Candlestick'> | null>(null);
  
  const currentCrypto = getCurrentCrypto();
  const priceUpdate = priceUpdates.find(p => p.symbol === selectedSymbol);
  
  // Encode the symbol for URL - replace / with encoded version
  const encodedSymbol = selectedSymbol.replace('/', '%2F');
  
  // Use default query client like other API endpoints that are working
  const { data: candlestickData = [], isLoading, error } = useQuery<CandlestickData[]>({
    queryKey: ['/api/candlestick', encodedSymbol],
    enabled: !!selectedSymbol,
    refetchInterval: 30000, // Refresh every 30 seconds
  });

  // Convert candlestick data for TradingView format
  const chartData = candlestickData.map(candle => ({
    time: Math.floor(candle.timestamp / 1000), // TradingView expects seconds
    open: parseFloat(candle.open),
    high: parseFloat(candle.high),
    low: parseFloat(candle.low),
    close: parseFloat(candle.close),
  }));

  // Initialize TradingView chart
  useEffect(() => {
    if (!chartContainerRef.current) return;

    const chart = createChart(chartContainerRef.current, {
      layout: {
        background: { type: ColorType.Solid, color: 'transparent' },
        textColor: '#9ca3af',
      },
      grid: {
        vertLines: { color: '#374151' },
        horzLines: { color: '#374151' },
      },
      crosshair: {
        mode: 1,
      },
      rightPriceScale: {
        borderColor: '#374151',
      },
      timeScale: {
        borderColor: '#374151',
      },
      width: chartContainerRef.current.clientWidth,
      height: chartContainerRef.current.clientHeight,
    });

    const candlestickSeries = chart.addCandlestickSeries({
      upColor: '#22c55e',
      downColor: '#ef4444',
      borderDownColor: '#dc2626',
      borderUpColor: '#16a34a',
      wickDownColor: '#dc2626',
      wickUpColor: '#16a34a',
    });

    chartRef.current = chart;
    candlestickSeriesRef.current = candlestickSeries;

    // Handle resize
    const handleResize = () => {
      if (chartContainerRef.current && chartRef.current) {
        chartRef.current.applyOptions({
          width: chartContainerRef.current.clientWidth,
          height: chartContainerRef.current.clientHeight,
        });
      }
    };

    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      chart.remove();
    };
  }, []);

  // Update chart data
  useEffect(() => {
    if (candlestickSeriesRef.current && chartData.length > 0) {
      candlestickSeriesRef.current.setData(chartData);
      chartRef.current?.timeScale().fitContent();
    }
  }, [chartData]);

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
      console.log('TradingView chart loaded:', {
        selectedSymbol,
        encodedSymbol,
        candlestickDataLength: candlestickData.length,
        chartDataLength: chartData.length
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
          
          <button className="px-3 py-1 text-xs bg-trading-border hover:bg-trading-border/80 rounded flex items-center space-x-1">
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
          <div 
            ref={chartContainerRef}
            className="w-full h-full"
          />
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
