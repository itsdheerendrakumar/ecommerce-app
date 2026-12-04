"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Users,
  Search,
  X,
  Mail,
  Phone,
  MapPin,
  ShoppingBag,
  LayoutGrid,
  Table as TableIcon,
  Loader2,
  AlertCircle,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableHeader,
  TableBody,
  TableHead,
  TableRow,
  TableCell,
} from "@/components/ui/table";
import { getInitials, cn } from "@/lib/utils";
import { getAdminCustomers } from "@/lib/client-api/admin";
import type { CustomerUserItem } from "@/lib/client-api/admin/types";
import { queryKeys } from "@/constants/query-key";
import { useDebounce } from "@/hooks/useDebounce";

function formatJoinedDate(dateStr?: string): string {
  if (!dateStr) return "Recently";
  const parsed = new Date(dateStr);
  if (isNaN(parsed.getTime())) return "Recently";
  return parsed.toLocaleDateString("en-US", { month: "short", year: "numeric" });
}

function getCustomerDisplayName(customer: CustomerUserItem): string {
  return customer.name || customer.email.split("@")[0] || "Customer";
}

function CustomerStatusBadge({ isActive }: { isActive: boolean }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-0.5 rounded-full",
        isActive
          ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
          : "bg-muted text-muted-foreground"
      )}
    >
      <span
        className={cn(
          "w-1.5 h-1.5 rounded-full",
          isActive ? "bg-emerald-500" : "bg-muted-foreground/60"
        )}
      />
      {isActive ? "Active" : "Inactive"}
    </span>
  );
}

