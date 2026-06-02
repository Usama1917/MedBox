import { useState } from "react";
import { Link } from "wouter";
import { useLanguage } from "@/lib/LanguageContext";
import { useAuth } from "@/lib/AuthContext";
import { useListOrders, useUpdateOrderStatus, getListOrdersQueryKey } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Eye } from "lucide-react";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";

const STATUS_BADGE: Record<string, string> = {
  pending: "bg-amber-100 text-amber-800 border-amber-200",
  confirmed: "bg-blue-100 text-blue-800 border-blue-200",
  prepared: "bg-cyan-100 text-cyan-800 border-cyan-200",
  sent_to_shipping: "bg-violet-100 text-violet-800 border-violet-200",
  shipped: "bg-indigo-100 text-indigo-800 border-indigo-200",
  delivered: "bg-green-100 text-green-800 border-green-200",
  returned: "bg-orange-100 text-orange-800 border-orange-200",
  cancelled: "bg-red-100 text-red-800 border-red-200",
};
const SHIPPING_BADGE: Record<string, string> = {
  not_uploaded: "bg-gray-100 text-gray-600 border-gray-200",
  ready_for_shipping: "bg-blue-50 text-blue-600 border-blue-200",
  uploaded_to_company: "bg-indigo-50 text-indigo-600 border-indigo-200",
  picked_up_by_courier: "bg-violet-50 text-violet-600 border-violet-200",
  in_transit: "bg-yellow-50 text-yellow-700 border-yellow-200",
  out_for_delivery: "bg-orange-50 text-orange-600 border-orange-200",
  delivered: "bg-green-50 text-green-700 border-green-200",
  failed_delivery: "bg-red-50 text-red-600 border-red-200",
  returned_to_sender: "bg-rose-50 text-rose-700 border-rose-200",
  partially_collected: "bg-amber-50 text-amber-700 border-amber-200",
  collected: "bg-teal-50 text-teal-700 border-teal-200",
  settled: "bg-emerald-50 text-emerald-700 border-emerald-200",
};
const ALL_STATUSES = ["pending", "confirmed", "prepared", "sent_to_shipping", "shipped", "delivered", "returned", "cancelled"];

export default function OrdersPage() {
  const { t, lang } = useLanguage();
  const { isAdmin } = useAuth();
  const qc = useQueryClient();
  const [statusFilter, setStatusFilter] = useState("all");

  const params = statusFilter !== "all" ? { status: statusFilter } : {};
  const { data: orders, isLoading } = useListOrders(params, { query: { queryKey: getListOrdersQueryKey(params) } });

  const updateStatus = useUpdateOrderStatus({
    mutation: {
      onSuccess: () => { qc.invalidateQueries({ queryKey: getListOrdersQueryKey() }); toast.success(lang === "ar" ? "تم تحديث الحالة" : "Status updated"); },
      onError: (e: any) => toast.error(e?.data?.error ?? "Error"),
    },
  });

  return (
    <div className="space-y-5" data-testid="orders-page">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">{t("orders")}</h1>
        <Button asChild data-testid="btn-new-order">
          <Link href="/orders/new"><Plus className="me-2 h-4 w-4" />{t("new_order")}</Link>
        </Button>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button variant={statusFilter === "all" ? "default" : "outline"} size="sm" onClick={() => setStatusFilter("all")}>{lang === "ar" ? "الكل" : "All"}</Button>
        {ALL_STATUSES.map(s => (
          <Button key={s} variant={statusFilter === s ? "default" : "outline"} size="sm" onClick={() => setStatusFilter(s)}>{t(s as any)}</Button>
        ))}
      </div>
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-12">#</TableHead>
              <TableHead>{t("customer_name")}</TableHead>
              <TableHead>{t("product")}</TableHead>
              <TableHead>{t("color")} / {t("size")}</TableHead>
              <TableHead>{t("province")}</TableHead>
              <TableHead className="text-end">{t("selling_price")}</TableHead>
              <TableHead>{t("date")}</TableHead>
              <TableHead>{lang === "ar" ? "الحالة" : "Status"}</TableHead>
              <TableHead>{lang === "ar" ? "حالة الشحن" : "Shipping"}</TableHead>
              {isAdmin && <TableHead>{lang === "ar" ? "تغيير" : "Change"}</TableHead>}
              <TableHead className="w-10"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? Array.from({ length: 5 }).map((_, i) => (
              <TableRow key={i}>{Array.from({ length: 9 }).map((_, j) => <TableCell key={j}><Skeleton className="h-4" /></TableCell>)}</TableRow>
            )) : (orders ?? []).length === 0 ? (
              <TableRow><TableCell colSpan={10} className="text-center py-10 text-muted-foreground">{lang === "ar" ? "لا توجد طلبات" : "No orders found"}</TableCell></TableRow>
            ) : (orders ?? []).map(o => (
              <TableRow key={o.id} data-testid={`row-order-${o.id}`}>
                <TableCell className="font-mono text-xs text-muted-foreground">#{o.id}</TableCell>
                <TableCell>
                  <div className="font-medium text-sm">{o.customerName}</div>
                  <div className="text-xs text-muted-foreground">{o.customerPhone1}</div>
                </TableCell>
                <TableCell className="text-sm">{lang === "ar" ? o.productNameAr : o.productNameEn} ×{o.quantity}</TableCell>
                <TableCell className="text-sm">{o.color} / {o.size}</TableCell>
                <TableCell className="text-sm">{o.province}</TableCell>
                <TableCell className="text-end font-medium text-sm">{(o.sellingPrice * o.quantity).toLocaleString()} EGP</TableCell>
                <TableCell className="text-xs text-muted-foreground">{new Date(o.orderDate).toLocaleDateString(lang === "ar" ? "ar-EG" : "en-US")}</TableCell>
                <TableCell><Badge className={`text-xs border ${STATUS_BADGE[o.status] ?? ""}`} variant="outline">{t(o.status as any)}</Badge></TableCell>
                <TableCell><Badge className={`text-xs border ${SHIPPING_BADGE[o.shippingStatus ?? "not_uploaded"] ?? ""}`} variant="outline">{t((o.shippingStatus ?? "not_uploaded") as any)}</Badge></TableCell>
                {isAdmin && (
                  <TableCell onClick={e => e.stopPropagation()}>
                    <Select value={o.status} onValueChange={v => updateStatus.mutate({ id: o.id, data: { status: v as any } })}>
                      <SelectTrigger className="h-7 w-28 text-xs"><SelectValue /></SelectTrigger>
                      <SelectContent>{ALL_STATUSES.map(s => <SelectItem key={s} value={s}>{t(s as any)}</SelectItem>)}</SelectContent>
                    </Select>
                  </TableCell>
                )}
                <TableCell>
                  <Button variant="ghost" size="icon" className="h-7 w-7" asChild>
                    <Link href={`/orders/${o.id}`}><Eye className="h-4 w-4" /></Link>
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
