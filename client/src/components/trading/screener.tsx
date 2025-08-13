import { useState, useMemo } from 'react';
import { Search, Filter, TrendingUp, TrendingDown, Star } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useTrading } from '@/hooks/use-trading';
import { useWebSocket } from '@/hooks/use-websocket';
import { useLocation } from 'wouter';
import { cn } from '@/lib/utils';

interface ScreenerProps {
  className?: string;
}

type SortField = 'symbol' | 'price' | 'change24h' | 'volume24h' | 'high24h' | 'low24h' | 'rsi' | 'macd' | 'ma20' | 'ma50' | 'ma200' | 'ema_distance';
type SortDirection = 'asc' | 'desc';

export function Screener({ className }: ScreenerProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [sortField, setSortField] = useState<SortField>('volume24h');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');
  const [filterChange, setFilterChange] = useState<'all' | 'gainers' | 'losers'>('all');
  const [minVolume, setMinVolume] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [timeframe, setTimeframe] = useState<'1h' | '4h' | '1d' | '1w'>('1d');
  
  // Basic Filters
  const [rsiFilter, setRsiFilter] = useState<'all' | 'overbought' | 'oversold' | 'custom'>('all');
  const [customRsiMin, setCustomRsiMin] = useState('');
  const [customRsiMax, setCustomRsiMax] = useState('');
  
  // EMA Filters - separate options
  const [ema20Filter, setEma20Filter] = useState<'all' | 'above' | 'below'>('all');
  const [ema50Filter, setEma50Filter] = useState<'all' | 'above' | 'below'>('all');
  const [ema200Filter, setEma200Filter] = useState<'all' | 'above' | 'below'>('all');
  const [macdFilter, setMacdFilter] = useState<'all' | 'bullish' | 'bearish' | 'crossing_up' | 'crossing_down'>('all');
  const [bollingerFilter, setBollingerFilter] = useState<'all' | 'upper_band' | 'lower_band' | 'squeeze'>('all');
  const [priceRangeFilter, setPriceRangeFilter] = useState<'all' | 'near_high' | 'near_low' | 'mid_range'>('all');
  const [momentumFilter, setMomentumFilter] = useState<'all' | 'strong_up' | 'strong_down' | 'sideways'>('all');

  const { cryptocurrencies, setSelectedSymbol, addToWatchlist, removeFromWatchlist, watchlist } = useTrading();
  const { priceUpdates } = useWebSocket();
  const [location, navigate] = useLocation();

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
    } else if (rsiFilter === 'custom') {
      filtered = filtered.filter(crypto => {
        const rsi = parseFloat(crypto.rsi || '50');
        const minRsi = customRsiMin ? parseFloat(customRsiMin) : 0;
        const maxRsi = customRsiMax ? parseFloat(customRsiMax) : 100;
        return rsi >= minRsi && rsi <= maxRsi;
      });
    }

    // EMA filters - separate for each timeframe
    filtered = filtered.filter(crypto => {
      const currentPrice = parseFloat(crypto.currentPrice);
      const ma20 = parseFloat(crypto.ma20 || '0');
      const ma50 = parseFloat(crypto.ma50 || '0');
      const ma200 = parseFloat(crypto.ma200 || '0');
      
      if (ema20Filter === 'above' && currentPrice <= ma20) return false;
      if (ema20Filter === 'below' && currentPrice >= ma20) return false;
      if (ema50Filter === 'above' && currentPrice <= ma50) return false;
      if (ema50Filter === 'below' && currentPrice >= ma50) return false;
      if (ema200Filter === 'above' && currentPrice <= ma200) return false;
      if (ema200Filter === 'below' && currentPrice >= ma200) return false;
      
      return true;
    });

    // MACD filter
    if (macdFilter !== 'all') {
      filtered = filtered.filter(crypto => {
        const macd = parseFloat(crypto.macd || '0');
        const macdSignal = parseFloat(crypto.macdSignal || '0');
        
        switch (macdFilter) {
          case 'bullish':
            return macd > macdSignal && macd > 0;
          case 'bearish':
            return macd < macdSignal && macd < 0;
          case 'crossing_up':
            return macd > macdSignal;
          case 'crossing_down':
            return macd < macdSignal;
          default:
            return true;
        }
      });
    }

    // Bollinger Bands filter
    if (bollingerFilter !== 'all') {
      filtered = filtered.filter(crypto => {
        const currentPrice = parseFloat(crypto.currentPrice);
        const upperBand = parseFloat(crypto.bollingerUpper || '0');
        const lowerBand = parseFloat(crypto.bollingerLower || '0');
        const midBand = parseFloat(crypto.ma20 || '0');
        
        switch (bollingerFilter) {
          case 'upper_band':
            return currentPrice >= upperBand * 0.98; // Within 2% of upper band
          case 'lower_band':
            return currentPrice <= lowerBand * 1.02; // Within 2% of lower band
          case 'squeeze':
            return (upperBand - lowerBand) / midBand < 0.1; // Tight bands
          default:
            return true;
        }
      });
    }

    // Price Range filter
    if (priceRangeFilter !== 'all') {
      filtered = filtered.filter(crypto => {
        const currentPrice = parseFloat(crypto.currentPrice);
        const high24h = parseFloat(crypto.high24h || '0');
        const low24h = parseFloat(crypto.low24h || '0');
        const range = high24h - low24h;
        
        switch (priceRangeFilter) {
          case 'near_high':
            return currentPrice >= high24h - (range * 0.1); // Within 10% of high
          case 'near_low':
            return currentPrice <= low24h + (range * 0.1); // Within 10% of low
          case 'mid_range':
            return currentPrice >= low24h + (range * 0.4) && currentPrice <= low24h + (range * 0.6);
          default:
            return true;
        }
      });
    }

    // Momentum filter
    if (momentumFilter !== 'all') {
      filtered = filtered.filter(crypto => {
        const change = parseFloat(crypto.priceChange24h || '0');
        
        switch (momentumFilter) {
          case 'strong_up':
            return change > 5;
          case 'strong_down':
            return change < -5;
          case 'sideways':
            return Math.abs(change) <= 2;
          default:
            return true;
        }
      });
    }

    // Sort
    return filtered.sort((a, b) => {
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
        case 'ma20':
          aValue = parseFloat(a.ma20 || '0');
          bValue = parseFloat(b.ma20 || '0');
          break;
        case 'ma50':
          aValue = parseFloat(a.ma50 || '0');
          bValue = parseFloat(b.ma50 || '0');
          break;
        case 'ma200':
          aValue = parseFloat(a.ma200 || '0');
          bValue = parseFloat(b.ma200 || '0');
          break;
        case 'ema_distance':
          const aPrice = parseFloat(a.currentPrice);
          const aMa = parseFloat(a.ma20 || '0');
          const bPrice = parseFloat(b.currentPrice);
          const bMa = parseFloat(b.ma20 || '0');
          aValue = aMa ? ((aPrice - aMa) / aMa) * 100 : 0;
          bValue = bMa ? ((bPrice - bMa) / bMa) * 100 : 0;
          break;
        default:
          return 0;
      }
      
      return sortDirection === 'asc' ? aValue - bValue : bValue - aValue;
    });
  }, [enrichedCryptos, searchTerm, filterChange, minVolume, rsiFilter, customRsiMin, customRsiMax, ema20Filter, ema50Filter, ema200Filter, macdFilter, bollingerFilter, priceRangeFilter, momentumFilter, sortField, sortDirection]);

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('desc');
    }
  };

  const handleTrade = (symbol: string) => {
    setSelectedSymbol(symbol);
    navigate('/');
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
    <div className={cn("flex-1 bg-trading-bg flex flex-col min-w-0", className)}>
      {/* Header */}
      <div className="h-12 bg-trading-panel border-b border-trading-border flex items-center justify-between px-4">
        <h2 className="text-lg font-semibold">Crypto Screener</h2>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowFilters(!showFilters)}
            className={cn(
              "bg-trading-border border-trading-border hover:bg-trading-border/80",
              showFilters && "bg-trading-buy/20 border-trading-buy text-trading-buy"
            )}
          >
            <Filter className="w-4 h-4 mr-2" />
            Advanced Filters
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

        {showFilters && (
          <div className="space-y-4 pt-4 border-t border-trading-border">
            <h3 className="text-sm font-medium text-text-primary">Advanced Filters</h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs text-text-secondary mb-2">Min Volume (USDT)</label>
                <Input
                  type="number"
                  placeholder="1000"
                  value={minVolume}
                  onChange={(e) => setMinVolume(e.target.value)}
                  className="bg-trading-bg border-trading-border"
                />
              </div>
              <div>
                <label className="block text-xs text-text-secondary mb-2">Timeframe</label>
                <Select value={timeframe} onValueChange={(value: any) => setTimeframe(value)}>
                  <SelectTrigger className="bg-trading-bg border-trading-border">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="1h">1 Hour</SelectItem>
                    <SelectItem value="4h">4 Hours</SelectItem>
                    <SelectItem value="1d">1 Day</SelectItem>
                    <SelectItem value="1w">1 Week</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="block text-xs text-text-secondary mb-2">Sort By</label>
                <Select value={sortField} onValueChange={(value: any) => setSortField(value)}>
                  <SelectTrigger className="bg-trading-bg border-trading-border">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="volume24h">Trading Volume</SelectItem>
                    <SelectItem value="change24h">Price Change %</SelectItem>
                    <SelectItem value="price">Current Price</SelectItem>
                    <SelectItem value="high24h">24h High</SelectItem>
                    <SelectItem value="low24h">24h Low</SelectItem>
                    <SelectItem value="symbol">Symbol A-Z</SelectItem>
                    <SelectItem value="rsi">RSI Value</SelectItem>
                    <SelectItem value="macd">MACD Signal</SelectItem>
                    <SelectItem value="ma20">EMA 20 Price</SelectItem>
                    <SelectItem value="ma50">EMA 50 Price</SelectItem>
                    <SelectItem value="ma200">EMA 200 Price</SelectItem>
                    <SelectItem value="ema_distance">EMA Distance %</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="block text-xs text-text-secondary mb-2">Price Range</label>
                <Select value={priceRangeFilter} onValueChange={(value: any) => setPriceRangeFilter(value)}>
                  <SelectTrigger className="bg-trading-bg border-trading-border">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Price Ranges</SelectItem>
                    <SelectItem value="near_high">Near 24h High (90%+)</SelectItem>
                    <SelectItem value="near_low">Near 24h Low (10%-)</SelectItem>
                    <SelectItem value="mid_range">Mid Range (40-60%)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs text-text-secondary mb-2">RSI</label>
                <Select value={rsiFilter} onValueChange={(value: any) => setRsiFilter(value)}>
                  <SelectTrigger className="bg-trading-bg border-trading-border">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All RSI</SelectItem>
                    <SelectItem value="overbought">Overbought (&gt;70)</SelectItem>
                    <SelectItem value="oversold">Oversold (&lt;30)</SelectItem>
                    <SelectItem value="custom">Custom Range</SelectItem>
                  </SelectContent>
                </Select>
                {rsiFilter === 'custom' && (
                  <div className="flex gap-2 mt-2">
                    <Input
                      type="number"
                      placeholder="Min"
                      value={customRsiMin}
                      onChange={(e) => setCustomRsiMin(e.target.value)}
                      className="bg-trading-bg border-trading-border text-xs"
                      min="0"
                      max="100"
                    />
                    <Input
                      type="number"
                      placeholder="Max"
                      value={customRsiMax}
                      onChange={(e) => setCustomRsiMax(e.target.value)}
                      className="bg-trading-bg border-trading-border text-xs"
                      min="0"
                      max="100"
                    />
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs text-text-secondary mb-2">EMA 20</label>
                <Select value={ema20Filter} onValueChange={(value: any) => setEma20Filter(value)}>
                  <SelectTrigger className="bg-trading-bg border-trading-border">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All EMA 20</SelectItem>
                    <SelectItem value="above">Above EMA 20</SelectItem>
                    <SelectItem value="below">Below EMA 20</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="block text-xs text-text-secondary mb-2">EMA 50</label>
                <Select value={ema50Filter} onValueChange={(value: any) => setEma50Filter(value)}>
                  <SelectTrigger className="bg-trading-bg border-trading-border">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All EMA 50</SelectItem>
                    <SelectItem value="above">Above EMA 50</SelectItem>
                    <SelectItem value="below">Below EMA 50</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="block text-xs text-text-secondary mb-2">EMA 200</label>
                <Select value={ema200Filter} onValueChange={(value: any) => setEma200Filter(value)}>
                  <SelectTrigger className="bg-trading-bg border-trading-border">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All EMA 200</SelectItem>
                    <SelectItem value="above">Above EMA 200</SelectItem>
                    <SelectItem value="below">Below EMA 200</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="block text-xs text-text-secondary mb-2">MACD Signal</label>
                <Select value={macdFilter} onValueChange={(value: any) => setMacdFilter(value)}>
                  <SelectTrigger className="bg-trading-bg border-trading-border">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All MACD</SelectItem>
                    <SelectItem value="bullish">Bullish Signal</SelectItem>
                    <SelectItem value="bearish">Bearish Signal</SelectItem>
                    <SelectItem value="crossing_up">Crossing Up</SelectItem>
                    <SelectItem value="crossing_down">Crossing Down</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="block text-xs text-text-secondary mb-2">Bollinger Bands</label>
                <Select value={bollingerFilter} onValueChange={(value: any) => setBollingerFilter(value)}>
                  <SelectTrigger className="bg-trading-bg border-trading-border">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Bollinger</SelectItem>
                    <SelectItem value="upper_band">Near Upper Band</SelectItem>
                    <SelectItem value="lower_band">Near Lower Band</SelectItem>
                    <SelectItem value="squeeze">Bollinger Squeeze</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="block text-xs text-text-secondary mb-2">Momentum</label>
                <Select value={momentumFilter} onValueChange={(value: any) => setMomentumFilter(value)}>
                  <SelectTrigger className="bg-trading-bg border-trading-border">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Momentum</SelectItem>
                    <SelectItem value="strong_up">Strong Uptrend (&gt;5%)</SelectItem>
                    <SelectItem value="strong_down">Strong Downtrend (&lt;-5%)</SelectItem>
                    <SelectItem value="sideways">Sideways (±2%)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex items-end">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setTimeframe('1d');
                    setRsiFilter('all');
                    setCustomRsiMin('');
                    setCustomRsiMax('');
                    setEma20Filter('all');
                    setEma50Filter('all');
                    setEma200Filter('all');
                    setMacdFilter('all');
                    setBollingerFilter('all');
                    setMomentumFilter('all');
                    setPriceRangeFilter('all');
                    setMomentumFilter('all');
                  }}
                  className="bg-trading-border border-trading-border hover:bg-trading-border/80 w-full"
                >
                  Reset All Filters
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Table Header */}
      <div 
        className="grid gap-4 px-4 py-3 bg-trading-panel border-b border-trading-border text-xs font-medium text-text-secondary"
        style={{
          gridTemplateColumns: showFilters 
            ? '200px 120px 120px 120px 80px 80px 100px 100px 100px 120px 120px 80px 140px'
            : '240px 140px 140px 140px 140px 140px 140px',
          minWidth: showFilters ? '1260px' : '1020px'
        }}
      >
        <div>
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
        {showFilters && (
          <>
            <div className="text-right">
              <SortButton field="rsi">RSI</SortButton>
            </div>
            <div className="text-right">
              <SortButton field="macd">MACD</SortButton>
            </div>
            <div className="text-right">
              <SortButton field="ma20">EMA 20</SortButton>
            </div>
            <div className="text-right">
              <SortButton field="ma50">EMA 50</SortButton>
            </div>
            <div className="text-right">
              <SortButton field="ma200">EMA 200</SortButton>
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

      {/* Table Body */}
      <div className="flex-1 overflow-x-auto overflow-y-auto min-w-0">
        {filteredAndSortedCryptos.map((crypto) => {
          const priceChange = parseFloat(crypto.priceChange24h || '0');
          const isPositive = priceChange >= 0;
          const currentPrice = parseFloat(crypto.currentPrice);
          const ma20 = parseFloat(crypto.ma20 || '0');
          const ma50 = parseFloat(crypto.ma50 || '0');
          const ma200 = parseFloat(crypto.ma200 || '0');
          
          return (
            <div
              key={crypto.symbol}
              className="grid gap-4 px-4 py-3 border-b border-trading-border hover:bg-trading-panel/50 transition-colors"
              style={{
                gridTemplateColumns: showFilters 
                  ? '200px 120px 120px 120px 80px 80px 100px 100px 100px 120px 120px 80px 140px'
                  : '240px 140px 140px 140px 140px 140px 140px',
                minWidth: showFilters ? '1260px' : '1020px'
              }}
            >
              <div className="flex items-center space-x-3">
                <div className="w-8 h-8 bg-trading-border rounded-full flex items-center justify-center text-xs font-medium">
                  {crypto.symbol.slice(0, 2)}
                </div>
                <div>
                  <div className="font-medium text-sm">{crypto.symbol}</div>
                  <div className="text-xs text-text-secondary">{crypto.name}</div>
                </div>
              </div>
              <div className="text-right text-sm font-medium">
                ${parseFloat(crypto.currentPrice).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 6 })}
              </div>
              <div className={cn("text-right text-sm", isPositive ? "text-profit" : "text-loss")}>
                {isPositive ? '+' : ''}{priceChange.toFixed(2)}%
              </div>
              <div className="text-right text-sm">
                ${parseFloat(crypto.volume24h || '0').toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
              </div>
              {showFilters && (
                <>
                  <div className="text-right text-sm">
                    {crypto.rsi ? parseFloat(crypto.rsi).toFixed(1) : '-'}
                  </div>
                  <div className="text-right text-sm">
                    {crypto.macd ? parseFloat(crypto.macd).toFixed(4) : '-'}
                  </div>
                  <div className="text-right text-sm">
                    <span className={cn(
                      ma20 && currentPrice > ma20 ? 'text-profit' : 'text-loss'
                    )}>
                      ${ma20 ? ma20.toFixed(2) : '-'}
                    </span>
                  </div>
                  <div className="text-right text-sm">
                    <span className={cn(
                      ma50 && currentPrice > ma50 ? 'text-profit' : 'text-loss'
                    )}>
                      ${ma50 ? ma50.toFixed(2) : '-'}
                    </span>
                  </div>
                  <div className="text-right text-sm">
                    <span className={cn(
                      ma200 && currentPrice > ma200 ? 'text-profit' : 'text-loss'
                    )}>
                      ${ma200 ? ma200.toFixed(2) : '-'}
                    </span>
                  </div>
                </>
              )}
              <div className="text-right text-sm">
                ${parseFloat(crypto.high24h || '0').toFixed(2)}
              </div>
              <div className="text-right text-sm">
                ${parseFloat(crypto.low24h || '0').toFixed(2)}
              </div>
              <div className="flex items-center justify-center space-x-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => toggleWatchlist(crypto.symbol)}
                  className={cn(
                    "p-1 h-8 w-8",
                    isInWatchlist(crypto.symbol) ? "text-yellow-500" : "text-text-secondary"
                  )}
                >
                  <Star className="w-4 h-4" fill={isInWatchlist(crypto.symbol) ? "currentColor" : "none"} />
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleTrade(crypto.symbol)}
                  className="bg-trading-buy/20 border-trading-buy text-trading-buy hover:bg-trading-buy hover:text-white px-3 py-1 text-xs"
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
            <span className="text-xs text-text-secondary">Timeframe: {timeframe === '1h' ? '1 Hour' : timeframe === '4h' ? '4 Hours' : timeframe === '1d' ? '1 Day' : '1 Week'}</span>
            <div className="flex items-center space-x-1">
              <div className="w-2 h-2 bg-profit rounded-full"></div>
              <span className="text-xs">Gainers: {enrichedCryptos.filter(c => parseFloat(c.priceChange24h || '0') > 0).length}</span>
            </div>
            <div className="flex items-center space-x-1">
              <div className="w-2 h-2 bg-loss rounded-full"></div>
              <span className="text-xs">Losers: {enrichedCryptos.filter(c => parseFloat(c.priceChange24h || '0') < 0).length}</span>
            </div>
            {showFilters && (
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