import { Plus } from 'lucide-react';
import { useTrading } from '@/hooks/use-trading';
import { useWebSocket } from '@/hooks/use-websocket';
import { cn } from '@/lib/utils';

interface WatchlistProps {
  className?: string;
}

export function Watchlist({ className }: WatchlistProps) {
  const { watchlist, cryptocurrencies, selectedSymbol, setSelectedSymbol } = useTrading();
  const { priceUpdates } = useWebSocket();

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
    return num < 1 ? num.toFixed(3) : num.toLocaleString('en-US', { minimumFractionDigits: 2 });
  };

  const formatChange = (change?: string) => {
    if (!change) return '+0.0%';
    const changeNum = parseFloat(change);
    const sign = changeNum >= 0 ? '+' : '';
    return `${sign}${changeNum.toFixed(1)}%`;
  };

  // Get watchlisted cryptocurrencies with real-time prices
  const watchlistCryptos = cryptocurrencies.filter(crypto => 
    watchlist.some(w => w.symbol === crypto.symbol)
  ).map(crypto => {
    const priceUpdate = priceUpdates.find(p => p.symbol === crypto.symbol);
    return {
      ...crypto,
      currentPrice: priceUpdate?.price || crypto.currentPrice,
      priceChange24h: priceUpdate?.priceChange24h || crypto.priceChange24h,
    };
  });

  return (
    <div className={cn("flex-1 border-b border-trading-border", className)}>
      <div className="p-4 border-b border-trading-border">
        <div className="flex items-center justify-between mb-1">
          <h3 className="text-sm font-semibold text-text-primary">Watchlist</h3>
          <button className="text-text-secondary hover:text-text-primary p-1 rounded hover:bg-trading-bg transition-colors">
            <Plus className="w-4 h-4" />
          </button>
        </div>
        <div className="text-xs text-text-secondary">
          {watchlistCryptos.length} of {cryptocurrencies.length} coins tracked
        </div>
      </div>
      
      <div className="overflow-y-auto h-64">
        {watchlistCryptos.length === 0 && (
          <div className="p-6 text-center text-text-secondary">
            <div className="mb-3 text-2xl opacity-50">📊</div>
            <p className="text-sm font-medium mb-1">No symbols in watchlist</p>
            <p className="text-xs">Add cryptocurrencies to track their performance</p>
          </div>
        )}
        
        {watchlistCryptos.map((crypto) => {
          const { color, icon } = getCryptoIcon(crypto.symbol);
          const isSelected = crypto.symbol === selectedSymbol;
          const changeNum = parseFloat(crypto.priceChange24h || '0');
          
          return (
            <div
              key={crypto.id}
              onClick={() => setSelectedSymbol(crypto.symbol)}
              className={cn(
                "px-4 py-2 hover:bg-trading-bg/50 cursor-pointer border-l-2 transition-all",
                isSelected 
                  ? "border-trading-buy bg-trading-bg/50" 
                  : "border-transparent hover:border-trading-buy"
              )}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <div className={cn("w-6 h-6 rounded-full flex items-center justify-center", color)}>
                    <span className="text-xs font-bold text-white">{icon}</span>
                  </div>
                  <div>
                    <div className="text-sm font-medium">{crypto.symbol}</div>
                    <div className="text-xs text-text-muted">{crypto.name}</div>
                  </div>
                </div>
                <div className="text-right">
                  <div className={cn(
                    "text-sm font-mono",
                    changeNum >= 0 ? "text-profit" : "text-loss"
                  )}>
                    {formatPrice(crypto.currentPrice)}
                  </div>
                  <div className={cn(
                    "text-xs",
                    changeNum >= 0 ? "text-profit" : "text-loss"
                  )}>
                    {formatChange(crypto.priceChange24h)}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
