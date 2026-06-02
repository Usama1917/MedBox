import { useParams, useLocation } from "wouter";
import { useLanguage } from "@/lib/LanguageContext";
import { useAuth } from "@/lib/AuthContext";
import { useGetOrder, useUpdateOrderStatus, getListOrdersQueryKey, getGetOrderQueryKey } from "@workspace/api-client-react";
import { Truck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Copy } from "lucide-react";

const STATUS_BADGE: Record<string, string> = {
  pending: "bg-amber-100 text-amber-800",
  confirmed: "bg-blue-100 text-blue-800",
  prepared: "bg-cyan-100 text-cyan-800",
  sent_to_shipping: "bg-violet-100 text-violet-800",
  shipped: "bg-indigo-100 text-indigo-800",
  delivered: "bg-green-100 text-green-800",
  returned: "bg-orange-100 text-orange-800",
  cancelled: "bg-red-100 text-red-800",
};
const SHIPPING_BADGE: Record<string, string> = {
  not_uploaded: "bg-gray-100 text-gray-600",
  ready_for_shipping: "bg-blue-50 text-blue-600",
  uploaded_to_company: "bg-indigo-50 text-indigo-600",
  picked_up_by_courier: "bg-violet-50 text-violet-600",
  in_transit: "bg-yellow-50 text-yellow-700",
  out_for_delivery: "bg-orange-50 text-orange-600",
  delivered: "bg-green-50 text-green-700",
  failed_delivery: "bg-red-50 text-red-600",
  returned_to_sender: "bg-rose-50 text-rose-700",
  partially_collected: "bg-amber-50 text-amber-700",
  collected: "bg-teal-50 text-teal-700",
  settled: "bg-emerald-50 text-emerald-700",
};
const ALL_STATUSES = ["pending", "confirmed", "prepared", "sent_to_shipping", "shipped", "delivered", "returned", "cancelled"];

