import { useState } from "react";
import { useLanguage } from "@/lib/LanguageContext";
import { useListCustomers, useListOrders, getListCustomersQueryKey, getListOrdersQueryKey } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { Search } from "lucide-react";

const STATUS_BADGE: Record<string, string> = {
  pending: "bg-amber-100 text-amber-800",
  confirmed: "bg-blue-100 text-blue-800",
  shipped: "bg-indigo-100 text-indigo-800",
  delivered: "bg-green-100 text-green-800",
  returned: "bg-orange-100 text-orange-800",
  cancelled: "bg-red-100 text-red-800",
};

export default function CustomersPage() {
  const { t, lang } = useLanguage();
  const [search, setSearch] = useState("");
  const [selectedCustomerId, setSelectedCustomerId] = useState<number | null>(null);

  const { data: customers, isLoading } = useListCustomers({}, { query: { queryKey: getListCustomersQueryKey() } });
  const { data: customerOrders } = useListOrders(
    { customerId: selectedCustomerId ?? undefined },
    { query: { enabled: !!selectedCustomerId, queryKey: getListOrdersQueryKey({ customerId: selectedCustomerId ?? undefined }) } }
  );

  const filtered = (customers ?? []).filter(c =>
    c.name.includes(search) || c.phone1.includes(search) || (c.phone2 ?? "").includes(search)
  );

  const selectedCustomer = (customers ?? []).find(c => c.id === selectedCustomerId);

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold">{t("customers")}</h1>
      <div className="relative max-w-sm">
        <Search className="absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input className="ps-9" placeholder={lang === "ar" ? "ابحث باسم أو هاتف..." : "Search by name or phone..."} value={search} onChange={e => setSearch(e.target.value)} data-testid="search-customers" />
      </div>
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{lang === "ar" ? "الاسم" : "Name"}</TableHead>
              <TableHead>{t("phone1")}</TableHead>
              <TableHead>{t("province")}</TableHead>
              <TableHead className="text-center">{lang === "ar" ? "الطلبات" : "Orders"}</TableHead>
              <TableHead className="text-end">{lang === "ar" ? "المدفوع" : "Paid"}</TableHead>
              <TableHead className="text-center">{t("returned")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? Array.from({ length: 5 }).map((_, i) => (
              <TableRow key={i}>{Array.from({ length: 6 }).map((_, j) => <TableCell key={j}><Skeleton className="h-4" /></TableCell>)}</TableRow>
            )) : filtered.length === 0 ? (
              <TableRow><TableCell colSpan={6} className="text-center py-10 text-muted-foreground">{lang === "ar" ? "لا يوجد عملاء" : "No customers found"}</TableCell></TableRow>
            ) : filtered.map(c => (
              <TableRow key={c.id} className="cursor-pointer hover:bg-muted/50" onClick={() => setSelectedCustomerId(c.id)} data-testid={`row-customer-${c.id}`}>
                <TableCell className="font-medium">{c.name}</TableCell>
                <TableCell className="text-sm">{c.phone1}</TableCell>
                <TableCell className="text-sm">{c.province}</TableCell>
                <TableCell className="text-center">{c.totalOrders}</TableCell>
                <TableCell className="text-end">{(c.totalAmountPaid ?? 0).toLocaleString()} EGP</TableCell>
                <TableCell className="text-center">
                  {(c.returnedOrders ?? 0) > 0 ? <Badge variant="destructive" className="text-xs">{c.returnedOrders}</Badge> : <span className="text-muted-foreground">—</span>}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <Sheet open={!!selectedCustomerId} onOpenChange={o => !o && setSelectedCustomerId(null)}>
        <SheetContent side={lang === "ar" ? "left" : "right"} className="w-full sm:max-w-xl overflow-y-auto">
          <SheetHeader>
            <SheetTitle>{selectedCustomer?.name}</SheetTitle>
          </SheetHeader>
          <div className="mt-4 space-y-4">
            <div className="grid grid-cols-2 gap-2 text-sm">
              <div><span className="text-muted-foreground">{t("phone1")}:</span> {selectedCustomer?.phone1}</div>
              {selectedCustomer?.phone2 && <div><span className="text-muted-foreground">{t("phone2")}:</span> {selectedCustomer.phone2}</div>}
              <div><span className="text-muted-foreground">{t("province")}:</span> {selectedCustomer?.province}</div>
              {selectedCustomer?.address && <div><span className="text-muted-foreground">{t("address")}:</span> {selectedCustomer.address}</div>}
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-lg border p-3 text-center"><p className="text-xs text-muted-foreground">{lang === "ar" ? "الطلبات" : "Orders"}</p><p className="text-xl font-bold">{selectedCustomer?.totalOrders}</p></div>
              <div className="rounded-lg border p-3 text-center"><p className="text-xs text-muted-foreground">{lang === "ar" ? "المبيعات" : "Paid"}</p><p className="text-lg font-bold text-green-600">{(selectedCustomer?.totalAmountPaid ?? 0).toLocaleString()}</p></div>
              <div className="rounded-lg border p-3 text-center"><p className="text-xs text-muted-foreground">{t("returned")}</p><p className="text-xl font-bold text-orange-600">{selectedCustomer?.returnedOrders}</p></div>
            </div>
            <h3 className="font-semibold text-sm">{lang === "ar" ? "سجل الطلبات" : "Order History"}</h3>
            <div className="space-y-2">
              {(customerOrders ?? []).map(o => (
                <div key={o.id} className="flex items-center justify-between rounded-lg border p-3 text-sm">
                  <div>
                    <div className="font-medium">#{o.id} — {lang === "ar" ? o.productNameAr : o.productNameEn}</div>
                    <div className="text-xs text-muted-foreground">{o.color} / {o.size} — {new Date(o.orderDate).toLocaleDateString(lang === "ar" ? "ar-EG" : "en-US")}</div>
                  </div>
                  <div className="text-end">
                    <div className="font-semibold">{(o.sellingPrice * o.quantity).toLocaleString()} EGP</div>
                    <Badge className={`text-xs ${STATUS_BADGE[o.status] ?? ""}`} variant="outline">{t(o.status as any)}</Badge>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}
