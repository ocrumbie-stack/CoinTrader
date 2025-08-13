import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { History, X, Clock, CheckCircle, XCircle } from "lucide-react";
import { Sidebar } from "@/components/trading/sidebar";
import { cn } from "@/lib/utils";
import { toast } from "@/hooks/use-toast";

export default function Orders() {
  const queryClient = useQueryClient();
  
  const { data: orders, isLoading } = useQuery({
    queryKey: ['/api/orders/demo-user-123'],
  });

  const cancelOrderMutation = useMutation({
    mutationFn: async (orderId: string) => {
      const response = await fetch(`/api/orders/${orderId}/cancel`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: 'demo-user-123' })
      });
      if (!response.ok) throw new Error('Failed to cancel order');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/orders/demo-user-123'] });
      toast({
        title: "Order Cancelled",
        description: "Order has been successfully cancelled",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to cancel order",
        variant: "destructive",
      });
    }
  });

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'filled': return 'text-profit';
      case 'active': return 'text-blue-400';
      case 'cancelled': return 'text-text-secondary';
      case 'open': return 'text-yellow-400';
      default: return 'text-text-secondary';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'filled': return <CheckCircle className="w-4 h-4" />;
      case 'active': return <Clock className="w-4 h-4" />;
      case 'cancelled': return <XCircle className="w-4 h-4" />;
      case 'open': return <Clock className="w-4 h-4" />;
      default: return <Clock className="w-4 h-4" />;
    }
  };

  const formatAmount = (amount: string | null) => {
    if (!amount || amount === '0') return '0';
    return parseFloat(amount).toFixed(6);
  };

  const formatPrice = (price: string | null) => {
    if (!price) return '0';
    return parseFloat(price).toLocaleString();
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
                <div key={i} className="h-24 bg-trading-border rounded"></div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Separate active/open orders from historical orders
  const activeOrders = Array.isArray(orders) ? orders.filter((order: any) => order.status === 'active' || order.status === 'open') : [];
  const historicalOrders = Array.isArray(orders) ? orders.filter((order: any) => order.status === 'filled' || order.status === 'cancelled') : [];

  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar />
      <div className="flex-1 p-6">
        <div className="max-w-7xl mx-auto">
          <h1 className="text-2xl font-bold text-text-primary mb-6">Order Management</h1>
          
          {/* Active Orders */}
          <Card className="bg-trading-panel border-trading-border mb-8">
            <CardHeader>
              <CardTitle className="text-text-primary flex items-center">
                <Clock className="w-5 h-5 mr-2" />
                Active Orders ({activeOrders.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              {activeOrders.length === 0 ? (
                <div className="text-center py-8">
                  <History className="w-12 h-12 text-text-secondary mx-auto mb-4" />
                  <p className="text-text-secondary">No active orders</p>
                  <p className="text-text-muted text-sm mt-2">Your active orders will appear here</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {activeOrders.map((order: any) => (
                    <div key={order.id} className="flex items-center justify-between p-4 bg-trading-bg rounded-lg">
                      <div className="flex items-center space-x-4">
                        <div className={cn("flex items-center space-x-2", getStatusColor(order.status))}>
                          {getStatusIcon(order.status)}
                          <span className="text-xs font-medium uppercase">
                            {order.side}
                          </span>
                        </div>
                        
                        <div>
                          <div className="font-semibold text-text-primary">{order.symbol}</div>
                          <div className="text-sm text-text-secondary">
                            {order.type === 'bot' ? (
                              <span className="text-blue-400">
                                Bot: {order.type === 'bot' && order.status === 'active' ? 'Running' : 'Stopped'}
                              </span>
                            ) : (
                              `${formatAmount(order.amount)} @ $${formatPrice(order.price)}`
                            )}
                          </div>
                        </div>
                      </div>
                      
                      <div className="flex items-center space-x-4">
                        <div className="text-right">
                          <Badge variant="outline" className={cn("text-xs", getStatusColor(order.status))}>
                            {order.status}
                          </Badge>
                          {order.type === 'bot' && order.status === 'active' && (
                            <div className="text-xs text-blue-400 mt-1 animate-pulse">● Running</div>
                          )}
                        </div>
                        
                        {(order.status === 'active' || order.status === 'open') && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => cancelOrderMutation.mutate(order.id)}
                            disabled={cancelOrderMutation.isPending}
                            className="h-8 px-3 text-xs bg-loss/20 border-loss/30 text-loss hover:bg-loss/30"
                          >
                            <X className="w-3 h-3 mr-1" />
                            Cancel
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Historical Orders */}
          <Card className="bg-trading-panel border-trading-border">
            <CardHeader>
              <CardTitle className="text-text-primary flex items-center">
                <History className="w-5 h-5 mr-2" />
                Order History ({historicalOrders.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              {historicalOrders.length === 0 ? (
                <div className="text-center py-8">
                  <History className="w-12 h-12 text-text-secondary mx-auto mb-4" />
                  <p className="text-text-secondary">No order history</p>
                  <p className="text-text-muted text-sm mt-2">Completed orders will appear here</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {historicalOrders.map((order: any) => (
                    <div key={order.id} className="flex items-center justify-between p-4 bg-trading-bg rounded-lg">
                      <div className="flex items-center space-x-4">
                        <div className={cn("flex items-center space-x-2", getStatusColor(order.status))}>
                          {getStatusIcon(order.status)}
                          <span className="text-xs font-medium uppercase">
                            {order.side}
                          </span>
                        </div>
                        
                        <div>
                          <div className="font-semibold text-text-primary">{order.symbol}</div>
                          <div className="text-sm text-text-secondary">
                            {formatAmount(order.amount)} @ ${formatPrice(order.price)}
                          </div>
                          <div className="text-xs text-text-muted">
                            {order.createdAt ? new Date(order.createdAt).toLocaleString() : 'Unknown'}
                          </div>
                        </div>
                      </div>
                      
                      <div className="text-right">
                        <Badge variant="outline" className={cn("text-xs", getStatusColor(order.status))}>
                          {order.status}
                        </Badge>
                        <div className="text-sm font-semibold text-text-primary mt-1">
                          ${order.total ? parseFloat(order.total).toLocaleString() : '0'}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}