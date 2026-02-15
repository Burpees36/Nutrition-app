import { useQuery } from "@tanstack/react-query";
import { useRoute, Link } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  ArrowLeft,
  Scale,
  Heart,
  Zap,
  Moon,
  Activity,
  Target,
  Calendar,
  MessageCircle,
  TrendingUp,
  TrendingDown,
  Minus,
} from "lucide-react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import type { Participant, WeeklyCheckin } from "@shared/schema";

const CHART_COLORS = [
  "hsl(162, 72%, 38%)",
  "hsl(200, 75%, 45%)",
  "hsl(25, 85%, 50%)",
];

function TrendIcon({ current, previous }: { current: number; previous: number }) {
  if (current > previous) return <TrendingUp className="h-3 w-3 text-primary" />;
  if (current < previous) return <TrendingDown className="h-3 w-3 text-destructive" />;
  return <Minus className="h-3 w-3 text-muted-foreground" />;
}

function MetricCard({
  label,
  value,
  baseline,
  icon: Icon,
  suffix,
}: {
  label: string;
  value: number | string;
  baseline?: number | string;
  icon: typeof Scale;
  suffix?: string;
}) {
  return (
    <Card>
      <CardContent className="p-4">
        <div className="flex items-center gap-2 mb-2">
          <Icon className="h-4 w-4 text-muted-foreground" />
          <span className="text-xs text-muted-foreground">{label}</span>
        </div>
        <p className="text-xl font-bold">
          {value}
          {suffix && <span className="text-sm font-normal text-muted-foreground ml-1">{suffix}</span>}
        </p>
        {baseline !== undefined && (
          <p className="text-xs text-muted-foreground mt-1">
            Baseline: {baseline}{suffix}
          </p>
        )}
      </CardContent>
    </Card>
  );
}

