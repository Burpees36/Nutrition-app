import { useQuery } from "@tanstack/react-query";

export interface MeData {
  userId: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  profileImageUrl: string | null;
  role: string;
  participantId: number | null;
  challengeId: number | null;
  challengeName: string | null;
  durationWeeks: number | null;
  accessCode: string | null;
}

async function fetchMe(): Promise<MeData | null> {
  const response = await fetch("/api/me", { credentials: "include" });
  if (response.status === 401) return null;
  if (!response.ok) throw new Error(`${response.status}: ${response.statusText}`);
  return response.json();
}

export function useMe() {
  const { data: me, isLoading } = useQuery<MeData | null>({
    queryKey: ["/api/me"],
    queryFn: fetchMe,
    retry: false,
    staleTime: 1000 * 60 * 5,
  });

  return {
    me,
    isLoading,
    isAuthenticated: !!me,
    isOwner: me?.role === "owner",
    isMember: me?.role === "member",
    participantId: me?.participantId,
    challengeId: me?.challengeId,
    durationWeeks: me?.durationWeeks,
    accessCode: me?.accessCode,
    hasChallenge: !!me?.challengeId,
    hasParticipant: !!me?.participantId,
  };
}
