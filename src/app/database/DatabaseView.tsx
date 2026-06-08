"use client"

import React, { useMemo, useState, useEffect, Suspense } from 'react';
import { useSearchParams, useRouter, usePathname } from 'next/navigation';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyRecord = Record<string, any>;

interface DatabaseViewProps {
  collectionsData: Record<string, AnyRecord[]>;
}

export default function DatabaseView({ collectionsData }: DatabaseViewProps) {
  return (
    <Suspense fallback={<div className="p-8 text-center text-muted-foreground">Loading database...</div>}>
      <DatabaseViewInner collectionsData={collectionsData} />
    </Suspense>
  );
}

function DatabaseViewInner({ collectionsData }: DatabaseViewProps) {
  const collectionNames = Object.keys(collectionsData);
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const cParam = searchParams.get('c');

  const [activeTab, setActiveTab] = useState(() => {
    if (cParam && collectionNames.includes(cParam)) return cParam;
    return collectionNames[0] || "";
  });

  useEffect(() => {
    if (cParam && collectionNames.includes(cParam) && cParam !== activeTab) {
      setActiveTab(cParam);
    }
  }, [cParam, collectionNames, activeTab]);

  const switchTab = (name: string) => {
    setActiveTab(name);
    const newParams = new URLSearchParams(searchParams.toString());
    newParams.set('c', name);
    router.replace(`${pathname}?${newParams.toString()}`);
  };

  if (collectionNames.length === 0) {
    return (
      <div className="py-20 text-center text-muted-foreground glass-card rounded-2xl border-dashed">
        No collections found in this database.
      </div>
    );
  }

  return (
    <div className="flex flex-col w-full flex-1 min-h-[600px]">
      <div className="flex gap-2 flex-wrap mb-3">
        {collectionNames.map(name => (
          <button
            key={name}
            onClick={() => switchTab(name)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
              activeTab === name
                ? "bg-primary text-primary-foreground border-primary"
                : "bg-muted/30 text-muted-foreground border-border/50 hover:bg-muted/60"
            }`}
          >
            {name}
          </button>
        ))}
      </div>
      <div className="flex-1 flex flex-col min-w-0 glass-card rounded-2xl border border-border/50 overflow-hidden shadow-sm h-full max-h-[calc(100vh-12rem)]">
        <div className="p-5 border-b border-border/50 bg-muted/10">
          <h2 className="text-xl font-bold tracking-tight text-foreground">{activeTab}</h2>
          <p className="text-sm text-muted-foreground mt-0.5">Showing preview of documents</p>
        </div>
        <div className="flex-1 min-h-0 bg-background/50">
          <CollectionTable data={collectionsData[activeTab] ?? []} />
        </div>
      </div>
    </div>
  );
}

function CollectionTable({ data }: { data: AnyRecord[] }) {
  const columns = useMemo(() => {
    if (data.length === 0) return [];
    
    // Extract unique keys from all documents to form columns
    const keys = new Set<string>();
    data.forEach(doc => {
      Object.keys(doc).forEach(key => keys.add(key));
    });
    
    // Move _id to the front if it exists
    const cols = Array.from(keys);
    if (cols.includes('_id')) {
      cols.splice(cols.indexOf('_id'), 1);
      cols.unshift('_id');
    }
    
    return cols;
  }, [data]);

  if (data.length === 0) {
    return (
      <div className="py-12 text-center text-muted-foreground border rounded-lg border-dashed">
        This collection is empty.
      </div>
    );
  }

  return (
    <div className="rounded-md border shadow-sm overflow-hidden bg-background h-full">
      <ScrollArea className="w-full h-full">
        <Table>
          <TableHeader className="bg-muted/50 sticky top-0 z-10">
            <TableRow>
              {columns.map((col) => (
                <TableHead key={col} className="font-semibold text-foreground whitespace-nowrap px-4 py-3 border-b">
                  {col}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.map((row, i) => (
              <TableRow key={row._id || i} className="hover:bg-muted/30 transition-colors">
                {columns.map((col) => (
                  <TableCell key={col} className="max-w-[300px] truncate px-4 py-3 border-b">
                    {renderCellContent(row[col])}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
        <ScrollBar orientation="horizontal" />
        <ScrollBar orientation="vertical" />
      </ScrollArea>
    </div>
  );
}

function renderCellContent(value: AnyRecord | unknown): React.ReactNode {
  if (value === null || value === undefined) {
    return <span className="text-muted-foreground italic">null</span>;
  }
  if (typeof value === 'boolean') {
    return (
      <span className={`px-2 py-1 rounded-full text-xs font-medium ${value ? 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300' : 'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300'}`}>
        {value.toString()}
      </span>
    );
  }
  if (typeof value === 'object') {
    return <span className="text-xs font-mono bg-muted p-1 rounded break-all">{JSON.stringify(value)}</span>;
  }
  
  // Truncate very long strings for display
  const strVal = String(value);
  if (strVal.length > 100) {
    return (
      <span title={strVal} className="text-sm">
        {strVal.substring(0, 100)}...
      </span>
    );
  }
  
  return <span className="text-sm">{strVal}</span>;
}
