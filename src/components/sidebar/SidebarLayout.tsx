"use client";

import { usePathname } from "next/navigation";
import Link from "next/link";
import { AppSidebar } from "@/components/ui/app-sidebar";
import { SiteHeader } from "@/components/ui/site-header";
import {
    SidebarInset,
    SidebarProvider,
} from "@/components/ui/sidebar";
import { useTheme } from "@/lib/themes/ThemeProvider";
import { ShieldAlert, ArrowLeft } from "lucide-react";

const SidebarLayout = ({ children }: { children: React.ReactNode }) => {
    const pathname = usePathname();
    const { current } = useTheme();

    const isHidden = current.hiddenPages?.includes(pathname);

    // Check if the current route is a workspace, console, pipeline, analytics, or settings view.
    // These views feature full-pane split layouts or complex cards that should expand to the full remaining width.
    const isWorkspace =
        pathname === "/console" ||
        pathname.startsWith("/console/") ||
        pathname === "/pipeline" ||
        pathname.startsWith("/pipeline/") ||
        pathname === "/agent-trace" ||
        pathname.startsWith("/agent-trace/") ||
        pathname === "/gitagent-trace" ||
        pathname.startsWith("/gitagent-trace/") ||
        pathname === "/settings" ||
        pathname.startsWith("/settings/") ||
        pathname.startsWith("/tools/") ||
        pathname.startsWith("/users/") ||
        pathname === "/users" ||
        pathname === "/customers" ||
        pathname.startsWith("/customers/") ||
        pathname === "/database" ||
        pathname.startsWith("/database/") ||
        pathname === "/analytics" ||
        pathname.startsWith("/analytics/") ||
        pathname === "/workflow" ||
        pathname.startsWith("/workflow/");

    return (
        <SidebarProvider
            style={
                {
                    "--sidebar-width": "var(--sidebar-width-custom, 272px)",
                    "--header-height": "calc(var(--spacing) * 12)",
                    height: "100svh",
                    overflow: "hidden",
                } as React.CSSProperties
            }
        >
            <AppSidebar />
            <SidebarInset className={isWorkspace ? "overflow-hidden flex flex-col" : "overflow-y-auto overflow-x-hidden"}>
                <SiteHeader />
                <div className={isWorkspace ? "flex-1 min-h-0 flex flex-col w-full" : "page-container flex-1 flex flex-col"}>
                    {isHidden ? (
                        <div className="flex-1 flex flex-col items-center justify-center p-8 text-center min-h-[60vh]">
                            <div className="w-16 h-16 bg-muted/50 rounded-2xl flex items-center justify-center mb-6">
                                <ShieldAlert className="w-8 h-8 text-muted-foreground" />
                            </div>
                            <h2 className="text-2xl font-bold text-foreground mb-2">Feature Unavailable</h2>
                            <p className="text-muted-foreground max-w-sm mb-6">
                                This page is currently disabled in your workspace settings.
                            </p>
                            <Link href="/" className="flex items-center gap-2 text-sm font-medium text-primary hover:opacity-80 transition-opacity">
                                <ArrowLeft className="w-4 h-4" />
                                Return to Dashboard
                            </Link>
                        </div>
                    ) : (
                        children
                    )}
                </div>
            </SidebarInset>
        </SidebarProvider>
    );
};

export default SidebarLayout;

