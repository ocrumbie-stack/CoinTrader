import { Home, TrendingUp, Wallet, History, Star, Settings } from 'lucide-react';
import { cn } from '@/lib/utils';

interface SidebarProps {
  className?: string;
}

export function Sidebar({ className }: SidebarProps) {
  return (
    <div className={cn("w-16 bg-trading-panel border-r border-trading-border flex flex-col items-center py-4 space-y-6", className)}>
      <div className="w-10 h-10 bg-trading-buy rounded-lg flex items-center justify-center">
        <TrendingUp className="w-5 h-5 text-white" />
      </div>
      
      <nav className="flex flex-col space-y-4">
        <a href="#" className="w-10 h-10 flex items-center justify-center rounded-lg bg-trading-buy/20 text-trading-buy hover:bg-trading-buy/30 transition-colors">
          <Home className="w-4 h-4" />
        </a>
        <a href="#" className="w-10 h-10 flex items-center justify-center rounded-lg text-text-secondary hover:bg-trading-border hover:text-text-primary transition-colors">
          <TrendingUp className="w-4 h-4" />
        </a>
        <a href="#" className="w-10 h-10 flex items-center justify-center rounded-lg text-text-secondary hover:bg-trading-border hover:text-text-primary transition-colors">
          <Wallet className="w-4 h-4" />
        </a>
        <a href="#" className="w-10 h-10 flex items-center justify-center rounded-lg text-text-secondary hover:bg-trading-border hover:text-text-primary transition-colors">
          <History className="w-4 h-4" />
        </a>
        <a href="#" className="w-10 h-10 flex items-center justify-center rounded-lg text-text-secondary hover:bg-trading-border hover:text-text-primary transition-colors">
          <Star className="w-4 h-4" />
        </a>
      </nav>
      
      <div className="mt-auto">
        <a href="#" className="w-10 h-10 flex items-center justify-center rounded-lg text-text-secondary hover:bg-trading-border hover:text-text-primary transition-colors">
          <Settings className="w-4 h-4" />
        </a>
      </div>
    </div>
  );
}
