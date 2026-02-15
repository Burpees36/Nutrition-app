import { useQuery, useMutation } from "@tanstack/react-query";
import { useMe } from "@/hooks/use-me";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Send, MessageCircle, Loader2 } from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useState, useEffect, useRef } from "react";
import type { Message } from "@shared/schema";

export default function MyMessages() {
  const { me, participantId } = useMe();
  const { toast } = useToast();
  const [newMessage, setNewMessage] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const { data: messages, isLoading } = useQuery<Message[]>({
    queryKey: ["/api/messages", participantId],
    enabled: !!participantId,
  });

  const sendMutation = useMutation({
    mutationFn: async (body: string) => {
      const res = await apiRequest("POST", "/api/messages", {
        participantId,
        body,
      });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/messages", participantId] });
      setNewMessage("");
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  useEffect(() => {
    if (participantId) {
      fetch(`/api/messages/${participantId}/read`, {
        method: "POST",
        credentials: "include",
      });
    }
  }, [participantId, messages]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  if (!participantId) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <MessageCircle className="h-12 w-12 text-muted-foreground mb-4" />
        <p className="text-sm font-medium">No participant profile found</p>
        <p className="text-xs text-muted-foreground mt-1">
          Your account email needs to match a registered participant
        </p>
      </div>
    );
  }

  if (isLoading) {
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
        <h1 className="text-2xl font-bold" data-testid="text-messages-title">Messages</h1>
        <p className="text-sm text-muted-foreground">
          Chat with your coach
        </p>
      </div>

      <Card>
        <CardContent className="p-4">
          <div className="space-y-3 max-h-[400px] overflow-y-auto mb-4">
            {(!messages || messages.length === 0) ? (
              <div className="flex flex-col items-center justify-center py-8 text-center">
                <MessageCircle className="h-8 w-8 text-muted-foreground mb-3" />
                <p className="text-sm font-medium">No messages yet</p>
                <p className="text-xs text-muted-foreground mt-1">
                  Send a message to your coach below
                </p>
              </div>
            ) : (
              messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex ${msg.fromCoach ? "justify-start" : "justify-end"}`}
                  data-testid={`message-${msg.id}`}
                >
                  <div
                    className={`max-w-[80%] rounded-md p-3 ${
                      msg.fromCoach
                        ? "bg-muted"
                        : "bg-primary text-primary-foreground"
                    }`}
                  >
                    <div className="flex items-center gap-2 mb-1">
                      <Badge variant={msg.fromCoach ? "secondary" : "default"} className="text-xs">
                        {msg.fromCoach ? "Coach" : "You"}
                      </Badge>
                      <span className="text-xs opacity-70">
                        {new Date(msg.createdAt).toLocaleString()}
                      </span>
                    </div>
                    <p className="text-sm">{msg.body}</p>
                  </div>
                </div>
              ))
            )}
            <div ref={messagesEndRef} />
          </div>

          <div className="flex gap-2">
            <Textarea
              placeholder="Type a message to your coach..."
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              className="min-h-[60px]"
              data-testid="textarea-message"
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey && newMessage.trim()) {
                  e.preventDefault();
                  sendMutation.mutate(newMessage);
                }
              }}
            />
            <Button
              size="icon"
              disabled={!newMessage.trim() || sendMutation.isPending}
              onClick={() => sendMutation.mutate(newMessage)}
              data-testid="button-send-message"
            >
              {sendMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
