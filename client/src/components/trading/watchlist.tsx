import { useState } from 'react';
import { Plus } from 'lucide-react';
import { useTrading } from '@/contexts/trading-context';
import { useWebSocket } from '@/hooks/use-websocket';
import { cn } from '@/lib/utils';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

interface WatchlistProps {
  className?: string;
}

export function Watchlist({ className }: WatchlistProps) {
  const { watchlist, cryptocurrencies, selectedSymbol, setSelectedSymbol, addToWatchlist } = useTrading();
  const { priceUpdates } = useWebSocket();
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const getCryptoIcon = (symbol: string) => {
    const colors: Record<string, string> = {
      'BTC/USDT': 'bg-orange-500',
      'ETH/USDT': 'bg-blue-600',
      'ADA/USDT': 'bg-blue-500',
      'DOT/USDT': 'bg-pink-500',
      'SOL/USDT': 'bg-purple-500',
      'MATIC/USDT': 'bg-indigo-500',
      'AVAX/USDT': 'bg-red-500',
      'LINK/USDT': 'bg-blue-700',
      'ATOM/USDT': 'bg-purple-600',
      'UNI/USDT': 'bg-pink-600',
    };
    
    const icons: Record<string, string> = {
      'BTC/USDT': '₿',
      'ETH/USDT': 'Ξ',
      'ADA/USDT': '₳',
      'DOT/USDT': '•',
      'SOL/USDT': 'S',
      'MATIC/USDT': 'M',
      'AVAX/USDT': 'A',
      'LINK/USDT': 'L',
      'ATOM/USDT': 'C',
      'UNI/USDT': 'U',
    };
    
    return {
      color: colors[symbol] || 'bg-gray-500',
      icon: icons[symbol] || symbol.split('/')[0].charAt(0),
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

  // Get available cryptocurrencies not in watchlist
  const availableCryptos = cryptocurrencies.filter(crypto => 
    !watchlist.some(w => w.symbol === crypto.symbol) &&
    (searchQuery === '' || 
     crypto.symbol.toLowerCase().includes(searchQuery.toLowerCase()) ||
     crypto.name.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  return (
    <div className={cn("flex-1 border-b border-trading-border flex flex-col overflow-hidden", className)}>
      <div className="p-4 border-b border-trading-border flex-shrink-0">
        <div className="flex items-center justify-between mb-1">
          <h3 className="text-sm font-semibold text-text-primary">Watchlist</h3>
          <Dialog open={addDialogOpen} onOpenChange={setAddDialogOpen}>
            <DialogTrigger asChild>
              <button className="text-text-secondary hover:text-text-primary p-1 rounded hover:bg-trading-bg transition-colors">
                <Plus className="w-4 h-4" />
              </button>
            </DialogTrigger>
            <DialogContent className="bg-trading-panel border-trading-border">
              <DialogHeader>
                <DialogTitle className="text-lg font-semibold text-text-primary">Add to Watchlist</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <Input
                  placeholder="Search cryptocurrencies..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="bg-trading-bg border-trading-border"
                />
                <div className="max-h-64 overflow-y-auto space-y-1">
                  {availableCryptos.map((crypto) => {
                    const { color, icon } = getCryptoIcon(crypto.symbol);
                    return (
                      <div
                        key={crypto.id}
                        onClick={() => {
                          addToWatchlist(crypto.symbol);
                          setAddDialogOpen(false);
                          setSearchQuery('');
                        }}
                        className="flex items-center space-x-3 p-3 hover:bg-trading-bg rounded-lg cursor-pointer transition-colors"
                      >
                        <div className={cn("w-8 h-8 rounded-full flex items-center justify-center", color)}>
                          <span className="text-sm font-bold text-white">{icon}</span>
                        </div>
                        <div className="flex-1">
                          <div className="font-medium">{crypto.symbol}</div>
                          <div className="text-sm text-text-secondary">{crypto.name}</div>
                        </div>
                        <div className="text-right">
                          <div className="font-mono text-sm">${parseFloat(crypto.currentPrice).toLocaleString()}</div>
                        </div>
                      </div>
                    );
                  })}
                  {availableCryptos.length === 0 && (
                    <div className="text-center py-4 text-text-secondary">
                      No cryptocurrencies found
                    </div>
                  )}
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>
        <div className="text-xs text-text-secondary">
          {watchlistCryptos.length} of {cryptocurrencies.length} coins tracked
        </div>
      </div>
      
      <div className="flex-1 overflow-y-auto">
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
              onClick={() => {
                setSelectedSymbol(crypto.symbol);
              }}
              className={cn(
                "px-4 py-2 hover:bg-trading-bg/50 cursor-pointer border-l-2 transition-all",
                isSelected 
                  ? "border-trading-buy bg-trading-bg/50 text-trading-buy" 
                  : "border-transparent hover:border-trading-buy"
              )}
              data-testid={`watchlist-item-${crypto.symbol}`}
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
                    {formatChange(crypto.priceChange24h || undefined)}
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
