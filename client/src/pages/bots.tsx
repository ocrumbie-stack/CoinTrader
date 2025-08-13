import { BotsPanel } from '@/components/trading/bots-panel';

export function Bots() {
  return (
    <div className="h-screen bg-trading-bg">
      <div className="container mx-auto p-6 max-w-4xl">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-text-primary">Trading Bots</h1>
          <p className="text-text-secondary mt-1">
            Monitor and manage your automated trading bots. Create new bots from the trading interface.
          </p>
        </div>
        
        <BotsPanel className="bg-trading-panel rounded-lg border border-trading-border" />
      </div>
    </div>
  );
}