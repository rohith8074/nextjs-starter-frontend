"use client"

import * as React from "react"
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
import { useTheme } from "@/lib/themes/ThemeProvider"
import { navTop, navJira, navJourneys, navTools, navSecondary, navUser } from "@/config/nav"

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
    const { current } = useTheme();
    const brandName = current.brandName || current.label || "Lyzr AI";

    // Filtering hidden pages
    const hiddenPages = current.hiddenPages || [];
    const filteredNavTop = navTop
        .map(group => ({
            ...group,
            ...(group.subItems ? { subItems: group.subItems.filter(sub => !hiddenPages.includes(sub.url)) } : {})
        }))
        .filter(group => !hiddenPages.includes(group.url) && (group.subItems ? group.subItems.length > 0 : true));
    const filteredNavJourneys  = navJourneys.filter(item => !hiddenPages.includes(item.url));
    const filteredNavJira      = navJira.filter(item => !hiddenPages.includes(item.url));

    const filteredNavTools = navTools
        .map(group => ({
            ...group,
            ...(group.subItems ? { subItems: group.subItems.filter(sub => !hiddenPages.includes(sub.url)) } : {})
        }))
        .filter(group => !hiddenPages.includes(group.url) && (group.subItems ? group.subItems.length > 0 : true));

    const filteredNavSecondary = navSecondary.filter(item => !hiddenPages.includes(item.url));

    // Section reordering
    const defaultOrder = ["top", "journeys", "jira", "tools"];
    const sectionOrder = current.sectionOrder || defaultOrder;

    return (
        <Sidebar 
            {...props}
            collapsible={current.sidebarCollapsible || "offcanvas"} 
            side={current.sidebarPosition || "left"} 
            variant={current.sidebarVariantPref || "sidebar"} 
        >
            <SidebarHeader>
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton asChild className="data-[slot=sidebar-menu-button]:p-1.5!">
                            <Link href={current.defaultRoute || "/"}>
                                {current.logoUrl ? (
                                    <span className="flex size-[42px] items-center justify-center overflow-hidden rounded-lg bg-white border border-black/10">
                                        {/* eslint-disable-next-line @next/next/no-img-element */}
                                        <img
                                            src={current.logoUrl}
                                            alt={`${brandName} logo`}
                                            className="size-full object-contain p-0.5"
                                        />
                                    </span>
                                ) : (
                                    <Logo />
                                )}
                                <span className="text-base font-semibold">{brandName}</span>
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarHeader>
            <SidebarContent>
                {sectionOrder.map((sectionId) => {
                    switch (sectionId) {
                        case "top":
                            return filteredNavTop.length > 0 ? (
                                <NavMain key="top" items={filteredNavTop} />
                            ) : null;
                        case "journeys":
                            return filteredNavJourneys.length > 0 ? (
                                <NavJourneys key="journeys" items={filteredNavJourneys} />
                            ) : null;
                        case "jira":
                            return filteredNavJira.length > 0 ? (
                                <NavJourneys key="jira" items={filteredNavJira} label="JIRA Integration" />
                            ) : null;
                        case "tools":
                            return filteredNavTools.length > 0 ? (
                                <NavMain key="tools" items={filteredNavTools} />
                            ) : null;
                        default:
                            return null;
                    }
                })}
                <NavSecondary items={filteredNavSecondary} className="mt-auto" />
            </SidebarContent>
            <SidebarFooter>
                <NavUser user={navUser} />
            </SidebarFooter>
        </Sidebar>
    )
}
