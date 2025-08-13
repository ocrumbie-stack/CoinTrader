import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useTrading } from '@/contexts/trading-context';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { cn } from '@/lib/utils';

import { Bot, Play, Pause, Trash2, Plus, TrendingUp, Activity } from 'lucide-react';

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

const createBotSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  type: z.enum(['grid', 'dca', 'momentum', 'rsi', 'macd', 'ema']),
  rsiLower: z.number().min(1).max(100).optional(),
  rsiUpper: z.number().min(1).max(100).optional(),
  dcaInterval: z.number().min(1).optional(),
  fastEma: z.number().min(1).max(200).optional(),
  slowEma: z.number().min(1).max(200).optional(),
  longEma: z.number().min(1).max(200).optional(),
  
  // Bot-level TP/SL for overall cycle management
  takeProfitEnabled: z.boolean().optional(),
  takeProfitType: z.enum(['percentage', 'price']).optional(),
  takeProfitPrice: z.string().optional(),
  
  stopLossEnabled: z.boolean().optional(),
  stopLossType: z.enum(['percentage', 'price', 'trailing']).optional(),
  stopLossPrice: z.string().optional(),
  trailingPercent: z.string().optional(),
});

type CreateBotForm = z.infer<typeof createBotSchema>;

interface BotsPanelProps {
  className?: string;
}

const BOT_TYPES = {
  grid: { name: 'Grid Bot', icon: '⚡', description: 'Buy low, sell high within price range' },
  dca: { name: 'DCA Bot', icon: '📈', description: 'Dollar-cost averaging at regular intervals' },
  momentum: { name: 'Momentum Bot', icon: '🚀', description: 'Follow price momentum using MACD' },
  rsi: { name: 'RSI Bot', icon: '📊', description: 'Trade based on RSI overbought/oversold' },
  macd: { name: 'MACD Bot', icon: '📉', description: 'Trade on MACD crossover signals' },
  ema: { name: 'EMA Bot', icon: '📊', description: 'EMA entry signals with TP/SL exits - continuous cycle until cancelled' }
};

