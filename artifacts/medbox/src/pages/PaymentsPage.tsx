import { useState } from "react";
import { useLanguage } from "@/lib/LanguageContext";
import { useListPayments, useCreatePayment, useDeletePayment, getListPaymentsQueryKey } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";

interface PayForm { direction: string; amount: number; source: string; notes: string; }
const EMPTY: PayForm = { direction: "incoming", amount: 0, source: "", notes: "" };

export default function PaymentsPage() {
  const { t, lang } = useLanguage();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<PayForm>(EMPTY);
  const [filter, setFilter] = useState("all");

  const { data: payments, isLoading } = useListPayments({ query: { queryKey: getListPaymentsQueryKey() } });
  const createPayment = useCreatePayment();
  const deletePayment = useDeletePayment();

  const filtered = (payments ?? []).filter(p => filter === "all" || p.direction === filter);
  const incoming = filtered.filter(p => p.direction === "incoming").reduce((s, p) => s + p.amount, 0);
  const outgoing = filtered.filter(p => p.direction === "outgoing").reduce((s, p) => s + p.amount, 0);

  async function handleSave() {
    if (!form.source || !form.amount) { toast.error(lang === "ar" ? "يرجى ملء الحقول المطلوبة" : "Fill required fields"); return; }
    try {
      await createPayment.mutateAsync({ data: { ...form, direction: form.direction as any, date: new Date().toISOString().split("T")[0], notes: form.notes || undefined } });
      qc.invalidateQueries({ queryKey: getListPaymentsQueryKey() });
      toast.success(lang === "ar" ? "تم الحفظ" : "Saved");
      setOpen(false); setForm(EMPTY);
    } catch (e: any) { toast.error(e?.data?.error ?? "Error"); }
  }

  async function handleDelete(id: number) {
    if (!confirm(lang === "ar" ? "حذف هذا الدفع؟" : "Delete?")) return;
    await deletePayment.mutateAsync({ id });
    qc.invalidateQueries({ queryKey: getListPaymentsQueryKey() });
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">{t("payments")}</h1>
          <div className="flex gap-4 mt-0.5 text-sm">
            <span className="text-green-600 font-medium">{lang === "ar" ? "وارد:" : "In:"} {incoming.toLocaleString()} EGP</span>
            <span className="text-destructive font-medium">{lang === "ar" ? "صادر:" : "Out:"} {outgoing.toLocaleString()} EGP</span>
          </div>
        </div>
        <Button onClick={() => setOpen(true)}><Plus className="me-2 h-4 w-4" />{t("create")}</Button>
      </div>
      <div className="flex gap-2">
        <Button variant={filter === "all" ? "default" : "outline"} size="sm" onClick={() => setFilter("all")}>{lang === "ar" ? "الكل" : "All"}</Button>
        <Button variant={filter === "incoming" ? "default" : "outline"} size="sm" onClick={() => setFilter("incoming")}>{t("incoming")}</Button>
        <Button variant={filter === "outgoing" ? "default" : "outline"} size="sm" onClick={() => setFilter("outgoing")}>{t("outgoing")}</Button>
      </div>
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t("direction")}</TableHead>
              <TableHead className="text-end">{t("amount")}</TableHead>
              <TableHead>{lang === "ar" ? "المصدر" : "Source"}</TableHead>
              <TableHead>{lang === "ar" ? "طلب مرتبط" : "Related Order"}</TableHead>
              <TableHead>{t("date")}</TableHead>
              <TableHead>{t("notes")}</TableHead>
              <TableHead className="w-10"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? Array.from({ length: 4 }).map((_, i) => (
              <TableRow key={i}>{Array.from({ length: 7 }).map((_, j) => <TableCell key={j}><Skeleton className="h-4" /></TableCell>)}</TableRow>
            )) : filtered.length === 0 ? (
              <TableRow><TableCell colSpan={7} className="text-center py-10 text-muted-foreground">{lang === "ar" ? "لا توجد مدفوعات" : "No payments"}</TableCell></TableRow>
            ) : filtered.map(p => (
              <TableRow key={p.id} data-testid={`row-payment-${p.id}`}>
                <TableCell>
                  <Badge className={p.direction === "incoming" ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"} variant="outline">
                    {t(p.direction as any)}
                  </Badge>
                </TableCell>
                <TableCell className={`text-end font-semibold ${p.direction === "incoming" ? "text-green-700" : "text-destructive"}`}>{p.amount.toLocaleString()} EGP</TableCell>
                <TableCell className="text-sm">{p.source}</TableCell>
                <TableCell className="text-sm text-muted-foreground">{p.relatedOrderId ? `#${p.relatedOrderId}` : "—"}</TableCell>
                <TableCell className="text-sm text-muted-foreground">{new Date(p.date).toLocaleDateString(lang === "ar" ? "ar-EG" : "en-US")}</TableCell>
                <TableCell className="text-sm text-muted-foreground max-w-[150px] truncate">{p.notes ?? "—"}</TableCell>
                <TableCell>
                  <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => handleDelete(p.id)}><Trash2 className="h-3.5 w-3.5" /></Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>{lang === "ar" ? "إضافة دفع" : "Add Payment"}</DialogTitle></DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5"><Label>{t("direction")}</Label>
              <Select value={form.direction} onValueChange={v => setForm(f => ({ ...f, direction: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="incoming">{t("incoming")}</SelectItem>
                  <SelectItem value="outgoing">{t("outgoing")}</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5"><Label>{t("amount")} (EGP)</Label><Input type="number" value={form.amount} onChange={e => setForm(f => ({ ...f, amount: parseFloat(e.target.value) }))} /></div>
            <div className="space-y-1.5"><Label>{lang === "ar" ? "المصدر" : "Source"}</Label><Input value={form.source} onChange={e => setForm(f => ({ ...f, source: e.target.value }))} /></div>
            <div className="space-y-1.5"><Label>{t("notes")}</Label><Input value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>{t("cancel")}</Button>
            <Button onClick={handleSave} disabled={createPayment.isPending}>{t("save")}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
