import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { insertParticipantSchema, type InsertParticipant } from "@shared/schema";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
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
import { UserPlus, Loader2 } from "lucide-react";
import { z } from "zod";

const formSchema = insertParticipantSchema.extend({
  name: z.string().min(2, "Name is required"),
  email: z.string().email("Valid email is required"),
  baselineWeight: z.coerce.number().min(50, "Weight must be at least 50 lbs").max(500),
  baselineRestingHr: z.coerce.number().min(30).max(200).nullable(),
  sleepQuality: z.coerce.number().min(1).max(10),
  energyLevel: z.coerce.number().min(1).max(10),
  dailyStress: z.coerce.number().min(1).max(10),
  nutritionConfidence: z.coerce.number().min(1).max(10),
  lifeFactors: z.array(z.string()).min(1, "Select at least one option"),
});

const LIFE_FACTORS = [
  "Frequent travel",
  "Irregular or shift-based work schedule",
  "High work stress",
  "Family obligations affecting sleep or meals",
  "Injury or physical limitation",
  "None of the above",
];

export default function Register() {
  const { toast } = useToast();
  const [, navigate] = useLocation();

  const form = useForm<InsertParticipant>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      email: "",
      ageRange: "25-34",
      gender: "Male",
      baselineWeight: undefined as unknown as number,
      baselineRestingHr: null,
      classesPerWeek: "2-3",
      sleepDuration: "7-8",
      sleepQuality: 5,
      energyLevel: 5,
      dailyStress: 5,
      nutritionConfidence: 5,
      wholeFoodsDays: "4-5",
      alcoholDays: "0-1",
      restaurantMeals: "2-3",
      lifeFactors: [],
      primaryGoal: "Fat loss",
    },
  });

  const mutation = useMutation({
    mutationFn: async (data: InsertParticipant) => {
      const res = await apiRequest("POST", "/api/participants", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/participants"] });
      toast({ title: "Success", description: "Participant registered successfully!" });
      navigate("/members");
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold" data-testid="text-register-title">
          Register Participant
        </h1>
        <p className="text-sm text-muted-foreground">
          Nutrition challenge intake form
        </p>
      </div>

      <Form {...form}>
        <form
          onSubmit={form.handleSubmit((data) => mutation.mutate(data))}
          className="space-y-6"
        >
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">Participant Info</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Full Name</FormLabel>
                      <FormControl>
                        <Input placeholder="John Doe" {...field} data-testid="input-name" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Email</FormLabel>
                      <FormControl>
                        <Input
                          type="email"
                          placeholder="john@example.com"
                          {...field}
                          data-testid="input-email"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="ageRange"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Age Range</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger data-testid="select-age-range">
                            <SelectValue />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="Under 25">Under 25</SelectItem>
                          <SelectItem value="25-34">25-34</SelectItem>
                          <SelectItem value="35-44">35-44</SelectItem>
                          <SelectItem value="45-54">45-54</SelectItem>
                          <SelectItem value="55+">55+</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="gender"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Gender</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger data-testid="select-gender">
                            <SelectValue />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="Male">Male</SelectItem>
                          <SelectItem value="Female">Female</SelectItem>
                          <SelectItem value="Prefer not to say">Prefer not to say</SelectItem>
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
              <CardTitle className="text-sm font-medium">
                Baseline Health & Training
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="baselineWeight"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Current Bodyweight (lbs)</FormLabel>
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
                          data-testid="input-weight"
                        />
                      </FormControl>
                      <FormDescription>
                        Pick a consistent time to weigh yourself
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="baselineRestingHr"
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
                          data-testid="input-resting-hr"
                        />
                      </FormControl>
                      <FormDescription>
                        Measure first thing in the morning
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="classesPerWeek"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Average Classes per Week</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger data-testid="select-classes">
                            <SelectValue />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="0-1">0-1</SelectItem>
                          <SelectItem value="2-3">2-3</SelectItem>
                          <SelectItem value="4-5">4-5</SelectItem>
                          <SelectItem value="5+">5+</SelectItem>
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
                      <FormLabel>Average Sleep Duration</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger data-testid="select-sleep-duration">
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
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">
                Self-Ratings (1-10)
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {[
                { name: "sleepQuality" as const, label: "Sleep Quality", low: "Very poor", high: "Excellent" },
                { name: "energyLevel" as const, label: "Energy Levels", low: "Exhausted", high: "High energy" },
                { name: "dailyStress" as const, label: "Daily Stress", low: "Very low", high: "Very high" },
                { name: "nutritionConfidence" as const, label: "Nutrition Confidence", low: "Very low", high: "Very confident" },
              ].map(({ name, label, low, high }) => (
                <FormField
                  key={name}
                  control={form.control}
                  name={name}
                  render={({ field }) => (
                    <FormItem>
                      <div className="flex items-center justify-between gap-2">
                        <FormLabel>{label}</FormLabel>
                        <span className="text-sm font-bold text-primary" data-testid={`value-${name}`}>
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
                          data-testid={`slider-${name}`}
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
              <CardTitle className="text-sm font-medium">Nutrition Context</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <FormField
                  control={form.control}
                  name="wholeFoodsDays"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Whole Foods Days/Week</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger data-testid="select-whole-foods">
                            <SelectValue />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="0-1">0-1</SelectItem>
                          <SelectItem value="2-3">2-3</SelectItem>
                          <SelectItem value="4-5">4-5</SelectItem>
                          <SelectItem value="6-7">6-7</SelectItem>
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
                      <FormLabel>Alcohol Days/Week</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger data-testid="select-alcohol">
                            <SelectValue />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="0-1">0-1</SelectItem>
                          <SelectItem value="2-3">2-3</SelectItem>
                          <SelectItem value="4-5">4-5</SelectItem>
                          <SelectItem value="6-7">6-7</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="restaurantMeals"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Restaurant Meals/Week</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger data-testid="select-restaurant">
                            <SelectValue />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="0-1">0-1</SelectItem>
                          <SelectItem value="2-3">2-3</SelectItem>
                          <SelectItem value="4-5">4-5</SelectItem>
                          <SelectItem value="6-7">6-7</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="lifeFactors"
                render={() => (
                  <FormItem>
                    <FormLabel>Which currently apply to you?</FormLabel>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {LIFE_FACTORS.map((factor) => (
                        <FormField
                          key={factor}
                          control={form.control}
                          name="lifeFactors"
                          render={({ field }) => (
                            <FormItem className="flex items-center gap-2 space-y-0">
                              <FormControl>
                                <Checkbox
                                  checked={field.value?.includes(factor)}
                                  onCheckedChange={(checked) => {
                                    const current = field.value || [];
                                    if (checked) {
                                      field.onChange([...current, factor]);
                                    } else {
                                      field.onChange(
                                        current.filter((v) => v !== factor)
                                      );
                                    }
                                  }}
                                  data-testid={`checkbox-${factor.replace(/\s+/g, "-").toLowerCase()}`}
                                />
                              </FormControl>
                              <FormLabel className="text-sm font-normal cursor-pointer">
                                {factor}
                              </FormLabel>
                            </FormItem>
                          )}
                        />
                      ))}
                    </div>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="primaryGoal"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Primary Goal</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger data-testid="select-goal">
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="Fat loss">Fat loss</SelectItem>
                        <SelectItem value="Improved energy/performance">
                          Improved energy/performance
                        </SelectItem>
                        <SelectItem value="Health markers (sleep, stress, body weight, heart rate)">
                          Health markers
                        </SelectItem>
                        <SelectItem value="Consistency & Habits">
                          Consistency & Habits
                        </SelectItem>
                        <SelectItem value="Other">Other</SelectItem>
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
            data-testid="button-submit-register"
          >
            {mutation.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin mr-2" />
            ) : (
              <UserPlus className="h-4 w-4 mr-2" />
            )}
            Register Participant
          </Button>
        </form>
      </Form>
    </div>
  );
}
