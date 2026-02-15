import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, Lock, UserPlus } from "lucide-react";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { useMe } from "@/hooks/use-me";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";

export default function Settings() {
  const { me, isOwner } = useMe();

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <h1 className="text-2xl font-bold" data-testid="text-settings-title">Settings</h1>
      <ChangePasswordCard />
      {isOwner && <CoachManagementCard />}
    </div>
  );
}

function ChangePasswordCard() {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { toast } = useToast();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      toast({ title: "Passwords don't match", variant: "destructive" });
      return;
    }
    if (newPassword.length < 6) {
      toast({ title: "New password must be at least 6 characters", variant: "destructive" });
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch("/api/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ currentPassword, newPassword }),
      });

      const data = await res.json();
      if (!res.ok) {
        toast({ title: "Error", description: data.message, variant: "destructive" });
        return;
      }

      toast({ title: "Password updated successfully" });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch {
      toast({ title: "Error", description: "Could not update password", variant: "destructive" });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Lock className="h-4 w-4" />
          Change Password
        </CardTitle>
        <CardDescription>Update your login password</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="current-password">Current Password</Label>
            <Input
              id="current-password"
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              required
              data-testid="input-current-password"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="new-password">New Password</Label>
            <Input
              id="new-password"
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              required
              minLength={6}
              data-testid="input-new-password"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="confirm-password">Confirm New Password</Label>
            <Input
              id="confirm-password"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
              data-testid="input-confirm-password"
            />
          </div>
          <Button type="submit" disabled={isSubmitting} data-testid="button-change-password">
            {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : "Update Password"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

function CoachManagementCard() {
  const [newCoachEmail, setNewCoachEmail] = useState("");
  const { toast } = useToast();

  const { data: coaches = [], isLoading } = useQuery<{ id: string; email: string; firstName: string | null; lastName: string | null }[]>({
    queryKey: ["/api/coaches"],
  });

  const addCoachMutation = useMutation({
    mutationFn: async (email: string) => {
      const res = await apiRequest("POST", "/api/coaches/add", { email });
      return res.json();
    },
    onSuccess: (data) => {
      toast({ title: data.message || "Coach added" });
      setNewCoachEmail("");
      queryClient.invalidateQueries({ queryKey: ["/api/coaches"] });
    },
    onError: (err: any) => {
      toast({ title: "Error", description: err.message || "Failed to add coach", variant: "destructive" });
    },
  });

  function handleAddCoach(e: React.FormEvent) {
    e.preventDefault();
    if (!newCoachEmail.trim()) return;
    addCoachMutation.mutate(newCoachEmail.trim());
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <UserPlus className="h-4 w-4" />
          Manage Coaches
        </CardTitle>
        <CardDescription>Add other coaches to your challenge. New coaches get a default password of "Password1" which they should change after first login.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <form onSubmit={handleAddCoach} className="flex gap-2 flex-wrap">
          <Input
            type="email"
            placeholder="coach@example.com"
            value={newCoachEmail}
            onChange={(e) => setNewCoachEmail(e.target.value)}
            className="flex-1 min-w-[200px]"
            required
            data-testid="input-coach-email"
          />
          <Button type="submit" disabled={addCoachMutation.isPending} data-testid="button-add-coach">
            {addCoachMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : "Add Coach"}
          </Button>
        </form>

        {isLoading ? (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" /> Loading coaches...
          </div>
        ) : coaches.length > 0 ? (
          <div className="space-y-2">
            <p className="text-sm font-medium text-muted-foreground">Current Coaches</p>
            {coaches.map((coach) => (
              <div key={coach.id} className="flex items-center gap-2 text-sm p-2 rounded-md bg-muted/50" data-testid={`coach-row-${coach.id}`}>
                <span>{coach.email}</span>
                {(coach.firstName || coach.lastName) && (
                  <span className="text-muted-foreground">({[coach.firstName, coach.lastName].filter(Boolean).join(" ")})</span>
                )}
              </div>
            ))}
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