export function BotsPanel({ className }: BotsPanelProps) {
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const userId = 'demo-user-123'; // Demo user
  const queryClient = useQueryClient();
  const { selectedSymbol, cryptocurrencies } = useTrading();

  const { data: bots = [], isLoading } = useQuery({
    queryKey: ['/api/bots', userId],
    queryFn: () => fetch(`/api/bots/${userId}`).then(res => res.json()) as Promise<TradingBot[]>
  });

  const form = useForm<CreateBotForm>({
    resolver: zodResolver(createBotSchema),
    defaultValues: {
      takeProfitEnabled: false,
      takeProfitType: 'percentage',
      takeProfitPrice: '',
      stopLossEnabled: false,
      stopLossType: 'percentage',
      stopLossPrice: '',
      trailingPercent: '',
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
            baseAmount: '100',
            rsiLower: data.rsiLower,
            rsiUpper: data.rsiUpper,
            dcaAmount: '50',
            dcaInterval: data.dcaInterval,
            fastEma: data.fastEma,
            slowEma: data.slowEma,
            longEma: data.longEma,
            
            // Bot-level TP/SL for overall cycle management
            takeProfit: data.takeProfitEnabled ? {
              type: data.takeProfitType || 'percentage',
              price: data.takeProfitPrice || ''
            } : undefined,
            stopLoss: data.stopLossEnabled ? {
              type: data.stopLossType || 'percentage',
              price: data.stopLossPrice || '',
              trailingPercent: data.stopLossType === 'trailing' ? data.trailingPercent : undefined
            } : undefined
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
      setCreateDialogOpen(false);
      form.reset();
      
      // Show success notification
      const toast = document.createElement('div');
      toast.className = 'fixed top-4 right-4 bg-profit text-white px-4 py-2 rounded-lg shadow-lg z-50 text-sm font-medium';
      toast.textContent = `${data.name} bot created successfully!`;
      document.body.appendChild(toast);
      
      setTimeout(() => {
        toast.remove();
      }, 3000);
    }
  });

  const startBotMutation = useMutation({
    mutationFn: async (botId: string) => {
      const response = await fetch(`/api/bots/${botId}/start`, { method: 'POST' });
      if (!response.ok) throw new Error('Failed to start bot');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/bots', userId] });
    }
  });

  const stopBotMutation = useMutation({
    mutationFn: async (botId: string) => {
      const response = await fetch(`/api/bots/${botId}/stop`, { method: 'POST' });
      if (!response.ok) throw new Error('Failed to stop bot');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/bots', userId] });
    }
  });

  const deleteBotMutation = useMutation({
    mutationFn: async (botId: string) => {
      const response = await fetch(`/api/bots/${botId}`, { method: 'DELETE' });
      if (!response.ok) throw new Error('Failed to delete bot');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/bots', userId] });
    }
  });

  const formatProfit = (profit: string) => {
    const num = parseFloat(profit);
    const sign = num >= 0 ? '+' : '';
    return `${sign}$${Math.abs(num).toFixed(2)}`;
  };

  const formatVolume = (volume: string) => {
    const num = parseFloat(volume);
    if (num >= 1000000) {
      return `$${(num / 1000000).toFixed(1)}M`;
    } else if (num >= 1000) {
      return `$${(num / 1000).toFixed(1)}K`;
    }
    return `$${num.toFixed(2)}`;
  };

  if (isLoading) {
    return (
      <div className={cn("p-4", className)}>
        <div className="animate-pulse space-y-4">
          <div className="h-6 bg-trading-bg rounded w-32"></div>
          <div className="space-y-3">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="h-24 bg-trading-bg rounded"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  const onSubmit = (data: CreateBotForm) => {
    createBotMutation.mutate(data);
  };

  return (
    <div className={cn("flex flex-col h-full", className)}>
      <div className="p-4 flex-shrink-0 border-b border-trading-border">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-text-primary">Trading Bots</h2>
        <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
          <DialogTrigger asChild>
            <Button size="sm" className="bg-trading-buy hover:bg-trading-buy/90">
              <Plus className="w-4 h-4 mr-1" />
              Create Bot
            </Button>
          </DialogTrigger>
          <DialogContent className="bg-trading-panel border-trading-border max-w-md max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Create Trading Bot</DialogTitle>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Bot Name</FormLabel>
                      <FormControl>
                        <Input 
                          placeholder="My Trading Bot" 
                          className="bg-trading-bg border-trading-border"
                          {...field} 
                        />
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
                            <SelectValue placeholder="Select bot type" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent className="bg-trading-panel border-trading-border">
                          <SelectItem value="ema">EMA Bot - EMA crossover entry signals with TP/SL exits, runs continuously</SelectItem>
                          <SelectItem value="grid">Grid Bot - Buy low, sell high within price range</SelectItem>
                          <SelectItem value="dca">DCA Bot - Dollar-cost averaging at regular intervals</SelectItem>
                          <SelectItem value="rsi">RSI Bot - Trade based on RSI overbought/oversold</SelectItem>
                          <SelectItem value="macd">MACD Bot - Trade on MACD crossover signals</SelectItem>
                          <SelectItem value="momentum">Momentum Bot - Follow price momentum using MACD</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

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
                              type="number"
                              className="bg-trading-bg border-trading-border"
                              {...field}
                              onChange={(e) => field.onChange(parseInt(e.target.value))}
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
                              type="number"
                              className="bg-trading-bg border-trading-border"
                              {...field}
                              onChange={(e) => field.onChange(parseInt(e.target.value))}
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
                          <FormLabel>Long EMA Period</FormLabel>
                          <FormControl>
                            <Input 
                              type="number"
                              className="bg-trading-bg border-trading-border"
                              {...field}
                              onChange={(e) => field.onChange(parseInt(e.target.value))}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </>
                )}

                {form.watch('type') === 'rsi' && (
                  <>
                    <FormField
                      control={form.control}
                      name="rsiLower"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>RSI Lower Bound (Oversold)</FormLabel>
                          <FormControl>
                            <Input 
                              type="number"
                              className="bg-trading-bg border-trading-border"
                              {...field}
                              onChange={(e) => field.onChange(parseInt(e.target.value))}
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
                          <FormLabel>RSI Upper Bound (Overbought)</FormLabel>
                          <FormControl>
                            <Input 
                              type="number"
                              className="bg-trading-bg border-trading-border"
                              {...field}
                              onChange={(e) => field.onChange(parseInt(e.target.value))}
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
                            type="number"
                            className="bg-trading-bg border-trading-border"
                            {...field}
                            onChange={(e) => field.onChange(parseInt(e.target.value))}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                )}

                {/* Bot-level Take Profit/Stop Loss for overall cycle management */}
                <div className="border-t border-trading-border pt-4 mt-4">
                  <h4 className="text-sm font-medium text-text-primary mb-3">Bot Cycle Risk Management</h4>
                  <p className="text-xs text-text-secondary mb-4">These settings control the overall bot execution cycle</p>
                  
                  {/* Take Profit Section */}
                  <FormField
                    control={form.control}
                    name="takeProfitEnabled"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-center justify-between rounded-lg border border-trading-border p-3 shadow-sm">
                        <div className="space-y-0.5">
                          <FormLabel className="text-base">Take Profit</FormLabel>
                          <div className="text-xs text-text-secondary">Stop bot when profit target is reached</div>
                        </div>
                        <FormControl>
                          <input
                            type="checkbox"
                            checked={field.value}
                            onChange={field.onChange}
                            className="w-4 h-4 text-profit bg-trading-bg border-trading-border rounded"
                          />
                        </FormControl>
                      </FormItem>
                    )}
                  />

                  {form.watch('takeProfitEnabled') && (
                    <div className="mt-3 space-y-3">
                      <div className="grid grid-cols-2 gap-3">
                        <FormField
                          control={form.control}
                          name="takeProfitType"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>TP Type</FormLabel>
                              <Select onValueChange={field.onChange} defaultValue={field.value}>
                                <FormControl>
                                  <SelectTrigger className="bg-trading-bg border-trading-border">
                                    <SelectValue placeholder="Select type" />
                                  </SelectTrigger>
                                </FormControl>
                                <SelectContent className="bg-trading-panel border-trading-border">
                                  <SelectItem value="percentage">Percentage</SelectItem>
                                  <SelectItem value="price">Price</SelectItem>
                                </SelectContent>
                              </Select>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name="takeProfitPrice"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>
                                {form.watch('takeProfitType') === 'percentage' ? 'Percentage %' : 'Price'}
                              </FormLabel>
                              <FormControl>
                                <Input 
                                  placeholder={form.watch('takeProfitType') === 'percentage' ? '5' : '50000'}
                                  className="bg-trading-bg border-trading-border"
                                  {...field} 
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>
                    </div>
                  )}

                  {/* Stop Loss Section */}
                  <FormField
                    control={form.control}
                    name="stopLossEnabled"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-center justify-between rounded-lg border border-trading-border p-3 shadow-sm mt-3">
                        <div className="space-y-0.5">
                          <FormLabel className="text-base">Stop Loss</FormLabel>
                          <div className="text-xs text-text-secondary">Stop bot when loss limit is reached</div>
                        </div>
                        <FormControl>
                          <input
                            type="checkbox"
                            checked={field.value}
                            onChange={field.onChange}
                            className="w-4 h-4 text-loss bg-trading-bg border-trading-border rounded"
                          />
                        </FormControl>
                      </FormItem>
                    )}
                  />

                  {form.watch('stopLossEnabled') && (
                    <div className="mt-3 space-y-3">
                      <div className="grid grid-cols-2 gap-3">
                        <FormField
                          control={form.control}
                          name="stopLossType"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>SL Type</FormLabel>
                              <Select onValueChange={field.onChange} defaultValue={field.value}>
                                <FormControl>
                                  <SelectTrigger className="bg-trading-bg border-trading-border">
                                    <SelectValue placeholder="Select type" />
                                  </SelectTrigger>
                                </FormControl>
                                <SelectContent className="bg-trading-panel border-trading-border">
                                  <SelectItem value="percentage">Percentage</SelectItem>
                                  <SelectItem value="price">Price</SelectItem>
                                  <SelectItem value="trailing">Trailing</SelectItem>
                                </SelectContent>
                              </Select>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name="stopLossPrice"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>
                                {form.watch('stopLossType') === 'percentage' ? 'Percentage %' : 
                                 form.watch('stopLossType') === 'trailing' ? 'Trail %' : 'Price'}
                              </FormLabel>
                              <FormControl>
                                <Input 
                                  placeholder={
                                    form.watch('stopLossType') === 'percentage' ? '2' :
                                    form.watch('stopLossType') === 'trailing' ? '1' : '45000'
                                  }
                                  className="bg-trading-bg border-trading-border"
                                  {...field} 
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex justify-end space-x-2 pt-4">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setCreateDialogOpen(false)}
                    className="border-trading-border hover:bg-trading-bg"
                  >
                    Cancel
                  </Button>
                  <Button 
                    type="submit"
                    disabled={createBotMutation.isPending}
                    className="bg-trading-buy hover:bg-trading-buy/90"
                  >
                    {createBotMutation.isPending ? 'Creating...' : 'Create Bot'}
                  </Button>
                </div>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

        <div className="text-sm text-text-secondary">
          {bots.filter(bot => bot.isActive).length} of {bots.length} bots running
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4">

      {bots.length === 0 ? (
        <div className="text-center py-8 space-y-3">
          <Bot className="w-12 h-12 mx-auto text-text-muted" />
          <div>
            <h3 className="font-medium text-text-primary">No bots created yet</h3>
            <p className="text-sm text-text-secondary mt-1">
              Go to the trading form and select "Bot" to create your first automated trading bot
            </p>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {bots.map((bot) => (
            <Card key={bot.id} className="bg-trading-panel border-trading-border">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div className="text-lg">{BOT_TYPES[bot.type].icon}</div>
                    <div>
                      <CardTitle className="text-sm">{bot.name}</CardTitle>
                      <div className="flex items-center space-x-2 mt-1">
                        <Badge variant="outline" className="text-xs">
                          {BOT_TYPES[bot.type].name}
                        </Badge>
                        <Badge variant="outline" className="text-xs">
                          {bot.symbol}
                        </Badge>
                        <Badge 
                          variant={bot.isActive ? "default" : "secondary"}
                          className={cn(
                            "text-xs",
                            bot.isActive ? "bg-profit text-white" : "bg-trading-bg text-text-secondary"
                          )}
                        >
                          {bot.isActive ? 'Active' : 'Stopped'}
                        </Badge>
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex items-center space-x-1">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        if (bot.isActive) {
                          stopBotMutation.mutate(bot.id);
                        } else {
                          startBotMutation.mutate(bot.id);
                        }
                      }}
                      disabled={startBotMutation.isPending || stopBotMutation.isPending}
                      className="h-8 w-8 p-0"
                    >
                      {bot.isActive ? 
                        <Pause className="w-3 h-3" /> : 
                        <Play className="w-3 h-3" />
                      }
                    </Button>
                    
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => deleteBotMutation.mutate(bot.id)}
                      disabled={deleteBotMutation.isPending}
                      className="h-8 w-8 p-0 text-loss hover:text-loss"
                    >
                      <Trash2 className="w-3 h-3" />
                    </Button>
                  </div>
                </div>
              </CardHeader>
              
              <CardContent className="pt-0">
                <div className="grid grid-cols-2 gap-4 text-xs">
                  <div>
                    <div className="text-text-secondary">Orders Executed</div>
                    <div className="font-mono font-medium">{bot.stats.ordersExecuted}</div>
                  </div>
                  <div>
                    <div className="text-text-secondary">Win Rate</div>
                    <div className="font-mono font-medium">{bot.stats.winRate.toFixed(1)}%</div>
                  </div>
                  <div>
                    <div className="text-text-secondary">Total Volume</div>
                    <div className="font-mono font-medium">{formatVolume(bot.stats.totalVolume)}</div>
                  </div>
                  <div>
                    <div className="text-text-secondary">Total P&L</div>
                    <div className={cn(
                      "font-mono font-medium",
                      parseFloat(bot.stats.totalProfit) >= 0 ? "text-profit" : "text-loss"
                    )}>
                      {formatProfit(bot.stats.totalProfit)}
                    </div>
                  </div>
                </div>
                
                {bot.stats.lastExecuted && (
                  <div className="mt-3 pt-3 border-t border-trading-border">
                    <div className="flex items-center space-x-1 text-xs text-text-secondary">
                      <Activity className="w-3 h-3" />
                      <span>Last executed: {new Date(bot.stats.lastExecuted).toLocaleString()}</span>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
      </div>
    </div>
  );
}