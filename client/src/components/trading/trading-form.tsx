import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTrading } from '@/hooks/use-trading';
import { useWebSocket } from '@/hooks/use-websocket';
import { apiRequest } from '@/lib/queryClient';
import { cn } from '@/lib/utils';

interface TradingFormProps {
  className?: string;
}

const createBotSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  type: z.enum(['grid', 'dca', 'momentum', 'rsi', 'macd', 'ema']),
  rsiLower: z.number().min(1).max(100).optional(),
  rsiUpper: z.number().min(1).max(100).optional(),
  dcaInterval: z.number().min(1).optional(),
  fastEma: z.number().min(1).max(200).optional(),
  slowEma: z.number().min(1).max(200).optional(),
  longEma: z.number().min(1).max(200).optional(),
});

type CreateBotForm = z.infer<typeof createBotSchema>;

const BOT_TYPES = {
  grid: { name: 'Grid Bot', description: 'Buy low, sell high within price range' },
  dca: { name: 'DCA Bot', description: 'Dollar-cost averaging at regular intervals' },
  momentum: { name: 'Momentum Bot', description: 'Follow price momentum using MACD' },
  rsi: { name: 'RSI Bot', description: 'Trade based on RSI overbought/oversold' },
  macd: { name: 'MACD Bot', description: 'Trade on MACD crossover signals' },
  ema: { name: 'EMA Bot', description: 'EMA crossover: Buy when Fast crosses above Slow with both above Long' }
};

