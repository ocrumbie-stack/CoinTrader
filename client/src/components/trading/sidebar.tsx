import { Home, TrendingUp, Wallet, History, Star, Settings, Search, Bot } from 'lucide-react';
import { Link, useLocation } from 'wouter';
import { cn } from '@/lib/utils';

interface SidebarProps {
  className?: string;
}

export function Sidebar({ className }: SidebarProps) {
  const [location] = useLocation();

  const navItems = [
    { href: '/', icon: Home, label: 'Trading' },
    { href: '/screener', icon: Search, label: 'Screener' },
    { href: '/bots', icon: Bot, label: 'Bots' },
    { href: '/portfolio', icon: Wallet, label: 'Portfolio' },
    { href: '/orders', icon: History, label: 'Orders' },
    { href: '/watchlist', icon: Star, label: 'Watchlist' },
  ];

  return (
    <div className={cn("w-16 bg-trading-panel border-r border-trading-border flex flex-col items-center py-4 space-y-6", className)}>
      <div className="w-10 h-10 bg-trading-buy rounded-lg flex items-center justify-center">
        <TrendingUp className="w-5 h-5 text-white" />
      </div>
      
      <nav className="flex flex-col space-y-4">
        {navItems.map((item) => {
          const isActive = location === item.href;
          return (
            <Link key={item.href} href={item.href}>
              <div className={cn(
                "w-10 h-10 flex items-center justify-center rounded-lg transition-colors cursor-pointer",
                isActive 
                  ? "bg-trading-buy/20 text-trading-buy" 
                  : "text-text-secondary hover:bg-trading-border hover:text-text-primary"
              )}>
                <item.icon className="w-4 h-4" />
              </div>
            </Link>
          );
        })}
      </nav>
      
      <div className="mt-auto">
        <button className="w-10 h-10 flex items-center justify-center rounded-lg text-text-secondary hover:bg-trading-border hover:text-text-primary transition-colors">
          <Settings className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
