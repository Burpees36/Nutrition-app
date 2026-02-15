import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Send, MessageCircle, Loader2, ArrowLeft } from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useState, useEffect, useRef } from "react";
import type { Message } from "@shared/schema";
import { Link, useRoute } from "wouter";

type ThreadMessage = Message & { participantName: string };

interface Thread {
  participantId: number;
  participantName: string;
  messages: ThreadMessage[];
  lastMessage: ThreadMessage;
  unreadCount: number;
}

export default function CoachMessages() {
  const { toast } = useToast();
  const [, params] = useRoute("/messages/:participantId");
  const urlParticipantId = params?.participantId ? parseInt(params.participantId) : null;
  const [selectedThread, setSelectedThread] = useState<number | null>(urlParticipantId);
  const [newMessage, setNewMessage] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const { data: allMessages, isLoading } = useQuery<ThreadMessage[]>({
    queryKey: ["/api/messages/threads"],
  });

  const sendMutation = useMutation({
    mutationFn: async ({ participantId, body }: { participantId: number; body: string }) => {
      const res = await apiRequest("POST", "/api/messages", { participantId, body });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/messages/threads"] });
      setNewMessage("");
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const threads: Thread[] = (() => {
    if (!allMessages) return [];
    const map = new Map<number, ThreadMessage[]>();
    allMessages.forEach((msg) => {
      if (!map.has(msg.participantId)) map.set(msg.participantId, []);
      map.get(msg.participantId)!.push(msg);
    });
    return Array.from(map.entries())
      .map(([participantId, msgs]) => ({
        participantId,
        participantName: msgs[0].participantName,
        messages: msgs,
        lastMessage: msgs[msgs.length - 1],
        unreadCount: msgs.filter((m) => !m.fromCoach && m.read === 0).length,
      }))
      .sort((a, b) => {
        if (a.unreadCount > 0 && b.unreadCount === 0) return -1;
        if (b.unreadCount > 0 && a.unreadCount === 0) return 1;
        return new Date(b.lastMessage.createdAt).getTime() - new Date(a.lastMessage.createdAt).getTime();
      });
  })();

  const activeThread = threads.find((t) => t.participantId === selectedThread);

  useEffect(() => {
    if (selectedThread) {
      fetch(`/api/messages/${selectedThread}/read`, {
        method: "POST",
        credentials: "include",
      }).then(() => {
        queryClient.invalidateQueries({ queryKey: ["/api/messages/threads"] });
      });
    }
  }, [selectedThread]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [activeThread?.messages]);

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-48" />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <Skeleton className="h-96" />
          <Skeleton className="h-96 lg:col-span-2" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold" data-testid="text-coach-messages-title">Messages</h1>
        <p className="text-sm text-muted-foreground">
          Conversations with your members
        </p>
      </div>

      {threads.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <MessageCircle className="h-10 w-10 text-muted-foreground mb-3" />
            <p className="text-sm font-medium">No messages yet</p>
            <p className="text-xs text-muted-foreground mt-1">
              Messages from your members will appear here
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4" style={{ minHeight: "500px" }}>
          <Card className="lg:col-span-1">
            <CardContent className="p-0">
              <div className="divide-y max-h-[500px] overflow-y-auto">
                {threads.map((thread) => {
                  const isActive = selectedThread === thread.participantId;
                  const initials = thread.participantName
                    .split(" ")
                    .map((n) => n[0])
                    .join("")
                    .toUpperCase();
                  return (
                    <button
                      key={thread.participantId}
                      onClick={() => setSelectedThread(thread.participantId)}
                      className={`w-full text-left p-3 hover-elevate transition-colors ${
                        isActive ? "bg-muted" : ""
                      }`}
                      data-testid={`thread-${thread.participantId}`}
                    >
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10">
                          <span className="text-xs font-semibold text-primary">{initials}</span>
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-1">
                            <p className="text-sm font-medium truncate">{thread.participantName}</p>
                            {thread.unreadCount > 0 && (
                              <Badge variant="default" className="text-xs shrink-0">
                                {thread.unreadCount}
                              </Badge>
                            )}
                          </div>
                          <p className="text-xs text-muted-foreground truncate">
                            {thread.lastMessage.fromCoach ? "You: " : ""}
                            {thread.lastMessage.body}
                          </p>
                          <p className="text-xs text-muted-foreground opacity-70">
                            {new Date(thread.lastMessage.createdAt).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          <Card className="lg:col-span-2">
            <CardContent className="p-4 flex flex-col h-full">
              {!activeThread ? (
                <div className="flex flex-col items-center justify-center flex-1 py-12">
                  <MessageCircle className="h-8 w-8 text-muted-foreground mb-3" />
                  <p className="text-sm font-medium">Select a conversation</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Choose a member from the list to view their messages
                  </p>
                </div>
              ) : (
                <>
                  <div className="flex items-center gap-2 pb-3 border-b mb-3">
                    <Button
                      size="icon"
                      variant="ghost"
                      className="lg:invisible"
                      onClick={() => setSelectedThread(null)}
                    >
                      <ArrowLeft className="h-4 w-4" />
                    </Button>
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10">
                      <span className="text-xs font-semibold text-primary">
                        {activeThread.participantName
                          .split(" ")
                          .map((n) => n[0])
                          .join("")
                          .toUpperCase()}
                      </span>
                    </div>
                    <div>
                      <p className="text-sm font-medium">{activeThread.participantName}</p>
                    </div>
                    <Link href={`/members/${activeThread.participantId}`} className="ml-auto">
                      <Badge variant="outline" className="cursor-pointer text-xs" data-testid="link-view-member">
                        View Profile
                      </Badge>
                    </Link>
                  </div>

                  <div className="space-y-3 flex-1 max-h-[350px] overflow-y-auto mb-4">
                    {activeThread.messages.map((msg) => (
                      <div
                        key={msg.id}
                        className={`flex ${msg.fromCoach ? "justify-end" : "justify-start"}`}
                        data-testid={`coach-message-${msg.id}`}
                      >
                        <div
                          className={`max-w-[80%] rounded-md p-3 ${
                            msg.fromCoach
                              ? "bg-primary text-primary-foreground"
                              : "bg-muted"
                          }`}
                        >
                          <div className="flex items-center gap-2 mb-1">
                            <Badge variant={msg.fromCoach ? "default" : "secondary"} className="text-xs">
                              {msg.fromCoach ? "You" : msg.participantName.split(" ")[0]}
                            </Badge>
                            <span className="text-xs opacity-70">
                              {new Date(msg.createdAt).toLocaleString()}
                            </span>
                          </div>
                          <p className="text-sm">{msg.body}</p>
                        </div>
                      </div>
                    ))}
                    <div ref={messagesEndRef} />
                  </div>

                  <div className="flex gap-2">
                    <Textarea
                      placeholder={`Reply to ${activeThread.participantName}...`}
                      value={newMessage}
                      onChange={(e) => setNewMessage(e.target.value)}
                      className="min-h-[60px]"
                      data-testid="textarea-coach-message"
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && !e.shiftKey && newMessage.trim()) {
                          e.preventDefault();
                          sendMutation.mutate({
                            participantId: activeThread.participantId,
                            body: newMessage,
                          });
                        }
                      }}
                    />
                    <Button
                      size="icon"
                      disabled={!newMessage.trim() || sendMutation.isPending}
                      onClick={() =>
                        sendMutation.mutate({
                          participantId: activeThread.participantId,
                          body: newMessage,
                        })
                      }
                      data-testid="button-send-coach-message"
                    >
                      {sendMutation.isPending ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Send className="h-4 w-4" />
                      )}
                    </Button>
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
