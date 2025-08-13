import { TradingProvider } from '@/contexts/trading-context';
import { Sidebar } from '@/components/trading/sidebar';
import { Header } from '@/components/trading/header';
import { Watchlist } from '@/components/trading/watchlist';
import { OrderBook } from '@/components/trading/order-book';
import { ChartPanel } from '@/components/trading/chart-panel';
import { TradingForm } from '@/components/trading/trading-form';
import { Portfolio } from '@/components/trading/portfolio';
import { RecentOrders } from '@/components/trading/recent-orders';

export default function Trading() {
  return (
    <TradingProvider>
      <div className="flex h-screen bg-trading-bg text-text-primary overflow-hidden">
        {/* Sidebar Navigation */}
        <Sidebar />

        {/* Main Content Area */}
        <div className="flex-1 flex flex-col">
          {/* Top Header */}
          <Header />

          {/* Main Trading Interface */}
          <div className="flex-1 flex overflow-hidden">
            {/* Left Panel - Watchlist & Order Book */}
            <div className="w-80 bg-trading-panel border-r border-trading-border flex flex-col overflow-hidden">
              <div className="flex-1 overflow-y-auto">
                <Watchlist />
                <OrderBook />
              </div>
            </div>

            {/* Center Panel - Chart */}
            <ChartPanel />

            {/* Right Panel - Trading & Portfolio */}
            <div className="w-80 bg-trading-panel border-l border-trading-border flex flex-col overflow-hidden">
              <div className="flex-1 overflow-y-auto">
                <TradingForm />
                <Portfolio />
                <RecentOrders />
              </div>
            </div>
          </div>
        </div>
      </div>
    </TradingProvider>
  );
}
