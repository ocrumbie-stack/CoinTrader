import { useTrading } from '@/hooks/use-trading';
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
      <h3 className="text-sm font-medium mb-3">Portfolio</h3>
      <div className="space-y-2 text-sm">
        <div className="flex justify-between">
          <span className="text-text-secondary">Total Balance:</span>
          <span className="font-mono">{formatCurrency(mockTotalBalance)}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-text-secondary">Available:</span>
          <span className="font-mono">{formatCurrency(mockAvailable)}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-text-secondary">In Orders:</span>
          <span className="font-mono">{formatCurrency(mockInOrders)}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-text-secondary">24h PnL:</span>
          <span className={cn(
            "font-mono",
            mockPnL >= 0 ? "text-profit" : "text-loss"
          )}>
            {formatPnL(mockPnL)}
          </span>
        </div>
      </div>
    </div>
  );
}
