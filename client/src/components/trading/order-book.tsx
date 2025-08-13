import { useState } from 'react';
import { useWebSocket } from '@/hooks/use-websocket';
import { cn } from '@/lib/utils';

interface OrderBookProps {
  className?: string;
}

export function OrderBook({ className }: OrderBookProps) {
  const [view, setView] = useState<'all' | 'buy' | 'sell'>('all');
  const { orderBookData } = useWebSocket();

  if (!orderBookData) {
    return (
      <div className={cn("flex-1", className)}>
        <div className="h-10 border-b border-trading-border flex items-center justify-between px-4">
          <h3 className="text-sm font-medium">Order Book</h3>
        </div>
        <div className="p-4 text-center text-text-secondary">
          <p className="text-sm">Loading order book...</p>
        </div>
      </div>
    );
  }

  const formatPrice = (price: string) => {
    return parseFloat(price).toLocaleString('en-US', { minimumFractionDigits: 2 });
  };

  const formatAmount = (amount: string) => {
    return parseFloat(amount).toFixed(4);
  };

  const formatTotal = (total: string) => {
    return parseFloat(total).toLocaleString('en-US', { minimumFractionDigits: 2 });
  };

  return (
    <div className={cn("flex-1 flex flex-col overflow-hidden", className)}>
      <div className="p-4 border-b border-trading-border flex-shrink-0">
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-sm font-semibold text-text-primary">Order Book</h3>
          <div className="text-xs text-text-secondary bg-trading-bg px-2 py-1 rounded">
            Live
          </div>
        </div>
        <div className="flex items-center space-x-2 mb-2">
          <button
            onClick={() => setView('all')}
            className={cn(
              "text-xs px-2 py-1 rounded",
              view === 'all' 
                ? "bg-trading-buy/20 text-trading-buy" 
                : "text-text-secondary hover:text-text-primary"
            )}
          >
            All
          </button>
          <button
            onClick={() => setView('buy')}
            className={cn(
              "text-xs px-2 py-1 rounded",
              view === 'buy' 
                ? "bg-profit/20 text-profit" 
                : "text-text-secondary hover:text-text-primary"
            )}
          >
            Buy
          </button>
          <button
            onClick={() => setView('sell')}
            className={cn(
              "text-xs px-2 py-1 rounded",
              view === 'sell' 
                ? "bg-loss/20 text-loss" 
                : "text-text-secondary hover:text-text-primary"
            )}
          >
            Sell
          </button>
        </div>
        <div className="text-xs text-text-secondary">
          Real-time market depth
        </div>
      </div>
      
      <div className="flex-1 overflow-y-auto p-4">
        <div className="grid grid-cols-3 gap-2 text-xs text-text-secondary mb-2">
          <div>Price (USDT)</div>
          <div className="text-right">Amount (BTC)</div>
          <div className="text-right">Total</div>
        </div>
        
        {/* Sell Orders */}
        {(view === 'all' || view === 'sell') && (
          <div className="space-y-1 mb-4">
            {orderBookData.asks.slice().reverse().map((order, index) => (
              <div key={`ask-${index}`} className="grid grid-cols-3 gap-2 text-xs py-1 hover:bg-loss/10 cursor-pointer">
                <div className="font-mono text-loss">{formatPrice(order.price)}</div>
                <div className="font-mono text-right text-text-secondary">{formatAmount(order.amount)}</div>
                <div className="font-mono text-right text-text-secondary">{formatTotal(order.total)}</div>
              </div>
            ))}
          </div>
        )}
        
        {/* Current Price */}
        {view === 'all' && (
          <div className="py-2 mb-4 border-y border-trading-border">
            <div className="text-center">
              <div className="text-lg font-mono text-profit font-semibold">
                {formatPrice(orderBookData.asks[0]?.price || '0')}
              </div>
              <div className="text-xs text-text-secondary">Last Price</div>
            </div>
          </div>
        )}
        
        {/* Buy Orders */}
        {(view === 'all' || view === 'buy') && (
          <div className="space-y-1">
            {orderBookData.bids.map((order, index) => (
              <div key={`bid-${index}`} className="grid grid-cols-3 gap-2 text-xs py-1 hover:bg-profit/10 cursor-pointer">
                <div className="font-mono text-profit">{formatPrice(order.price)}</div>
                <div className="font-mono text-right text-text-secondary">{formatAmount(order.amount)}</div>
                <div className="font-mono text-right text-text-secondary">{formatTotal(order.total)}</div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
