import { TradingProvider } from '@/contexts/trading-context';
import { BotsPanel } from '@/components/trading/bots-panel';

export function Bots() {
  return (
    <TradingProvider>
      <div className="h-screen bg-trading-bg flex">
        <BotsPanel className="w-full" />
      </div>
    </TradingProvider>
  );
}