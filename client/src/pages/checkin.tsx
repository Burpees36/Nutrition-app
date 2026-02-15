import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { insertWeeklyCheckinSchema, type InsertWeeklyCheckin, type Participant } from "@shared/schema";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useMe } from "@/hooks/use-me";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  FormDescription,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { ClipboardCheck, Loader2 } from "lucide-react";
import { z } from "zod";
import { useEffect } from "react";

export default function Checkin() {
  const { toast } = useToast();
  const [, navigate] = useLocation();
  const { isOwner, participantId: myParticipantId, durationWeeks } = useMe();

  const totalWeeks = durationWeeks || 4;

  const formSchema = insertWeeklyCheckinSchema.extend({
    participantId: z.coerce.number().min(1, "Select a participant"),
    weekNumber: z.coerce.number().min(1).max(totalWeeks),
    nutritionDescription: z.string().min(5, "Please describe your nutrition this week"),
    winsAndStruggles: z.string().min(5, "Please share at least one win and one struggle"),
    coachQuestions: z.string().min(1, "Let us know how we can help"),
    bodyweight: z.coerce.number().min(50).max(500),
    restingHr: z.coerce.number().min(30).max(200).nullable(),
    energy: z.coerce.number().min(1).max(10),
    sleepQuality: z.coerce.number().min(1).max(10),
    stress: z.coerce.number().min(1).max(10),
  });

  const { data: participants, isLoading } = useQuery<Participant[]>({
    queryKey: ["/api/participants"],
    enabled: isOwner,
  });

  const form = useForm<InsertWeeklyCheckin>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      participantId: myParticipantId || 0,
      weekNumber: 1,
      nutritionDescription: "",
      winsAndStruggles: "",
      coachQuestions: "",
      bodyweight: undefined as unknown as number,
      restingHr: null,
      energy: 5,
      sleepQuality: 5,
      stress: 5,
      classesAttended: "2-3",
      sleepDuration: "7-8",
      alcoholDays: "0",
      nutritionAdherence: "Most days",
    },
  });

  useEffect(() => {
    if (!isOwner && myParticipantId) {
      form.setValue("participantId", myParticipantId);
    }
  }, [isOwner, myParticipantId, form]);

  const mutation = useMutation({
    mutationFn: async (data: InsertWeeklyCheckin) => {
      const res = await apiRequest("POST", "/api/checkins", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/checkins"] });
      queryClient.invalidateQueries({ queryKey: ["/api/attention-needed"] });
      toast({ title: "Success", description: "Weekly check-in submitted!" });
      navigate("/");
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: InsertWeeklyCheckin) => {
    mutation.mutate(data);
  };

  const onInvalid = (errors: any) => {
    const firstError = Object.values(errors)[0] as any;
    if (firstError?.message) {
      toast({
        title: "Missing Fields",
        description: firstError.message,
        variant: "destructive",
      });
    }
  };

  if (isLoading && isOwner) {
    return (
      <div className="max-w-2xl mx-auto space-y-6">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold" data-testid="text-checkin-title">
          Weekly Check-In
        </h1>
        <p className="text-sm text-muted-foreground">
          Takes less than 2 minutes - helps your coaches support you better
        </p>
      </div>

      <Form {...form}>
        <form
          onSubmit={form.handleSubmit(onSubmit, onInvalid)}
          className="space-y-6"
        >
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">
                {isOwner ? "Participant & Week" : "Week"}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className={`grid grid-cols-1 ${isOwner ? "sm:grid-cols-2" : ""} gap-4`}>
                {isOwner && (
                  <FormField
                    control={form.control}
                    name="participantId"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Participant</FormLabel>
                        <Select
                          onValueChange={(v) => field.onChange(parseInt(v))}
                          value={field.value ? String(field.value) : undefined}
                        >
                          <FormControl>
                            <SelectTrigger data-testid="select-participant">
                              <SelectValue placeholder="Select participant" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {participants?.map((p) => (
                              <SelectItem key={p.id} value={String(p.id)}>
                                {p.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                )}
                <FormField
                  control={form.control}
                  name="weekNumber"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Week Number</FormLabel>
                      <Select
                        onValueChange={(v) => field.onChange(parseInt(v))}
                        defaultValue={String(field.value)}
                      >
                        <FormControl>
                          <SelectTrigger data-testid="select-week">
                            <SelectValue />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {Array.from({ length: totalWeeks }, (_, i) => i + 1).map((w) => (
                            <SelectItem key={w} value={String(w)}>
                              Week {w}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">Reflections</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <FormField
                control={form.control}
                name="nutritionDescription"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Describe your nutrition this week</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Share as much detail as you'd like about what you ate this week..."
                        className="min-h-[80px]"
                        {...field}
                        data-testid="textarea-nutrition"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="winsAndStruggles"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Wins & Struggles</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Share at least one WIN and one STRUGGLE from this week..."
                        className="min-h-[80px]"
                        {...field}
                        data-testid="textarea-wins"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="coachQuestions"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Questions for Your Coach</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Any specific questions about nutrition? How can we help?"
                        className="min-h-[60px]"
                        {...field}
                        data-testid="textarea-questions"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">Measurements</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="bodyweight"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Bodyweight (lbs)</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          step="0.1"
                          placeholder="175"
                          value={field.value === undefined || field.value === null ? "" : field.value}
                          onChange={(e) => {
                            const val = e.target.value;
                            field.onChange(val === "" ? undefined : parseFloat(val));
                          }}
                          data-testid="input-checkin-weight"
                        />
                      </FormControl>
                      <FormDescription>Same time of day if possible</FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="restingHr"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Resting Heart Rate (optional)</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          placeholder="65"
                          value={field.value ?? ""}
                          onChange={(e) =>
                            field.onChange(
                              e.target.value ? parseInt(e.target.value) : null
                            )
                          }
                          data-testid="input-checkin-hr"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">
                Weekly Self-Ratings (1-10)
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {[
                { name: "energy" as const, label: "Energy This Week", low: "Very low", high: "Excellent" },
                { name: "sleepQuality" as const, label: "Sleep Quality This Week", low: "Very low", high: "Excellent" },
                { name: "stress" as const, label: "Stress This Week", low: "Very low", high: "Very high" },
              ].map(({ name, label, low, high }) => (
                <FormField
                  key={name}
                  control={form.control}
                  name={name}
                  render={({ field }) => (
                    <FormItem>
                      <div className="flex items-center justify-between gap-2">
                        <FormLabel>{label}</FormLabel>
                        <span className="text-sm font-bold text-primary" data-testid={`value-checkin-${name}`}>
                          {field.value}
                        </span>
                      </div>
                      <FormControl>
                        <Slider
                          min={1}
                          max={10}
                          step={1}
                          value={[field.value as number]}
                          onValueChange={(v) => field.onChange(v[0])}
                          data-testid={`slider-checkin-${name}`}
                        />
                      </FormControl>
                      <div className="flex justify-between">
                        <span className="text-xs text-muted-foreground">{low}</span>
                        <span className="text-xs text-muted-foreground">{high}</span>
                      </div>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">Weekly Behaviors</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <FormField
                  control={form.control}
                  name="classesAttended"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Classes Attended</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger data-testid="select-classes-attended">
                            <SelectValue />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="0-1">0-1</SelectItem>
                          <SelectItem value="2-3">2-3</SelectItem>
                          <SelectItem value="4-5">4-5</SelectItem>
                          <SelectItem value="6+">6+</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="sleepDuration"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Sleep Duration</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger data-testid="select-checkin-sleep">
                            <SelectValue />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="Less than 5">Less than 5</SelectItem>
                          <SelectItem value="5-6">5-6</SelectItem>
                          <SelectItem value="7-8">7-8</SelectItem>
                          <SelectItem value="8+">8+</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="alcoholDays"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Alcohol Days</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger data-testid="select-checkin-alcohol">
                            <SelectValue />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="0">0</SelectItem>
                          <SelectItem value="1-2">1-2</SelectItem>
                          <SelectItem value="3-4">3-4</SelectItem>
                          <SelectItem value="5+">5+</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="nutritionAdherence"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Nutrition Focus Adherence</FormLabel>
                    <FormDescription>
                      How well did you follow the nutrition focus this week?
                    </FormDescription>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger data-testid="select-adherence">
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="Most days">Most days</SelectItem>
                        <SelectItem value="Some days">Some days</SelectItem>
                        <SelectItem value="Very few days">Very few days</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>

          <Button
            type="submit"
            className="w-full"
            disabled={mutation.isPending}
            data-testid="button-submit-checkin"
          >
            {mutation.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin mr-2" />
            ) : (
              <ClipboardCheck className="h-4 w-4 mr-2" />
            )}
            Submit Check-In
          </Button>
        </form>
      </Form>
    </div>
  );
}
