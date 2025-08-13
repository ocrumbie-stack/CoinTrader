import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTrading } from '@/contexts/trading-context';
import { useWebSocket } from '@/hooks/use-websocket';
import { apiRequest } from '@/lib/queryClient';
import { cn } from '@/lib/utils';

interface TradingFormProps {
  className?: string;
}

interface TradingBot {
  id: string;
  name: string;
  type: 'grid' | 'dca' | 'momentum' | 'rsi' | 'macd' | 'ema';
  symbol: string;
  isActive: boolean;
  config: any;
  stats: {
    ordersExecuted: number;
    totalVolume: string;
    totalProfit: string;
    winRate: number;
    lastExecuted?: string;
  };
  createdAt: string;
  updatedAt: string;
}

export function TradingForm({ className }: TradingFormProps) {
  const [side, setSide] = useState<'buy' | 'sell'>('buy');
  const [orderType, setOrderType] = useState<'market' | 'limit' | 'stop' | 'bot'>('market');
  const [amount, setAmount] = useState('');
  const [price, setPrice] = useState('');
  const [total, setTotal] = useState('');
  const [selectedBotId, setSelectedBotId] = useState<string>('');
  
  // TP/SL state
  const [enableTakeProfit, setEnableTakeProfit] = useState(false);
  const [enableStopLoss, setEnableStopLoss] = useState(false);
  const [takeProfitType, setTakeProfitType] = useState<'price' | 'percentage'>('percentage');
  const [stopLossType, setStopLossType] = useState<'price' | 'percentage'>('percentage');
  const [takeProfitPrice, setTakeProfitPrice] = useState('');
  const [takeProfitPercentage, setTakeProfitPercentage] = useState('');
  const [stopLossPrice, setStopLossPrice] = useState('');
  const [stopLossPercentage, setStopLossPercentage] = useState('');
  const [enableTrailingStop, setEnableTrailingStop] = useState(false);
  const [trailingStopPercentage, setTrailingStopPercentage] = useState('');
  
  const queryClient = useQueryClient();
  const userId = 'demo-user-123'; // Demo user
  
  const { selectedSymbol, getCurrentCrypto, createOrder, isCreatingOrder } = useTrading();
  const { priceUpdates } = useWebSocket();
  
  const currentCrypto = getCurrentCrypto();
  const priceUpdate = priceUpdates.find(p => p.symbol === selectedSymbol);
  const currentPrice = priceUpdate?.price || currentCrypto?.currentPrice || '0';

  // Fetch user's bots
  const { data: bots = [] } = useQuery({
    queryKey: ['/api/bots', userId],
    queryFn: () => fetch(`/api/bots/${userId}`).then(res => res.json()) as Promise<TradingBot[]>
  });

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

  // Execute bot mutation
  const executeBotMutation = useMutation({
    mutationFn: async (botId: string) => {
      const response = await fetch(`/api/bots/${botId}/start`, { 
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          symbol: selectedSymbol,
          amount: amount || '10'
        })
      });
      if (!response.ok) throw new Error('Failed to start bot');
      return response.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['/api/bots', userId] });
      
      // Show success notification
      const toast = document.createElement('div');
      toast.className = 'fixed top-4 right-4 bg-profit text-white px-4 py-2 rounded-lg shadow-lg z-50 text-sm font-medium';
      toast.textContent = `Bot started successfully!`;
      document.body.appendChild(toast);
      
      setTimeout(() => {
        toast.remove();
      }, 3000);
      
      // Reset form
      setAmount('');
      setPrice('');
      setTotal('');
      setSelectedBotId('');
      setOrderType('market');
    }
  });

  // Calculate TP/SL prices based on percentage
  const calculateTpSlPrices = () => {
    const currentPriceNum = parseFloat(currentPrice);
    const orderPriceNum = orderType === 'limit' ? parseFloat(price) : currentPriceNum;
    
    if (!orderPriceNum) return { tpPrice: '', slPrice: '' };
    
    let tpPrice = '';
    let slPrice = '';
    
    if (enableTakeProfit && takeProfitType === 'percentage' && takeProfitPercentage) {
      const tpPercent = parseFloat(takeProfitPercentage) / 100;
      tpPrice = side === 'buy' 
        ? (orderPriceNum * (1 + tpPercent)).toFixed(2)
        : (orderPriceNum * (1 - tpPercent)).toFixed(2);
    } else if (enableTakeProfit && takeProfitType === 'price' && takeProfitPrice) {
      tpPrice = takeProfitPrice;
    }
    
    if (enableStopLoss && stopLossType === 'percentage' && stopLossPercentage) {
      const slPercent = parseFloat(stopLossPercentage) / 100;
      slPrice = side === 'buy' 
        ? (orderPriceNum * (1 - slPercent)).toFixed(2)
        : (orderPriceNum * (1 + slPercent)).toFixed(2);
    } else if (enableStopLoss && stopLossType === 'price' && stopLossPrice) {
      slPrice = stopLossPrice;
    }
    
    return { tpPrice, slPrice };
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (orderType === 'bot') {
      if (!selectedBotId) return;
      executeBotMutation.mutate(selectedBotId);
      return;
    }
    
    if (!amount || parseFloat(amount) <= 0) {
      return;
    }

    const { tpPrice, slPrice } = calculateTpSlPrices();
    
    createOrder({
      symbol: selectedSymbol,
      side,
      type: orderType as 'market' | 'limit' | 'stop',
      amount,
      price: orderType === 'limit' ? price : undefined,
      total,
      takeProfit: enableTakeProfit ? {
        price: tpPrice,
        type: takeProfitType
      } : undefined,
      stopLoss: enableStopLoss ? {
        price: slPrice,
        type: stopLossType,
        trailing: enableTrailingStop ? {
          percentage: trailingStopPercentage
        } : undefined
      } : undefined
    });

    // Reset form
    setAmount('');
    setPrice('');
    setTotal('');
    setEnableTakeProfit(false);
    setEnableStopLoss(false);
    setTakeProfitPrice('');
    setTakeProfitPercentage('');
    setStopLossPrice('');
    setStopLossPercentage('');
    setEnableTrailingStop(false);
    setTrailingStopPercentage('');
  };



  return (
    <div className={cn("border-b border-trading-border", className)}>
      {/* Trading Pair Header */}
      <div className="p-3 border-b border-trading-border bg-trading-panel">
        <div className="flex items-center justify-between">
          <div>
            <div className="font-semibold text-text-primary">{selectedSymbol}</div>
            <div className="text-xs text-text-secondary">{currentCrypto?.name || 'Cryptocurrency'}</div>
          </div>
          <div className="text-right">
            <div className="font-mono text-sm text-text-primary">${parseFloat(currentPrice).toLocaleString()}</div>
            <div className={cn(
              "text-xs",
              parseFloat(currentCrypto?.priceChange24h || '0') >= 0 ? "text-profit" : "text-loss"
            )}>
              {parseFloat(currentCrypto?.priceChange24h || '0') >= 0 ? '+' : ''}{parseFloat(currentCrypto?.priceChange24h || '0').toFixed(2)}%
            </div>
          </div>
        </div>
      </div>
      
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
        <div className="flex bg-trading-bg rounded-lg p-1 gap-1">
          {(['market', 'limit', 'stop', 'bot'] as const).map((type) => (
            <button
              key={type}
              type="button"
              onClick={() => setOrderType(type)}
              className={cn(
                "flex-1 py-2.5 text-xs capitalize rounded-md font-medium transition-all duration-200",
                orderType === type 
                  ? type === 'bot'
                    ? "bg-blue-600 text-white shadow-sm"
                    : "bg-trading-buy text-white shadow-sm" 
                  : "text-text-secondary hover:text-text-primary hover:bg-trading-border/50"
              )}
            >
              {type}
            </button>
          ))}
        </div>
        
        {/* Bot Selection */}
        {orderType === 'bot' && (
          <div>
            <label className="block text-xs text-text-secondary mb-2">Select Bot</label>
            <Select value={selectedBotId} onValueChange={setSelectedBotId}>
              <SelectTrigger className="bg-trading-bg border-trading-border">
                <SelectValue placeholder={bots.length === 0 ? "No bots available - create one in Bots tab" : "Choose a bot to execute"} />
              </SelectTrigger>
              <SelectContent className="bg-trading-panel border-trading-border">
                {bots.map((bot) => (
                  <SelectItem key={bot.id} value={bot.id}>
                    <div className="flex items-center justify-between w-full">
                      <span>{bot.name}</span>
                      <div className="flex items-center space-x-2 ml-3">
                        <span className="text-xs text-text-secondary capitalize">{bot.type}</span>
                        <span className={cn(
                          "px-1.5 py-0.5 text-xs rounded",
                          bot.isActive ? "bg-profit/20 text-profit" : "bg-text-muted/20 text-text-muted"
                        )}>
                          {bot.isActive ? 'Active' : 'Stopped'}
                        </span>
                      </div>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {bots.length === 0 && (
              <p className="text-xs text-text-secondary mt-1">
                Go to the Bots tab to create your first trading bot
              </p>
            )}
          </div>
        )}

        {/* Amount Input */}
        {orderType !== 'bot' && (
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
        )}
        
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
        {orderType !== 'bot' && (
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
        )}
        
        {/* Percentage Buttons */}
        {orderType !== 'bot' && (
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
        )}
        
        {/* Available Balance */}
        {orderType !== 'bot' && (
          <div className="flex justify-between text-xs">
            <span className="text-text-secondary">Available:</span>
            <span className="font-mono">
              {side === 'buy' ? '$1,000.00' : '0.58925 BTC'}
            </span>
          </div>
        )}

        {/* Take Profit / Stop Loss Section */}
        {orderType !== 'bot' && (
          <div className="space-y-3 pt-2 border-t border-trading-border">
            <div className="text-xs font-medium text-text-secondary mb-3">Risk Management</div>
            
            {/* Take Profit */}
            <div className="space-y-2">
              <div className="flex items-center space-x-2">
                <Checkbox 
                  id="take-profit"
                  checked={enableTakeProfit}
                  onCheckedChange={(checked) => setEnableTakeProfit(checked as boolean)}
                  className="data-[state=checked]:bg-profit data-[state=checked]:border-profit"
                />
                <label htmlFor="take-profit" className="text-xs text-text-secondary cursor-pointer">
                  Take Profit
                </label>
                {enableTakeProfit && (
                  <Select value={takeProfitType} onValueChange={(value: 'price' | 'percentage') => setTakeProfitType(value)}>
                    <SelectTrigger className="w-20 h-6 text-xs bg-trading-bg border-trading-border">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-trading-panel border-trading-border">
                      <SelectItem value="percentage">%</SelectItem>
                      <SelectItem value="price">$</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              </div>
              
              {enableTakeProfit && (
                <div className="flex space-x-2">
                  {takeProfitType === 'percentage' ? (
                    <Input
                      type="number"
                      placeholder="5.0"
                      value={takeProfitPercentage}
                      onChange={(e) => setTakeProfitPercentage(e.target.value)}
                      className="text-xs bg-trading-bg border-trading-border h-8"
                    />
                  ) : (
                    <Input
                      type="number"
                      placeholder={side === 'buy' ? (parseFloat(currentPrice) * 1.05).toFixed(2) : (parseFloat(currentPrice) * 0.95).toFixed(2)}
                      value={takeProfitPrice}
                      onChange={(e) => setTakeProfitPrice(e.target.value)}
                      className="text-xs font-mono bg-trading-bg border-trading-border h-8"
                    />
                  )}
                  {takeProfitType === 'percentage' && enableTakeProfit && takeProfitPercentage && (
                    <div className="flex items-center text-xs text-text-secondary bg-trading-bg px-2 rounded border border-trading-border">
                      ${calculateTpSlPrices().tpPrice}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Stop Loss */}
            <div className="space-y-2">
              <div className="flex items-center space-x-2">
                <Checkbox 
                  id="stop-loss"
                  checked={enableStopLoss}
                  onCheckedChange={(checked) => setEnableStopLoss(checked as boolean)}
                  className="data-[state=checked]:bg-loss data-[state=checked]:border-loss"
                />
                <label htmlFor="stop-loss" className="text-xs text-text-secondary cursor-pointer">
                  Stop Loss
                </label>
                {enableStopLoss && (
                  <Select value={stopLossType} onValueChange={(value: 'price' | 'percentage') => setStopLossType(value)}>
                    <SelectTrigger className="w-20 h-6 text-xs bg-trading-bg border-trading-border">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-trading-panel border-trading-border">
                      <SelectItem value="percentage">%</SelectItem>
                      <SelectItem value="price">$</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              </div>
              
              {enableStopLoss && (
                <div className="flex space-x-2">
                  {stopLossType === 'percentage' ? (
                    <Input
                      type="number"
                      placeholder="3.0"
                      value={stopLossPercentage}
                      onChange={(e) => setStopLossPercentage(e.target.value)}
                      className="text-xs bg-trading-bg border-trading-border h-8"
                    />
                  ) : (
                    <Input
                      type="number"
                      placeholder={side === 'buy' ? (parseFloat(currentPrice) * 0.95).toFixed(2) : (parseFloat(currentPrice) * 1.05).toFixed(2)}
                      value={stopLossPrice}
                      onChange={(e) => setStopLossPrice(e.target.value)}
                      className="text-xs font-mono bg-trading-bg border-trading-border h-8"
                    />
                  )}
                  {stopLossType === 'percentage' && enableStopLoss && stopLossPercentage && (
                    <div className="flex items-center text-xs text-text-secondary bg-trading-bg px-2 rounded border border-trading-border">
                      ${calculateTpSlPrices().slPrice}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Trailing Stop */}
            {enableStopLoss && (
              <div className="space-y-2 pl-6">
                <div className="flex items-center space-x-2">
                  <Checkbox 
                    id="trailing-stop"
                    checked={enableTrailingStop}
                    onCheckedChange={(checked) => setEnableTrailingStop(checked as boolean)}
                    className="data-[state=checked]:bg-blue-600 data-[state=checked]:border-blue-600"
                  />
                  <label htmlFor="trailing-stop" className="text-xs text-text-secondary cursor-pointer">
                    Trailing Stop
                  </label>
                </div>
                
                {enableTrailingStop && (
                  <Input
                    type="number"
                    placeholder="2.0"
                    value={trailingStopPercentage}
                    onChange={(e) => setTrailingStopPercentage(e.target.value)}
                    className="text-xs bg-trading-bg border-trading-border h-8 w-full"
                  />
                )}
              </div>
            )}
          </div>
        )}
        
        {/* Submit Button */}
        <Button
          type="submit"
          disabled={orderType === 'bot' ? (!selectedBotId || executeBotMutation.isPending) : (!amount || parseFloat(amount) <= 0) || isCreatingOrder}
          className={cn(
            "w-full py-3 rounded-lg font-medium transition-colors relative",
            orderType === 'bot' 
              ? "bg-blue-600 hover:bg-blue-700 text-white" 
              : side === 'buy'
                ? "bg-trading-buy hover:bg-trading-buy/90 text-white"
                : "bg-loss hover:bg-loss/90 text-white"
          )}
        >
          {(isCreatingOrder || executeBotMutation.isPending) ? (
            <div className="flex items-center justify-center space-x-2">
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              <span>Processing...</span>
            </div>
          ) : orderType === 'bot' ? (
            selectedBotId ? `Execute ${bots.find(b => b.id === selectedBotId)?.name || 'Bot'}` : 'Select Bot'
          ) : (
            `${side === 'buy' ? 'Buy' : 'Sell'} ${selectedSymbol.split('/')[0]}`
          )}
        </Button>
      </form>
    </div>
  );
}
