import { TradingProvider } from '@/contexts/trading-context';
import { BotsPanel } from '@/components/trading/bots-panel';
import { Sidebar } from '@/components/trading/sidebar';

export function Bots() {
  return (
    <TradingProvider>
      <div className="h-screen bg-trading-bg flex">
        <Sidebar />
        <BotsPanel className="flex-1" />
      </div>
    </TradingProvider>
  );
}