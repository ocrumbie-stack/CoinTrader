import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useTrading } from '@/hooks/use-trading';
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
  symbol: z.string().min(1, 'Trading pair is required'),
  baseAmount: z.string().min(1, 'Amount is required'),
  rsiLower: z.number().min(1).max(100).optional(),
  rsiUpper: z.number().min(1).max(100).optional(),
  dcaInterval: z.number().min(1).optional(),
  fastEma: z.number().min(1).max(200).optional(),
  slowEma: z.number().min(1).max(200).optional(),
  longEma: z.number().min(1).max(200).optional(),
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
  ema: { name: 'EMA Bot', icon: '📊', description: 'EMA crossover: Buy when Fast crosses above Slow with both above Long' }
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
      name: '',
      type: 'ema',
      symbol: selectedSymbol,
      baseAmount: '100',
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
          symbol: data.symbol,
          isActive: false,
          config: {
            baseAmount: data.baseAmount,
            rsiLower: data.rsiLower,
            rsiUpper: data.rsiUpper,
            dcaAmount: data.baseAmount,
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

  const onSubmit = (data: CreateBotForm) => {
    createBotMutation.mutate(data);
  };

  if (isLoading) {
    return (
      <div className={cn("flex-1 bg-trading-bg flex items-center justify-center", className)}>
        <div className="text-text-secondary">Loading bots...</div>
      </div>
    );
  }

  return (
    <div className={cn("flex-1 bg-trading-bg flex flex-col", className)}>
      {/* Header */}
      <div className="h-12 bg-trading-panel border-b border-trading-border flex items-center justify-between px-4">
        <div className="flex items-center space-x-2">
          <Bot className="w-5 h-5 text-trading-buy" />
          <h2 className="text-lg font-semibold">Trading Bots</h2>
        </div>
        <Dialog open={createDialogOpen} onOpenChange={(open) => {
          setCreateDialogOpen(open);
          if (open) {
            // Reset form with current selected symbol when opening
            form.reset({
              name: '',
              type: 'ema',
              symbol: selectedSymbol,
              baseAmount: '100',
              rsiLower: 30,
              rsiUpper: 70,
              dcaInterval: 60,
              fastEma: 12,
              slowEma: 26,
              longEma: 50
            });
          }
        }}>
          <DialogTrigger asChild>
            <Button size="sm" className="bg-trading-buy hover:bg-trading-buy/90">
              <Plus className="w-4 h-4 mr-2" />
              Create Bot
            </Button>
          </DialogTrigger>
          <DialogContent className="bg-trading-panel border-trading-border">
            <DialogHeader>
              <DialogTitle className="text-lg font-semibold text-text-primary">Create Trading Bot</DialogTitle>
              <p className="text-sm text-text-secondary mt-1">
                Configure your automated trading strategy
              </p>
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
                        <Input {...field} className="bg-trading-bg border-trading-border" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="symbol"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-text-secondary">Trading Pair</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value || selectedSymbol}>
                        <FormControl>
                          <SelectTrigger className="bg-trading-bg border-trading-border">
                            <SelectValue />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent className="bg-trading-panel border-trading-border">
                          {cryptocurrencies.map((crypto) => (
                            <SelectItem key={crypto.symbol} value={crypto.symbol} className="hover:bg-trading-bg">
                              {crypto.symbol}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="baseAmount"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-text-secondary">Amount per Trade (USD)</FormLabel>
                      <FormControl>
                        <Input 
                          {...field} 
                          type="number"
                          step="0.01"
                          min="1"
                          className="bg-trading-bg border-trading-border text-text-primary"
                          placeholder="100"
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
                      <FormLabel className="text-text-secondary">Bot Strategy</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger className="bg-trading-bg border-trading-border">
                            <SelectValue />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent className="bg-trading-panel border-trading-border">
                          {Object.entries(BOT_TYPES).map(([key, type]) => (
                            <SelectItem key={key} value={key} className="hover:bg-trading-bg">
                              <div className="flex flex-col">
                                <span className="font-medium">{type.icon} {type.name}</span>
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

                <div className="flex justify-end space-x-2">
                  <Button 
                    type="button" 
                    variant="outline" 
                    onClick={() => setCreateDialogOpen(false)}
                    className="border-trading-border"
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

      {/* Bots List */}
      <div className="flex-1 p-4 space-y-4 overflow-y-auto">
        {bots.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center text-text-secondary">
            <Bot className="w-16 h-16 mb-4 opacity-50" />
            <h3 className="text-lg font-medium mb-2">No Trading Bots</h3>
            <p className="text-sm text-center mb-4">Create your first automated trading bot to get started</p>
            <Button onClick={() => {
              form.reset({
                name: '',
                type: 'ema',
                symbol: selectedSymbol,
                baseAmount: '100',
                rsiLower: 30,
                rsiUpper: 70,
                dcaInterval: 60,
                fastEma: 12,
                slowEma: 26,
                longEma: 50
              });
              setCreateDialogOpen(true);
            }} className="bg-trading-buy hover:bg-trading-buy/90">
              <Plus className="w-4 h-4 mr-2" />
              Create Bot
            </Button>
          </div>
        ) : (
          bots.map((bot) => (
            <Card key={bot.id} className="bg-trading-panel border-trading-border">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div className="text-2xl">{BOT_TYPES[bot.type]?.icon}</div>
                    <div>
                      <CardTitle className="text-base">{bot.name}</CardTitle>
                      <div className="flex items-center space-x-2 mt-1">
                        <Badge variant="outline" className="text-xs">
                          {BOT_TYPES[bot.type]?.name}
                        </Badge>
                        <Badge variant="outline" className="text-xs">
                          {bot.symbol}
                        </Badge>
                        <Badge 
                          className={cn(
                            "text-xs",
                            bot.isActive 
                              ? "bg-profit/20 text-profit border-profit" 
                              : "bg-text-muted/20 text-text-muted border-text-muted"
                          )}
                        >
                          {bot.isActive ? 'Active' : 'Stopped'}
                        </Badge>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => bot.isActive ? stopBotMutation.mutate(bot.id) : startBotMutation.mutate(bot.id)}
                      disabled={startBotMutation.isPending || stopBotMutation.isPending}
                      className={cn(
                        "border-trading-border",
                        bot.isActive ? "hover:bg-loss/20 hover:border-loss" : "hover:bg-profit/20 hover:border-profit"
                      )}
                    >
                      {bot.isActive ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => deleteBotMutation.mutate(bot.id)}
                      disabled={deleteBotMutation.isPending}
                      className="border-trading-border hover:bg-loss/20 hover:border-loss"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div className="flex items-center space-x-2">
                    <Activity className="w-4 h-4 text-text-muted" />
                    <span className="text-text-muted">Orders:</span>
                    <span className="font-mono">{bot.stats.ordersExecuted}</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <TrendingUp className="w-4 h-4 text-text-muted" />
                    <span className="text-text-muted">Volume:</span>
                    <span className="font-mono">${parseFloat(bot.stats.totalVolume).toFixed(2)}</span>
                  </div>
                </div>
                <div className="mt-3 text-xs text-text-muted">
                  {BOT_TYPES[bot.type]?.description}
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}