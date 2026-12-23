"use client";

import { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import { useAuthStore } from "@/store/auth.store";
import { useAuthValidation } from "@/hooks/useAuthValidation";
import Link from "next/link";
import {
  LayoutDashboard,
  Building2,
  Users,
  Hospital,
  Shield,
  Mic,
  Settings,
  KeyRound,
  LogOut,
  Menu,
  X,
  HeartPulse,
  BarChart3,
  Mail,
  Pill,
  CalendarDays,
  CalendarClock,
  Receipt,
  Package,
  TriangleAlert,
  BedDouble,
  Stethoscope,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { hasPermission } from "@/types/auth.types";
import { resolveAuthenticatedHomePath } from "@/utils/authRedirect";
import { useTenantScope } from "@/hooks/useTenantScope";
import { useAutoLogin } from "@/hooks/useAutoLogin";
import { useSessionExpiry } from "@/hooks/useSessionExpiry";
import { useWorkspaceGuard } from "@/hooks/useWorkspaceGuard";
import { AppHeader } from "@/components/shared/AppHeader";
import { NotificationBell } from "@/components/shared/NotificationBell";
import { StaffWorkspaceProfileDropdown } from "@/components/shared/StaffWorkspaceProfileDropdown";
import { AccessDenied } from "@/components/shared/AccessDenied";
import { resolveRouteAccess } from "@/utils/routePermissions";
import { isIpStaffAdminRoute } from "@/utils/is-ip-staff-admin-route";

const menuItems = [
  {
    path: "/dashboard",
    label: "Dashboard",
    icon: LayoutDashboard,
    permission: "USER_VIEW",
  },
  {
    path: "/organizations",
    label: "Organizations",
    icon: Building2,
    permission: "ORGANIZATION_VIEW",
  },
  {
    path: "/users",
    label: "Users",
    icon: Users,
    permission: "USER_VIEW",
  },
  {
    path: "/users/invitations",
    label: "Invitations",
    icon: Mail,
    permission: "USER_CREATE",
  },
  {
    path: "/departments",
    label: "Departments",
    icon: Hospital,
    permission: "DEPARTMENT_VIEW",
  },
  {
    path: "/reports",
    label: "Reports",
    icon: BarChart3,
    permission: "REPORT_VIEW",
  },
  {
    path: "/patients",
    label: "Patients",
    icon: HeartPulse,
    permission: "PATIENT_VIEW",
  },
  {
    path: "/medicines",
    label: "Medicines",
    icon: Pill,
    permission: "MEDICINE_VIEW",
  },
  {
    path: "/roles",
    label: "Roles",
    icon: Shield,
    permission: "ROLE_VIEW",
  },
  {
    path: "/permissions",
    label: "Permissions",
    icon: KeyRound,
    permission: "PERMISSION_VIEW",
  },
  {
    path: "/sessions",
    label: "Consultation",
    icon: Mic,
    permission: "SESSION_VIEW",
  },
  {
    path: "/appointments",
    label: "Appointments",
    icon: CalendarDays,
    permission: "APPOINTMENT_VIEW",
  },
  {
    path: "/availability-management",
    label: "Availability Management",
    icon: CalendarClock,
    permission: "AVAILABILITY_VIEW",
  },
  {
    path: "/my-availability",
    label: "My Availability",
    icon: CalendarClock,
    permission: "AVAILABILITY_EDIT",
  },
  // {
  //   path: "/sos-emergency",
  //   label: "SOS Emergency",
  //   icon: TriangleAlert,
  //   permission: "SOS_VIEW",
  // },
  {
    path: "/ip-billing",
    label: "IP Billing",
    icon: Receipt,
    permission: "IP_ADMISSION_VIEW",
  },
  {
    path: "/ip-rounds",
    label: "IP Rounds",
    icon: Stethoscope,
    permission: "session:read",
  },
  {
    path: "/ip-catalog",
    label: "IP Bed Catalog",
    icon: BedDouble,
    permission: "IP_ADMISSION_VIEW",
  },
  {
    path: "/ip-census",
    label: "IP Census",
    icon: Hospital,
    permission: "IP_ADMISSION_VIEW",
  },
  {
    path: "/ip-nursing",
    label: "IP Nursing",
    icon: HeartPulse,
    permission: "IP_NURSING_VIEW",
  },
  {
    path: "/ip-pharmacy",
    label: "IP Pharmacy",
    icon: Package,
    permission: "IP_MEDICINE_VIEW",
  },
  {
    path: "/settings",
    label: "Settings",
    icon: Settings,
    permission: "SETTINGS_VIEW",
  },
];

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, token, isLoading, _hasHydrated, logout } = useAuthStore();
  const { organizationName: scopedOrganizationName } = useTenantScope();
  const router = useRouter();
  const pathname = usePathname();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { isValidating } = useAuthValidation();
  const { shouldShowLoading: workspaceGuardLoading, shouldBlock } =
    useWorkspaceGuard();
  const isAuthenticated = !!token;
  const shouldShowLoading =
    !_hasHydrated || isLoading || isValidating || workspaceGuardLoading;
  useAutoLogin();
  useSessionExpiry();

  useEffect(() => {
    if (!_hasHydrated) {
      return;
    }
    if (isValidating) {
      return;
    }
    if (!isAuthenticated) {
      router.replace("/login");
      return;
    }

    const home = resolveAuthenticatedHomePath(user, token);
    const isIpStaffRoute = isIpStaffAdminRoute(pathname);
    if (!isIpStaffRoute && home === "/doctor") {
      router.replace(home);
      return;
    }

    if (pathname === "/dashboard" && home !== "/dashboard") {
      router.replace(home);
    }
  }, [
    isAuthenticated,
    _hasHydrated,
    isValidating,
    pathname,
    router,
    user,
    token,
  ]);

  const handleLogout = () => {
    logout();
    router.push("/login");
  };

  const isPreviewPage = /\/sessions\/[^/]+\/preview$/.test(pathname);

  if (shouldShowLoading) {
    return (
      <div className="flex h-screen items-center justify-center bg-background">
        <div className="text-center">
          <div className="mx-auto h-12 w-12 animate-spin rounded-full border-b-2 border-primary" />
          <p className="mt-4 text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated || shouldBlock) {
    return null;
  }
  if (!user) {
    return null;
  }

  const home = resolveAuthenticatedHomePath(user, token);
  const isIpStaffRoute = isIpStaffAdminRoute(pathname);
  if (!isIpStaffRoute && home === "/doctor") {
    return null;
  }

  if (pathname === "/dashboard" && home !== "/dashboard") {
    return null;
  }

  const routeAccess = resolveRouteAccess(pathname, user, token);
  const filteredMenuItems = menuItems.filter((item) =>
    hasPermission(user, item.permission, token),
  );
  const activeMenuPath = filteredMenuItems
    .filter(
      (item) => pathname === item.path || pathname.startsWith(`${item.path}/`),
    )
    .sort((a, b) => b.path.length - a.path.length)[0]?.path;

  return (
    <div className="min-h-screen bg-transparent">
      <div className="fixed top-4 left-4 z-50 lg:hidden">
        <Button
          variant="outline"
          size="icon"
          onClick={() => setSidebarOpen(!sidebarOpen)}
        >
          {sidebarOpen ? (
            <X className="h-5 w-5" />
          ) : (
            <Menu className="h-5 w-5" />
          )}
        </Button>
      </div>

      <aside
        className={`glass fixed top-0 left-0 z-40 h-screen w-64 overflow-hidden border-r border-sidebar-border transform transition-transform duration-200 ease-in-out ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        }`}
      >
        <div className="flex h-full min-h-0 flex-col">
          <div className="shrink-0 border-b border-sidebar-border p-4">
            <h1 className="bg-gradient-to-r from-primary to-[var(--glow)] bg-clip-text text-xl font-bold text-transparent">
              Scribble AI
            </h1>
            <p className="mt-1 text-xs text-muted-foreground">Admin Panel</p>
          </div>

          <div className="glass-tint mx-3 mt-3 shrink-0 rounded-2xl border-0 p-4">
            <p className="font-medium text-foreground">
              {user?.isSuperAdmin
                ? "Super Admin"
                : scopedOrganizationName ||
                  user?.organizationName ||
                  `${user?.firstName || ""} ${user?.lastName || ""}`.trim() ||
                  "User"}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">{user?.email}</p>
          </div>

          <nav className="min-h-0 flex-1 space-y-1 overflow-y-auto p-4">
            {filteredMenuItems.map((item) => {
              const Icon = item.icon;
              const isActive = item.path === activeMenuPath;
              return (
                <Link
                  key={item.path}
                  href={item.path}
                  onClick={() => setSidebarOpen(false)}
                  className={`glass-row flex items-center gap-3 px-3 py-2 transition-colors ${
                    isActive
                      ? item.path === "/sos-emergency"
                        ? "bg-red-600 text-white shadow-glow"
                        : "bg-sidebar-accent text-sidebar-accent-foreground shadow-glow"
                      : item.path === "/sos-emergency"
                        ? "text-red-700 hover:bg-red-50"
                        : "text-sidebar-foreground"
                  }`}
                  data-active={isActive ? "true" : undefined}
                >
                  <Icon className="h-5 w-5" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          <div className="shrink-0 border-t border-sidebar-border bg-sidebar/80 p-4 backdrop-blur-sm">
            <button
              type="button"
              onClick={handleLogout}
              className="flex w-full items-center gap-3 rounded-full px-3 py-2 text-destructive transition-colors hover:bg-destructive/10"
            >
              <LogOut className="h-5 w-5" />
              <span>Logout</span>
            </button>
          </div>
        </div>
      </aside>

      <main className="lg:ml-64 min-h-screen">
        {!isPreviewPage && pathname !== "/access-not-assigned" && (
          <AppHeader subtitle="Admin Panel">
            <NotificationBell />
            <StaffWorkspaceProfileDropdown />
          </AppHeader>
        )}
        <div className={isPreviewPage ? "" : "p-6"}>
          {!routeAccess.allowed ? (
            <AccessDenied message={routeAccess.message} />
          ) : (
            children
          )}
        </div>
      </main>
    </div>
  );
}