export default function MemberDetail() {
  const [, params] = useRoute("/members/:id");
  const memberId = params?.id;

  const { data: participant, isLoading: loadingParticipant } = useQuery<Participant>({
    queryKey: ["/api/participants", memberId],
    enabled: !!memberId,
  });

  const { data: checkins, isLoading: loadingCheckins } = useQuery<WeeklyCheckin[]>({
    queryKey: ["/api/participants", memberId, "checkins"],
    enabled: !!memberId,
  });

  if (loadingParticipant || loadingCheckins) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-48" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <Skeleton key={i} className="h-24" />
          ))}
        </div>
        <Skeleton className="h-64" />
      </div>
    );
  }

  if (!participant) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <p className="text-sm font-medium">Member not found</p>
        <Link href="/members">
          <Button variant="outline" className="mt-4">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Members
          </Button>
        </Link>
      </div>
    );
  }

  const sorted = (checkins || []).sort((a, b) => a.weekNumber - b.weekNumber);
  const latest = sorted[sorted.length - 1];
  const currentWeight = latest?.bodyweight || participant.baselineWeight;
  const weightChange = +(currentWeight - participant.baselineWeight).toFixed(1);

  const chartData = [
    {
      week: "Baseline",
      energy: participant.energyLevel,
      sleep: participant.sleepQuality,
      stress: participant.dailyStress,
      weight: participant.baselineWeight,
    },
    ...sorted.map((c) => ({
      week: `Week ${c.weekNumber}`,
      energy: c.energy,
      sleep: c.sleepQuality,
      stress: c.stress,
      weight: c.bodyweight,
    })),
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-3 flex-wrap">
          <Link href="/members">
            <Button size="icon" variant="ghost" data-testid="button-back-members">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary/10">
              <span className="text-base font-bold text-primary">
                {participant.name
                  .split(" ")
                  .map((n) => n[0])
                  .join("")
                  .toUpperCase()}
              </span>
            </div>
            <div>
              <h1 className="text-xl font-bold" data-testid="text-member-name">
                {participant.name}
              </h1>
              <p className="text-xs text-muted-foreground">{participant.email}</p>
            </div>
          </div>
        </div>
        <Link href={`/messages/${participant.id}`}>
          <Button variant="outline" data-testid="button-message-member">
            <MessageCircle className="h-4 w-4 mr-2" />
            Message
          </Button>
        </Link>
      </div>

      <div className="flex items-center gap-2 flex-wrap">
        <Badge variant="secondary">
          <Target className="h-3 w-3 mr-1" />
          {participant.primaryGoal}
        </Badge>
        <Badge variant="outline">{participant.ageRange}</Badge>
        <Badge variant="outline">{participant.gender}</Badge>
        <Badge variant="outline">{sorted.length}/4 check-ins</Badge>
        {participant.lifeFactors?.filter((f) => f !== "None of the above").map((f) => (
          <Badge key={f} variant="outline" className="text-xs">
            {f}
          </Badge>
        ))}
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          label="Current Weight"
          value={currentWeight}
          baseline={participant.baselineWeight}
          icon={Scale}
          suffix=" lbs"
        />
        <MetricCard
          label="Weight Change"
          value={weightChange > 0 ? `+${weightChange}` : `${weightChange}`}
          icon={weightChange <= 0 ? TrendingDown : TrendingUp}
          suffix=" lbs"
        />
        <MetricCard
          label="Latest Energy"
          value={latest?.energy || participant.energyLevel}
          baseline={participant.energyLevel}
          icon={Zap}
          suffix="/10"
        />
        <MetricCard
          label="Resting HR"
          value={latest?.restingHr || participant.baselineRestingHr || "—"}
          baseline={participant.baselineRestingHr || undefined}
          icon={Heart}
          suffix={latest?.restingHr || participant.baselineRestingHr ? " bpm" : ""}
        />
      </div>

      <Tabs defaultValue="trends" className="w-full">
        <TabsList data-testid="tabs-member-detail">
          <TabsTrigger value="trends">Trends</TabsTrigger>
          <TabsTrigger value="checkins">Check-Ins</TabsTrigger>
          <TabsTrigger value="baseline">Baseline</TabsTrigger>
        </TabsList>

        <TabsContent value="trends" className="space-y-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Metrics Over Time</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis dataKey="week" tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }} />
                    <YAxis domain={[0, 10]} tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }} />
                    <Tooltip
                      contentStyle={{
                        borderRadius: "6px",
                        border: "1px solid hsl(var(--border))",
                        background: "hsl(var(--card))",
                        color: "hsl(var(--card-foreground))",
                      }}
                    />
                    <Legend />
                    <Line type="monotone" dataKey="energy" stroke={CHART_COLORS[0]} strokeWidth={2} dot={{ r: 4 }} name="Energy" />
                    <Line type="monotone" dataKey="sleep" stroke={CHART_COLORS[1]} strokeWidth={2} dot={{ r: 4 }} name="Sleep" />
                    <Line type="monotone" dataKey="stress" stroke={CHART_COLORS[2]} strokeWidth={2} dot={{ r: 4 }} name="Stress" />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Weight Progress</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis dataKey="week" tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }} />
                    <YAxis domain={["dataMin - 5", "dataMax + 5"]} tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }} />
                    <Tooltip
                      contentStyle={{
                        borderRadius: "6px",
                        border: "1px solid hsl(var(--border))",
                        background: "hsl(var(--card))",
                        color: "hsl(var(--card-foreground))",
                      }}
                      formatter={(value: number) => [`${value} lbs`, "Weight"]}
                    />
                    <Line
                      type="monotone"
                      dataKey="weight"
                      stroke={CHART_COLORS[0]}
                      strokeWidth={2}
                      dot={{ r: 5, fill: CHART_COLORS[0] }}
                      name="Weight"
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="checkins" className="space-y-3">
          {sorted.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12">
                <Calendar className="h-8 w-8 text-muted-foreground mb-3" />
                <p className="text-sm font-medium">No check-ins yet</p>
                <p className="text-xs text-muted-foreground mt-1">
                  This member hasn't submitted any weekly check-ins
                </p>
              </CardContent>
            </Card>
          ) : (
            sorted.map((checkin) => (
              <Card key={checkin.id} data-testid={`checkin-week-${checkin.weekNumber}`}>
                <CardContent className="p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-2">
                      <Badge variant="default">Week {checkin.weekNumber}</Badge>
                      <span className="text-xs text-muted-foreground">
                        {new Date(checkin.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                    <Badge
                      variant={
                        checkin.nutritionAdherence === "Most days"
                          ? "default"
                          : checkin.nutritionAdherence === "Some days"
                          ? "secondary"
                          : "outline"
                      }
                    >
                      {checkin.nutritionAdherence}
                    </Badge>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="space-y-1">
                      <p className="text-xs text-muted-foreground flex items-center gap-1">
                        <Scale className="h-3 w-3" /> Weight
                      </p>
                      <p className="text-sm font-medium">{checkin.bodyweight} lbs</p>
                    </div>
                    <div className="space-y-1">
                      <p className="text-xs text-muted-foreground flex items-center gap-1">
                        <Zap className="h-3 w-3" /> Energy
                      </p>
                      <p className="text-sm font-medium">{checkin.energy}/10</p>
                    </div>
                    <div className="space-y-1">
                      <p className="text-xs text-muted-foreground flex items-center gap-1">
                        <Moon className="h-3 w-3" /> Sleep
                      </p>
                      <p className="text-sm font-medium">{checkin.sleepQuality}/10</p>
                    </div>
                    <div className="space-y-1">
                      <p className="text-xs text-muted-foreground flex items-center gap-1">
                        <Activity className="h-3 w-3" /> Stress
                      </p>
                      <p className="text-sm font-medium">{checkin.stress}/10</p>
                    </div>
                  </div>

                  <div className="space-y-2 pt-2 border-t">
                    <div>
                      <p className="text-xs font-medium text-muted-foreground mb-1">Nutrition This Week</p>
                      <p className="text-sm">{checkin.nutritionDescription}</p>
                    </div>
                    <div>
                      <p className="text-xs font-medium text-muted-foreground mb-1">Wins & Struggles</p>
                      <p className="text-sm">{checkin.winsAndStruggles}</p>
                    </div>
                    {checkin.coachQuestions && checkin.coachQuestions.trim() !== "" && (
                      <div>
                        <p className="text-xs font-medium text-muted-foreground mb-1 flex items-center gap-1">
                          <MessageCircle className="h-3 w-3" /> Questions for Coach
                        </p>
                        <p className="text-sm">{checkin.coachQuestions}</p>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-3 text-xs text-muted-foreground pt-2 border-t flex-wrap">
                    <span>Classes: {checkin.classesAttended}</span>
                    <span>Sleep: {checkin.sleepDuration}</span>
                    <span>Alcohol: {checkin.alcoholDays} days</span>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </TabsContent>

        <TabsContent value="baseline">
          <Card>
            <CardContent className="p-4 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-3">
                  <h3 className="text-sm font-medium">Health & Training</h3>
                  <div className="space-y-2">
                    <InfoRow label="Baseline Weight" value={`${participant.baselineWeight} lbs`} />
                    <InfoRow label="Resting HR" value={participant.baselineRestingHr ? `${participant.baselineRestingHr} bpm` : "Not provided"} />
                    <InfoRow label="Classes/Week" value={participant.classesPerWeek} />
                    <InfoRow label="Sleep Duration" value={participant.sleepDuration} />
                  </div>
                </div>
                <div className="space-y-3">
                  <h3 className="text-sm font-medium">Self-Ratings</h3>
                  <div className="space-y-2">
                    <InfoRow label="Sleep Quality" value={`${participant.sleepQuality}/10`} />
                    <InfoRow label="Energy Level" value={`${participant.energyLevel}/10`} />
                    <InfoRow label="Daily Stress" value={`${participant.dailyStress}/10`} />
                    <InfoRow label="Nutrition Confidence" value={`${participant.nutritionConfidence}/10`} />
                  </div>
                </div>
                <div className="space-y-3">
                  <h3 className="text-sm font-medium">Nutrition Context</h3>
                  <div className="space-y-2">
                    <InfoRow label="Whole Foods Days" value={participant.wholeFoodsDays} />
                    <InfoRow label="Alcohol Days" value={participant.alcoholDays} />
                    <InfoRow label="Restaurant Meals" value={participant.restaurantMeals} />
                  </div>
                </div>
                <div className="space-y-3">
                  <h3 className="text-sm font-medium">Life Factors</h3>
                  <div className="flex flex-wrap gap-1">
                    {participant.lifeFactors?.map((f) => (
                      <Badge key={f} variant="outline" className="text-xs">
                        {f}
                      </Badge>
                    ))}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <span className="text-xs text-muted-foreground">{label}</span>
      <span className="text-xs font-medium">{value}</span>
    </div>
  );
}
