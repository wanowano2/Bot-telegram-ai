import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import ChatPage from "./pages/ChatPage";
import { useAuth } from "@/_core/hooks/useAuth";
import { Loader2, LogIn } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getLoginUrl } from "@/const";

function Router() {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <Loader2 className="w-8 h-8 animate-spin" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="flex items-center justify-center h-screen bg-background">
        <div className="text-center space-y-6">
          <div className="space-y-2">
            <h1 className="text-4xl font-bold text-foreground">ChatGPT</h1>
            <p className="text-muted-foreground">مساعد ذكي للدردشة والبرمجة</p>
          </div>
          <p className="text-foreground max-w-md mx-auto">
            يرجى تسجيل الدخول للبدء في الدردشة مع الذكاء الاصطناعي
          </p>
          <Button
            onClick={() => {
              window.location.href = getLoginUrl();
            }}
            className="gap-2 bg-accent text-accent-foreground hover:bg-accent/90"
            size="lg"
          >
            <LogIn className="w-5 h-5" />
            تسجيل الدخول
          </Button>
        </div>
      </div>
    );
  }

  return (
    <Switch>
      <Route path={"*"} component={ChatPage} />
    </Switch>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider
        defaultTheme="dark"
      >
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
