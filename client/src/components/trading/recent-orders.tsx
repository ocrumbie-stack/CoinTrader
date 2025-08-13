import { useTrading } from '@/contexts/trading-context';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import { toast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';

interface RecentOrdersProps {
  className?: string;
}

export function RecentOrders({ className }: RecentOrdersProps) {
  const { orders } = useTrading();
  const queryClient = useQueryClient();
  const userId = 'demo-user-123';

  // Cancel order mutation (including active bot orders)
  const cancelOrderMutation = useMutation({
    mutationFn: async (orderId: string) => {
      const response = await apiRequest('POST', `/api/orders/${orderId}/cancel`, {
        userId
      });
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Order cancelled",
        description: "Order has been cancelled successfully.",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/orders'] });
      queryClient.invalidateQueries({ queryKey: ['/api/bots'] });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to cancel order.",
        variant: "destructive",
      });
    },
  });

  const formatAmount = (amount: string) => {
    return parseFloat(amount).toFixed(4);
  };

  const formatPrice = (price?: string) => {
    if (!price) return '0.00';
    return parseFloat(price).toLocaleString('en-US', { minimumFractionDigits: 2 });
  };

  const formatTotal = (total?: string) => {
    if (!total) return '0.00';
    return parseFloat(total).toLocaleString('en-US', { 
      style: 'currency', 
      currency: 'USD',
      minimumFractionDigits: 2 
    });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'filled':
        return 'text-profit';
      case 'cancelled':
        return 'text-text-muted';
      case 'partial':
        return 'text-yellow-500';
      case 'active':
        return 'text-blue-400';
      default:
        return 'text-text-secondary';
    }
  };

  const getOrderTypeDisplay = (order: any) => {
    if (order.type === 'bot') {
      return order.status === 'active' ? 'Bot Running' : 'Bot';
    }
    return order.type;
  };

  return (
    <div className={cn("flex-1 overflow-hidden flex flex-col", className)}>
      <div className="p-4 border-b border-trading-border">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-medium">Recent Orders</h3>
          <button className="text-xs text-trading-buy hover:text-trading-buy/80">
            View All
          </button>
        </div>
        
        <div className="space-y-2">
          {orders.length === 0 && (
            <div className="text-center py-8">
              <p className="text-text-secondary text-sm">No recent orders</p>
              <p className="text-text-muted text-xs mt-1">Your trading history will appear here</p>
            </div>
          )}
          
          {orders.map((order) => (
            <div key={order.id} className="bg-trading-bg rounded-lg p-3">
              <div className="flex items-center justify-between mb-1">
                <span className={cn(
                  "text-xs font-medium uppercase",
                  order.side === 'buy' ? "text-profit" : "text-loss"
                )}>
                  {order.side}
                </span>
                <div className="flex items-center space-x-2">
                  <span className={cn("text-xs capitalize", getStatusColor(order.status))}>
                    {order.status}
                  </span>
                  {order.status === 'active' && order.type === 'bot' && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => cancelOrderMutation.mutate(order.id)}
                      disabled={cancelOrderMutation.isPending}
                      className="h-5 px-2 text-xs bg-loss/20 border-loss/30 text-loss hover:bg-loss/30"
                    >
                      Stop
                    </Button>
                  )}
                </div>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-text-secondary">{order.symbol}</span>
                <span className="text-text-primary">{order.type === 'bot' && order.status === 'active' ? 'Dynamic' : formatAmount(order.amount)}</span>
              </div>
              <div className="flex justify-between text-xs mt-1">
                <span className="text-text-secondary capitalize">{getOrderTypeDisplay(order)}</span>
                <span className="text-text-primary">{order.type === 'bot' && order.status === 'active' ? 'Auto' : `$${formatPrice(order.price || '0')}`}</span>
              </div>
              <div className="flex justify-between text-xs mt-1">
                <span className="text-text-secondary">
                  {order.type === 'bot' && order.status === 'active' ? 'Status' : 'Total'}
                </span>
                <span className="text-text-primary">
                  {order.type === 'bot' && order.status === 'active' ? (
                    <span className="text-blue-400 animate-pulse">● Running</span>
                  ) : (
                    formatTotal(order.total || '0')
                  )}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
