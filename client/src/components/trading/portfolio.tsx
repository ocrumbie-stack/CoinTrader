import { useTrading } from '@/contexts/trading-context';
import { cn } from '@/lib/utils';

interface PortfolioProps {
  className?: string;
}

export function Portfolio({ className }: PortfolioProps) {
  const { getPortfolioTotals } = useTrading();
  const { totalBalance, totalPnL } = getPortfolioTotals();

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
    }).format(value);
  };

  const formatPnL = (value: number) => {
    const percentage = totalBalance > 0 ? (value / totalBalance) * 100 : 0;
    const sign = value >= 0 ? '+' : '';
    return `${sign}${formatCurrency(value)} (${sign}${percentage.toFixed(2)}%)`;
  };

  // Mock values for demo
  const mockTotalBalance = 25420.87;
  const mockAvailable = 18645.32;
  const mockInOrders = 6775.55;
  const mockPnL = 423.15;

  return (
    <div className={cn("p-4 border-b border-trading-border", className)}>
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-text-primary">Portfolio Overview</h3>
            <div className="text-xs text-text-secondary bg-trading-bg px-2 py-1 rounded">
              24h
            </div>
          </div>
          <div className="grid grid-cols-1 gap-3">
            <div className="bg-trading-bg rounded-lg p-3">
              <div className="text-xs text-text-secondary mb-1">Total Balance</div>
              <div className="text-lg font-semibold text-text-primary">{formatCurrency(mockTotalBalance)}</div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="bg-trading-bg rounded-lg p-3">
                <div className="text-xs text-text-secondary mb-1">Available</div>
                <div className="text-sm font-medium text-text-primary">{formatCurrency(mockAvailable)}</div>
              </div>
              <div className="bg-trading-bg rounded-lg p-3">
                <div className="text-xs text-text-secondary mb-1">In Orders</div>
                <div className="text-sm font-medium text-text-primary">{formatCurrency(mockInOrders)}</div>
              </div>
            </div>
            <div className="bg-trading-bg rounded-lg p-3">
              <div className="text-xs text-text-secondary mb-1">24h P&L</div>
              <div className={cn(
                "text-sm font-semibold",
                mockPnL >= 0 ? "text-profit" : "text-loss"
              )}>
                {formatPnL(mockPnL)}
              </div>
            </div>
          </div>
        </div>
    </div>
  );
}
