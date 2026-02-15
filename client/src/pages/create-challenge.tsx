import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
import { Trophy, Loader2, Copy, Check } from "lucide-react";
import { z } from "zod";
import { useState } from "react";
import type { Challenge } from "@shared/schema";

const formSchema = z.object({
  name: z.string().min(2, "Challenge name is required"),
  durationWeeks: z.coerce.number().min(1).max(52),
});

export default function CreateChallenge() {
  const { toast } = useToast();
  const [createdChallenge, setCreatedChallenge] = useState<Challenge | null>(null);
  const [copied, setCopied] = useState(false);

  const form = useForm({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      durationWeeks: 4,
    },
  });

  const mutation = useMutation({
    mutationFn: async (data: { name: string; durationWeeks: number }) => {
      const res = await apiRequest("POST", "/api/challenges", data);
      return res.json();
    },
    onSuccess: (challenge: Challenge) => {
      queryClient.invalidateQueries({ queryKey: ["/api/me"] });
      setCreatedChallenge(challenge);
      toast({ title: "Challenge Created", description: "Share the access code with your members!" });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const handleCopy = () => {
    if (createdChallenge) {
      navigator.clipboard.writeText(createdChallenge.accessCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  if (createdChallenge) {
    return (
      <div className="max-w-lg mx-auto space-y-6 py-8">
        <div className="text-center">
          <Trophy className="h-12 w-12 text-primary mx-auto mb-4" />
          <h1 className="text-2xl font-bold" data-testid="text-challenge-created">
            Challenge Created
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Share this access code with your members so they can join
          </p>
        </div>

        <Card>
          <CardContent className="p-6 text-center space-y-4">
            <div>
              <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Challenge Name</p>
              <p className="text-lg font-semibold" data-testid="text-challenge-name">{createdChallenge.name}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Duration</p>
              <p className="text-lg font-semibold">{createdChallenge.durationWeeks} weeks</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground uppercase tracking-wider mb-2">Access Code</p>
              <div className="flex items-center justify-center gap-2">
                <span
                  className="text-3xl font-mono font-bold tracking-[0.3em] text-primary"
                  data-testid="text-access-code"
                >
                  {createdChallenge.accessCode}
                </span>
                <Button size="icon" variant="ghost" onClick={handleCopy} data-testid="button-copy-code">
                  {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        <Button
          className="w-full"
          onClick={() => window.location.reload()}
          data-testid="button-go-dashboard"
        >
          Go to Dashboard
        </Button>
      </div>
    );
  }

  return (
    <div className="max-w-lg mx-auto space-y-6 py-8">
      <div className="text-center">
        <Trophy className="h-12 w-12 text-primary mx-auto mb-4" />
        <h1 className="text-2xl font-bold" data-testid="text-create-challenge-title">
          Create Your Challenge
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Set up your nutrition challenge and invite members with an access code
        </p>
      </div>

      <Form {...form}>
        <form
          onSubmit={form.handleSubmit((data) => mutation.mutate(data))}
          className="space-y-6"
        >
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">Challenge Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Challenge Name</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="Spring Nutrition Challenge"
                        {...field}
                        data-testid="input-challenge-name"
                      />
                    </FormControl>
                    <FormDescription>
                      Give your challenge a memorable name
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="durationWeeks"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Duration (Weeks)</FormLabel>
                    <Select
                      onValueChange={(v) => field.onChange(parseInt(v))}
                      defaultValue={String(field.value)}
                    >
                      <FormControl>
                        <SelectTrigger data-testid="select-duration">
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {[2, 3, 4, 5, 6, 7, 8, 10, 12, 16, 20, 24].map((w) => (
                          <SelectItem key={w} value={String(w)}>
                            {w} weeks
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormDescription>
                      How long will your challenge run? This controls how many weeks members can check in for.
                    </FormDescription>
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
            data-testid="button-create-challenge"
          >
            {mutation.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin mr-2" />
            ) : (
              <Trophy className="h-4 w-4 mr-2" />
            )}
            Create Challenge
          </Button>
        </form>
      </Form>
    </div>
  );
}
