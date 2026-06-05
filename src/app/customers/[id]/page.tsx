"use client";

import { use } from "react";
import { useRouter } from "next/navigation";
import { MOCK_CUSTOMERS } from "@/lib/mock-customers";
import { 
  ArrowLeft, Building, Mail, MapPin, 
  Calendar, PieChart, TrendingUp, Users 
} from "lucide-react";
import { cn } from "@/lib/utils";

export default function CustomerDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const router = useRouter();
  const { id } = use(params);
  const customer = MOCK_CUSTOMERS.find(c => c.id === id);

  if (!customer) {
    return (
      <div className="w-full px-4 md:px-8 py-10 flex flex-col items-center justify-center min-h-[60vh]">
        <h2 className="text-xl font-bold text-foreground">Customer Not Found</h2>
        <button 
          onClick={() => router.push('/customers')}
          className="mt-4 px-4 py-2 bg-primary text-primary-foreground rounded-lg text-sm font-medium hover:opacity-90 transition-opacity"
        >
          Return to Customers
        </button>
      </div>
    );
  }

  const getStatusColor = (status: string) => {
    switch(status) {
      case "Active": return "bg-emerald-500/10 text-emerald-600 border-emerald-500/20";
      case "Pending": return "bg-amber-500/10 text-amber-600 border-amber-500/20";
      case "At Risk": return "bg-rose-500/10 text-rose-600 border-rose-500/20";
      case "Completed": return "bg-blue-500/10 text-blue-600 border-blue-500/20";
      default: return "bg-gray-500/10 text-gray-600 border-gray-500/20";
    }
  };

  const formatCurrency = (num: number) => {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(num);
  };

  return (
    <div className="w-full px-4 md:px-8 py-6 space-y-6">
      {/* ── Back Navigation ── */}
      <button 
        onClick={() => router.push('/customers')}
        className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors group"
      >
        <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
        Back to Customers
      </button>

      {/* ── Hero / Header ── */}
      <div className="glass-card rounded-3xl p-6 md:p-8 flex flex-col md:flex-row md:items-start justify-between gap-6 relative overflow-hidden border border-border/50">
        {/* Background gradient hint */}
        <div className="absolute top-0 right-0 -mr-20 -mt-20 w-64 h-64 bg-primary/5 rounded-full blur-3xl pointer-events-none" />
        
        <div className="flex flex-col sm:flex-row items-start gap-6 relative z-10">
          <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center border border-primary/20 shadow-inner">
            <Building className="w-10 h-10 text-primary" />
          </div>
          <div>
            <div className="flex items-center gap-3 mb-2">
              <h1 className="text-3xl font-bold tracking-tight text-foreground">{customer.name}</h1>
              <span className={cn("px-3 py-1 text-xs font-bold rounded-full border tracking-wide uppercase", getStatusColor(customer.status))}>
                {customer.status}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-muted-foreground">
              <span className="flex items-center gap-1.5"><MapPin className="w-4 h-4" /> {customer.location}</span>
              <span className="flex items-center gap-1.5"><Building className="w-4 h-4" /> {customer.industry}</span>
              <span className="flex items-center gap-1.5"><Calendar className="w-4 h-4" /> Last active {customer.lastActivity}</span>
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-center gap-3 relative z-10 w-full md:w-auto">
          <button className="w-full sm:w-auto px-5 py-2.5 bg-primary text-primary-foreground font-semibold text-sm rounded-xl hover:opacity-90 shadow-sm transition-all hover:shadow-md">
            New Engagement
          </button>
          <button className="w-full sm:w-auto px-5 py-2.5 bg-background border border-border/50 text-foreground font-semibold text-sm rounded-xl hover:bg-muted/50 transition-colors">
            Edit Details
          </button>
        </div>
      </div>

      {/* ── KPI Strip ── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Annual Spend", value: formatCurrency(customer.spend), icon: TrendingUp, color: "text-emerald-500", bg: "bg-emerald-500/10" },
          { label: "Active Projects", value: customer.projectsCount, icon: PieChart, color: "text-primary", bg: "bg-primary/10" },
          { label: "Key Contact", value: customer.contactName, sub: customer.contactEmail, icon: Users, color: "text-blue-500", bg: "bg-blue-500/10" },
          { label: "Account Score", value: "94/100", icon: PieChart, color: "text-purple-500", bg: "bg-purple-500/10" },
        ].map((kpi, i) => (
          <div key={i} className="glass-card rounded-2xl p-5 flex items-center gap-4 hover:border-primary/20 transition-colors border border-border/50">
            <div className={cn("p-3 rounded-xl", kpi.bg)}>
              <kpi.icon className={cn("w-6 h-6", kpi.color)} />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">{kpi.label}</p>
              <p className="text-xl font-bold text-foreground mt-0.5 tracking-tight">{kpi.value}</p>
              {kpi.sub && <p className="text-[11px] text-muted-foreground truncate" title={kpi.sub}>{kpi.sub}</p>}
            </div>
          </div>
        ))}
      </div>

      {/* ── Detailed Layout ── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column - Main Details */}
        <div className="lg:col-span-2 space-y-6">
          <div className="glass-card rounded-2xl p-6 border border-border/50">
            <h3 className="text-lg font-bold text-foreground mb-4">Account Overview</h3>
            <div className="space-y-4 text-sm text-muted-foreground leading-relaxed">
              <p>
                {customer.name} is a key enterprise partner operating in the {customer.industry} space. 
                Based in {customer.location}, they have consistently engaged with Live Nation for 
                high-profile global tours and localized ticketing events.
              </p>
              <p>
                The account is currently <strong className="text-foreground">{customer.status.toLowerCase()}</strong> with 
                an impressive annual spend of <strong className="text-foreground">{formatCurrency(customer.spend)}</strong>. 
                They currently have {customer.projectsCount} active projects in the pipeline spanning across Q3 and Q4.
              </p>
            </div>
          </div>
          
          <div className="glass-card rounded-2xl p-6 border border-border/50">
            <h3 className="text-lg font-bold text-foreground mb-4">Recent Engagements</h3>
            <div className="space-y-4">
              {[1, 2, 3].map((_, i) => (
                <div key={i} className="flex items-center justify-between p-4 rounded-xl border border-border/50 hover:bg-muted/20 transition-colors cursor-pointer">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                      <Calendar className="w-5 h-5 text-primary" />
                    </div>
                    <div>
                      <p className="font-semibold text-foreground text-sm">Global Stadium Tour {2026 - i}</p>
                      <p className="text-xs text-muted-foreground">Completed {i * 3 + 2} months ago</p>
                    </div>
                  </div>
                  <button className="text-sm font-medium text-primary hover:underline">View</button>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column - Sidebar info */}
        <div className="space-y-6">
          <div className="glass-card rounded-2xl p-6 border border-border/50">
            <h3 className="text-lg font-bold text-foreground mb-4">Primary Contact</h3>
            <div className="flex items-center gap-4 mb-4">
              <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center text-lg font-bold text-muted-foreground border border-border/50">
                {customer.contactName.charAt(0)}
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-foreground truncate">{customer.contactName}</p>
                <p className="text-xs text-muted-foreground">Account Director</p>
              </div>
            </div>
            <div className="space-y-3 pt-4 border-t border-border/50">
              <a href={`mailto:${customer.contactEmail}`} className="flex items-center gap-3 text-sm text-muted-foreground hover:text-primary transition-colors">
                <Mail className="w-4 h-4 shrink-0" /> <span className="truncate">{customer.contactEmail}</span>
              </a>
              <div className="flex items-center gap-3 text-sm text-muted-foreground">
                <MapPin className="w-4 h-4 shrink-0" /> <span className="truncate">{customer.location}</span>
              </div>
            </div>
          </div>

          <div className="glass-card rounded-2xl p-6 bg-gradient-to-br from-primary/5 to-transparent border border-border/50">
            <h3 className="text-sm font-bold text-foreground mb-2 flex items-center gap-2">
              <PieChart className="w-4 h-4 text-primary" /> Growth Opportunity
            </h3>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Based on historical data and current venue capacity trends, there is a 24% potential upside 
              in expanding {customer.name}&apos;s footprint into the Asia-Pac region next fiscal year.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
