import { Home, TrendingUp, Wallet, History, Star, Settings, Search, Bot } from 'lucide-react';
import { Link, useLocation } from 'wouter';
import { cn } from '@/lib/utils';
import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

interface SidebarProps {
  className?: string;
}

export function Sidebar({ className }: SidebarProps) {
  const [location] = useLocation();
  const [settingsOpen, setSettingsOpen] = useState(false);
  
  // Settings state
  const [notifications, setNotifications] = useState(true);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [theme, setTheme] = useState('dark');
  const [autoRefresh, setAutoRefresh] = useState(true);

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
        <Dialog open={settingsOpen} onOpenChange={setSettingsOpen}>
          <DialogTrigger asChild>
            <button className="w-10 h-10 flex items-center justify-center rounded-lg text-text-secondary hover:bg-trading-border hover:text-text-primary transition-colors">
              <Settings className="w-4 h-4" />
            </button>
          </DialogTrigger>
          <DialogContent className="bg-trading-panel border-trading-border max-w-md">
            <DialogHeader>
              <DialogTitle className="text-text-primary">Settings</DialogTitle>
            </DialogHeader>
            <div className="space-y-6 py-4">
              {/* Theme Settings */}
              <div className="space-y-2">
                <Label className="text-sm font-medium text-text-primary">Theme</Label>
                <Select value={theme} onValueChange={setTheme}>
                  <SelectTrigger className="bg-trading-bg border-trading-border">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-trading-panel border-trading-border">
                    <SelectItem value="dark">Dark Theme</SelectItem>
                    <SelectItem value="light">Light Theme</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Notifications */}
              <div className="flex items-center justify-between">
                <div>
                  <Label className="text-sm font-medium text-text-primary">Push Notifications</Label>
                  <p className="text-xs text-text-secondary mt-1">Get alerts for price changes and bot activities</p>
                </div>
                <Switch 
                  checked={notifications} 
                  onCheckedChange={setNotifications}
                  className="data-[state=checked]:bg-trading-buy"
                />
              </div>

              {/* Sound Effects */}
              <div className="flex items-center justify-between">
                <div>
                  <Label className="text-sm font-medium text-text-primary">Sound Effects</Label>
                  <p className="text-xs text-text-secondary mt-1">Play sounds for order fills and alerts</p>
                </div>
                <Switch 
                  checked={soundEnabled} 
                  onCheckedChange={setSoundEnabled}
                  className="data-[state=checked]:bg-trading-buy"
                />
              </div>

              {/* Auto Refresh */}
              <div className="flex items-center justify-between">
                <div>
                  <Label className="text-sm font-medium text-text-primary">Auto Refresh Data</Label>
                  <p className="text-xs text-text-secondary mt-1">Automatically update prices and portfolio</p>
                </div>
                <Switch 
                  checked={autoRefresh} 
                  onCheckedChange={setAutoRefresh}
                  className="data-[state=checked]:bg-trading-buy"
                />
              </div>

              {/* Action Buttons */}
              <div className="flex justify-end space-x-2 pt-4 border-t border-trading-border">
                <Button
                  variant="outline"
                  onClick={() => setSettingsOpen(false)}
                  className="border-trading-border hover:bg-trading-bg"
                >
                  Cancel
                </Button>
                <Button 
                  onClick={() => {
                    // Save settings logic here
                    setSettingsOpen(false);
                    
                    // Show success notification
                    const toast = document.createElement('div');
                    toast.className = 'fixed top-4 right-4 bg-profit text-white px-4 py-2 rounded-lg shadow-lg z-50 text-sm font-medium';
                    toast.textContent = 'Settings saved successfully!';
                    document.body.appendChild(toast);
                    
                    setTimeout(() => {
                      toast.remove();
                    }, 2000);
                  }}
                  className="bg-trading-buy hover:bg-trading-buy/90"
                >
                  Save Settings
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
