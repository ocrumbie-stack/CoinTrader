import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useTrading } from '@/hooks/use-trading';
import { useWebSocket } from '@/hooks/use-websocket';
import { cn } from '@/lib/utils';

interface TradingFormProps {
  className?: string;
}

export function TradingForm({ className }: TradingFormProps) {
  const [side, setSide] = useState<'buy' | 'sell'>('buy');
  const [orderType, setOrderType] = useState<'market' | 'limit' | 'stop'>('market');
  const [amount, setAmount] = useState('');
  const [price, setPrice] = useState('');
  const [total, setTotal] = useState('');
  
  const { selectedSymbol, getCurrentCrypto, createOrder, isCreatingOrder } = useTrading();
  const { priceUpdates } = useWebSocket();
  
  const currentCrypto = getCurrentCrypto();
  const priceUpdate = priceUpdates.find(p => p.symbol === selectedSymbol);
  const currentPrice = priceUpdate?.price || currentCrypto?.currentPrice || '0';

  // Calculate total when amount changes (for market orders)
  const handleAmountChange = (value: string) => {
    setAmount(value);
    if (orderType === 'market' && value && currentPrice) {
      const calculatedTotal = (parseFloat(value) * parseFloat(currentPrice)).toFixed(2);
      setTotal(calculatedTotal);
    }
  };

  // Calculate amount when total changes (for market orders)
  const handleTotalChange = (value: string) => {
    setTotal(value);
    if (orderType === 'market' && value && currentPrice) {
      const calculatedAmount = (parseFloat(value) / parseFloat(currentPrice)).toFixed(8);
      setAmount(calculatedAmount);
    }
  };

  // Handle percentage buttons
  const handlePercentage = (percentage: number) => {
    const maxAmount = side === 'buy' ? 1000 / parseFloat(currentPrice) : 10; // Mock available amounts
    const calculatedAmount = (maxAmount * (percentage / 100)).toFixed(8);
    setAmount(calculatedAmount);
    
    if (orderType === 'market') {
      const calculatedTotal = (parseFloat(calculatedAmount) * parseFloat(currentPrice)).toFixed(2);
      setTotal(calculatedTotal);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!amount || parseFloat(amount) <= 0) {
      return;
    }

    createOrder({
      symbol: selectedSymbol,
      side,
      type: orderType,
      amount,
      price: orderType === 'limit' ? price : undefined,
      total,
    });

    // Reset form
    setAmount('');
    setPrice('');
    setTotal('');
  };

  return (
    <div className={cn("border-b border-trading-border", className)}>
      <div className="flex border-b border-trading-border">
        <button
          onClick={() => setSide('buy')}
          className={cn(
            "flex-1 h-12 font-medium text-sm transition-colors",
            side === 'buy' 
              ? "bg-trading-buy text-white" 
              : "bg-trading-panel text-text-secondary hover:text-text-primary"
          )}
        >
          Buy
        </button>
        <button
          onClick={() => setSide('sell')}
          className={cn(
            "flex-1 h-12 font-medium text-sm border-l border-trading-border transition-colors",
            side === 'sell' 
              ? "bg-loss text-white" 
              : "bg-trading-panel text-text-secondary hover:text-text-primary"
          )}
        >
          Sell
        </button>
      </div>
      
      <form onSubmit={handleSubmit} className="p-4 space-y-4">
        {/* Order Type */}
        <div className="flex bg-trading-bg rounded-lg p-1">
          {(['market', 'limit', 'stop'] as const).map((type) => (
            <button
              key={type}
              type="button"
              onClick={() => setOrderType(type)}
              className={cn(
                "flex-1 py-2 text-xs capitalize rounded transition-colors",
                orderType === type 
                  ? "bg-trading-buy text-white" 
                  : "text-text-secondary hover:text-text-primary"
              )}
            >
              {type}
            </button>
          ))}
        </div>
        
        {/* Amount Input */}
        <div>
          <label className="block text-xs text-text-secondary mb-2">
            Amount ({selectedSymbol.split('/')[0]})
          </label>
          <div className="relative">
            <Input
              type="text"
              placeholder="0.00000000"
              value={amount}
              onChange={(e) => handleAmountChange(e.target.value)}
              className="font-mono bg-trading-bg border-trading-border focus:border-trading-buy"
            />
            <button
              type="button"
              onClick={() => handlePercentage(100)}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-trading-buy hover:text-trading-buy/80"
            >
              Max
            </button>
          </div>
        </div>
        
        {/* Price Input (for limit orders) */}
        {orderType === 'limit' && (
          <div>
            <label className="block text-xs text-text-secondary mb-2">Price (USDT)</label>
            <Input
              type="text"
              placeholder={currentPrice}
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              className="font-mono bg-trading-bg border-trading-border focus:border-trading-buy"
            />
          </div>
        )}
        
        {/* Total */}
        <div>
          <label className="block text-xs text-text-secondary mb-2">Total (USDT)</label>
          <Input
            type="text"
            placeholder="0.00"
            value={total}
            onChange={(e) => handleTotalChange(e.target.value)}
            className="font-mono bg-trading-bg border-trading-border focus:border-trading-buy"
          />
        </div>
        
        {/* Percentage Buttons */}
        <div className="grid grid-cols-4 gap-2">
          {[25, 50, 75, 100].map((percentage) => (
            <button
              key={percentage}
              type="button"
              onClick={() => handlePercentage(percentage)}
              className="py-1 text-xs bg-trading-bg hover:bg-trading-border text-text-secondary hover:text-text-primary rounded transition-colors"
            >
              {percentage}%
            </button>
          ))}
        </div>
        
        {/* Available Balance */}
        <div className="flex justify-between text-xs">
          <span className="text-text-secondary">Available:</span>
          <span className="font-mono">
            {side === 'buy' ? '$1,000.00' : '0.58925 BTC'}
          </span>
        </div>
        
        {/* Submit Button */}
        <Button
          type="submit"
          disabled={!amount || parseFloat(amount) <= 0 || isCreatingOrder}
          className={cn(
            "w-full py-3 rounded-lg font-medium transition-colors",
            side === 'buy'
              ? "bg-trading-buy hover:bg-trading-buy/90 text-white"
              : "bg-loss hover:bg-loss/90 text-white"
          )}
        >
          {isCreatingOrder 
            ? 'Processing...' 
            : `${side === 'buy' ? 'Buy' : 'Sell'} ${selectedSymbol.split('/')[0]}`}
        </Button>
      </form>
    </div>
  );
}