export function TradingForm({ className }: TradingFormProps) {
  const [side, setSide] = useState<'buy' | 'sell'>('buy');
  const [orderType, setOrderType] = useState<'market' | 'limit' | 'stop' | 'bot'>('market');
  const [amount, setAmount] = useState('');
  const [price, setPrice] = useState('');
  const [total, setTotal] = useState('');
  const [showBotDialog, setShowBotDialog] = useState(false);
  
  const queryClient = useQueryClient();
  const userId = 'demo-user-123'; // Demo user
  
  const { selectedSymbol, getCurrentCrypto, createOrder, isCreatingOrder } = useTrading();
  const { priceUpdates } = useWebSocket();
  
  // Debug logging
  console.log('TradingForm - Selected Symbol:', selectedSymbol);
  
  const currentCrypto = getCurrentCrypto();
  const priceUpdate = priceUpdates.find(p => p.symbol === selectedSymbol);
  const currentPrice = priceUpdate?.price || currentCrypto?.currentPrice || '0';
  
  console.log('TradingForm - Current Crypto:', currentCrypto?.name, currentPrice);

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

  const form = useForm<CreateBotForm>({
    resolver: zodResolver(createBotSchema),
    defaultValues: {
      name: '',
      type: 'ema',
      rsiLower: 30,
      rsiUpper: 70,
      dcaInterval: 60,
      fastEma: 12,
      slowEma: 26,
      longEma: 50
    }
  });

  const createBotMutation = useMutation({
    mutationFn: async (data: CreateBotForm) => {
      const response = await fetch('/api/bots', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          userId,
          name: data.name,
          type: data.type,
          symbol: selectedSymbol,
          isActive: false,
          config: {
            baseAmount: amount || '10',
            rsiLower: data.rsiLower,
            rsiUpper: data.rsiUpper,
            dcaAmount: amount || '10',
            dcaInterval: data.dcaInterval,
            fastEma: data.fastEma,
            slowEma: data.slowEma,
            longEma: data.longEma
          },
          stats: {
            ordersExecuted: 0,
            totalVolume: '0',
            totalProfit: '0',
            winRate: 0
          }
        })
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to create bot');
      }
      
      return await response.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['/api/bots', userId] });
      setShowBotDialog(false);
      form.reset();
      
      // Show success notification
      const toast = document.createElement('div');
      toast.className = 'fixed top-4 right-4 bg-profit text-white px-4 py-2 rounded-lg shadow-lg z-50 text-sm font-medium';
      toast.textContent = `${data.name} bot created successfully!`;
      document.body.appendChild(toast);
      
      setTimeout(() => {
        toast.remove();
      }, 3000);
      
      // Reset form
      setAmount('');
      setPrice('');
      setTotal('');
      setOrderType('market');
    }
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (orderType === 'bot') {
      setShowBotDialog(true);
      return;
    }
    
    if (!amount || parseFloat(amount) <= 0) {
      return;
    }

    createOrder({
      symbol: selectedSymbol,
      side,
      type: orderType as 'market' | 'limit' | 'stop',
      amount,
      price: orderType === 'limit' ? price : undefined,
      total,
    });

    // Reset form
    setAmount('');
    setPrice('');
    setTotal('');
  };

  const onSubmitBot = (data: CreateBotForm) => {
    createBotMutation.mutate(data);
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
              onClick={() => {
                setOrderType(type);
                if (type === 'bot') {
                  setShowBotDialog(true);
                }
              }}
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
          disabled={orderType === 'bot' ? false : (!amount || parseFloat(amount) <= 0) || isCreatingOrder || createBotMutation.isPending}
          className={cn(
            "w-full py-3 rounded-lg font-medium transition-colors relative",
            orderType === 'bot' 
              ? "bg-blue-600 hover:bg-blue-700 text-white" 
              : side === 'buy'
                ? "bg-trading-buy hover:bg-trading-buy/90 text-white"
                : "bg-loss hover:bg-loss/90 text-white"
          )}
        >
          {isCreatingOrder || createBotMutation.isPending ? (
            <div className="flex items-center justify-center space-x-2">
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              <span>Processing...</span>
            </div>
          ) : orderType === 'bot' ? (
            `Create ${selectedSymbol.split('/')[0]} Bot`
          ) : (
            `${side === 'buy' ? 'Buy' : 'Sell'} ${selectedSymbol.split('/')[0]}`
          )}
        </Button>
      </form>

      {/* Bot Creation Dialog */}
      <Dialog open={showBotDialog} onOpenChange={setShowBotDialog}>
        <DialogContent className="bg-trading-panel border-trading-border max-w-md">
          <DialogHeader>
            <DialogTitle className="text-lg font-semibold text-text-primary">
              Create Trading Bot for {selectedSymbol}
            </DialogTitle>
            <p className="text-sm text-text-secondary mt-1">
              Configure your automated trading strategy with {amount ? `$${amount}` : '$10'} per trade
            </p>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmitBot)} className="space-y-4">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Bot Name</FormLabel>
                    <FormControl>
                      <Input {...field} className="bg-trading-bg border-trading-border" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="type"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Bot Type</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger className="bg-trading-bg border-trading-border">
                          <SelectValue placeholder="Select bot strategy" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent className="bg-trading-panel border-trading-border">
                        {Object.entries(BOT_TYPES).map(([key, type]) => (
                          <SelectItem key={key} value={key} className="hover:bg-trading-bg">
                            <div className="flex flex-col">
                              <span className="font-medium">{type.name}</span>
                              <span className="text-xs text-text-secondary">{type.description}</span>
                            </div>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {form.watch('type') === 'rsi' && (
                <>
                  <FormField
                    control={form.control}
                    name="rsiLower"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>RSI Lower Bound (Buy)</FormLabel>
                        <FormControl>
                          <Input 
                            {...field} 
                            type="number"
                            onChange={(e) => field.onChange(Number(e.target.value))}
                            className="bg-trading-bg border-trading-border" 
                            placeholder="30" 
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="rsiUpper"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>RSI Upper Bound (Sell)</FormLabel>
                        <FormControl>
                          <Input 
                            {...field} 
                            type="number"
                            onChange={(e) => field.onChange(Number(e.target.value))}
                            className="bg-trading-bg border-trading-border" 
                            placeholder="70" 
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </>
              )}

              {form.watch('type') === 'dca' && (
                <FormField
                  control={form.control}
                  name="dcaInterval"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>DCA Interval (minutes)</FormLabel>
                      <FormControl>
                        <Input 
                          {...field} 
                          type="number"
                          onChange={(e) => field.onChange(Number(e.target.value))}
                          className="bg-trading-bg border-trading-border" 
                          placeholder="60" 
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}

              {form.watch('type') === 'ema' && (
                <>
                  <FormField
                    control={form.control}
                    name="fastEma"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Fast EMA Period</FormLabel>
                        <FormControl>
                          <Input 
                            {...field} 
                            type="number"
                            onChange={(e) => field.onChange(Number(e.target.value))}
                            className="bg-trading-bg border-trading-border" 
                            placeholder="12" 
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="slowEma"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Slow EMA Period</FormLabel>
                        <FormControl>
                          <Input 
                            {...field} 
                            type="number"
                            onChange={(e) => field.onChange(Number(e.target.value))}
                            className="bg-trading-bg border-trading-border" 
                            placeholder="26" 
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="longEma"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Long-term EMA Period</FormLabel>
                        <FormControl>
                          <Input 
                            {...field} 
                            type="number"
                            onChange={(e) => field.onChange(Number(e.target.value))}
                            className="bg-trading-bg border-trading-border" 
                            placeholder="50" 
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </>
              )}

              <div className="flex justify-end space-x-3 pt-4 border-t border-trading-border">
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => setShowBotDialog(false)}
                  className="border-trading-border text-text-secondary hover:text-text-primary"
                >
                  Cancel
                </Button>
                <Button 
                  type="submit" 
                  disabled={createBotMutation.isPending}
                  className="bg-trading-buy hover:bg-trading-buy/90 min-w-[120px]"
                >
                  {createBotMutation.isPending ? (
                    <div className="flex items-center space-x-2">
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      <span>Creating...</span>
                    </div>
                  ) : (
                    'Create Bot'
                  )}
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
