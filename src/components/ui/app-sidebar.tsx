"use client"

import * as React from "react"
import {
    IconDashboard,
    IconTerminal2,
    IconPlugConnected,
    IconSettings,
    IconBook,
    IconSitemap,
    IconFolderOpen,
    IconClipboardList,
    IconFileSearch,
    IconChartBar,
    IconFileReport,
    IconUsers,
    IconChartHistogram,
    IconGitBranch,
} from "@tabler/icons-react"

import { NavMain } from "@/components/ui/nav-main"
import { NavJourneys } from "@/components/ui/nav-journeys"
import { NavSecondary } from "@/components/ui/nav-secondary"
import { NavUser } from "@/components/ui/nav-user"
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
} from "@/components/ui/sidebar"
import Logo from "../logo/Logo"
import Link from "next/link"

const data = {
    user: {
        name: "Consultant",
        email: "consultant@lyzr.ai",
        avatar: "/avatars/shadcn.jpg",
    },
    navTop: [
        { title: "Dashboard",      url: "/",           icon: IconDashboard       },
        { title: "Analytics",      url: "/analytics",  icon: IconChartHistogram  },
        { title: "Agent Console",  url: "/console",    icon: IconTerminal2       },
    ],
    navJira: [
        { title: "Pipeline",       url: "/pipeline",   icon: IconGitBranch       },
    ],
    navJourneys: [
        { title: "Survey Designer",         url: "/tools/skills/survey-designer",         icon: IconClipboardList },
        { title: "Policy Analyzer",         url: "/tools/skills/policy-analyzer",         icon: IconFileSearch    },
        { title: "Competitive Benchmarker", url: "/tools/skills/competitive-benchmarker", icon: IconChartBar      },
        { title: "Synthesis & Recs",        url: "/tools/skills/synthesis-recommender",   icon: IconFileReport    },
    ],
    navTools: [
        {
            title: "Tools & Config",
            url: "/tools",
            icon: IconPlugConnected,
            subItems: [
                { title: "Skills Library",      url: "/tools/skills",        icon: IconBook         },
                { title: "Integrations",        url: "/tools",               icon: IconPlugConnected },
                { title: "Agent Architecture",  url: "/tools/architecture",  icon: IconSitemap      },
                { title: "File System",         url: "/tools/files",         icon: IconFolderOpen   },
            ],
        },
    ],
    navSecondary: [
        { title: "User Management", url: "/users",    icon: IconUsers    },
        { title: "Settings",        url: "/settings", icon: IconSettings },
    ],
}

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
    return (
        <Sidebar collapsible="offcanvas" {...props}>
            <SidebarHeader>
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton asChild className="data-[slot=sidebar-menu-button]:p-1.5!">
                            <Link href="/">
                                <Logo />
                                <span className="text-base font-semibold">Lyzr AI</span>
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarHeader>
            <SidebarContent>
                <NavMain items={data.navTop} />
                <NavJourneys items={data.navJourneys} />
                <NavJourneys items={data.navJira} label="JIRA Integration" />
                <NavMain items={data.navTools} />
                <NavSecondary items={data.navSecondary} className="mt-auto" />
            </SidebarContent>
            <SidebarFooter>
                <NavUser user={data.user} />
            </SidebarFooter>
        </Sidebar>
    )
}
