"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { MOCK_CUSTOMERS, Customer } from "@/lib/mock-customers";
import { 
  LayoutGrid, List, Search, Building, 
  ChevronRight, Mail, PieChart, MoreVertical,
  Activity, Users, DollarSign, ArrowUpRight, ChevronLeft
} from "lucide-react";
import { AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { cn } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";

export default function CustomersPage() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(true);
  const [viewMode, setViewMode] = useState<"table" | "card">("table");
  
  useEffect(() => {
    const timer = setTimeout(() => setIsLoading(false), 800);
    return () => clearTimeout(timer);
  }, []);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [page, setPage] = useState(1);
  const rowsPerPage = 10;

  const filtered = MOCK_CUSTOMERS.filter(c => {
    const matchesSearch = c.name.toLowerCase().includes(search.toLowerCase()) || c.industry.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = statusFilter === "All" || c.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / rowsPerPage));
  const paginated = filtered.slice((page - 1) * rowsPerPage, page * rowsPerPage);

  // Reset to page 1 on search or filter change
  const handleSearch = (val: string) => {
    setSearch(val);
    setPage(1);
  };

  const handleStatusFilter = (val: string) => {
    setStatusFilter(val);
    setPage(1);
  };

  const getStatusColor = (status: Customer["status"]) => {
    switch(status) {
      case "Active": return "bg-emerald-500/10 text-emerald-600 border-emerald-500/20";
      case "Pending": return "bg-amber-500/10 text-amber-600 border-amber-500/20";
      case "At Risk": return "bg-rose-500/10 text-rose-600 border-rose-500/20";
      case "Completed": return "bg-blue-500/10 text-blue-600 border-blue-500/20";
      default: return "bg-gray-500/10 text-gray-600 border-gray-500/20";
    }
  };

  const formatCurrency = (num: number) => {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumSignificantDigits: 3 }).format(num);
  };

  return (
    <div className="w-full px-4 md:px-8 py-6 space-y-6">
      {/* ── Header ── */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-primary/10 border border-primary/20">
            <Building className="w-6 h-6 text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground">Enterprise Customers</h1>
            <p className="text-sm text-muted-foreground mt-0.5">Manage enterprise accounts, active projects, and annual spend</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
            <input 
              type="text" 
              placeholder="Search customers..." 
              value={search}
              onChange={e => handleSearch(e.target.value)}
              className="glass-input rounded-xl pl-9 pr-4 py-2 text-sm outline-none w-48 focus:ring-2 focus:ring-primary/20 transition-all border border-border/50"
            />
          </div>

          {/* Status Filter */}
          <select 
            value={statusFilter} 
            onChange={(e) => handleStatusFilter(e.target.value)}
            className="glass-input rounded-xl px-4 py-2 text-sm outline-none border border-border/50 bg-transparent focus:ring-2 focus:ring-primary/20 transition-all cursor-pointer text-foreground appearance-none min-w-[120px]"
          >
            <option value="All">All Statuses</option>
            <option value="Active">Active</option>
            <option value="Pending">Pending</option>
            <option value="At Risk">At Risk</option>
            <option value="Completed">Completed</option>
          </select>
          
          {/* View Toggle */}
          <div className="flex items-center bg-muted/30 p-1 rounded-xl border border-border/50">
            <button 
              onClick={() => setViewMode("table")}
              className={cn("p-1.5 rounded-lg transition-all", viewMode === "table" ? "bg-background shadow-sm text-foreground" : "text-muted-foreground hover:text-foreground")}
              title="Table View"
            >
              <List className="w-4 h-4" />
            </button>
            <button 
              onClick={() => setViewMode("card")}
              className={cn("p-1.5 rounded-lg transition-all", viewMode === "card" ? "bg-background shadow-sm text-foreground" : "text-muted-foreground hover:text-foreground")}
              title="Card View"
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {isLoading ? (
        <>
          {/* Skeleton KPI Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-6">
            {[1, 2, 3, 4].map(i => <Skeleton key={i} className="h-[120px] rounded-2xl" />)}
          </div>
          {/* Skeleton Graphs Strip */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mt-6">
            <Skeleton className="h-[300px] rounded-2xl" />
            <Skeleton className="h-[300px] rounded-2xl" />
          </div>
          {/* Skeleton Content */}
          <Skeleton className="h-[400px] rounded-2xl mt-6" />
        </>
      ) : (
        <>
      {/* ── KPI Strip ── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Total Active Customers", value: "12", change: "+15%", icon: Users },
          { label: "Total Annual Spend", value: "$45.2M", change: "+8%", icon: DollarSign },
          { label: "New Projects Pipeline", value: "28", change: "+22%", icon: Activity },
          { label: "At Risk Accounts", value: "2", change: "-10%", icon: PieChart },
        ].map((kpi) => (
          <div key={kpi.label} className="glass-card p-5 rounded-2xl border border-border/50 flex flex-col gap-3 transition-transform hover:scale-[1.02]">
             <div className="flex justify-between items-start">
               <div className="p-2 rounded-lg bg-primary/10">
                 <kpi.icon className="w-5 h-5 text-primary" />
               </div>
               <span className={cn("text-xs font-semibold px-2 py-0.5 rounded-full flex items-center gap-1", kpi.change.startsWith('+') ? "bg-emerald-50 text-emerald-600" : "bg-rose-50 text-rose-600")}>
                 <ArrowUpRight className={cn("w-3 h-3", kpi.change.startsWith('-') && "rotate-90")} /> {kpi.change}
               </span>
             </div>
             <div>
               <p className="text-2xl font-bold text-foreground tracking-tight">{kpi.value}</p>
               <p className="text-xs font-medium text-muted-foreground mt-0.5">{kpi.label}</p>
             </div>
          </div>
        ))}
      </div>

      {/* ── Graphs Strip ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Graph 1: Revenue Over Time */}
        <div className="glass-card rounded-2xl border border-border/50 p-5 flex flex-col h-[300px]">
          <h2 className="text-sm font-semibold text-foreground mb-4">Revenue Growth (Last 6 Months)</h2>
          <div className="flex-1 min-h-0">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={[{m:'Jan', v:30},{m:'Feb', v:34},{m:'Mar', v:32},{m:'Apr', v:40},{m:'May', v:45},{m:'Jun', v:45.2}]} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorRev" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" strokeOpacity={0.5} />
                <XAxis dataKey="m" tickLine={false} axisLine={false} tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} />
                <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} tickFormatter={(val) => `$${val}M`} />
                <Tooltip cursor={{ stroke: "hsl(var(--border))" }} contentStyle={{ borderRadius: '12px', border: '1px solid hsl(var(--border))', fontSize: '12px' }} />
                <Area type="monotone" dataKey="v" name="Revenue" stroke="hsl(var(--primary))" strokeWidth={2} fill="url(#colorRev)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Graph 2: Projects by Industry */}
        <div className="glass-card rounded-2xl border border-border/50 p-5 flex flex-col h-[300px]">
          <h2 className="text-sm font-semibold text-foreground mb-4">Active Projects by Industry</h2>
          <div className="flex-1 min-h-0">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={[{i:'Events', p:22},{i:'Streaming', p:3},{i:'Labels', p:30},{i:'Ticketing', p:9},{i:'Festivals', p:6},{i:'Venues', p:18}]} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" strokeOpacity={0.5} />
                <XAxis dataKey="i" tickLine={false} axisLine={false} tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} />
                <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} />
                <Tooltip cursor={{ fill: "hsl(var(--muted))", opacity: 0.4 }} contentStyle={{ borderRadius: '12px', border: '1px solid hsl(var(--border))', fontSize: '12px' }} />
                <Bar dataKey="p" name="Projects" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} opacity={0.8} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* ── Content ── */}
      {filtered.length === 0 ? (
        <div className="py-20 text-center text-muted-foreground glass-card rounded-2xl border-dashed">
          No customers found matching &quot;{search}&quot;
        </div>
      ) : viewMode === "table" ? (
        <div className="glass-card rounded-2xl overflow-hidden border border-border/50 shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-muted/20 border-b border-border/50 text-xs uppercase tracking-wider text-muted-foreground font-semibold">
                <tr>
                  <th className="px-6 py-4 rounded-tl-2xl">Customer</th>
                  <th className="px-6 py-4">Industry</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4">Annual Spend</th>
                  <th className="px-6 py-4">Contact</th>
                  <th className="px-6 py-4 text-right rounded-tr-2xl">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/30">
                {paginated.map(customer => (
                  <tr 
                    key={customer.id} 
                    onClick={() => router.push(`/customers/${customer.id}`)}
                    className="hover:bg-muted/10 transition-colors cursor-pointer group"
                  >
                    <td className="px-6 py-4">
                      <div className="font-semibold text-foreground">{customer.name}</div>
                      <div className="text-xs text-muted-foreground mt-0.5">{customer.location}</div>
                    </td>
                    <td className="px-6 py-4 text-muted-foreground">{customer.industry}</td>
                    <td className="px-6 py-4">
                      <span className={cn("px-2.5 py-1 text-[11px] font-bold rounded-full border", getStatusColor(customer.status))}>
                        {customer.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 font-medium text-foreground">{formatCurrency(customer.spend)}</td>
                    <td className="px-6 py-4">
                      <div className="text-foreground">{customer.contactName}</div>
                      <div className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                        <Mail className="w-3 h-3" /> {customer.contactEmail}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button className="p-1.5 text-muted-foreground group-hover:text-primary group-hover:bg-primary/10 rounded-lg transition-colors inline-flex">
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {paginated.map(customer => (
            <div 
              key={customer.id}
              onClick={() => router.push(`/customers/${customer.id}`)}
              className="glass-card p-5 rounded-2xl border border-border/50 hover:border-primary/30 hover:shadow-md transition-all cursor-pointer group flex flex-col h-full"
            >
              <div className="flex justify-between items-start mb-4">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center border border-primary/10 group-hover:scale-105 transition-transform">
                  <Building className="w-5 h-5 text-primary" />
                </div>
                <button className="text-muted-foreground/50 hover:text-foreground transition-colors">
                  <MoreVertical className="w-4 h-4" />
                </button>
              </div>
              
              <div className="mb-4 flex-1">
                <h3 className="font-bold text-foreground text-lg tracking-tight line-clamp-1">{customer.name}</h3>
                <p className="text-xs text-muted-foreground mt-1">{customer.industry} • {customer.location}</p>
              </div>

              <div className="space-y-3 mb-4">
                <div className="flex justify-between items-center text-sm">
                  <span className="text-muted-foreground">Spend</span>
                  <span className="font-semibold text-foreground">{formatCurrency(customer.spend)}</span>
                </div>
                <div className="flex justify-between items-center text-sm">
                  <span className="text-muted-foreground">Projects</span>
                  <span className="font-semibold flex items-center gap-1 text-foreground">
                    <PieChart className="w-3.5 h-3.5 text-primary" /> {customer.projectsCount}
                  </span>
                </div>
              </div>

              <div className="pt-4 border-t border-border/50 flex items-center justify-between mt-auto">
                <span className={cn("px-2 py-0.5 text-[10px] font-bold rounded-full border uppercase tracking-wider", getStatusColor(customer.status))}>
                  {customer.status}
                </span>
                <div className="flex items-center gap-1 text-xs text-muted-foreground group-hover:text-primary transition-colors font-medium">
                  View Details <ChevronRight className="w-3.5 h-3.5" />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ── Pagination ── */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between border-t border-border/50 pt-4">
          <p className="text-sm text-muted-foreground">
            Showing <span className="font-medium text-foreground">{(page - 1) * rowsPerPage + 1}</span> to <span className="font-medium text-foreground">{Math.min(page * rowsPerPage, filtered.length)}</span> of <span className="font-medium text-foreground">{filtered.length}</span> customers
          </p>
          <div className="flex items-center gap-2">
            <button 
              onClick={() => setPage(p => Math.max(1, p - 1))}
              disabled={page === 1}
              className="p-2 border border-border/50 rounded-lg hover:bg-muted/50 transition-colors disabled:opacity-50 disabled:pointer-events-none"
            >
              <ChevronLeft className="w-4 h-4 text-foreground" />
            </button>
            <span className="text-sm font-medium text-foreground px-2">
              Page {page} of {totalPages}
            </span>
            <button 
              onClick={() => setPage(p => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
              className="p-2 border border-border/50 rounded-lg hover:bg-muted/50 transition-colors disabled:opacity-50 disabled:pointer-events-none"
            >
              <ChevronRight className="w-4 h-4 text-foreground" />
            </button>
          </div>
        </div>
      )}
      </>
      )}
    </div>
  );
}
