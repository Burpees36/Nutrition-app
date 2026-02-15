import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Activity, BarChart3, Users, Shield, Zap, Heart } from "lucide-react";

export default function Landing() {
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
              <span className="text-sm font-bold text-primary-foreground">417</span>
            </div>
            <span className="font-semibold text-sm">Nutrition Challenge</span>
          </div>
          <a href="/api/login">
            <Button data-testid="button-login">Log In</Button>
          </a>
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
                The 417 CrossFit nutrition challenge platform. Coaches track progress, members check in weekly, and everyone levels up together.
              </p>
              <div className="flex gap-3 flex-wrap">
                <a href="/api/login">
                  <Button size="lg" data-testid="button-get-started">
                    <Zap className="h-4 w-4 mr-2" />
                    Get Started
                  </Button>
                </a>
              </div>
              <div className="flex items-center gap-4 text-xs text-muted-foreground pt-2">
                <span className="flex items-center gap-1">
                  <Shield className="h-3 w-3" /> Secure login
                </span>
                <span className="flex items-center gap-1">
                  <Heart className="h-3 w-3" /> Built for CrossFit
                </span>
              </div>
            </div>
            <div className="hidden lg:block">
              <div className="relative">
                <div className="absolute inset-0 bg-gradient-to-br from-primary/20 to-primary/5 rounded-md" />
                <Card className="relative overflow-visible">
                  <CardContent className="p-6 space-y-4">
                    <div className="flex items-center gap-3 mb-4">
                      <div className="flex h-10 w-10 items-center justify-center rounded-md bg-primary/10">
                        <BarChart3 className="h-5 w-5 text-primary" />
                      </div>
                      <div>
                        <p className="text-sm font-medium">Coach Dashboard</p>
                        <p className="text-xs text-muted-foreground">Real-time member insights</p>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      {[
                        { label: "Participants", value: "8", sub: "Active" },
                        { label: "Check-In Rate", value: "75%", sub: "This week" },
                        { label: "Progressing", value: "83%", sub: "Toward goals" },
                        { label: "Attention", value: "2", sub: "Need support" },
                      ].map((stat) => (
                        <div key={stat.label} className="rounded-md border p-3 space-y-1">
                          <p className="text-xs text-muted-foreground">{stat.label}</p>
                          <p className="text-lg font-bold">{stat.value}</p>
                          <p className="text-xs text-muted-foreground">{stat.sub}</p>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </div>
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
          417 Nutrition Challenge
        </div>
      </footer>
    </div>
  );
}
