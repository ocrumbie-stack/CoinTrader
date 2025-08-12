import { useTrading } from '@/hooks/use-trading';
import { cn } from '@/lib/utils';

interface RecentOrdersProps {
  className?: string;
}

export function RecentOrders({ className }: RecentOrdersProps) {
  const { orders } = useTrading();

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
      default:
        return 'text-text-secondary';
    }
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
                <span className={cn("text-xs capitalize", getStatusColor(order.status))}>
                  {order.status}
                </span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-text-secondary">{order.symbol}</span>
                <span className="font-mono">{formatAmount(order.amount)}</span>
              </div>
              <div className="flex justify-between text-xs mt-1">
                <span className="text-text-secondary">
                  @{formatPrice(order.price)}
                </span>
                <span className="font-mono">{formatTotal(order.total)}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
