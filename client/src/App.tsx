import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app-sidebar";
import { ThemeProvider } from "@/components/theme-provider";
import { ThemeToggle } from "@/components/theme-toggle";
import { useMe } from "@/hooks/use-me";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { LogOut, Loader2 } from "lucide-react";
import NotFound from "@/pages/not-found";
import Dashboard from "@/pages/dashboard";
import Members from "@/pages/members";
import MemberDetail from "@/pages/member-detail";
import Register from "@/pages/register";
import Checkin from "@/pages/checkin";
import Landing from "@/pages/landing";
import MyMessages from "@/pages/my-messages";
import CoachMessages from "@/pages/coach-messages";
import CreateChallenge from "@/pages/create-challenge";
import Intake from "@/pages/intake";
import SettingsPage from "@/pages/settings";

function CoachRouter() {
  return (
    <Switch>
      <Route path="/" component={Dashboard} />
      <Route path="/members" component={Members} />
      <Route path="/members/:id" component={MemberDetail} />
      <Route path="/register" component={Register} />
      <Route path="/checkin" component={Checkin} />
      <Route path="/messages" component={CoachMessages} />
      <Route path="/messages/:participantId" component={CoachMessages} />
      <Route path="/settings" component={SettingsPage} />
      <Route component={NotFound} />
    </Switch>
  );
}

function MemberRouter() {
  return (
    <Switch>
      <Route path="/" component={Dashboard} />
      <Route path="/members/:id" component={MemberDetail} />
      <Route path="/checkin" component={Checkin} />
      <Route path="/messages" component={MyMessages} />
      <Route path="/settings" component={SettingsPage} />
      <Route component={NotFound} />
    </Switch>
  );
}

function AuthenticatedApp() {
  const { me, isOwner, hasChallenge, hasParticipant } = useMe();

  if (isOwner && !hasChallenge) {
    return (
      <div className="min-h-screen bg-background">
        <header className="flex items-center justify-end gap-2 p-3 border-b">
          <ThemeToggle />
          <a href="/api/logout">
            <Button size="icon" variant="ghost" data-testid="button-logout">
              <LogOut className="h-4 w-4" />
            </Button>
          </a>
        </header>
        <CreateChallenge />
      </div>
    );
  }

  if (!isOwner && !hasParticipant) {
    return (
      <div className="min-h-screen bg-background">
        <header className="flex items-center justify-end gap-2 p-3 border-b">
          <ThemeToggle />
          <a href="/api/logout">
            <Button size="icon" variant="ghost" data-testid="button-logout">
              <LogOut className="h-4 w-4" />
            </Button>
          </a>
        </header>
        <Intake />
      </div>
    );
  }

  const style = {
    "--sidebar-width": "16rem",
    "--sidebar-width-icon": "3rem",
  };

  const initials = [me?.firstName?.[0], me?.lastName?.[0]]
    .filter(Boolean)
    .join("")
    .toUpperCase() || "?";

  return (
    <SidebarProvider style={style as React.CSSProperties}>
      <div className="flex h-screen w-full">
        <AppSidebar isOwner={isOwner} participantId={me?.participantId || null} />
        <div className="flex flex-col flex-1 overflow-hidden">
          <header className="flex items-center justify-between gap-2 p-2 border-b sticky top-0 z-50 bg-background">
            <SidebarTrigger data-testid="button-sidebar-toggle" />
            <div className="flex items-center gap-2">
              <ThemeToggle />
              <div className="flex items-center gap-2">
                <Avatar className="h-7 w-7">
                  <AvatarImage src={me?.profileImageUrl || undefined} />
                  <AvatarFallback className="text-xs">{initials}</AvatarFallback>
                </Avatar>
                <span className="text-xs text-muted-foreground hidden sm:inline" data-testid="text-user-name">
                  {me?.firstName || me?.email}
                </span>
                <a href="/api/logout">
                  <Button size="icon" variant="ghost" data-testid="button-logout">
                    <LogOut className="h-4 w-4" />
                  </Button>
                </a>
              </div>
            </div>
          </header>
          <main className="flex-1 overflow-y-auto p-4 sm:p-6">
            {isOwner ? <CoachRouter /> : <MemberRouter />}
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}

function AppContent() {
  const { isAuthenticated, isLoading } = useMe();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-sm text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Landing />;
  }

  return <AuthenticatedApp />;
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <ThemeProvider>
          <AppContent />
          <Toaster />
        </ThemeProvider>
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
