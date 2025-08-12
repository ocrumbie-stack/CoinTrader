import { Bell } from 'lucide-react';
import { useWebSocket } from '@/hooks/use-websocket';
import { cn } from '@/lib/utils';

interface HeaderProps {
  className?: string;
}

export function Header({ className }: HeaderProps) {
  const { priceUpdates, isConnected } = useWebSocket();

  // Get main crypto prices for ticker
  const btc = priceUpdates.find(p => p.symbol === 'BTC/USDT');
  const eth = priceUpdates.find(p => p.symbol === 'ETH/USDT');
  const ada = priceUpdates.find(p => p.symbol === 'ADA/USDT');

  const formatPrice = (price?: string) => {
    if (!price) return '0.00';
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
    }).format(parseFloat(price));
  };

  const formatChange = (change?: string) => {
    if (!change) return '+0.0%';
    const changeNum = parseFloat(change);
    const sign = changeNum >= 0 ? '+' : '';
    return `${sign}${changeNum.toFixed(1)}%`;
  };

  return (
    <header className={cn("h-14 bg-trading-panel border-b border-trading-border flex items-center justify-between px-4", className)}>
      <div className="flex items-center space-x-6">
        <h1 className="text-lg font-semibold">CryptoTrade Pro</h1>
        
        <div className={cn("flex items-center space-x-1 text-xs", !isConnected && "opacity-50")}>
          <div className={cn("w-2 h-2 rounded-full", isConnected ? "bg-profit" : "bg-loss")} />
          <span className="text-text-secondary">{isConnected ? "Live" : "Disconnected"}</span>
        </div>
        
        {/* Market Ticker */}
        <div className="flex items-center space-x-4 text-sm">
          <div className="flex items-center space-x-1">
            <span className="text-text-secondary">BTC:</span>
            <span className="font-mono text-profit">{formatPrice(btc?.price)}</span>
            <span className={cn("text-xs", parseFloat(btc?.priceChange24h || '0') >= 0 ? "text-profit" : "text-loss")}>
              {formatChange(btc?.priceChange24h)}
            </span>
          </div>
          <div className="flex items-center space-x-1">
            <span className="text-text-secondary">ETH:</span>
            <span className="font-mono text-profit">{formatPrice(eth?.price)}</span>
            <span className={cn("text-xs", parseFloat(eth?.priceChange24h || '0') >= 0 ? "text-profit" : "text-loss")}>
              {formatChange(eth?.priceChange24h)}
            </span>
          </div>
          <div className="flex items-center space-x-1">
            <span className="text-text-secondary">ADA:</span>
            <span className="font-mono">${ada?.price || '0.000'}</span>
            <span className={cn("text-xs", parseFloat(ada?.priceChange24h || '0') >= 0 ? "text-profit" : "text-loss")}>
              {formatChange(ada?.priceChange24h)}
            </span>
          </div>
        </div>
      </div>
      
      <div className="flex items-center space-x-4">
        <div className="flex items-center space-x-2 text-sm">
          <span className="text-text-secondary">Balance:</span>
          <span className="font-mono text-text-primary">$25,420.87</span>
        </div>
        
        <button className="w-8 h-8 rounded-lg bg-trading-border hover:bg-trading-border/80 flex items-center justify-center transition-colors">
          <Bell className="w-4 h-4 text-text-secondary" />
        </button>
        
        <div className="w-8 h-8 rounded-full bg-trading-buy flex items-center justify-center">
          <span className="text-white text-sm font-medium">JD</span>
        </div>
      </div>
    </header>
  );
}
