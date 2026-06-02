import { useState } from "react";
import { useLanguage } from "@/lib/LanguageContext";
import { useListShippingRules, useUpdateShippingRule, getListShippingRulesQueryKey } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { Check, Pencil } from "lucide-react";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";

export default function ShippingRulesPage() {
  const { t, lang } = useLanguage();
  const qc = useQueryClient();
  const [editId, setEditId] = useState<number | null>(null);
  const [editValues, setEditValues] = useState({ actualCost: 0, customerPrice: 0 });

  const { data: rules, isLoading } = useListShippingRules({ query: { queryKey: getListShippingRulesQueryKey() } });
  const updateRule = useUpdateShippingRule();

  function startEdit(r: any) {
    setEditId(r.id);
    setEditValues({ actualCost: r.actualCost, customerPrice: r.customerPrice });
  }

  async function saveEdit(id: number) {
    await updateRule.mutateAsync({ id, data: { actualCost: editValues.actualCost, customerPrice: editValues.customerPrice } });
    qc.invalidateQueries({ queryKey: getListShippingRulesQueryKey() });
    toast.success(lang === "ar" ? "تم الحفظ" : "Saved");
    setEditId(null);
  }

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold">{t("shipping_rules")}</h1>
      <div className="rounded-md border">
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
            {isLoading ? Array.from({ length: 8 }).map((_, i) => (
              <TableRow key={i}>{Array.from({ length: 6 }).map((_, j) => <TableCell key={j}><Skeleton className="h-4" /></TableCell>)}</TableRow>
            )) : (rules ?? []).map(r => {
              const isEditing = editId === r.id;
              const margin = r.customerPrice - r.actualCost;
              return (
                <TableRow key={r.id} data-testid={`row-shipping-${r.id}`}>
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
                      <Button variant="default" size="icon" className="h-7 w-7" onClick={() => saveEdit(r.id)}><Check className="h-3.5 w-3.5" /></Button>
                    ) : (
                      <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => startEdit(r)}><Pencil className="h-3.5 w-3.5" /></Button>
                    )}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
