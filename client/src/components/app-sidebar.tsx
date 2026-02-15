import { LayoutDashboard, Users, UserPlus, ClipboardCheck, MessageCircle } from "lucide-react";
import { useLocation, Link } from "wouter";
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
} from "@/components/ui/sidebar";

const coachNavItems = [
  { title: "Dashboard", url: "/", icon: LayoutDashboard },
  { title: "Members", url: "/members", icon: Users },
  { title: "Register", url: "/register", icon: UserPlus },
  { title: "Weekly Check-In", url: "/checkin", icon: ClipboardCheck },
];

function getMemberNavItems(participantId: number | null) {
  const items = [
    { title: "My Progress", url: "/", icon: LayoutDashboard },
    { title: "Weekly Check-In", url: "/checkin", icon: ClipboardCheck },
    { title: "Messages", url: "/messages", icon: MessageCircle },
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

  const navItems = isOwner ? coachNavItems : getMemberNavItems(participantId);

  return (
    <Sidebar>
      <SidebarHeader className="p-4">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-md bg-primary">
            <span className="text-sm font-bold text-primary-foreground">417</span>
          </div>
          <div>
            <h2 className="text-sm font-semibold leading-tight" data-testid="text-app-title">Nutrition Challenge</h2>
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
    </Sidebar>
  );
}
