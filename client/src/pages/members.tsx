import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Search, Users, Scale, Zap, Target } from "lucide-react";
import { Link } from "wouter";
import { useState, useMemo } from "react";
import type { Participant, WeeklyCheckin } from "@shared/schema";

export default function Members() {
  const [search, setSearch] = useState("");
  const [goalFilter, setGoalFilter] = useState("all");

  const { data: participants, isLoading } = useQuery<Participant[]>({
    queryKey: ["/api/participants"],
  });

  const { data: checkins } = useQuery<WeeklyCheckin[]>({
    queryKey: ["/api/checkins"],
  });

  const checkinsByParticipant = useMemo(() => {
    const map: Record<number, WeeklyCheckin[]> = {};
    checkins?.forEach((c) => {
      if (!map[c.participantId]) map[c.participantId] = [];
      map[c.participantId].push(c);
    });
    return map;
  }, [checkins]);

  const filtered = useMemo(() => {
    let list = participants || [];
    if (search) {
      const q = search.toLowerCase();
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.email.toLowerCase().includes(q)
      );
    }
    if (goalFilter !== "all") {
      list = list.filter((p) => p.primaryGoal === goalFilter);
    }
    return list;
  }, [participants, search, goalFilter]);

  const goals = useMemo(() => {
    const set = new Set(participants?.map((p) => p.primaryGoal) || []);
    return Array.from(set);
  }, [participants]);

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div>
          <Skeleton className="h-8 w-32 mb-2" />
          <Skeleton className="h-4 w-48" />
        </div>
        <div className="space-y-3">
          {[...Array(5)].map((_, i) => (
            <Skeleton key={i} className="h-20 w-full" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold" data-testid="text-members-title">Members</h1>
        <p className="text-sm text-muted-foreground">
          {participants?.length || 0} participants enrolled
        </p>
      </div>

      <div className="flex items-center gap-3 flex-wrap">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search by name or email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
            data-testid="input-search-members"
          />
        </div>
        <Select value={goalFilter} onValueChange={setGoalFilter}>
          <SelectTrigger className="w-[200px]" data-testid="select-goal-filter">
            <SelectValue placeholder="Filter by goal" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Goals</SelectItem>
            {goals.map((g) => (
              <SelectItem key={g} value={g}>
                {g}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {filtered.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted mb-3">
              <Users className="h-6 w-6 text-muted-foreground" />
            </div>
            <p className="text-sm font-medium">No members found</p>
            <p className="text-xs text-muted-foreground mt-1">
              Try adjusting your search or filters
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {filtered.map((participant) => {
            const memberCheckins = checkinsByParticipant[participant.id] || [];
            const latestCheckin = memberCheckins.sort(
              (a, b) => b.weekNumber - a.weekNumber
            )[0];
            const checkinCount = memberCheckins.length;

            return (
              <Link key={participant.id} href={`/members/${participant.id}`}>
                <Card
                  className="hover-elevate cursor-pointer"
                  data-testid={`card-member-${participant.id}`}
                >
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between gap-3 flex-wrap">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10">
                          <span className="text-sm font-semibold text-primary">
                            {participant.name
                              .split(" ")
                              .map((n) => n[0])
                              .join("")
                              .toUpperCase()}
                          </span>
                        </div>
                        <div>
                          <p className="text-sm font-medium">{participant.name}</p>
                          <p className="text-xs text-muted-foreground">
                            {participant.email}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <Badge variant="secondary" className="text-xs">
                          <Target className="h-3 w-3 mr-1" />
                          {participant.primaryGoal}
                        </Badge>
                        <Badge variant="outline" className="text-xs">
                          <Scale className="h-3 w-3 mr-1" />
                          {latestCheckin
                            ? `${latestCheckin.bodyweight} lbs`
                            : `${participant.baselineWeight} lbs`}
                        </Badge>
                        <Badge
                          variant={checkinCount >= 4 ? "default" : checkinCount > 0 ? "secondary" : "outline"}
                          className="text-xs"
                        >
                          {checkinCount}/4 check-ins
                        </Badge>
                      </div>
                    </div>
                    {latestCheckin && (
                      <div className="mt-3 flex items-center gap-4 text-xs text-muted-foreground pl-13">
                        <span className="flex items-center gap-1">
                          <Zap className="h-3 w-3" /> Energy: {latestCheckin.energy}/10
                        </span>
                        <span>Sleep: {latestCheckin.sleepQuality}/10</span>
                        <span>Stress: {latestCheckin.stress}/10</span>
                        <span>Adherence: {latestCheckin.nutritionAdherence}</span>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
