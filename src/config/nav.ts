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
  IconDatabase,
  IconHierarchy2,
} from "@tabler/icons-react";
import type { Icon } from "@tabler/icons-react";

export interface NavItem {
  title: string;
  url: string;
  icon: Icon;
  subItems?: Omit<NavItem, "subItems">[];
}

export interface PageRoute {
  title: string;
  url: string;
}

export const navTop: NavItem[] = [
  { title: "Dashboard",        url: "/",          icon: IconDashboard  },
  { title: "Workflow Builder", url: "/workflow",  icon: IconHierarchy2 },
  { title: "Customers",        url: "/customers", icon: IconUsers      },
  { title: "Agent Console",    url: "/console",   icon: IconTerminal2  },
  { 
    title: "Database Explorer",
    url: "/database",  
    icon: IconDatabase,
    subItems: [
      { title: "Accounts",       url: "/database?c=accounts",       icon: IconDatabase },
      { title: "Contacts",       url: "/database?c=contacts",       icon: IconDatabase },
      { title: "Engagements",    url: "/database?c=engagements",    icon: IconDatabase },
      { title: "Intelligence",   url: "/database?c=intelligence",   icon: IconDatabase },
      { title: "Signal History", url: "/database?c=signalHistory",  icon: IconDatabase },
      { title: "Signals",        url: "/database?c=signals",        icon: IconDatabase },
    ]
  },
  { title: "Analytics",     url: "/analytics", icon: IconChartBar       },
];

export const navJira: NavItem[] = [
  { title: "Pipeline", url: "/pipeline", icon: IconGitBranch },
];

export const navJourneys: NavItem[] = [
  { title: "Survey Designer",         url: "/tools/skills/survey-designer",         icon: IconClipboardList },
  { title: "Policy Analyzer",         url: "/tools/skills/policy-analyzer",         icon: IconFileSearch    },
  { title: "Competitive Benchmarker", url: "/tools/skills/competitive-benchmarker", icon: IconChartBar      },
  { title: "Synthesis & Recs",        url: "/tools/skills/synthesis-recommender",   icon: IconFileReport    },
];

export const navTools: NavItem[] = [
  { title: "Agent Traces",  url: "/agent-trace", icon: IconChartHistogram },
  { title: "GitAgent Traces", url: "/gitagent-trace", icon: IconChartHistogram },
  {
    title: "Tools & Config",
    url: "/tools",
    icon: IconPlugConnected,
    subItems: [
      { title: "Skills Library",     url: "/tools/skills",       icon: IconBook          },
      { title: "Integrations",       url: "/tools",              icon: IconPlugConnected },
      { title: "Agent Architecture", url: "/tools/architecture", icon: IconSitemap       },
      { title: "File System",        url: "/tools/files",        icon: IconFolderOpen    },
    ],
  },
];

export const navSecondary: NavItem[] = [
  { title: "User Management", url: "/users",    icon: IconUsers    },
  { title: "Settings",        url: "/settings", icon: IconSettings },
];

export const navUser = {
  name:   "Consultant",
  email:  "consultant@lyzr.ai",
  avatar: "/avatars/shadcn.jpg",
};

/** Flat list of all routable pages — used by Settings visibility toggles. */
export const pageRoutes: PageRoute[] = [
  { title: "Dashboard",               url: "/"                                      },
  { title: "Workflow Builder",        url: "/workflow"                              },
  { title: "Customers",               url: "/customers"                             },
  { title: "Agent Traces",            url: "/agent-trace"                             },
  { title: "GitAgent Traces",         url: "/gitagent-trace"                        },
  { title: "Agent Console",           url: "/console"                               },
  { title: "Database Explorer",       url: "/database"                              },
  { title: "Analytics",               url: "/analytics"                             },
  { title: "Pipeline Integration",    url: "/pipeline"                              },
  { title: "Survey Designer",         url: "/tools/skills/survey-designer"          },
  { title: "Policy Analyzer",         url: "/tools/skills/policy-analyzer"          },
  { title: "Competitive Benchmarker", url: "/tools/skills/competitive-benchmarker"  },
  { title: "Synthesis & Recs",        url: "/tools/skills/synthesis-recommender"    },
  { title: "Skills Library",          url: "/tools/skills"                          },
  { title: "Agent Architecture",      url: "/tools/architecture"                    },
  { title: "File System Manager",     url: "/tools/files"                           },
  { title: "User Management",         url: "/users"                                 },
];
