import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

import { Bot, Play, Pause, Trash2, TrendingUp, Activity } from 'lucide-react';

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
  const userId = 'demo-user-123'; // Demo user
  const queryClient = useQueryClient();

  const { data: bots = [], isLoading } = useQuery({
    queryKey: ['/api/bots', userId],
    queryFn: () => fetch(`/api/bots/${userId}`).then(res => res.json()) as Promise<TradingBot[]>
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

  return (
    <div className={cn("p-4 space-y-4 overflow-y-auto", className)}>
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-text-primary">Active Bots</h2>
        <div className="text-sm text-text-secondary">
          {bots.filter(bot => bot.isActive).length} of {bots.length} running
        </div>
      </div>

      <div className="text-sm text-text-secondary bg-trading-bg/50 p-3 rounded-lg">
        <p>💡 <strong>Tip:</strong> Create new bots directly from the trading form by selecting "Bot" as your order type. Bots automatically use your current trading settings.</p>
      </div>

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
  );
}