import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Star, StarOff, Search, TrendingUp, TrendingDown, Plus } from "lucide-react";
import { Sidebar } from "@/components/trading/sidebar";
import { cn } from "@/lib/utils";
import { toast } from "@/hooks/use-toast";
import { useState } from "react";

export default function Watchlist() {
  const [searchQuery, setSearchQuery] = useState("");
  const queryClient = useQueryClient();
  
  const { data: watchlist, isLoading } = useQuery({
    queryKey: ['/api/watchlist/demo-user-123'],
  });

  const { data: cryptocurrencies } = useQuery({
    queryKey: ['/api/cryptocurrencies'],
  });

  const addToWatchlistMutation = useMutation({
    mutationFn: async (cryptoId: string) => {
      const response = await fetch('/api/watchlist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          userId: 'demo-user-123', 
          cryptocurrencyId: cryptoId 
        })
      });
      if (!response.ok) throw new Error('Failed to add to watchlist');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/watchlist/demo-user-123'] });
      toast({
        title: "Added to Watchlist",
        description: "Cryptocurrency added to your watchlist",
      });
    }
  });

  const removeFromWatchlistMutation = useMutation({
    mutationFn: async (cryptoId: string) => {
      const response = await fetch(`/api/watchlist/${cryptoId}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: 'demo-user-123' })
      });
      if (!response.ok) throw new Error('Failed to remove from watchlist');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/watchlist/demo-user-123'] });
      toast({
        title: "Removed from Watchlist",
        description: "Cryptocurrency removed from your watchlist",
      });
    }
  });

  const watchlistCryptoIds = Array.isArray(watchlist) ? watchlist.map((item: any) => item.cryptocurrencyId) : [];
  
  // Get detailed crypto data for watchlist items
  const watchlistCryptos = Array.isArray(cryptocurrencies) ? cryptocurrencies.filter((crypto: any) => 
    watchlistCryptoIds.includes(crypto.id)
  ) : [];

  // Available cryptos to add (not in watchlist)
  const availableCryptos = Array.isArray(cryptocurrencies) ? cryptocurrencies.filter((crypto: any) => 
    !watchlistCryptoIds.includes(crypto.id) &&
    (crypto.symbol.toLowerCase().includes(searchQuery.toLowerCase()) ||
     crypto.name?.toLowerCase().includes(searchQuery.toLowerCase()))
  ) : [];

  const formatPrice = (price: string) => {
    return parseFloat(price).toLocaleString();
  };

  const formatChange = (change: string) => {
    const changeNum = parseFloat(change);
    return `${changeNum >= 0 ? '+' : ''}${changeNum.toFixed(2)}%`;
  };

  if (isLoading) {
    return (
      <div className="flex min-h-screen bg-background">
        <Sidebar />
        <div className="flex-1 p-6">
          <div className="animate-pulse">
            <div className="h-8 bg-trading-border rounded w-48 mb-6"></div>
            <div className="space-y-4">
              {[1, 2, 3].map(i => (
                <div key={i} className="h-20 bg-trading-border rounded"></div>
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
          <h1 className="text-2xl font-bold text-text-primary mb-6">Watchlist</h1>
          
          {/* Current Watchlist */}
          <Card className="bg-trading-panel border-trading-border mb-8">
            <CardHeader>
              <CardTitle className="text-text-primary flex items-center">
                <Star className="w-5 h-5 mr-2 text-yellow-400" />
                My Watchlist ({watchlistCryptos.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              {watchlistCryptos.length === 0 ? (
                <div className="text-center py-12">
                  <Star className="w-12 h-12 text-text-secondary mx-auto mb-4" />
                  <p className="text-text-secondary">Your watchlist is empty</p>
                  <p className="text-text-muted text-sm mt-2">Add cryptocurrencies to track their performance</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {watchlistCryptos.map((crypto: any) => {
                    const change = parseFloat(crypto.change24h || '0');
                    const watchlistItem = Array.isArray(watchlist) ? watchlist.find((item: any) => item.cryptocurrencyId === crypto.id) : null;
                    
                    return (
                      <div key={crypto.id} className="flex items-center justify-between p-4 bg-trading-bg rounded-lg hover:bg-trading-border/50 transition-colors">
                        <div className="flex items-center space-x-4">
                          <div className="w-10 h-10 bg-trading-buy/20 rounded-full flex items-center justify-center">
                            <span className="text-xs font-bold text-trading-buy">
                              {crypto.symbol.split('/')[0].slice(0, 2)}
                            </span>
                          </div>
                          <div>
                            <div className="font-semibold text-text-primary">{crypto.symbol}</div>
                            <div className="text-sm text-text-secondary">{crypto.name || crypto.symbol}</div>
                          </div>
                        </div>
                        
                        <div className="flex items-center space-x-6">
                          <div className="text-right">
                            <div className="font-semibold text-text-primary">
                              ${formatPrice(crypto.currentPrice)}
                            </div>
                            <div className={cn("text-sm flex items-center", change >= 0 ? 'text-profit' : 'text-loss')}>
                              {change >= 0 ? <TrendingUp className="w-3 h-3 mr-1" /> : <TrendingDown className="w-3 h-3 mr-1" />}
                              {formatChange(crypto.change24h || '0')}
                            </div>
                          </div>
                          
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => removeFromWatchlistMutation.mutate(watchlistItem?.id)}
                            disabled={removeFromWatchlistMutation.isPending}
                            className="h-8 w-8 p-0 text-yellow-400 hover:text-yellow-300 hover:bg-yellow-400/10"
                          >
                            <Star className="w-4 h-4 fill-current" />
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Add to Watchlist */}
          <Card className="bg-trading-panel border-trading-border">
            <CardHeader>
              <CardTitle className="text-text-primary flex items-center">
                <Plus className="w-5 h-5 mr-2" />
                Add to Watchlist
              </CardTitle>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-text-secondary w-4 h-4" />
                <Input
                  placeholder="Search cryptocurrencies..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10 bg-trading-bg border-trading-border"
                />
              </div>
            </CardHeader>
            <CardContent>
              {availableCryptos.length === 0 ? (
                <div className="text-center py-8">
                  <Search className="w-12 h-12 text-text-secondary mx-auto mb-4" />
                  <p className="text-text-secondary">
                    {searchQuery ? 'No cryptocurrencies found' : 'All available cryptocurrencies are in your watchlist'}
                  </p>
                </div>
              ) : (
                <div className="space-y-3 max-h-96 overflow-y-auto">
                  {availableCryptos.slice(0, 20).map((crypto: any) => {
                    const change = parseFloat(crypto.change24h || '0');
                    
                    return (
                      <div key={crypto.id} className="flex items-center justify-between p-4 bg-trading-bg rounded-lg hover:bg-trading-border/50 transition-colors">
                        <div className="flex items-center space-x-4">
                          <div className="w-10 h-10 bg-trading-buy/20 rounded-full flex items-center justify-center">
                            <span className="text-xs font-bold text-trading-buy">
                              {crypto.symbol.split('/')[0].slice(0, 2)}
                            </span>
                          </div>
                          <div>
                            <div className="font-semibold text-text-primary">{crypto.symbol}</div>
                            <div className="text-sm text-text-secondary">{crypto.name || crypto.symbol}</div>
                          </div>
                        </div>
                        
                        <div className="flex items-center space-x-6">
                          <div className="text-right">
                            <div className="font-semibold text-text-primary">
                              ${formatPrice(crypto.currentPrice)}
                            </div>
                            <div className={cn("text-sm flex items-center", change >= 0 ? 'text-profit' : 'text-loss')}>
                              {change >= 0 ? <TrendingUp className="w-3 h-3 mr-1" /> : <TrendingDown className="w-3 h-3 mr-1" />}
                              {formatChange(crypto.change24h || '0')}
                            </div>
                          </div>
                          
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => addToWatchlistMutation.mutate(crypto.id)}
                            disabled={addToWatchlistMutation.isPending}
                            className="h-8 w-8 p-0 text-text-secondary hover:text-yellow-400 hover:bg-yellow-400/10"
                          >
                            <StarOff className="w-4 h-4" />
                          </Button>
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