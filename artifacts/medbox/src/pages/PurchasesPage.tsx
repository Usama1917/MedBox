import { useState } from "react";
import { useLanguage } from "@/lib/LanguageContext";
import { useListPurchases, useCreatePurchase, useUpdatePurchase, getListPurchasesQueryKey } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";

interface PurchaseForm { supplierName: string; purchaseType: string; items: string; totalCost: number; paidAmount: number; paymentMethod: string; notes: string; }
const EMPTY: PurchaseForm = { supplierName: "", purchaseType: "ready_made", items: "", totalCost: 0, paidAmount: 0, paymentMethod: "cash", notes: "" };
const TYPES = ["ready_made", "raw_materials", "packaging", "other"];

export default function PurchasesPage() {
  const { t, lang } = useLanguage();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<PurchaseForm>(EMPTY);

  const { data: purchases, isLoading } = useListPurchases({ query: { queryKey: getListPurchasesQueryKey() } });
  const createPurchase = useCreatePurchase();
  const updatePurchase = useUpdatePurchase();

  async function handleSave() {
    try {
      await createPurchase.mutateAsync({ data: { ...form, purchaseDate: new Date().toISOString().split("T")[0], purchaseType: form.purchaseType as any, totalCost: form.totalCost, paidAmount: form.paidAmount, items: form.items || undefined, notes: form.notes || undefined } });
      qc.invalidateQueries({ queryKey: getListPurchasesQueryKey() });
      toast.success(lang === "ar" ? "تم الحفظ" : "Saved");
      setOpen(false);
      setForm(EMPTY);
    } catch (e: any) { toast.error(e?.data?.error ?? "Error"); }
  }

  async function markPaid(id: number, totalCost: number) {
    await updatePurchase.mutateAsync({ id, data: { paidAmount: totalCost } });
    qc.invalidateQueries({ queryKey: getListPurchasesQueryKey() });
    toast.success(lang === "ar" ? "تم التسديد" : "Marked as paid");
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">{t("purchases")}</h1>
        <Button onClick={() => setOpen(true)}><Plus className="me-2 h-4 w-4" />{t("create")}</Button>
      </div>
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t("supplier_name")}</TableHead>
              <TableHead>{lang === "ar" ? "النوع" : "Type"}</TableHead>
              <TableHead className="text-end">{t("total")}</TableHead>
              <TableHead className="text-end">{t("paid")}</TableHead>
              <TableHead className="text-end">{t("remaining")}</TableHead>
              <TableHead>{t("date")}</TableHead>
              <TableHead></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? Array.from({ length: 4 }).map((_, i) => (
              <TableRow key={i}>{Array.from({ length: 7 }).map((_, j) => <TableCell key={j}><Skeleton className="h-4" /></TableCell>)}</TableRow>
            )) : (purchases ?? []).length === 0 ? (
              <TableRow><TableCell colSpan={7} className="text-center py-10 text-muted-foreground">{lang === "ar" ? "لا توجد مشتريات" : "No purchases"}</TableCell></TableRow>
            ) : (purchases ?? []).map(p => {
              const remaining = p.totalCost - p.paidAmount;
              return (
                <TableRow key={p.id} data-testid={`row-purchase-${p.id}`}>
                  <TableCell className="font-medium">{p.supplierName}</TableCell>
                  <TableCell><Badge variant="outline" className="text-xs">{t(p.purchaseType as any)}</Badge></TableCell>
                  <TableCell className="text-end">{p.totalCost.toLocaleString()} EGP</TableCell>
                  <TableCell className="text-end text-green-700">{p.paidAmount.toLocaleString()} EGP</TableCell>
                  <TableCell className={`text-end font-semibold ${remaining > 0 ? "text-destructive" : "text-muted-foreground"}`}>{remaining.toLocaleString()} EGP</TableCell>
                  <TableCell className="text-sm text-muted-foreground">{new Date(p.purchaseDate).toLocaleDateString(lang === "ar" ? "ar-EG" : "en-US")}</TableCell>
                  <TableCell>
                    {remaining > 0 && (
                      <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => markPaid(p.id, p.totalCost)}>
                        {lang === "ar" ? "تسديد" : "Mark Paid"}
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>{lang === "ar" ? "إضافة مشتريات" : "Add Purchase"}</DialogTitle></DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5"><Label>{t("supplier_name")}</Label><Input value={form.supplierName} onChange={e => setForm(f => ({ ...f, supplierName: e.target.value }))} /></div>
            <div className="space-y-1.5"><Label>{lang === "ar" ? "النوع" : "Type"}</Label>
              <Select value={form.purchaseType} onValueChange={v => setForm(f => ({ ...f, purchaseType: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{TYPES.map(tp => <SelectItem key={tp} value={tp}>{t(tp as any)}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5"><Label>{lang === "ar" ? "الأصناف" : "Items"}</Label><Textarea value={form.items} onChange={e => setForm(f => ({ ...f, items: e.target.value }))} rows={2} /></div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5"><Label>{t("total")} (EGP)</Label><Input type="number" value={form.totalCost} onChange={e => setForm(f => ({ ...f, totalCost: parseFloat(e.target.value) }))} /></div>
              <div className="space-y-1.5"><Label>{t("paid")} (EGP)</Label><Input type="number" value={form.paidAmount} onChange={e => setForm(f => ({ ...f, paidAmount: parseFloat(e.target.value) }))} /></div>
            </div>
            <div className="space-y-1.5"><Label>{t("payment_method")}</Label>
              <Select value={form.paymentMethod} onValueChange={v => setForm(f => ({ ...f, paymentMethod: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="cash">{lang === "ar" ? "كاش" : "Cash"}</SelectItem>
                  <SelectItem value="instapay">InstaPay</SelectItem>
                  <SelectItem value="bank_transfer">{lang === "ar" ? "تحويل بنكي" : "Bank Transfer"}</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5"><Label>{t("notes")}</Label><Input value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>{t("cancel")}</Button>
            <Button onClick={handleSave} disabled={createPurchase.isPending}>{t("save")}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
