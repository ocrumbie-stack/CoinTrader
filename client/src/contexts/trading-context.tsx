import { createContext, useContext, useState, useCallback, ReactNode } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import type { Order, Portfolio, Watchlist, Cryptocurrency } from '@shared/schema';
import { useToast } from '@/hooks/use-toast';

const DEMO_USER_ID = 'demo-user-123';

interface TradingContextType {
  selectedSymbol: string;
  setSelectedSymbol: (symbol: string) => void;
  cryptocurrencies: Cryptocurrency[];
  orders: Order[];
  portfolio: Portfolio[];
  watchlist: Watchlist[];
  getCurrentCrypto: () => Cryptocurrency | undefined;
  getPortfolioTotals: () => { totalBalance: number; totalPnL: number };
  createOrder: (orderData: {
    symbol: string;
    side: 'buy' | 'sell';
    type: 'market' | 'limit' | 'stop';
    amount: string;
    price?: string;
    total?: string;
    takeProfit?: {
      price: string;
      type: 'price' | 'percentage';
    };
    stopLoss?: {
      price: string;
      type: 'price' | 'percentage' | 'trailing';
      trailing?: {
        percentage: string;
      };
    };
  }) => void;
  addToWatchlist: (symbol: string) => void;
  removeFromWatchlist: (symbol: string) => void;
  isCreatingOrder: boolean;
  isLoading: boolean;
}

const TradingContext = createContext<TradingContextType | undefined>(undefined);

export function TradingProvider({ children }: { children: ReactNode }) {
  const [selectedSymbol, setSelectedSymbol] = useState('BTC/USDT');
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // State management for selected symbol

  // Fetch cryptocurrencies
  const { data: cryptocurrencies = [], isLoading: cryptosLoading } = useQuery<Cryptocurrency[]>({
    queryKey: ['/api/cryptocurrencies'],
  });

  // Fetch user orders
  const { data: orders = [], isLoading: ordersLoading } = useQuery<Order[]>({
    queryKey: ['/api/orders', DEMO_USER_ID],
  });

  // Fetch user portfolio
  const { data: portfolio = [], isLoading: portfolioLoading } = useQuery<Portfolio[]>({
    queryKey: ['/api/portfolio', DEMO_USER_ID],
  });

  // Fetch user watchlist
  const { data: watchlist = [], isLoading: watchlistLoading } = useQuery<Watchlist[]>({
    queryKey: ['/api/watchlist', DEMO_USER_ID],
  });

  // Create order mutation
  const createOrderMutation = useMutation({
    mutationFn: async (orderData: {
      symbol: string;
      side: 'buy' | 'sell';
      type: 'market' | 'limit' | 'stop';
      amount: string;
      price?: string;
      total?: string;
      takeProfit?: {
        price: string;
        type: 'price' | 'percentage';
      };
      stopLoss?: {
        price: string;
        type: 'price' | 'percentage' | 'trailing';
        trailing?: {
          percentage: string;
        };
      };
    }) => {
      const response = await apiRequest('POST', '/api/orders', {
        ...orderData,
        userId: DEMO_USER_ID,
      });
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Order placed successfully",
        description: "Your order has been submitted to the exchange.",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/orders', DEMO_USER_ID] });
      queryClient.invalidateQueries({ queryKey: ['/api/portfolio', DEMO_USER_ID] });
    },
    onError: (error) => {
      toast({
        title: "Order failed",
        description: "Failed to place order. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Add to watchlist mutation
  const addToWatchlistMutation = useMutation({
    mutationFn: async (symbol: string) => {
      const response = await apiRequest('POST', '/api/watchlist', {
        userId: DEMO_USER_ID,
        symbol,
      });
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Added to watchlist",
        description: "Symbol has been added to your watchlist.",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/watchlist', DEMO_USER_ID] });
    },
    onError: () => {
      toast({
        title: "Failed to add to watchlist",
        description: "Please try again.",
        variant: "destructive",
      });
    },
  });

  // Remove from watchlist mutation
  const removeFromWatchlistMutation = useMutation({
    mutationFn: async (symbol: string) => {
      const response = await apiRequest('DELETE', `/api/watchlist/${DEMO_USER_ID}/${symbol}`);
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Removed from watchlist",
        description: "Symbol has been removed from your watchlist.",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/watchlist', DEMO_USER_ID] });
    },
  });

  // Get current crypto data
  const getCurrentCrypto = useCallback(() => {
    return cryptocurrencies.find(crypto => crypto.symbol === selectedSymbol);
  }, [cryptocurrencies, selectedSymbol]);

  // Calculate portfolio totals
  const getPortfolioTotals = useCallback(() => {
    let totalBalance = 0;
    let totalPnL = 0;

    portfolio.forEach(holding => {
      const crypto = cryptocurrencies.find(c => c.symbol === holding.symbol);
      if (crypto) {
        const currentValue = parseFloat(holding.amount) * parseFloat(crypto.currentPrice);
        const originalValue = parseFloat(holding.amount) * parseFloat(holding.avgPrice);
        const pnl = currentValue - originalValue;
        
        totalBalance += currentValue;
        totalPnL += pnl;
      }
    });

    return { totalBalance, totalPnL };
  }, [portfolio, cryptocurrencies]);

  // Enhanced setSelectedSymbol to ensure proper state updates
  const handleSetSelectedSymbol = (symbol: string) => {
    setSelectedSymbol(symbol);
  };

  const value: TradingContextType = {
    selectedSymbol,
    setSelectedSymbol: handleSetSelectedSymbol,
    cryptocurrencies,
    orders: orders.slice(0, 10), // Recent orders
    portfolio,
    watchlist,
    getCurrentCrypto,
    getPortfolioTotals,
    createOrder: createOrderMutation.mutate,
    addToWatchlist: addToWatchlistMutation.mutate,
    removeFromWatchlist: removeFromWatchlistMutation.mutate,
    isCreatingOrder: createOrderMutation.isPending,
    isLoading: cryptosLoading || ordersLoading || portfolioLoading || watchlistLoading,
  };

  return (
    <TradingContext.Provider value={value}>
      {children}
    </TradingContext.Provider>
  );
}

export function useTrading() {
  const context = useContext(TradingContext);
  if (context === undefined) {
    throw new Error('useTrading must be used within a TradingProvider');
  }
  return context;
}