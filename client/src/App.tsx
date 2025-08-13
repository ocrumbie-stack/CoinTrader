import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import Trading from "@/pages/trading";
import ScreenerPage from "@/pages/screener";
import { Bots } from "@/pages/bots";
import Portfolio from "@/pages/portfolio";
import Orders from "@/pages/orders";
import Watchlist from "@/pages/watchlist";
import NotFound from "@/pages/not-found";

function Router() {
  return (
    <Switch>
      <Route path="/" component={Trading} />
      <Route path="/trading" component={Trading} />
      <Route path="/screener" component={ScreenerPage} />
      <Route path="/bots" component={Bots} />
      <Route path="/portfolio" component={Portfolio} />
      <Route path="/orders" component={Orders} />
      <Route path="/watchlist" component={Watchlist} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
