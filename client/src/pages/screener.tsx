import { Sidebar } from '@/components/trading/sidebar';
import { Header } from '@/components/trading/header';
import { Screener } from '@/components/trading/screener';

export default function ScreenerPage() {
  return (
    <div className="flex h-screen bg-trading-bg text-text-primary">
      {/* Sidebar Navigation */}
      <Sidebar />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col">
        {/* Top Header */}
        <Header />

        {/* Screener Interface */}
        <Screener className="flex-1" />
      </div>
    </div>
  );
}