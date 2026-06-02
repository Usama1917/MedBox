import { useState } from "react";
import { useLanguage } from "@/lib/LanguageContext";
import {
  useListOrders, useUpdateOrderShippingStatus, useExportOrdersForShipping, useBulkUpdateShippingStatus,
  useListShippingRules, useUpdateShippingRule, useListShippingSettlements, useCreateShippingSettlement, useDeleteShippingSettlement,
  useGetShippingReport,
  getListOrdersQueryKey, getListShippingRulesQueryKey, getListShippingSettlementsQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Truck, FileDown, Check, Pencil, Plus, Trash2, Package } from "lucide-react";
import { toast } from "sonner";
import * as XLSX from "xlsx";

const SHIPPING_STATUSES = [
  "not_uploaded", "ready_for_shipping", "uploaded_to_company", "picked_up_by_courier",
  "in_transit", "out_for_delivery", "delivered", "failed_delivery",
  "returned_to_sender", "partially_collected", "collected", "settled",
] as const;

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

const EMPTY_SETTLEMENT = { shippingCompanyName: "", settlementDate: new Date().toISOString().split("T")[0], transferredAmount: 0, expectedAmount: 0, paymentMethod: "", bank: "", orderIds: "", notes: "" };

export default function ShippingPage() {
  const { t, lang } = useLanguage();
  const qc = useQueryClient();
  const [activeTab, setActiveTab] = useState("tracking");

  // Order tracking state
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedOrders, setSelectedOrders] = useState<number[]>([]);
  const [bulkCompany, setBulkCompany] = useState("Aramex");
  const [shippingDetailId, setShippingDetailId] = useState<number | null>(null);
  const [shippingForm, setShippingForm] = useState<any>({});

  // Settlement state
  const [settlementOpen, setSettlementOpen] = useState(false);
  const [settlementForm, setSettlementForm] = useState({ ...EMPTY_SETTLEMENT });

  // Shipping rules state
  const [editId, setEditId] = useState<number | null>(null);
  const [editValues, setEditValues] = useState({ actualCost: 0, customerPrice: 0 });

  const { data: orders, isLoading: ordersLoading } = useListOrders();
  const { data: rules, isLoading: rulesLoading } = useListShippingRules();
  const { data: settlements, isLoading: settlementsLoading } = useListShippingSettlements();
  const { data: shippingReport } = useGetShippingReport();
  const updateShippingStatus = useUpdateOrderShippingStatus();
  const exportOrders = useExportOrdersForShipping();
  const bulkUpdateStatus = useBulkUpdateShippingStatus();
  const updateRule = useUpdateShippingRule();
  const createSettlement = useCreateShippingSettlement();
  const deleteSettlement = useDeleteShippingSettlement();

  // ── Order Tracking ──────────────────────────────────────────────────────
  const filteredOrders = (orders ?? []).filter(o =>
    statusFilter === "all" ? true : (o.shippingStatus ?? "not_uploaded") === statusFilter
  );

  function toggleSelect(id: number) {
    setSelectedOrders(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  }

  function toggleSelectAll() {
    if (selectedOrders.length === filteredOrders.length) setSelectedOrders([]);
    else setSelectedOrders(filteredOrders.map(o => o.id));
  }

  async function handleExport() {
    if (selectedOrders.length === 0) { toast.error(lang === "ar" ? "اختر طلبات أولاً" : "Select orders first"); return; }
    if (!bulkCompany) { toast.error(lang === "ar" ? "أدخل اسم شركة الشحن" : "Enter shipping company name"); return; }
    try {
      const result = await exportOrders.mutateAsync({ data: { orderIds: selectedOrders, shippingCompanyName: bulkCompany } });
      qc.invalidateQueries({ queryKey: getListOrdersQueryKey() });

      const rows = result.orders.map(o => ({
        "رقم الطلب": o.id,
        "اسم العميل": o.customerName,
        "هاتف 1": o.customerPhone1,
        "هاتف 2": o.customerPhone2 ?? "",
        "المحافظة": o.province,
        "المدينة / المنطقة": o.city ?? "",
        "العنوان التفصيلي": o.address,
        "المنتج": lang === "ar" ? o.productNameAr : o.productNameEn,
        "الكمية": o.quantity,
        "المبلغ المحصل من العميل": o.sellingPrice * o.quantity + o.customerShippingPrice,
        "سعر الشحن للعميل": o.customerShippingPrice,
        "ملاحظات": o.notes ?? "",
      }));

      const ws = XLSX.utils.json_to_sheet(rows);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "الطلبات");
      const filename = `shipping-${bulkCompany}-${new Date().toISOString().slice(0, 10)}.xlsx`;
      XLSX.writeFile(wb, filename);
      toast.success(lang === "ar" ? `تم تصدير ${result.count} طلب وتحديث الحالة` : `Exported ${result.count} orders and updated status`);
      setSelectedOrders([]);
    } catch (e: any) { toast.error(e?.data?.error ?? "Error"); }
  }

  async function handleBulkStatus(status: string) {
    if (selectedOrders.length === 0) { toast.error(lang === "ar" ? "اختر طلبات أولاً" : "Select orders first"); return; }
    try {
      await bulkUpdateStatus.mutateAsync({ data: { orderIds: selectedOrders, shippingStatus: status, shippingCompanyName: bulkCompany || undefined } });
      qc.invalidateQueries({ queryKey: getListOrdersQueryKey() });
      toast.success(lang === "ar" ? "تم التحديث" : "Updated");
      setSelectedOrders([]);
    } catch (e: any) { toast.error(e?.data?.error ?? "Error"); }
  }

  function openShippingDetail(order: any) {
    setShippingDetailId(order.id);
    setShippingForm({
      shippingStatus: order.shippingStatus ?? "not_uploaded",
      shippingCompanyName: order.shippingCompanyName ?? "",
      shippingTrackingCode: order.shippingTrackingCode ?? "",
      collectedByCourier: order.collectedByCourier ?? 0,
      transferredToUs: order.transferredToUs ?? 0,
    });
  }

  async function saveShippingDetail() {
    if (!shippingDetailId) return;
    try {
      await updateShippingStatus.mutateAsync({ id: shippingDetailId, data: { ...shippingForm, collectedByCourier: Number(shippingForm.collectedByCourier), transferredToUs: Number(shippingForm.transferredToUs) } });
      qc.invalidateQueries({ queryKey: getListOrdersQueryKey() });
      toast.success(lang === "ar" ? "تم الحفظ" : "Saved");
      setShippingDetailId(null);
    } catch (e: any) { toast.error(e?.data?.error ?? "Error"); }
  }

  const selectedOrderObj = (orders ?? []).find(o => o.id === shippingDetailId);

  // ── Shipping Rules ──────────────────────────────────────────────────────
  async function saveRuleEdit(id: number) {
    await updateRule.mutateAsync({ id, data: { actualCost: editValues.actualCost, customerPrice: editValues.customerPrice } });
    qc.invalidateQueries({ queryKey: getListShippingRulesQueryKey() });
    toast.success(lang === "ar" ? "تم الحفظ" : "Saved");
    setEditId(null);
  }

  // ── Settlements ──────────────────────────────────────────────────────────
  async function saveSettlement() {
    try {
      await createSettlement.mutateAsync({ data: { ...settlementForm, transferredAmount: Number(settlementForm.transferredAmount), expectedAmount: Number(settlementForm.expectedAmount) } });
      qc.invalidateQueries({ queryKey: getListShippingSettlementsQueryKey() });
      toast.success(lang === "ar" ? "تم الحفظ" : "Saved");
      setSettlementOpen(false);
      setSettlementForm({ ...EMPTY_SETTLEMENT });
    } catch (e: any) { toast.error(e?.data?.error ?? "Error"); }
  }

  async function handleDeleteSettlement(id: number) {
    if (!confirm(lang === "ar" ? "هل تريد الحذف؟" : "Delete this settlement?")) return;
    await deleteSettlement.mutateAsync({ id });
    qc.invalidateQueries({ queryKey: getListShippingSettlementsQueryKey() });
    toast.success(lang === "ar" ? "تم الحذف" : "Deleted");
  }

  // ── KPI Cards from report ────────────────────────────────────────────────
  const kpis = [
    { label: lang === "ar" ? "إجمالي المتوقع" : "Total Expected", value: `${(shippingReport?.totalExpected ?? 0).toLocaleString()} EGP`, color: "text-blue-600" },
    { label: lang === "ar" ? "محول لنا" : "Transferred", value: `${(shippingReport?.totalTransferred ?? 0).toLocaleString()} EGP`, color: "text-green-600" },
    { label: lang === "ar" ? "غير محول" : "Unsettled", value: `${(shippingReport?.totalUnsettled ?? 0).toLocaleString()} EGP`, color: "text-amber-600" },
    { label: lang === "ar" ? "نسبة المرتجعات" : "Return Rate", value: `${((shippingReport?.returnRate ?? 0) * 100).toFixed(1)}%`, color: (shippingReport?.returnRate ?? 0) > 0.1 ? "text-red-600" : "text-green-600" },
    { label: lang === "ar" ? "ربح/خسارة الشحن" : "Shipping P/L", value: `${(shippingReport?.shippingPL ?? 0).toLocaleString()} EGP`, color: (shippingReport?.shippingPL ?? 0) >= 0 ? "text-green-600" : "text-red-600" },
  ];

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        <Truck className="h-6 w-6 text-primary" />
        <h1 className="text-2xl font-bold">{t("shipping")}</h1>
      </div>

      {/* KPI strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {kpis.map(k => (
          <Card key={k.label} className="py-3">
            <CardContent className="p-3 text-center">
              <p className="text-xs text-muted-foreground mb-1">{k.label}</p>
              <p className={`text-lg font-bold ${k.color}`}>{k.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="mb-4">
          <TabsTrigger value="tracking">{lang === "ar" ? "تتبع الطلبات" : "Order Tracking"}</TabsTrigger>
          <TabsTrigger value="export">{lang === "ar" ? "تصدير للشحن" : "Export to Courier"}</TabsTrigger>
          <TabsTrigger value="rules">{t("shipping_rules")}</TabsTrigger>
          <TabsTrigger value="settlements">{t("shipping_settlements")}</TabsTrigger>
        </TabsList>

        {/* ── TRACKING TAB ─────────────────────────────────────────────── */}
        <TabsContent value="tracking">
          <div className="flex flex-wrap gap-2 mb-4">
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-52">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{lang === "ar" ? "كل الحالات" : "All Statuses"}</SelectItem>
                {SHIPPING_STATUSES.map(s => <SelectItem key={s} value={s}>{t(s as any)}</SelectItem>)}
              </SelectContent>
            </Select>
            <span className="text-sm text-muted-foreground self-center">{filteredOrders.length} {lang === "ar" ? "طلب" : "orders"}</span>
          </div>

          <div className="rounded-md border overflow-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-10"></TableHead>
                  <TableHead>#</TableHead>
                  <TableHead>{lang === "ar" ? "العميل" : "Customer"}</TableHead>
                  <TableHead>{lang === "ar" ? "المنتج" : "Product"}</TableHead>
                  <TableHead>{lang === "ar" ? "المحافظة" : "Province"}</TableHead>
                  <TableHead>{t("shipping_status")}</TableHead>
                  <TableHead>{lang === "ar" ? "شركة الشحن" : "Company"}</TableHead>
                  <TableHead className="text-end">{lang === "ar" ? "محصل" : "Collected"}</TableHead>
                  <TableHead className="text-end">{lang === "ar" ? "محول" : "Transferred"}</TableHead>
                  <TableHead className="w-16"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {ordersLoading ? Array.from({ length: 6 }).map((_, i) => (
                  <TableRow key={i}>{Array.from({ length: 10 }).map((_, j) => <TableCell key={j}><Skeleton className="h-4" /></TableCell>)}</TableRow>
                )) : filteredOrders.map(o => (
                  <TableRow key={o.id}>
                    <TableCell>
                      <Checkbox checked={selectedOrders.includes(o.id)} onCheckedChange={() => toggleSelect(o.id)} />
                    </TableCell>
                    <TableCell className="font-mono text-xs">#{o.id}</TableCell>
                    <TableCell className="text-sm">{o.customerName}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">{lang === "ar" ? o.productNameAr : o.productNameEn}</TableCell>
                    <TableCell className="text-sm">{o.province}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className={`text-xs border ${SHIPPING_BADGE[o.shippingStatus ?? "not_uploaded"] ?? ""}`}>
                        {t((o.shippingStatus ?? "not_uploaded") as any)}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">{o.shippingCompanyName ?? "—"}</TableCell>
                    <TableCell className="text-end text-sm">{(o.collectedByCourier ?? 0).toLocaleString()} EGP</TableCell>
                    <TableCell className="text-end text-sm">{(o.transferredToUs ?? 0).toLocaleString()} EGP</TableCell>
                    <TableCell>
                      <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openShippingDetail(o)}>
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          {selectedOrders.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2 items-center p-3 bg-muted/50 rounded-lg border">
              <span className="text-sm font-medium">{selectedOrders.length} {lang === "ar" ? "محدد" : "selected"}</span>
              <Input value={bulkCompany} onChange={e => setBulkCompany(e.target.value)} placeholder={lang === "ar" ? "شركة الشحن" : "Company"} className="h-8 w-40" />
              {SHIPPING_STATUSES.slice(1).map(s => (
                <Button key={s} size="sm" variant="outline" className="text-xs h-7" onClick={() => handleBulkStatus(s)}>
                  → {t(s as any)}
                </Button>
              ))}
            </div>
          )}
        </TabsContent>

        {/* ── EXPORT TAB ───────────────────────────────────────────────── */}
        <TabsContent value="export">
          <Card className="mb-4">
            <CardHeader className="pb-2">
              <CardTitle className="text-base">{lang === "ar" ? "تصدير طلبات للشركة" : "Export Orders for Shipping Company"}</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground mb-4">
                {lang === "ar"
                  ? "اختر الطلبات الجاهزة للشحن، وسيتم تصدير ملف Excel وتحديث حالتها إلى «رُفع لشركة الشحن» تلقائيًا."
                  : "Select ready orders to export an Excel file for the shipping company. Orders will be automatically marked as 'Uploaded to Company'."}
              </p>
              <div className="flex flex-wrap gap-3 items-center mb-4">
                <Input value={bulkCompany} onChange={e => setBulkCompany(e.target.value)} placeholder={lang === "ar" ? "اسم شركة الشحن" : "Shipping company name"} className="h-9 w-52" />
                <Button onClick={toggleSelectAll} variant="outline" size="sm">
                  {selectedOrders.length === filteredOrders.length ? t("deselect_all" as any) : t("select_all" as any)}
                </Button>
                <Button onClick={handleExport} disabled={selectedOrders.length === 0 || exportOrders.isPending} className="gap-2">
                  <FileDown className="h-4 w-4" />
                  {lang === "ar" ? `تصدير ${selectedOrders.length} طلب` : `Export ${selectedOrders.length} orders`}
                </Button>
              </div>

              <div className="rounded-md border overflow-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-10">
                        <Checkbox checked={selectedOrders.length === filteredOrders.length && filteredOrders.length > 0} onCheckedChange={toggleSelectAll} />
                      </TableHead>
                      <TableHead>#</TableHead>
                      <TableHead>{lang === "ar" ? "العميل" : "Customer"}</TableHead>
                      <TableHead>{lang === "ar" ? "الهاتف" : "Phone"}</TableHead>
                      <TableHead>{lang === "ar" ? "المحافظة" : "Province"}</TableHead>
                      <TableHead>{lang === "ar" ? "المنتج" : "Product"}</TableHead>
                      <TableHead className="text-end">{lang === "ar" ? "المبلغ" : "Amount"}</TableHead>
                      <TableHead>{t("shipping_status")}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {ordersLoading ? Array.from({ length: 5 }).map((_, i) => (
                      <TableRow key={i}>{Array.from({ length: 8 }).map((_, j) => <TableCell key={j}><Skeleton className="h-4" /></TableCell>)}</TableRow>
                    )) : (orders ?? []).map(o => (
                      <TableRow key={o.id} className={selectedOrders.includes(o.id) ? "bg-primary/5" : ""}>
                        <TableCell>
                          <Checkbox checked={selectedOrders.includes(o.id)} onCheckedChange={() => toggleSelect(o.id)} />
                        </TableCell>
                        <TableCell className="font-mono text-xs">#{o.id}</TableCell>
                        <TableCell className="text-sm">{o.customerName}</TableCell>
                        <TableCell className="text-sm text-muted-foreground">{o.customerPhone1}</TableCell>
                        <TableCell className="text-sm">{o.province}</TableCell>
                        <TableCell className="text-sm">{lang === "ar" ? o.productNameAr : o.productNameEn} ({o.color} / {o.size}) ×{o.quantity}</TableCell>
                        <TableCell className="text-end font-medium">{(o.sellingPrice * o.quantity + o.customerShippingPrice).toLocaleString()} EGP</TableCell>
                        <TableCell>
                          <Badge variant="outline" className={`text-xs border ${SHIPPING_BADGE[o.shippingStatus ?? "not_uploaded"] ?? ""}`}>
                            {t((o.shippingStatus ?? "not_uploaded") as any)}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ── RULES TAB ────────────────────────────────────────────────── */}
        <TabsContent value="rules">
          <div className="rounded-md border overflow-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{lang === "ar" ? "المحافظة (عربي)" : "Province (AR)"}</TableHead>
                  <TableHead>{lang === "ar" ? "المحافظة (إنجليزي)" : "Province (EN)"}</TableHead>
                  <TableHead className="text-end">{t("actual_shipping")} (EGP)</TableHead>
                  <TableHead className="text-end">{lang === "ar" ? "سعر العميل" : "Customer Price"} (EGP)</TableHead>
                  <TableHead className="text-end">{lang === "ar" ? "الهامش" : "Margin"} (EGP)</TableHead>
                  <TableHead className="w-20"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rulesLoading ? Array.from({ length: 8 }).map((_, i) => (
                  <TableRow key={i}>{Array.from({ length: 6 }).map((_, j) => <TableCell key={j}><Skeleton className="h-4" /></TableCell>)}</TableRow>
                )) : (rules ?? []).map(r => {
                  const isEditing = editId === r.id;
                  const margin = r.customerPrice - r.actualCost;
                  return (
                    <TableRow key={r.id}>
                      <TableCell className="font-medium">{r.provinceAr}</TableCell>
                      <TableCell className="text-muted-foreground text-sm">{r.province}</TableCell>
                      <TableCell className="text-end">
                        {isEditing ? <Input type="number" value={editValues.actualCost} onChange={e => setEditValues(v => ({ ...v, actualCost: parseFloat(e.target.value) }))} className="h-7 w-24 ms-auto" /> : `${r.actualCost} EGP`}
                      </TableCell>
                      <TableCell className="text-end">
                        {isEditing ? <Input type="number" value={editValues.customerPrice} onChange={e => setEditValues(v => ({ ...v, customerPrice: parseFloat(e.target.value) }))} className="h-7 w-24 ms-auto" /> : `${r.customerPrice} EGP`}
                      </TableCell>
                      <TableCell className={`text-end font-semibold ${margin > 0 ? "text-green-600" : "text-destructive"}`}>{margin} EGP</TableCell>
                      <TableCell>
                        {isEditing ? (
                          <Button variant="default" size="icon" className="h-7 w-7" onClick={() => saveRuleEdit(r.id)}><Check className="h-3.5 w-3.5" /></Button>
                        ) : (
                          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => { setEditId(r.id); setEditValues({ actualCost: r.actualCost, customerPrice: r.customerPrice }); }}><Pencil className="h-3.5 w-3.5" /></Button>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </TabsContent>

        {/* ── SETTLEMENTS TAB ──────────────────────────────────────────── */}
        <TabsContent value="settlements">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-lg font-semibold">{t("shipping_settlements")}</h2>
            <Button size="sm" className="gap-2" onClick={() => setSettlementOpen(true)}>
              <Plus className="h-4 w-4" />
              {lang === "ar" ? "تسجيل تحويل جديد" : "Record Transfer"}
            </Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
            {[
              { label: lang === "ar" ? "إجمالي المحول" : "Total Transferred", value: (settlements ?? []).reduce((s, x) => s + x.transferredAmount, 0) },
              { label: lang === "ar" ? "إجمالي المتوقع" : "Total Expected", value: (settlements ?? []).reduce((s, x) => s + x.expectedAmount, 0) },
              { label: lang === "ar" ? "إجمالي الفرق" : "Total Difference", value: (settlements ?? []).reduce((s, x) => s + (x.transferredAmount - x.expectedAmount), 0) },
            ].map(c => (
              <Card key={c.label} className="py-3">
                <CardContent className="p-3 text-center">
                  <p className="text-xs text-muted-foreground">{c.label}</p>
                  <p className={`text-xl font-bold ${c.value >= 0 ? "text-green-600" : "text-destructive"}`}>{c.value.toLocaleString()} EGP</p>
                </CardContent>
              </Card>
            ))}
          </div>

          <div className="rounded-md border overflow-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{lang === "ar" ? "شركة الشحن" : "Company"}</TableHead>
                  <TableHead>{lang === "ar" ? "التاريخ" : "Date"}</TableHead>
                  <TableHead className="text-end">{lang === "ar" ? "المتوقع" : "Expected"}</TableHead>
                  <TableHead className="text-end">{lang === "ar" ? "المحول" : "Transferred"}</TableHead>
                  <TableHead className="text-end">{lang === "ar" ? "الفرق" : "Diff"}</TableHead>
                  <TableHead>{lang === "ar" ? "الدفع" : "Payment"}</TableHead>
                  <TableHead>{t("notes")}</TableHead>
                  <TableHead className="w-16"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {settlementsLoading ? Array.from({ length: 4 }).map((_, i) => (
                  <TableRow key={i}>{Array.from({ length: 8 }).map((_, j) => <TableCell key={j}><Skeleton className="h-4" /></TableCell>)}</TableRow>
                )) : (settlements ?? []).length === 0 ? (
                  <TableRow><TableCell colSpan={8} className="text-center text-muted-foreground py-8">{lang === "ar" ? "لا توجد تسويات بعد" : "No settlements yet"}</TableCell></TableRow>
                ) : (settlements ?? []).map(s => {
                  const diff = s.transferredAmount - s.expectedAmount;
                  return (
                    <TableRow key={s.id}>
                      <TableCell className="font-medium text-sm">{s.shippingCompanyName}</TableCell>
                      <TableCell className="text-sm">{s.settlementDate}</TableCell>
                      <TableCell className="text-end text-sm">{s.expectedAmount.toLocaleString()} EGP</TableCell>
                      <TableCell className="text-end font-medium">{s.transferredAmount.toLocaleString()} EGP</TableCell>
                      <TableCell className={`text-end font-semibold ${diff >= 0 ? "text-green-600" : "text-destructive"}`}>{diff.toLocaleString()} EGP</TableCell>
                      <TableCell className="text-sm text-muted-foreground">{s.paymentMethod ?? "—"}{s.bank ? ` / ${s.bank}` : ""}</TableCell>
                      <TableCell className="text-sm text-muted-foreground max-w-32 truncate">{s.notes ?? "—"}</TableCell>
                      <TableCell>
                        <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => handleDeleteSettlement(s.id)}>
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </TabsContent>
      </Tabs>

      {/* ── Shipping Detail Dialog ─────────────────────────────────────── */}
      <Dialog open={shippingDetailId !== null} onOpenChange={v => !v && setShippingDetailId(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{lang === "ar" ? `تفاصيل شحن الطلب #${shippingDetailId}` : `Shipping Details — Order #${shippingDetailId}`}</DialogTitle>
          </DialogHeader>
          {selectedOrderObj && (
            <div className="space-y-3 text-sm">
              <p className="text-muted-foreground">{selectedOrderObj.customerName} · {selectedOrderObj.province}</p>
              <div className="space-y-1">
                <label className="text-xs font-medium">{t("shipping_status")}</label>
                <Select value={shippingForm.shippingStatus} onValueChange={v => setShippingForm((f: any) => ({ ...f, shippingStatus: v }))}>
                  <SelectTrigger className="h-8"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {SHIPPING_STATUSES.map(s => <SelectItem key={s} value={s}>{t(s as any)}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium">{lang === "ar" ? "شركة الشحن" : "Shipping Company"}</label>
                <Input value={shippingForm.shippingCompanyName} onChange={e => setShippingForm((f: any) => ({ ...f, shippingCompanyName: e.target.value }))} className="h-8" />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium">{lang === "ar" ? "كود التتبع" : "Tracking Code"}</label>
                <Input value={shippingForm.shippingTrackingCode} onChange={e => setShippingForm((f: any) => ({ ...f, shippingTrackingCode: e.target.value }))} className="h-8" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-medium">{lang === "ar" ? "محصل من العميل" : "Collected from Customer"} (EGP)</label>
                  <Input type="number" value={shippingForm.collectedByCourier} onChange={e => setShippingForm((f: any) => ({ ...f, collectedByCourier: e.target.value }))} className="h-8" />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium">{lang === "ar" ? "محول لنا" : "Transferred to Us"} (EGP)</label>
                  <Input type="number" value={shippingForm.transferredToUs} onChange={e => setShippingForm((f: any) => ({ ...f, transferredToUs: e.target.value }))} className="h-8" />
                </div>
              </div>
              <div className="flex gap-2 pt-2">
                <Button onClick={saveShippingDetail} disabled={updateShippingStatus.isPending} className="flex-1">{t("save")}</Button>
                <Button variant="outline" onClick={() => setShippingDetailId(null)} className="flex-1">{t("cancel")}</Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* ── Settlement Dialog ─────────────────────────────────────────── */}
      <Dialog open={settlementOpen} onOpenChange={setSettlementOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{lang === "ar" ? "تسجيل تحويل من شركة الشحن" : "Record Shipping Transfer"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1">
              <label className="text-xs font-medium">{lang === "ar" ? "شركة الشحن" : "Shipping Company"}</label>
              <Input value={settlementForm.shippingCompanyName} onChange={e => setSettlementForm(f => ({ ...f, shippingCompanyName: e.target.value }))} className="h-8" />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium">{lang === "ar" ? "تاريخ التسوية" : "Settlement Date"}</label>
              <Input type="date" value={settlementForm.settlementDate} onChange={e => setSettlementForm(f => ({ ...f, settlementDate: e.target.value }))} className="h-8" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-medium">{lang === "ar" ? "المبلغ المتوقع" : "Expected"} (EGP)</label>
                <Input type="number" value={settlementForm.expectedAmount} onChange={e => setSettlementForm(f => ({ ...f, expectedAmount: Number(e.target.value) }))} className="h-8" />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium">{lang === "ar" ? "المبلغ المحول" : "Transferred"} (EGP)</label>
                <Input type="number" value={settlementForm.transferredAmount} onChange={e => setSettlementForm(f => ({ ...f, transferredAmount: Number(e.target.value) }))} className="h-8" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-medium">{lang === "ar" ? "طريقة الدفع" : "Payment Method"}</label>
                <Input value={settlementForm.paymentMethod} onChange={e => setSettlementForm(f => ({ ...f, paymentMethod: e.target.value }))} placeholder="Vodafone Cash / Instapay" className="h-8" />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium">{lang === "ar" ? "البنك / المحفظة" : "Bank / Wallet"}</label>
                <Input value={settlementForm.bank} onChange={e => setSettlementForm(f => ({ ...f, bank: e.target.value }))} className="h-8" />
              </div>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium">{lang === "ar" ? "الطلبات المرتبطة (أرقام مفصولة بفاصلة)" : "Related Order IDs (comma-separated)"}</label>
              <Input value={settlementForm.orderIds} onChange={e => setSettlementForm(f => ({ ...f, orderIds: e.target.value }))} placeholder="1, 2, 3" className="h-8" />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium">{t("notes")}</label>
              <Input value={settlementForm.notes} onChange={e => setSettlementForm(f => ({ ...f, notes: e.target.value }))} className="h-8" />
            </div>
            {settlementForm.transferredAmount > 0 && settlementForm.expectedAmount > 0 && (
              <div className={`text-sm font-semibold p-2 rounded ${settlementForm.transferredAmount >= settlementForm.expectedAmount ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"}`}>
                {lang === "ar" ? "الفرق:" : "Difference:"} {(Number(settlementForm.transferredAmount) - Number(settlementForm.expectedAmount)).toLocaleString()} EGP
              </div>
            )}
            <div className="flex gap-2 pt-2">
              <Button onClick={saveSettlement} disabled={createSettlement.isPending} className="flex-1">{t("save")}</Button>
              <Button variant="outline" onClick={() => setSettlementOpen(false)} className="flex-1">{t("cancel")}</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
