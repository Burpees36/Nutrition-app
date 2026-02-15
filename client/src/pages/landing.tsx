import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Activity, BarChart3, Users, Shield, Zap, Heart, Loader2 } from "lucide-react";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { queryClient } from "@/lib/queryClient";

export default function Landing() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { toast } = useToast();

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim() || !password) return;

    setIsSubmitting(true);
    try {
      const res = await fetch("/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ email: email.trim(), password }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({ message: "Login failed" }));
        toast({ title: "Login failed", description: data.message, variant: "destructive" });
        return;
      }

      queryClient.invalidateQueries({ queryKey: ["/api/me"] });
    } catch {
      toast({ title: "Error", description: "Could not connect to server", variant: "destructive" });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-background relative overflow-hidden">
      <div className="absolute inset-0 pointer-events-none z-0">
        <div className="absolute top-20 left-10 w-72 h-72 rounded-full bg-primary/5 animate-float-slow" />
        <div className="absolute bottom-40 right-20 w-48 h-48 rounded-full bg-primary/8 animate-float-medium" />
        <div className="absolute top-1/2 left-1/3 w-32 h-32 rounded-full bg-primary/3 animate-float-fast" />
      </div>

      <nav className="sticky top-0 z-50 backdrop-blur-md border-b bg-background/80">
        <div className="max-w-6xl mx-auto px-6 h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-md bg-primary">
              <Activity className="h-4 w-4 text-primary-foreground" />
            </div>
            <span className="font-semibold text-sm">Nutrition Challenge</span>
          </div>
        </div>
      </nav>

      <main className="relative z-10">
        <section className="max-w-6xl mx-auto px-6 py-20 lg:py-28">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div className="space-y-6">
              <h1 className="text-4xl lg:text-5xl font-bold font-serif tracking-tight leading-tight">
                Track Your
                <span className="text-primary"> Nutrition Journey</span>
              </h1>
              <p className="text-lg text-muted-foreground max-w-md">
                Your gym's nutrition challenge platform. Coaches track progress, members check in weekly, and everyone levels up together.
              </p>
              <div className="flex items-center gap-4 text-xs text-muted-foreground pt-2">
                <span className="flex items-center gap-1">
                  <Shield className="h-3 w-3" /> Secure login
                </span>
                <span className="flex items-center gap-1">
                  <Heart className="h-3 w-3" /> Built for Fitness
                </span>
              </div>
            </div>
            <div>
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Zap className="h-4 w-4 text-primary" />
                    Sign In
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleLogin} className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="email">Email</Label>
                      <Input
                        id="email"
                        type="email"
                        placeholder="you@example.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                        autoComplete="email"
                        data-testid="input-email"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="password">Password</Label>
                      <Input
                        id="password"
                        type="password"
                        placeholder="Enter your password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                        autoComplete="current-password"
                        data-testid="input-password"
                      />
                    </div>
                    <Button type="submit" className="w-full" disabled={isSubmitting} data-testid="button-login">
                      {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : "Sign In"}
                    </Button>
                    <p className="text-xs text-muted-foreground text-center">
                      Contact your coach for login credentials
                    </p>
                  </form>
                </CardContent>
              </Card>
            </div>
          </div>
        </section>

        <section className="max-w-6xl mx-auto px-6 pb-20">
          <div className="grid sm:grid-cols-3 gap-4">
            {[
              {
                icon: BarChart3,
                title: "Track Progress",
                desc: "Visual charts and trends show how members are improving week over week.",
              },
              {
                icon: Users,
                title: "Coach & Connect",
                desc: "Direct messaging keeps coaches and members on the same page.",
              },
              {
                icon: Activity,
                title: "Stay Accountable",
                desc: "Automatic flags for missed check-ins and declining metrics.",
              },
            ].map((feature) => (
              <Card key={feature.title} className="hover-elevate">
                <CardContent className="p-5 space-y-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-md bg-primary/10">
                    <feature.icon className="h-5 w-5 text-primary" />
                  </div>
                  <h3 className="text-sm font-semibold">{feature.title}</h3>
                  <p className="text-xs text-muted-foreground">{feature.desc}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t py-6">
        <div className="max-w-6xl mx-auto px-6 text-center text-xs text-muted-foreground">
          Nutrition Challenge
        </div>
      </footer>
    </div>
  );
}