export default function OrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { t, lang } = useLanguage();
  const { isAdmin } = useAuth();
  const [, setLocation] = useLocation();
  const qc = useQueryClient();

  const orderId = parseInt(id, 10);
  const { data: order, isLoading } = useGetOrder(orderId, { query: { enabled: !!orderId, queryKey: getGetOrderQueryKey(orderId) } });

  const updateStatus = useUpdateOrderStatus({
    mutation: {
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: getGetOrderQueryKey(orderId) });
        qc.invalidateQueries({ queryKey: getListOrdersQueryKey() });
        toast.success(lang === "ar" ? "تم تحديث الحالة" : "Status updated");
      },
      onError: (e: any) => toast.error(e?.data?.error ?? "Error"),
    },
  });

  function copySummary() {
    const text = lang === "ar" ? order?.orderSummaryAr : order?.orderSummaryEn;
    if (text) { navigator.clipboard.writeText(text); toast.success(lang === "ar" ? "تم النسخ" : "Copied"); }
  }

  if (isLoading) return <div className="space-y-4"><Skeleton className="h-8 w-48" /><Skeleton className="h-64 w-full" /></div>;
  if (!order) return <div className="text-center py-20 text-muted-foreground">{lang === "ar" ? "الطلب غير موجود" : "Order not found"}</div>;

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => setLocation("/orders")}><ArrowLeft className="h-4 w-4" /></Button>
        <h1 className="text-2xl font-bold">{lang === "ar" ? "تفاصيل الطلب" : "Order Details"} #{order.id}</h1>
        <Badge className={`ms-auto ${STATUS_BADGE[order.status] ?? ""}`}>{t(order.status as any)}</Badge>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm text-muted-foreground">{lang === "ar" ? "بيانات العميل" : "Customer"}</CardTitle></CardHeader>
          <CardContent className="space-y-1">
            <p className="font-semibold">{order.customerName}</p>
            <p className="text-sm">{order.customerPhone1}</p>
            {order.customerPhone2 && <p className="text-sm">{order.customerPhone2}</p>}
            <p className="text-sm">{order.province}{order.city ? ` / ${order.city}` : ""}</p>
            {order.address && <p className="text-sm text-muted-foreground">{order.address}</p>}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm text-muted-foreground">{lang === "ar" ? "بيانات المنتج" : "Product"}</CardTitle></CardHeader>
          <CardContent className="space-y-1">
            <p className="font-semibold">{lang === "ar" ? order.productNameAr : order.productNameEn}</p>
            <p className="text-sm">{t("color")}: {order.color} — {t("size")}: {order.size}</p>
            <p className="text-sm">{t("quantity")}: {order.quantity}</p>
            <p className="text-sm">{t("payment_method")}: {order.paymentMethod}</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="pb-2"><CardTitle className="text-sm text-muted-foreground">{lang === "ar" ? "بيانات مالية" : "Financials"}</CardTitle></CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div><p className="text-xs text-muted-foreground">{t("selling_price")}</p><p className="font-semibold">{(order.sellingPrice * order.quantity).toLocaleString()} EGP</p></div>
            <div><p className="text-xs text-muted-foreground">{t("shipping_cost")}</p><p className="font-semibold">{order.customerShippingPrice} EGP</p></div>
            {isAdmin && <div><p className="text-xs text-muted-foreground">{t("actual_shipping")}</p><p className="font-semibold">{order.actualShippingCost} EGP</p></div>}
            {isAdmin && <div><p className="text-xs text-muted-foreground">{t("cost")}</p><p className="font-semibold">{order.productCost} EGP</p></div>}
          </div>
          <div className="mt-3 pt-3 border-t">
            <p className="font-bold text-lg">{lang === "ar" ? "الإجمالي:" : "Total:"} {(order.sellingPrice * order.quantity + order.customerShippingPrice).toLocaleString()} EGP</p>
          </div>
        </CardContent>
      </Card>

      {(order.orderSummaryAr || order.orderSummaryEn) && (
        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm text-muted-foreground">{lang === "ar" ? "ملخص الطلب" : "Order Summary"}</CardTitle>
              <Button variant="ghost" size="sm" onClick={copySummary} data-testid="btn-copy-summary"><Copy className="h-4 w-4 me-1" />{lang === "ar" ? "نسخ" : "Copy"}</Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-2">
            {order.orderSummaryAr && <p className="text-sm" dir="rtl">{order.orderSummaryAr}</p>}
            {order.orderSummaryEn && <p className="text-sm" dir="ltr">{order.orderSummaryEn}</p>}
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader className="pb-2">
          <div className="flex items-center gap-2">
            <Truck className="h-4 w-4 text-muted-foreground" />
            <CardTitle className="text-sm text-muted-foreground">{lang === "ar" ? "حالة الشحن" : "Shipping Status"}</CardTitle>
            <Badge className={`ms-auto text-xs ${SHIPPING_BADGE[order.shippingStatus ?? "not_uploaded"] ?? ""}`}>{t((order.shippingStatus ?? "not_uploaded") as any)}</Badge>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-3 text-sm">
            {order.shippingCompanyName && <div><p className="text-xs text-muted-foreground">{lang === "ar" ? "شركة الشحن" : "Shipping Company"}</p><p className="font-medium">{order.shippingCompanyName}</p></div>}
            {order.shippingTrackingCode && <div><p className="text-xs text-muted-foreground">{lang === "ar" ? "كود التتبع" : "Tracking Code"}</p><p className="font-mono font-medium">{order.shippingTrackingCode}</p></div>}
            {isAdmin && <div><p className="text-xs text-muted-foreground">{lang === "ar" ? "محصل من العميل" : "Collected from Customer"}</p><p className="font-semibold text-green-700">{(order.collectedByCourier ?? 0).toLocaleString()} EGP</p></div>}
            {isAdmin && <div><p className="text-xs text-muted-foreground">{lang === "ar" ? "محول لنا" : "Transferred to Us"}</p><p className="font-semibold text-teal-700">{(order.transferredToUs ?? 0).toLocaleString()} EGP</p></div>}
          </div>
          {isAdmin && (
            <p className="mt-2 text-xs text-muted-foreground">
              {lang === "ar" ? "لتحديث حالة الشحن، انتقل إلى صفحة الشحن واللوجستيات." : "To update shipping status, go to Shipping & Logistics page."}
            </p>
          )}
        </CardContent>
      </Card>

      {order.notes && (
        <Card><CardHeader className="pb-2"><CardTitle className="text-sm text-muted-foreground">{t("notes")}</CardTitle></CardHeader>
          <CardContent><p className="text-sm">{order.notes}</p></CardContent>
        </Card>
      )}

      {isAdmin && (
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm text-muted-foreground">{lang === "ar" ? "تحديث الحالة" : "Update Status"}</CardTitle></CardHeader>
          <CardContent>
            <div className="flex gap-2 flex-wrap">
              {ALL_STATUSES.map(s => (
                <Button key={s} size="sm" variant={order.status === s ? "default" : "outline"} onClick={() => updateStatus.mutate({ id: order.id, data: { status: s as any } })} disabled={updateStatus.isPending}>
                  {t(s as any)}
                </Button>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
