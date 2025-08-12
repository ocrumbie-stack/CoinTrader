import { useState, useMemo } from 'react';
import { Search, Filter, TrendingUp, TrendingDown, Star } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useTrading } from '@/hooks/use-trading';
import { useWebSocket } from '@/hooks/use-websocket';
import { cn } from '@/lib/utils';

interface ScreenerProps {
  className?: string;
}

type SortField = 'symbol' | 'price' | 'change24h' | 'volume24h' | 'high24h' | 'low24h' | 'rsi' | 'macd';
type SortDirection = 'asc' | 'desc';

export function Screener({ className }: ScreenerProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [sortField, setSortField] = useState<SortField>('volume24h');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');
  const [filterChange, setFilterChange] = useState<'all' | 'gainers' | 'losers'>('all');
  const [minVolume, setMinVolume] = useState('');
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [showTechnical, setShowTechnical] = useState(false);
  const [rsiFilter, setRsiFilter] = useState<'all' | 'overbought' | 'oversold'>('all');

  const { cryptocurrencies, setSelectedSymbol, addToWatchlist, removeFromWatchlist, watchlist } = useTrading();
  const { priceUpdates } = useWebSocket();

  // Merge real-time data with stored data
  const enrichedCryptos = useMemo(() => {
    return cryptocurrencies.map(crypto => {
      const priceUpdate = priceUpdates.find(p => p.symbol === crypto.symbol);
      return {
        ...crypto,
        currentPrice: priceUpdate?.price || crypto.currentPrice,
        priceChange24h: priceUpdate?.priceChange24h || crypto.priceChange24h,
        volume24h: priceUpdate?.volume24h || crypto.volume24h,
        high24h: priceUpdate?.high24h || crypto.high24h,
        low24h: priceUpdate?.low24h || crypto.low24h,
      };
    });
  }, [cryptocurrencies, priceUpdates]);

  // Filter and sort cryptos
  const filteredAndSortedCryptos = useMemo(() => {
    let filtered = enrichedCryptos;

    // Search filter
    if (searchTerm) {
      filtered = filtered.filter(crypto => 
        crypto.symbol.toLowerCase().includes(searchTerm.toLowerCase()) ||
        crypto.name.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    // Change filter
    if (filterChange === 'gainers') {
      filtered = filtered.filter(crypto => parseFloat(crypto.priceChange24h || '0') > 0);
    } else if (filterChange === 'losers') {
      filtered = filtered.filter(crypto => parseFloat(crypto.priceChange24h || '0') < 0);
    }

    // Volume filter
    if (minVolume) {
      const minVol = parseFloat(minVolume);
      filtered = filtered.filter(crypto => parseFloat(crypto.volume24h || '0') >= minVol);
    }

    // RSI filter
    if (rsiFilter === 'overbought') {
      filtered = filtered.filter(crypto => parseFloat(crypto.rsi || '50') > 70);
    } else if (rsiFilter === 'oversold') {
      filtered = filtered.filter(crypto => parseFloat(crypto.rsi || '50') < 30);
    }

    // Sort
    filtered.sort((a, b) => {
      let aValue: number, bValue: number;
      
      switch (sortField) {
        case 'symbol':
          return sortDirection === 'asc' 
            ? a.symbol.localeCompare(b.symbol)
            : b.symbol.localeCompare(a.symbol);
        case 'price':
          aValue = parseFloat(a.currentPrice);
          bValue = parseFloat(b.currentPrice);
          break;
        case 'change24h':
          aValue = parseFloat(a.priceChange24h || '0');
          bValue = parseFloat(b.priceChange24h || '0');
          break;
        case 'volume24h':
          aValue = parseFloat(a.volume24h || '0');
          bValue = parseFloat(b.volume24h || '0');
          break;
        case 'high24h':
          aValue = parseFloat(a.high24h || '0');
          bValue = parseFloat(b.high24h || '0');
          break;
        case 'low24h':
          aValue = parseFloat(a.low24h || '0');
          bValue = parseFloat(b.low24h || '0');
          break;
        case 'rsi':
          aValue = parseFloat(a.rsi || '50');
          bValue = parseFloat(b.rsi || '50');
          break;
        case 'macd':
          aValue = parseFloat(a.macd || '0');
          bValue = parseFloat(b.macd || '0');
          break;
        default:
          return 0;
      }

      return sortDirection === 'asc' ? aValue - bValue : bValue - aValue;
    });

    return filtered;
  }, [enrichedCryptos, searchTerm, filterChange, minVolume, sortField, sortDirection]);

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('desc');
    }
  };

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

  const formatPrice = (price: string) => {
    const num = parseFloat(price);
    return num < 1 ? num.toFixed(6) : num.toLocaleString('en-US', { minimumFractionDigits: 2 });
  };

  const formatChange = (change: string) => {
    const changeNum = parseFloat(change);
    const sign = changeNum >= 0 ? '+' : '';
    return `${sign}${changeNum.toFixed(2)}%`;
  };

  const formatVolume = (volume: string) => {
    const num = parseFloat(volume);
    if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
    if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
    return num.toFixed(0);
  };

  const isInWatchlist = (symbol: string) => {
    return watchlist.some(w => w.symbol === symbol);
  };

  const toggleWatchlist = (symbol: string) => {
    if (isInWatchlist(symbol)) {
      removeFromWatchlist(symbol);
    } else {
      addToWatchlist(symbol);
    }
  };

  const SortButton = ({ field, children }: { field: SortField; children: React.ReactNode }) => (
    <button
      onClick={() => handleSort(field)}
      className="flex items-center space-x-1 text-text-secondary hover:text-text-primary transition-colors"
    >
      <span>{children}</span>
      {sortField === field && (
        sortDirection === 'asc' ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />
      )}
    </button>
  );

  return (
    <div className={cn("flex-1 bg-trading-bg flex flex-col", className)}>
      {/* Header */}
      <div className="h-12 bg-trading-panel border-b border-trading-border flex items-center justify-between px-4">
        <h2 className="text-lg font-semibold">Crypto Screener</h2>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowAdvanced(!showAdvanced)}
            className="bg-trading-border border-trading-border hover:bg-trading-border/80"
          >
            <Filter className="w-4 h-4 mr-2" />
            Filters
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowTechnical(!showTechnical)}
            className={cn(
              "bg-trading-border border-trading-border hover:bg-trading-border/80",
              showTechnical && "bg-trading-buy/20 border-trading-buy text-trading-buy"
            )}
          >
            Technical
          </Button>
        </div>
      </div>

      {/* Filters */}
      <div className="p-4 border-b border-trading-border space-y-4">
        <div className="flex flex-wrap gap-4">
          <div className="flex-1 min-w-64">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-text-secondary" />
              <Input
                placeholder="Search cryptocurrencies..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 bg-trading-bg border-trading-border"
              />
            </div>
          </div>
          
          <Select value={filterChange} onValueChange={(value: any) => setFilterChange(value)}>
            <SelectTrigger className="w-40 bg-trading-bg border-trading-border">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Cryptos</SelectItem>
              <SelectItem value="gainers">Top Gainers</SelectItem>
              <SelectItem value="losers">Top Losers</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {showAdvanced && (
          <div className="flex gap-4">
            <div className="flex-1">
              <label className="block text-xs text-text-secondary mb-2">Min Volume (USDT)</label>
              <Input
                type="number"
                placeholder="1000"
                value={minVolume}
                onChange={(e) => setMinVolume(e.target.value)}
                className="bg-trading-bg border-trading-border"
              />
            </div>
            <div className="flex-1">
              <label className="block text-xs text-text-secondary mb-2">Sort By</label>
              <Select value={sortField} onValueChange={(value: any) => setSortField(value)}>
                <SelectTrigger className="bg-trading-bg border-trading-border">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="volume24h">Volume 24h</SelectItem>
                  <SelectItem value="change24h">Price Change</SelectItem>
                  <SelectItem value="price">Price</SelectItem>
                  <SelectItem value="rsi">RSI</SelectItem>
                  <SelectItem value="macd">MACD</SelectItem>
                  <SelectItem value="symbol">Symbol</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex-1">
              <label className="block text-xs text-text-secondary mb-2">RSI Filter</label>
              <Select value={rsiFilter} onValueChange={(value: any) => setRsiFilter(value)}>
                <SelectTrigger className="bg-trading-bg border-trading-border">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All RSI</SelectItem>
                  <SelectItem value="overbought">Overbought (&gt;70)</SelectItem>
                  <SelectItem value="oversold">Oversold (&lt;30)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        )}
      </div>

      {/* Table Header */}
      <div className={cn(
        "grid gap-4 px-4 py-3 bg-trading-panel border-b border-trading-border text-xs font-medium text-text-secondary",
        showTechnical ? "grid-cols-10" : "grid-cols-8"
      )}>
        <div className="col-span-2">
          <SortButton field="symbol">Symbol</SortButton>
        </div>
        <div className="text-right">
          <SortButton field="price">Price</SortButton>
        </div>
        <div className="text-right">
          <SortButton field="change24h">24h Change</SortButton>
        </div>
        <div className="text-right">
          <SortButton field="volume24h">Volume</SortButton>
        </div>
        {showTechnical && (
          <>
            <div className="text-right">
              <SortButton field="rsi">RSI</SortButton>
            </div>
            <div className="text-right">
              <SortButton field="macd">MACD</SortButton>
            </div>
          </>
        )}
        <div className="text-right">
          <SortButton field="high24h">24h High</SortButton>
        </div>
        <div className="text-right">
          <SortButton field="low24h">24h Low</SortButton>
        </div>
        <div className="text-center">Actions</div>
      </div>

      {/* Crypto List */}
      <div className="flex-1 overflow-y-auto">
        {filteredAndSortedCryptos.length === 0 && (
          <div className="flex items-center justify-center h-64">
            <div className="text-center">
              <Search className="w-12 h-12 text-text-muted mx-auto mb-4" />
              <p className="text-text-secondary">No cryptocurrencies found</p>
              <p className="text-text-muted text-sm mt-1">Try adjusting your filters</p>
            </div>
          </div>
        )}

        {filteredAndSortedCryptos.map((crypto) => {
          const { color, icon } = getCryptoIcon(crypto.symbol);
          const changeNum = parseFloat(crypto.priceChange24h || '0');
          const inWatchlist = isInWatchlist(crypto.symbol);

          const getRSIColor = (rsi: string) => {
            const rsiValue = parseFloat(rsi || '50');
            if (rsiValue > 70) return 'text-loss'; // Overbought
            if (rsiValue < 30) return 'text-profit'; // Oversold
            return 'text-text-secondary';
          };

          const getMACD = () => {
            const macd = parseFloat(crypto.macd || '0');
            const signal = parseFloat(crypto.macdSignal || '0');
            const color = macd > signal ? 'text-profit' : 'text-loss';
            return { value: macd.toFixed(6), color };
          };

          const macdData = getMACD();

          return (
            <div
              key={crypto.id}
              className={cn(
                "grid gap-4 px-4 py-3 hover:bg-trading-bg/50 border-b border-trading-border/50 cursor-pointer group",
                showTechnical ? "grid-cols-10" : "grid-cols-8"
              )}
              onClick={() => setSelectedSymbol(crypto.symbol)}
            >
              <div className="col-span-2 flex items-center space-x-3">
                <div className={cn("w-8 h-8 rounded-full flex items-center justify-center", color)}>
                  <span className="text-xs font-bold text-white">{icon}</span>
                </div>
                <div>
                  <div className="font-medium text-sm">{crypto.symbol}</div>
                  <div className="text-xs text-text-muted">{crypto.name}</div>
                </div>
              </div>

              <div className="text-right font-mono text-sm">
                ${formatPrice(crypto.currentPrice)}
              </div>

              <div className={cn(
                "text-right font-mono text-sm",
                changeNum >= 0 ? "text-profit" : "text-loss"
              )}>
                {formatChange(crypto.priceChange24h || '0')}
              </div>

              <div className="text-right font-mono text-sm text-text-secondary">
                {formatVolume(crypto.volume24h || '0')}
              </div>

              {showTechnical && (
                <>
                  <div className={cn("text-right font-mono text-sm", getRSIColor(crypto.rsi || '50'))}>
                    {parseFloat(crypto.rsi || '50').toFixed(1)}
                  </div>
                  
                  <div className={cn("text-right font-mono text-sm", macdData.color)}>
                    {macdData.value}
                  </div>
                </>
              )}

              <div className="text-right font-mono text-sm text-text-secondary">
                ${formatPrice(crypto.high24h || '0')}
              </div>

              <div className="text-right font-mono text-sm text-text-secondary">
                ${formatPrice(crypto.low24h || '0')}
              </div>

              <div className="flex items-center justify-center space-x-2">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleWatchlist(crypto.symbol);
                  }}
                  className={cn(
                    "p-1 rounded transition-colors",
                    inWatchlist 
                      ? "text-yellow-500 hover:text-yellow-400" 
                      : "text-text-muted hover:text-yellow-500"
                  )}
                >
                  <Star className={cn("w-4 h-4", inWatchlist && "fill-current")} />
                </button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedSymbol(crypto.symbol);
                  }}
                  className="opacity-0 group-hover:opacity-100 transition-opacity bg-trading-buy border-trading-buy hover:bg-trading-buy/90 text-white text-xs"
                >
                  Trade
                </Button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Footer */}
      <div className="p-4 border-t border-trading-border bg-trading-panel">
        <div className="flex justify-between items-center text-sm text-text-secondary">
          <span>Showing {filteredAndSortedCryptos.length} of {cryptocurrencies.length} cryptocurrencies</span>
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-1">
              <div className="w-2 h-2 bg-profit rounded-full"></div>
              <span className="text-xs">Gainers: {enrichedCryptos.filter(c => parseFloat(c.priceChange24h || '0') > 0).length}</span>
            </div>
            <div className="flex items-center space-x-1">
              <div className="w-2 h-2 bg-loss rounded-full"></div>
              <span className="text-xs">Losers: {enrichedCryptos.filter(c => parseFloat(c.priceChange24h || '0') < 0).length}</span>
            </div>
            {showTechnical && (
              <>
                <div className="flex items-center space-x-1">
                  <div className="w-2 h-2 bg-orange-500 rounded-full"></div>
                  <span className="text-xs">Overbought: {enrichedCryptos.filter(c => parseFloat(c.rsi || '50') > 70).length}</span>
                </div>
                <div className="flex items-center space-x-1">
                  <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                  <span className="text-xs">Oversold: {enrichedCryptos.filter(c => parseFloat(c.rsi || '50') < 30).length}</span>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}