import { useState } from "react";
import { useLanguage } from "@/lib/LanguageContext";
import { useListBatches, useCreateBatch, useUpdateBatch, useListProducts, getListBatchesQueryKey, getListProductsQueryKey } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";

const STATUS_BADGE: Record<string, string> = {
  planned: "bg-gray-100 text-gray-700",
  in_production: "bg-blue-100 text-blue-800",
  completed: "bg-green-100 text-green-800",
  cancelled: "bg-red-100 text-red-800",
};
const STATUSES = ["planned", "in_production", "completed", "cancelled"];

interface BatchForm { productId: number; rawMaterial: string; quantityPlanned: number; factoryName: string; manufacturingCost: number; paidAmount: number; notes: string; }
const EMPTY: BatchForm = { productId: 0, rawMaterial: "", quantityPlanned: 0, factoryName: "", manufacturingCost: 0, paidAmount: 0, notes: "" };

export default function ManufacturingPage() {
  const { t, lang } = useLanguage();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<BatchForm>(EMPTY);

  const { data: batches, isLoading } = useListBatches({ query: { queryKey: getListBatchesQueryKey() } });
  const { data: products } = useListProducts({ query: { queryKey: getListProductsQueryKey() } });
  const createBatch = useCreateBatch();
  const updateBatch = useUpdateBatch();

  async function handleSave() {
    if (!form.productId || !form.factoryName) { toast.error(lang === "ar" ? "يرجى ملء الحقول المطلوبة" : "Fill required fields"); return; }
    try {
      await createBatch.mutateAsync({ data: { ...form, startDate: new Date().toISOString(), rawMaterial: form.rawMaterial || undefined, notes: form.notes || undefined } });
      qc.invalidateQueries({ queryKey: getListBatchesQueryKey() });
      toast.success(lang === "ar" ? "تم الحفظ" : "Saved");
      setOpen(false); setForm(EMPTY);
    } catch (e: any) { toast.error(e?.data?.error ?? "Error"); }
  }

  async function handleStatusChange(id: number, status: string) {
    await updateBatch.mutateAsync({ id, data: { status: status as any, completionDate: status === "completed" ? new Date().toISOString() : undefined } });
    qc.invalidateQueries({ queryKey: getListBatchesQueryKey() });
  }

  const totalDebt = (batches ?? []).reduce((s, b) => s + (b.remainingDebt ?? 0), 0);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">{t("manufacturing")}</h1>
          {totalDebt > 0 && <p className="text-sm text-amber-600 font-medium mt-0.5">{lang === "ar" ? "إجمالي ديون المصانع:" : "Total factory debt:"} {totalDebt.toLocaleString()} EGP</p>}
        </div>
        <Button onClick={() => setOpen(true)}><Plus className="me-2 h-4 w-4" />{t("create")}</Button>
      </div>
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{lang === "ar" ? "رقم الدفعة" : "Batch"}</TableHead>
              <TableHead>{lang === "ar" ? "المنتج" : "Product"}</TableHead>
              <TableHead>{lang === "ar" ? "المصنع" : "Factory"}</TableHead>
              <TableHead className="text-center">{lang === "ar" ? "المخطط" : "Planned"}</TableHead>
              <TableHead className="text-center">{lang === "ar" ? "المنتج" : "Produced"}</TableHead>
              <TableHead className="text-end">{lang === "ar" ? "التكلفة" : "Cost"}</TableHead>
              <TableHead className="text-end">{t("paid")}</TableHead>
              <TableHead className="text-end">{t("remaining")}</TableHead>
              <TableHead>{lang === "ar" ? "الحالة" : "Status"}</TableHead>
              <TableHead>{lang === "ar" ? "تغيير" : "Change"}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? Array.from({ length: 3 }).map((_, i) => (
              <TableRow key={i}>{Array.from({ length: 10 }).map((_, j) => <TableCell key={j}><Skeleton className="h-4" /></TableCell>)}</TableRow>
            )) : (batches ?? []).length === 0 ? (
              <TableRow><TableCell colSpan={10} className="text-center py-10 text-muted-foreground">{lang === "ar" ? "لا توجد دفعات" : "No batches"}</TableCell></TableRow>
            ) : (batches ?? []).map(b => (
              <TableRow key={b.id} data-testid={`row-batch-${b.id}`}>
                <TableCell className="font-mono text-xs">{b.batchNumber}</TableCell>
                <TableCell className="text-sm">{lang === "ar" ? b.productNameAr : b.productNameEn}</TableCell>
                <TableCell className="text-sm">{b.factoryName}</TableCell>
                <TableCell className="text-center">{b.quantityPlanned}</TableCell>
                <TableCell className="text-center">{b.quantityProduced}</TableCell>
                <TableCell className="text-end">{b.manufacturingCost.toLocaleString()} EGP</TableCell>
                <TableCell className="text-end text-green-700">{(b.paidAmount ?? 0).toLocaleString()} EGP</TableCell>
                <TableCell className={`text-end font-semibold ${(b.remainingDebt ?? 0) > 0 ? "text-amber-600" : "text-muted-foreground"}`}>{(b.remainingDebt ?? 0).toLocaleString()} EGP</TableCell>
                <TableCell><Badge className={`text-xs ${STATUS_BADGE[b.status] ?? ""}`} variant="outline">{t(b.status as any)}</Badge></TableCell>
                <TableCell>
                  <Select value={b.status} onValueChange={v => handleStatusChange(b.id, v)}>
                    <SelectTrigger className="h-7 w-28 text-xs"><SelectValue /></SelectTrigger>
                    <SelectContent>{STATUSES.map(s => <SelectItem key={s} value={s}>{t(s as any)}</SelectItem>)}</SelectContent>
                  </Select>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>{lang === "ar" ? "دفعة تصنيع جديدة" : "New Production Batch"}</DialogTitle></DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5"><Label>{lang === "ar" ? "المنتج" : "Product"} *</Label>
              <Select value={form.productId ? String(form.productId) : ""} onValueChange={v => setForm(f => ({ ...f, productId: parseInt(v, 10) }))}>
                <SelectTrigger><SelectValue placeholder={lang === "ar" ? "اختر المنتج" : "Select product"} /></SelectTrigger>
                <SelectContent>{(products ?? []).filter(p => p.isActive).map(p => <SelectItem key={p.id} value={String(p.id)}>{lang === "ar" ? p.nameAr : p.nameEn}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5"><Label>{lang === "ar" ? "المصنع" : "Factory"} *</Label><Input value={form.factoryName} onChange={e => setForm(f => ({ ...f, factoryName: e.target.value }))} /></div>
            <div className="space-y-1.5"><Label>{lang === "ar" ? "المادة الخام" : "Raw Material"}</Label><Input value={form.rawMaterial} onChange={e => setForm(f => ({ ...f, rawMaterial: e.target.value }))} /></div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5"><Label>{lang === "ar" ? "الكمية المخططة" : "Planned Qty"}</Label><Input type="number" value={form.quantityPlanned} onChange={e => setForm(f => ({ ...f, quantityPlanned: parseInt(e.target.value, 10) }))} /></div>
              <div className="space-y-1.5"><Label>{lang === "ar" ? "تكلفة التصنيع" : "Mfg Cost"} (EGP)</Label><Input type="number" value={form.manufacturingCost} onChange={e => setForm(f => ({ ...f, manufacturingCost: parseFloat(e.target.value) }))} /></div>
            </div>
            <div className="space-y-1.5"><Label>{t("paid")} (EGP)</Label><Input type="number" value={form.paidAmount} onChange={e => setForm(f => ({ ...f, paidAmount: parseFloat(e.target.value) }))} /></div>
            <div className="space-y-1.5"><Label>{t("notes")}</Label><Input value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>{t("cancel")}</Button>
            <Button onClick={handleSave} disabled={createBatch.isPending}>{t("save")}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
