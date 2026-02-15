import { LayoutDashboard, Users, UserPlus, ClipboardCheck, MessageCircle, Activity, Copy, Check, Key, Settings } from "lucide-react";
import { useLocation, Link } from "wouter";
import { useMe } from "@/hooks/use-me";
import { useState } from "react";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarHeader,
  SidebarFooter,
} from "@/components/ui/sidebar";

const coachNavItems = [
  { title: "Dashboard", url: "/", icon: LayoutDashboard },
  { title: "Members", url: "/members", icon: Users },
  { title: "Messages", url: "/messages", icon: MessageCircle },
  { title: "Register", url: "/register", icon: UserPlus },
  { title: "Weekly Check-In", url: "/checkin", icon: ClipboardCheck },
  { title: "Settings", url: "/settings", icon: Settings },
];

function getMemberNavItems(participantId: number | null) {
  const items = [
    { title: "My Progress", url: "/", icon: LayoutDashboard },
    { title: "Weekly Check-In", url: "/checkin", icon: ClipboardCheck },
    { title: "Messages", url: "/messages", icon: MessageCircle },
    { title: "Settings", url: "/settings", icon: Settings },
  ];
  if (participantId) {
    items.splice(1, 0, {
      title: "My Profile",
      url: `/members/${participantId}`,
      icon: Users,
    });
  }
  return items;
}

interface AppSidebarProps {
  isOwner: boolean;
  participantId: number | null;
}

export function AppSidebar({ isOwner, participantId }: AppSidebarProps) {
  const [location] = useLocation();
  const { accessCode, me } = useMe();
  const [copied, setCopied] = useState(false);

  const navItems = isOwner ? coachNavItems : getMemberNavItems(participantId);

  const handleCopy = () => {
    if (accessCode) {
      navigator.clipboard.writeText(accessCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <Sidebar>
      <SidebarHeader className="p-4">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-md bg-primary">
            <Activity className="h-4 w-4 text-primary-foreground" />
          </div>
          <div>
            <h2 className="text-sm font-semibold leading-tight" data-testid="text-app-title">
              {me?.challengeName || "Nutrition Challenge"}
            </h2>
            <p className="text-xs text-muted-foreground">
              {isOwner ? "Coach Dashboard" : "Member Portal"}
            </p>
          </div>
        </div>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Navigation</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {navItems.map((item) => {
                const isActive =
                  item.url === "/"
                    ? location === "/"
                    : location.startsWith(item.url);
                return (
                  <SidebarMenuItem key={item.title}>
                    <SidebarMenuButton
                      asChild
                      isActive={isActive}
                      data-testid={`nav-${item.title.toLowerCase().replace(/\s+/g, "-")}`}
                    >
                      <Link href={item.url}>
                        <item.icon className="h-4 w-4" />
                        <span>{item.title}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      {isOwner && accessCode && (
        <SidebarFooter className="p-4">
          <div className="rounded-md bg-muted p-3">
            <div className="flex items-center gap-2 mb-1">
              <Key className="h-3 w-3 text-muted-foreground" />
              <span className="text-xs text-muted-foreground">Access Code</span>
            </div>
            <div className="flex items-center justify-between gap-1">
              <span className="font-mono text-sm font-bold tracking-wider" data-testid="text-sidebar-code">
                {accessCode}
              </span>
              <button
                onClick={handleCopy}
                className="p-1 rounded hover-elevate"
                data-testid="button-copy-sidebar-code"
              >
                {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3 text-muted-foreground" />}
              </button>
            </div>
          </div>
        </SidebarFooter>
      )}
    </Sidebar>
  );
}