export function CustomersTab() {
  const [customerViewMode, setCustomerViewMode] = useState<"card" | "table">("card");
  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(1);
  const limit = 10;

  const debouncedSearch = useDebounce(searchQuery, 350);

  const { data, isLoading, isFetching, isError, error, refetch } = useQuery({
    queryKey: [queryKeys.adminCustomers, { page, limit, search: debouncedSearch }],
    queryFn: () =>
      getAdminCustomers({
        page,
        limit,
        search: debouncedSearch,
      }),
  });

  const customers: CustomerUserItem[] = data?.data?.data || [];
  const meta = data?.meta ?? {
    page,
    limit,
    total: customers.length,
    totalPages: Math.max(1, Math.ceil(customers.length / limit)),
  };

  const hasSearch = Boolean(debouncedSearch.trim());

  return (
    <div className="space-y-4">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <p className="text-xs text-muted-foreground flex items-center gap-2">
          <span>Showing registered customer accounts and order totals.</span>
          {isFetching && !isLoading && (
            <Loader2 className="w-3.5 h-3.5 animate-spin text-muted-foreground" />
          )}
        </p>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full md:w-auto">
          <div className="relative w-full sm:w-56">
            <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search customers..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPage(1);
              }}
              className="w-full h-8 pl-8 pr-7 rounded-lg border border-border bg-background text-xs placeholder:text-muted-foreground/60 outline-none focus:border-primary focus:ring-1 focus:ring-primary/20"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setPage(1);
                }}
                className="absolute right-2 top-2 text-muted-foreground hover:text-foreground"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-center p-1 bg-muted rounded-xl border border-border/60 w-full sm:w-auto">
            <button
              type="button"
              onClick={() => setCustomerViewMode("card")}
              className={cn(
                "flex-1 sm:flex-initial flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap",
                customerViewMode === "card"
                  ? "bg-primary text-primary-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              )}
              title="Card View"
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>Card View</span>
            </button>
            <button
              type="button"
              onClick={() => setCustomerViewMode("table")}
              className={cn(
                "flex-1 sm:flex-initial flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap",
                customerViewMode === "table"
                  ? "bg-primary text-primary-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              )}
              title="Table View"
            >
              <TableIcon className="w-3.5 h-3.5" />
              <span>Table View</span>
            </button>
          </div>
        </div>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((idx) => (
            <Card
              key={idx}
              className="rounded-2xl border border-border/80 shadow-xs p-5 animate-pulse space-y-4"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-muted" />
                <div className="space-y-2 flex-1">
                  <div className="h-4 bg-muted rounded w-1/2" />
                  <div className="h-3 bg-muted rounded w-1/3" />
                </div>
              </div>
              <div className="h-10 bg-muted/50 rounded-xl" />
              <div className="h-14 bg-muted/40 rounded-xl" />
            </Card>
          ))}
        </div>
      ) : isError ? (
        <Card className="rounded-2xl border border-destructive/30 bg-destructive/5 text-center py-10">
          <CardContent className="space-y-3">
            <AlertCircle className="w-10 h-10 text-destructive mx-auto" />
            <h3 className="font-semibold text-base text-destructive">
              Failed to load customers
            </h3>
            <p className="text-xs text-muted-foreground max-w-md mx-auto">
              {(error as Error)?.message || "An unexpected error occurred while fetching customers."}
            </p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => refetch()}
              className="gap-1.5 rounded-xl text-xs"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Retry</span>
            </Button>
          </CardContent>
        </Card>
      ) : customers.length === 0 ? (
        <Card className="rounded-2xl border text-center py-12">
          <CardContent className="space-y-3">
            <Users className="w-10 h-10 text-muted-foreground mx-auto stroke-1" />
            <h3 className="font-semibold text-base">
              {hasSearch ? "No matching customers" : "No customers found"}
            </h3>
            <p className="text-xs text-muted-foreground">
              {hasSearch
                ? "Try adjusting your search criteria."
                : "Customer accounts will appear here as shoppers register."}
            </p>
            {hasSearch && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setSearchQuery("");
                  setPage(1);
                }}
                className="rounded-xl text-xs"
              >
                Clear Search
              </Button>
            )}
          </CardContent>
        </Card>
      ) : customerViewMode === "card" ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {customers.map((customer) => {
            const customerId = customer._id || customer.id || customer.email;
            const displayName = getCustomerDisplayName(customer);
            const joinedDate = formatJoinedDate(customer.createdAt);

            return (
              <Card
                key={customerId}
                className="rounded-2xl border border-border/80 shadow-xs hover:border-zinc-300 dark:hover:border-zinc-700 transition-all overflow-hidden"
              >
                <CardContent className="p-5 space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-sm shrink-0">
                        {getInitials(displayName)}
                      </div>
                      <div className="min-w-0">
                        <p className="font-bold text-sm text-foreground truncate">
                          {displayName}
                        </p>
                        <p className="text-[11px] text-muted-foreground flex items-center gap-1 mt-0.5 truncate">
                          <MapPin className="w-3 h-3 text-muted-foreground shrink-0" />
                          {customer.city || "No address yet"}
                        </p>
                      </div>
                    </div>

                    <span className="text-[10px] font-semibold uppercase px-2 py-0.5 rounded-full bg-muted text-muted-foreground shrink-0">
                      {joinedDate}
                    </span>
                  </div>

                  <div className="space-y-1.5 text-xs text-muted-foreground pt-1 border-t border-border/50">
                    <p className="flex items-center gap-2 truncate">
                      <Mail className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                      <span className="truncate">{customer.email}</span>
                    </p>
                    <p className="flex items-center gap-2 truncate">
                      <Phone className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                      <span>{customer.phone || "No phone"}</span>
                    </p>
                  </div>

                  <div className="bg-muted/40 rounded-xl p-3 flex justify-between items-center text-xs">
                    <div>
                      <p className="text-[11px] text-muted-foreground">Total Orders</p>
                      <p className="font-bold text-foreground text-sm flex items-center gap-1">
                        <ShoppingBag className="w-3.5 h-3.5 text-primary" />
                        {customer.totalOrders ?? 0}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-[11px] text-muted-foreground">Lifetime Spent</p>
                      <p className="font-bold text-foreground text-sm">
                        ₹{(customer.totalSpent ?? 0).toLocaleString("en-IN")}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      ) : (
        <Card className="rounded-2xl border border-border/80 shadow-xs overflow-hidden">
          <Table className="min-w-[700px]">
            <TableHeader className="bg-muted/40">
              <TableRow>
                <TableHead className="w-[260px]">Customer</TableHead>
                <TableHead>Location</TableHead>
                <TableHead>Contact Information</TableHead>
                <TableHead className="text-center">Total Orders</TableHead>
                <TableHead className="text-right">Lifetime Spent</TableHead>
                <TableHead className="text-center">Joined</TableHead>
                <TableHead className="text-center">Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {customers.map((customer) => {
                const customerId = customer._id || customer.id || customer.email;
                const displayName = getCustomerDisplayName(customer);
                const joinedDate = formatJoinedDate(customer.createdAt);

                return (
                  <TableRow key={customerId} className="hover:bg-muted/30 transition-colors">
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-xs shrink-0">
                          {getInitials(displayName)}
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-sm text-foreground truncate">
                            {displayName}
                          </p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                        <MapPin className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                        {customer.city || "—"}
                      </span>
                    </TableCell>
                    <TableCell>
                      <div className="space-y-1 text-xs">
                        <p className="flex items-center gap-1.5 text-foreground font-medium">
                          <Mail className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                          <span>{customer.email}</span>
                        </p>
                        <p className="flex items-center gap-1.5 text-muted-foreground">
                          <Phone className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                          <span>{customer.phone || "No phone"}</span>
                        </p>
                      </div>
                    </TableCell>
                    <TableCell className="text-center">
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-primary/10 text-primary font-bold text-xs">
                        <ShoppingBag className="w-3 h-3" />
                        {customer.totalOrders ?? 0}
                      </span>
                    </TableCell>
                    <TableCell className="text-right font-bold text-sm text-foreground">
                      ₹{(customer.totalSpent ?? 0).toLocaleString("en-IN")}
                    </TableCell>
                    <TableCell className="text-center text-xs text-muted-foreground font-medium">
                      {joinedDate}
                    </TableCell>
                    <TableCell className="text-center">
                      <CustomerStatusBadge isActive={customer.is_active} />
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </Card>
      )}

      {meta.total > 0 && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-3 border-t border-border/60">
          <p className="text-xs text-muted-foreground">
            Showing{" "}
            <span className="font-semibold text-foreground">
              {(meta.page - 1) * limit + 1}
            </span>{" "}
            to{" "}
            <span className="font-semibold text-foreground">
              {Math.min(meta.page * limit, meta.total)}
            </span>{" "}
            of <span className="font-semibold text-foreground">{meta.total}</span> customers
          </p>

          <div className="flex flex-wrap items-center justify-center gap-1.5">
            <Button
              variant="outline"
              size="sm"
              disabled={meta.page <= 1 || isFetching}
              onClick={() => setPage(meta.page - 1)}
              className="h-8 px-2.5 text-xs rounded-lg gap-1"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>Previous</span>
            </Button>

            <div className="flex items-center gap-1">
              {Array.from({ length: meta.totalPages }, (_, i) => i + 1)
                .filter(
                  (p) =>
                    p === 1 ||
                    p === meta.totalPages ||
                    Math.abs(p - meta.page) <= 1
                )
                .map((p, idx, arr) => {
                  const prev = arr[idx - 1];
                  const showEllipsis = prev && p - prev > 1;

                  return (
                    <div key={p} className="flex items-center">
                      {showEllipsis && (
                        <span className="px-1 text-xs text-muted-foreground">...</span>
                      )}
                      <Button
                        variant={p === meta.page ? "default" : "outline"}
                        size="sm"
                        disabled={isFetching}
                        onClick={() => setPage(p)}
                        className={cn(
                          "w-8 h-8 p-0 text-xs rounded-lg",
                          p === meta.page && "font-bold"
                        )}
                      >
                        {p}
                      </Button>
                    </div>
                  );
                })}
            </div>

            <Button
              variant="outline"
              size="sm"
              disabled={meta.page >= meta.totalPages || isFetching}
              onClick={() => setPage(meta.page + 1)}
              className="h-8 px-2.5 text-xs rounded-lg gap-1"
            >
              <span>Next</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
