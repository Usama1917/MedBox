import { useState } from "react";
import { useLanguage } from "@/lib/LanguageContext";
import { useListExpenses, useCreateExpense, useDeleteExpense, getListExpensesQueryKey } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";

const CATEGORIES_AR = ["إيجار", "كهرباء", "رواتب", "تسويق", "شحن", "صيانة", "أخرى"];

interface ExpForm { category: string; amount: number; paymentMethod: string; notes: string; }
const EMPTY: ExpForm = { category: "", amount: 0, paymentMethod: "cash", notes: "" };

export default function ExpensesPage() {
  const { t, lang } = useLanguage();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<ExpForm>(EMPTY);
  const [catFilter, setCatFilter] = useState("all");

  const { data: expenses, isLoading } = useListExpenses({}, { query: { queryKey: getListExpensesQueryKey() } });
  const createExpense = useCreateExpense();
  const deleteExpense = useDeleteExpense();

  const filtered = (expenses ?? []).filter(e => catFilter === "all" || e.category === catFilter);
  const total = filtered.reduce((s, e) => s + e.amount, 0);
  const categories = [...new Set((expenses ?? []).map(e => e.category))];

  async function handleSave() {
    if (!form.category || !form.amount) { toast.error(lang === "ar" ? "يرجى ملء الحقول المطلوبة" : "Fill required fields"); return; }
    try {
      await createExpense.mutateAsync({ data: { ...form, date: new Date().toISOString().split("T")[0], notes: form.notes || undefined } });
      qc.invalidateQueries({ queryKey: getListExpensesQueryKey() });
      toast.success(lang === "ar" ? "تم الحفظ" : "Saved");
      setOpen(false); setForm(EMPTY);
    } catch (e: any) { toast.error(e?.data?.error ?? "Error"); }
  }

  async function handleDelete(id: number) {
    if (!confirm(lang === "ar" ? "حذف هذا المصروف؟" : "Delete?")) return;
    await deleteExpense.mutateAsync({ id });
    qc.invalidateQueries({ queryKey: getListExpensesQueryKey() });
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">{t("expenses")}</h1>
          <p className="text-sm text-muted-foreground mt-0.5">{lang === "ar" ? "الإجمالي:" : "Total:"} <span className="font-semibold text-destructive">{total.toLocaleString()} EGP</span></p>
        </div>
        <Button onClick={() => setOpen(true)}><Plus className="me-2 h-4 w-4" />{t("create")}</Button>
      </div>
      <div className="flex gap-2 flex-wrap">
        <Button variant={catFilter === "all" ? "default" : "outline"} size="sm" onClick={() => setCatFilter("all")}>{lang === "ar" ? "الكل" : "All"}</Button>
        {categories.map(c => <Button key={c} variant={catFilter === c ? "default" : "outline"} size="sm" onClick={() => setCatFilter(c)}>{c}</Button>)}
      </div>
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{lang === "ar" ? "الفئة" : "Category"}</TableHead>
              <TableHead className="text-end">{t("amount")}</TableHead>
              <TableHead>{t("payment_method")}</TableHead>
              <TableHead>{t("date")}</TableHead>
              <TableHead>{t("notes")}</TableHead>
              <TableHead className="w-10"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? Array.from({ length: 4 }).map((_, i) => (
              <TableRow key={i}>{Array.from({ length: 6 }).map((_, j) => <TableCell key={j}><Skeleton className="h-4" /></TableCell>)}</TableRow>
            )) : filtered.length === 0 ? (
              <TableRow><TableCell colSpan={6} className="text-center py-10 text-muted-foreground">{lang === "ar" ? "لا توجد مصروفات" : "No expenses"}</TableCell></TableRow>
            ) : filtered.map(e => (
              <TableRow key={e.id} data-testid={`row-expense-${e.id}`}>
                <TableCell className="font-medium">{e.category}</TableCell>
                <TableCell className="text-end font-semibold text-destructive">{e.amount.toLocaleString()} EGP</TableCell>
                <TableCell className="text-sm text-muted-foreground">{e.paymentMethod}</TableCell>
                <TableCell className="text-sm text-muted-foreground">{new Date(e.date).toLocaleDateString(lang === "ar" ? "ar-EG" : "en-US")}</TableCell>
                <TableCell className="text-sm text-muted-foreground max-w-[200px] truncate">{e.notes ?? "—"}</TableCell>
                <TableCell>
                  <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => handleDelete(e.id)}><Trash2 className="h-3.5 w-3.5" /></Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>{lang === "ar" ? "إضافة مصروف" : "Add Expense"}</DialogTitle></DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5"><Label>{lang === "ar" ? "الفئة" : "Category"}</Label>
              <Select value={form.category} onValueChange={v => setForm(f => ({ ...f, category: v }))}>
                <SelectTrigger><SelectValue placeholder={lang === "ar" ? "اختر الفئة" : "Select"} /></SelectTrigger>
                <SelectContent>{CATEGORIES_AR.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5"><Label>{t("amount")} (EGP)</Label><Input type="number" value={form.amount} onChange={e => setForm(f => ({ ...f, amount: parseFloat(e.target.value) }))} /></div>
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
            <Button onClick={handleSave} disabled={createExpense.isPending}>{t("save")}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
