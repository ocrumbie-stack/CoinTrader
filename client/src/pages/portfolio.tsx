import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Wallet, TrendingUp, TrendingDown, DollarSign } from "lucide-react";
import { Sidebar } from "@/components/trading/sidebar";

export default function Portfolio() {
  const { data: portfolio, isLoading } = useQuery({
    queryKey: ['/api/portfolio/demo-user-123'],
  });

  const totalValue = Array.isArray(portfolio) ? portfolio.reduce((sum: number, item: any) => 
    sum + (parseFloat(item.amount) * parseFloat(item.currentPrice || '0')), 0
  ) : 0;

  const calculatePnL = (item: any) => {
    const currentValue = parseFloat(item.amount) * parseFloat(item.currentPrice || '0');
    const avgPrice = parseFloat(item.averagePrice || '0');
    const initialValue = parseFloat(item.amount) * avgPrice;
    return currentValue - initialValue;
  };

  if (isLoading) {
    return (
      <div className="flex min-h-screen bg-background">
        <Sidebar />
        <div className="flex-1 p-6">
          <div className="animate-pulse">
            <div className="h-8 bg-trading-border rounded w-48 mb-6"></div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
              {[1, 2, 3].map(i => (
                <div key={i} className="h-32 bg-trading-border rounded"></div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar />
      <div className="flex-1 p-6">
        <div className="max-w-7xl mx-auto">
          <h1 className="text-2xl font-bold text-text-primary mb-6">Portfolio</h1>
          
          {/* Portfolio Overview */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            <Card className="bg-trading-panel border-trading-border">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-text-secondary">
                  Total Value
                </CardTitle>
                <DollarSign className="h-4 w-4 text-text-secondary" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-text-primary">
                  ${totalValue.toLocaleString()}
                </div>
              </CardContent>
            </Card>

            <Card className="bg-trading-panel border-trading-border">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-text-secondary">
                  Assets
                </CardTitle>
                <Wallet className="h-4 w-4 text-text-secondary" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-text-primary">
                  {Array.isArray(portfolio) ? portfolio.length : 0}
                </div>
              </CardContent>
            </Card>

            <Card className="bg-trading-panel border-trading-border">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-text-secondary">
                  24h Change
                </CardTitle>
                <TrendingUp className="h-4 w-4 text-profit" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-profit">
                  +2.4%
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Holdings */}
          <Card className="bg-trading-panel border-trading-border">
            <CardHeader>
              <CardTitle className="text-text-primary">Holdings</CardTitle>
            </CardHeader>
            <CardContent>
              {!Array.isArray(portfolio) || portfolio.length === 0 ? (
                <div className="text-center py-12">
                  <Wallet className="w-12 h-12 text-text-secondary mx-auto mb-4" />
                  <p className="text-text-secondary">No assets in portfolio</p>
                  <p className="text-text-muted text-sm mt-2">Start trading to build your portfolio</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {portfolio.map((item: any, index: number) => {
                    const pnl = calculatePnL(item);
                    const pnlPercent = ((pnl / (parseFloat(item.amount) * parseFloat(item.averagePrice || '0'))) * 100) || 0;
                    
                    return (
                      <div key={index} className="flex items-center justify-between p-4 bg-trading-bg rounded-lg">
                        <div className="flex items-center space-x-4">
                          <div className="w-10 h-10 bg-trading-buy/20 rounded-full flex items-center justify-center">
                            <span className="text-xs font-bold text-trading-buy">
                              {item.symbol.split('/')[0].slice(0, 2)}
                            </span>
                          </div>
                          <div>
                            <div className="font-semibold text-text-primary">{item.symbol}</div>
                            <div className="text-sm text-text-secondary">
                              {parseFloat(item.amount).toFixed(6)} tokens
                            </div>
                          </div>
                        </div>
                        
                        <div className="text-right">
                          <div className="font-semibold text-text-primary">
                            ${(parseFloat(item.amount) * parseFloat(item.currentPrice || '0')).toLocaleString()}
                          </div>
                          <div className={`text-sm flex items-center ${pnl >= 0 ? 'text-profit' : 'text-loss'}`}>
                            {pnl >= 0 ? <TrendingUp className="w-3 h-3 mr-1" /> : <TrendingDown className="w-3 h-3 mr-1" />}
                            {pnl >= 0 ? '+' : ''}${pnl.toFixed(2)} ({pnlPercent.toFixed(2)}%)
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}