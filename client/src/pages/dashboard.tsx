import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Users, ClipboardCheck, TrendingDown, Activity, TrendingUp, AlertTriangle } from "lucide-react";
import { Link } from "wouter";
import { useMe } from "@/hooks/use-me";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  Legend,
} from "recharts";
import type { Participant, WeeklyCheckin } from "@shared/schema";

const CHART_COLORS = [
  "hsl(162, 72%, 38%)",
  "hsl(200, 75%, 45%)",
  "hsl(25, 85%, 50%)",
  "hsl(280, 65%, 50%)",
  "hsl(45, 90%, 48%)",
];

function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  testId,
}: {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: typeof Users;
  testId: string;
}) {
  return (
    <Card>
      <CardContent className="p-4">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="space-y-1">
            <p className="text-xs font-medium text-muted-foreground">{title}</p>
            <p className="text-2xl font-bold" data-testid={testId}>{value}</p>
            {subtitle && (
              <p className="text-xs text-muted-foreground">{subtitle}</p>
            )}
          </div>
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-primary/10">
            <Icon className="h-5 w-5 text-primary" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function LoadingSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[...Array(4)].map((_, i) => (
          <Card key={i}>
            <CardContent className="p-4">
              <Skeleton className="h-4 w-24 mb-2" />
              <Skeleton className="h-8 w-16 mb-1" />
              <Skeleton className="h-3 w-32" />
            </CardContent>
          </Card>
        ))}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {[...Array(4)].map((_, i) => (
          <Card key={i}>
            <CardContent className="p-4">
              <Skeleton className="h-6 w-40 mb-4" />
              <Skeleton className="h-48 w-full" />
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

interface ProgressData {
  makingProgress: number;
  totalWithCheckins: number;
  totalParticipants: number;
  percentage: number;
}

export default function Dashboard() {
  const { isOwner, participantId } = useMe();

  const { data: participants, isLoading: loadingParticipants } = useQuery<Participant[]>({
    queryKey: ["/api/participants"],
  });

  const { data: checkins, isLoading: loadingCheckins } = useQuery<WeeklyCheckin[]>({
    queryKey: ["/api/checkins"],
  });

  const { data: attentionMembers, isLoading: loadingAttention } = useQuery<
    (Participant & { reason: string; lastCheckinWeek: number | null; trend: string })[]
  >({
    queryKey: ["/api/attention-needed"],
    enabled: isOwner,
  });

  const { data: progress } = useQuery<ProgressData>({
    queryKey: ["/api/progress"],
    enabled: isOwner,
  });

  if (loadingParticipants || loadingCheckins) {
    return <LoadingSkeleton />;
  }

  const myParticipants = !isOwner && participantId
    ? (participants || []).filter(p => p.id === participantId)
    : participants || [];
  const myCheckins = !isOwner && participantId
    ? (checkins || []).filter(c => c.participantId === participantId)
    : checkins || [];

  const totalParticipants = myParticipants.length;
  const totalCheckins = myCheckins.length;
  const currentWeek = myCheckins.length > 0 ? Math.max(...myCheckins.map((c) => c.weekNumber)) : 0;
  const thisWeekCheckins = myCheckins.filter((c) => c.weekNumber === currentWeek).length;
  const checkinRate = totalParticipants > 0
    ? Math.round((thisWeekCheckins / totalParticipants) * 100)
    : 0;

  const goalData = getGoalDistribution(myParticipants);
  const ageData = getAgeDistribution(myParticipants);
  const weeklyTrends = getWeeklyTrends(myCheckins);
  const adherenceData = getAdherenceDistribution(myCheckins, currentWeek);
  const weightTrends = getWeightTrends(myParticipants, myCheckins);

  if (!isOwner) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold" data-testid="text-dashboard-title">My Progress</h1>
          <p className="text-sm text-muted-foreground">
            Your nutrition challenge overview
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <StatCard
            title="My Check-Ins"
            value={totalCheckins}
            subtitle={currentWeek > 0 ? `Through Week ${currentWeek}` : "No check-ins yet"}
            icon={ClipboardCheck}
            testId="stat-my-checkins"
          />
          <StatCard
            title="Current Week"
            value={currentWeek || "—"}
            subtitle={thisWeekCheckins > 0 ? "Check-in submitted" : "Not yet checked in"}
            icon={Activity}
            testId="stat-current-week"
          />
        </div>

        {totalCheckins > 0 && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
                <CardTitle className="text-sm font-medium">My Weekly Trends</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={weeklyTrends}>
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
              <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
                <CardTitle className="text-sm font-medium">My Weight</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={weightTrends}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                      <XAxis dataKey="week" tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }} />
                      <YAxis
                        domain={["dataMin - 5", "dataMax + 5"]}
                        tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }}
                      />
                      <Tooltip
                        contentStyle={{
                          borderRadius: "6px",
                          border: "1px solid hsl(var(--border))",
                          background: "hsl(var(--card))",
                          color: "hsl(var(--card-foreground))",
                        }}
                        formatter={(value: number) => [`${value.toFixed(1)} lbs`, "Weight"]}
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
          </div>
        )}

        {totalCheckins === 0 && (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <Activity className="h-10 w-10 text-muted-foreground mb-3" />
              <p className="text-sm font-medium">No check-ins yet</p>
              <p className="text-xs text-muted-foreground mt-1">
                Submit your first weekly check-in to start tracking your progress
              </p>
              <Link href="/checkin">
                <Badge variant="outline" className="mt-4 cursor-pointer">
                  Submit Check-In
                </Badge>
              </Link>
            </CardContent>
          </Card>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold" data-testid="text-dashboard-title">Dashboard</h1>
        <p className="text-sm text-muted-foreground">
          Nutrition Challenge overview
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Participants"
          value={totalParticipants}
          subtitle="Enrolled in challenge"
          icon={Users}
          testId="stat-total-participants"
        />
        <StatCard
          title="Check-In Rate"
          value={`${checkinRate}%`}
          subtitle={`Week ${currentWeek || "—"} · ${thisWeekCheckins}/${totalParticipants}`}
          icon={ClipboardCheck}
          testId="stat-checkin-rate"
        />
        <StatCard
          title="Making Progress"
          value={`${progress?.percentage || 0}%`}
          subtitle={`${progress?.makingProgress || 0} of ${progress?.totalWithCheckins || 0} members`}
          icon={TrendingUp}
          testId="stat-making-progress"
        />
        <StatCard
          title="Need Attention"
          value={attentionMembers?.length || 0}
          subtitle="Members flagged"
          icon={AlertTriangle}
          testId="stat-attention-needed"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
            <CardTitle className="text-sm font-medium">Primary Goals</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={goalData}
                    cx="50%"
                    cy="45%"
                    innerRadius={40}
                    outerRadius={70}
                    paddingAngle={3}
                    dataKey="value"
                    nameKey="name"
                  >
                    {goalData.map((_, index) => (
                      <Cell key={index} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      borderRadius: "6px",
                      border: "1px solid hsl(var(--border))",
                      background: "hsl(var(--card))",
                      color: "hsl(var(--card-foreground))",
                    }}
                  />
                  <Legend
                    wrapperStyle={{ fontSize: "11px", lineHeight: "16px" }}
                    iconSize={8}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
            <CardTitle className="text-sm font-medium">Age Distribution</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={ageData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="name" tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }} />
                  <YAxis tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }} allowDecimals={false} />
                  <Tooltip
                    contentStyle={{
                      borderRadius: "6px",
                      border: "1px solid hsl(var(--border))",
                      background: "hsl(var(--card))",
                      color: "hsl(var(--card-foreground))",
                    }}
                  />
                  <Bar dataKey="count" fill={CHART_COLORS[0]} radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
            <CardTitle className="text-sm font-medium">Weekly Trends</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={weeklyTrends}>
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
          <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
            <CardTitle className="text-sm font-medium">
              Nutrition Adherence {currentWeek > 0 ? `(Week ${currentWeek})` : ""}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={adherenceData}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={90}
                    paddingAngle={3}
                    dataKey="value"
                    nameKey="name"
                  >
                    <Cell fill={CHART_COLORS[0]} />
                    <Cell fill={CHART_COLORS[4]} />
                    <Cell fill={CHART_COLORS[2]} />
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      borderRadius: "6px",
                      border: "1px solid hsl(var(--border))",
                      background: "hsl(var(--card))",
                      color: "hsl(var(--card-foreground))",
                    }}
                  />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
            <CardTitle className="text-sm font-medium">Baseline vs Current Averages</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={getBaselineVsCurrentData(myParticipants, myCheckins)}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="metric" tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} />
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
                  <Bar dataKey="baseline" fill={CHART_COLORS[1]} radius={[4, 4, 0, 0]} name="Baseline" />
                  <Bar dataKey="current" fill={CHART_COLORS[0]} radius={[4, 4, 0, 0]} name="Latest Week" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
            <CardTitle className="text-sm font-medium">Avg. Weight by Week</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={weightTrends}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="week" tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }} />
                  <YAxis
                    domain={["dataMin - 5", "dataMax + 5"]}
                    tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }}
                  />
                  <Tooltip
                    contentStyle={{
                      borderRadius: "6px",
                      border: "1px solid hsl(var(--border))",
                      background: "hsl(var(--card))",
                      color: "hsl(var(--card-foreground))",
                    }}
                    formatter={(value: number) => [`${value.toFixed(1)} lbs`, "Avg Weight"]}
                  />
                  <Line
                    type="monotone"
                    dataKey="weight"
                    stroke={CHART_COLORS[0]}
                    strokeWidth={2}
                    dot={{ r: 5, fill: CHART_COLORS[0] }}
                    name="Avg Weight"
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
          <div>
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-destructive" />
              Members Needing Attention
            </CardTitle>
            <p className="text-xs text-muted-foreground mt-1">
              Members who missed check-ins or show declining metrics
            </p>
          </div>
          <Link href="/members">
            <Badge variant="outline" className="cursor-pointer" data-testid="link-view-all-members">
              View All
            </Badge>
          </Link>
        </CardHeader>
        <CardContent>
          {loadingAttention ? (
            <div className="space-y-3">
              {[...Array(3)].map((_, i) => (
                <Skeleton key={i} className="h-16 w-full" />
              ))}
            </div>
          ) : !attentionMembers?.length ? (
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 mb-3">
                <Activity className="h-6 w-6 text-primary" />
              </div>
              <p className="text-sm font-medium">All members on track</p>
              <p className="text-xs text-muted-foreground mt-1">
                No members currently need extra attention
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {attentionMembers.map((member) => (
                <Link key={member.id} href={`/members/${member.id}`}>
                  <div
                    className="flex items-center justify-between gap-3 flex-wrap rounded-md border p-3 hover-elevate cursor-pointer"
                    data-testid={`attention-member-${member.id}`}
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-destructive/10">
                        <span className="text-xs font-semibold text-destructive">
                          {member.name
                            .split(" ")
                            .map((n) => n[0])
                            .join("")
                            .toUpperCase()}
                        </span>
                      </div>
                      <div>
                        <p className="text-sm font-medium">{member.name}</p>
                        <p className="text-xs text-muted-foreground">{member.reason}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {member.trend === "declining" && (
                        <Badge variant="destructive" className="text-xs">
                          <TrendingDown className="h-3 w-3 mr-1" />
                          Declining
                        </Badge>
                      )}
                      {member.trend === "missed" && (
                        <Badge variant="secondary" className="text-xs">
                          Missed Check-In
                        </Badge>
                      )}
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function getGoalDistribution(participants: Participant[]) {
  const goals: Record<string, number> = {};
  participants.forEach((p) => {
    goals[p.primaryGoal] = (goals[p.primaryGoal] || 0) + 1;
  });
  return Object.entries(goals).map(([name, value]) => ({ name, value }));
}

function getAgeDistribution(participants: Participant[]) {
  const order = ["Under 25", "25-34", "35-44", "45-54", "55+"];
  const counts: Record<string, number> = {};
  order.forEach((age) => (counts[age] = 0));
  participants.forEach((p) => {
    counts[p.ageRange] = (counts[p.ageRange] || 0) + 1;
  });
  return order.map((name) => ({ name, count: counts[name] || 0 }));
}

function getWeeklyTrends(checkins: WeeklyCheckin[]) {
  const weeks: Record<number, { energy: number[]; sleep: number[]; stress: number[] }> = {};
  checkins.forEach((c) => {
    if (!weeks[c.weekNumber]) weeks[c.weekNumber] = { energy: [], sleep: [], stress: [] };
    weeks[c.weekNumber].energy.push(c.energy);
    weeks[c.weekNumber].sleep.push(c.sleepQuality);
    weeks[c.weekNumber].stress.push(c.stress);
  });
  return Object.entries(weeks)
    .sort(([a], [b]) => Number(a) - Number(b))
    .map(([week, data]) => ({
      week: `Week ${week}`,
      energy: +(data.energy.reduce((a, b) => a + b, 0) / data.energy.length).toFixed(1),
      sleep: +(data.sleep.reduce((a, b) => a + b, 0) / data.sleep.length).toFixed(1),
      stress: +(data.stress.reduce((a, b) => a + b, 0) / data.stress.length).toFixed(1),
    }));
}

function getAdherenceDistribution(checkins: WeeklyCheckin[], currentWeek: number) {
  const weekCheckins = checkins.filter((c) => c.weekNumber === currentWeek);
  const counts = { "Most days": 0, "Some days": 0, "Very few days": 0 };
  weekCheckins.forEach((c) => {
    if (c.nutritionAdherence in counts) {
      counts[c.nutritionAdherence as keyof typeof counts]++;
    }
  });
  return Object.entries(counts).map(([name, value]) => ({ name, value }));
}

function getBaselineVsCurrentData(participants: Participant[], checkins: WeeklyCheckin[]) {
  if (!participants.length) return [];
  const avg = (arr: number[]) => +(arr.reduce((a, b) => a + b, 0) / arr.length).toFixed(1);

  const baselineSleep = avg(participants.map((p) => p.sleepQuality));
  const baselineEnergy = avg(participants.map((p) => p.energyLevel));
  const baselineStress = avg(participants.map((p) => p.dailyStress));
  const baselineNutrition = avg(participants.map((p) => p.nutritionConfidence));

  const maxWeek = checkins.length > 0 ? Math.max(...checkins.map((c) => c.weekNumber)) : 0;
  const latestCheckins = checkins.filter((c) => c.weekNumber === maxWeek);

  const currentSleep = latestCheckins.length > 0 ? avg(latestCheckins.map((c) => c.sleepQuality)) : baselineSleep;
  const currentEnergy = latestCheckins.length > 0 ? avg(latestCheckins.map((c) => c.energy)) : baselineEnergy;
  const currentStress = latestCheckins.length > 0 ? avg(latestCheckins.map((c) => c.stress)) : baselineStress;
  const currentNutrition = baselineNutrition;

  return [
    { metric: "Sleep", baseline: baselineSleep, current: currentSleep },
    { metric: "Energy", baseline: baselineEnergy, current: currentEnergy },
    { metric: "Stress", baseline: baselineStress, current: currentStress },
    { metric: "Nutrition", baseline: baselineNutrition, current: currentNutrition },
  ];
}

function getWeightTrends(participants: Participant[], checkins: WeeklyCheckin[]) {
  const data: { week: string; weight: number }[] = [];
  if (participants.length > 0) {
    const avgBaseline =
      participants.reduce((sum, p) => sum + p.baselineWeight, 0) / participants.length;
    data.push({ week: "Baseline", weight: +avgBaseline.toFixed(1) });
  }
  const weeks: Record<number, number[]> = {};
  checkins.forEach((c) => {
    if (!weeks[c.weekNumber]) weeks[c.weekNumber] = [];
    weeks[c.weekNumber].push(c.bodyweight);
  });
  Object.entries(weeks)
    .sort(([a], [b]) => Number(a) - Number(b))
    .forEach(([week, weights]) => {
      data.push({
        week: `Week ${week}`,
        weight: +(weights.reduce((a, b) => a + b, 0) / weights.length).toFixed(1),
      });
    });
  return data;
}
