import { useState } from "react";
import { useLanguage } from "@/lib/LanguageContext";
import {
  useListProducts, useCreateProduct, useUpdateProduct, useDeleteProduct,
  getListProductsQueryKey,
} from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import { Plus, Pencil, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";

interface ProductForm { nameAr: string; nameEn: string; category: string; defaultSellingPrice: number; defaultCost: number; sizes: string[]; colors: string[]; isActive: boolean; }
const EMPTY_FORM: ProductForm = { nameAr: "", nameEn: "", category: "scrubs", defaultSellingPrice: 0, defaultCost: 0, sizes: [], colors: [], isActive: true };

function TagInput({ values, onChange, placeholder }: { values: string[]; onChange: (v: string[]) => void; placeholder: string }) {
  const [input, setInput] = useState("");
  function addTag() { const v = input.trim(); if (v && !values.includes(v)) { onChange([...values, v]); } setInput(""); }
  return (
    <div className="space-y-2">
      <div className="flex gap-2">
        <Input value={input} onChange={e => setInput(e.target.value)} onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); addTag(); } }} placeholder={placeholder} className="h-8 text-sm" />
        <Button type="button" size="sm" variant="outline" onClick={addTag}><Plus className="h-3 w-3" /></Button>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {values.map(v => (
          <Badge key={v} variant="secondary" className="text-xs gap-1">
            {v}
            <button type="button" onClick={() => onChange(values.filter(x => x !== v))}><X className="h-3 w-3" /></button>
          </Badge>
        ))}
      </div>
    </div>
  );
}

export default function ProductsPage() {
  const { t, lang } = useLanguage();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [form, setForm] = useState<ProductForm>(EMPTY_FORM);

  const { data: products, isLoading } = useListProducts({ query: { queryKey: getListProductsQueryKey() } });
  const createProduct = useCreateProduct();
  const updateProduct = useUpdateProduct();
  const deleteProduct = useDeleteProduct();

  function openCreate() { setEditId(null); setForm(EMPTY_FORM); setOpen(true); }
  function openEdit(p: any) {
    setEditId(p.id);
    setForm({ nameAr: p.nameAr, nameEn: p.nameEn, category: p.category, defaultSellingPrice: p.defaultSellingPrice, defaultCost: p.defaultCost, sizes: p.sizes ?? [], colors: p.colors ?? [], isActive: p.isActive });
    setOpen(true);
  }

  async function handleSave() {
    try {
      if (editId) {
        await updateProduct.mutateAsync({ id: editId, data: form });
      } else {
        await createProduct.mutateAsync({ data: form });
      }
      qc.invalidateQueries({ queryKey: getListProductsQueryKey() });
      toast.success(lang === "ar" ? "تم الحفظ" : "Saved");
      setOpen(false);
    } catch (e: any) { toast.error(e?.data?.error ?? "Error"); }
  }

  async function handleDelete(id: number) {
    if (!confirm(lang === "ar" ? "حذف هذا المنتج؟" : "Delete this product?")) return;
    await deleteProduct.mutateAsync({ id });
    qc.invalidateQueries({ queryKey: getListProductsQueryKey() });
    toast.success(lang === "ar" ? "تم الحذف" : "Deleted");
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">{t("products")}</h1>
        <Button onClick={openCreate} data-testid="btn-create-product"><Plus className="me-2 h-4 w-4" />{t("create")}</Button>
      </div>
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t("name_ar")}</TableHead>
              <TableHead>{t("name_en")}</TableHead>
              <TableHead>{t("category")}</TableHead>
              <TableHead className="text-end">{t("selling_price")}</TableHead>
              <TableHead className="text-end">{t("cost")}</TableHead>
              <TableHead>{t("colors")}</TableHead>
              <TableHead>{lang === "ar" ? "الحالة" : "Status"}</TableHead>
              <TableHead className="w-20"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? Array.from({ length: 4 }).map((_, i) => (
              <TableRow key={i}>{Array.from({ length: 8 }).map((_, j) => <TableCell key={j}><Skeleton className="h-4" /></TableCell>)}</TableRow>
            )) : (products ?? []).map(p => (
              <TableRow key={p.id} data-testid={`row-product-${p.id}`}>
                <TableCell className="font-medium">{p.nameAr}</TableCell>
                <TableCell>{p.nameEn}</TableCell>
                <TableCell className="text-sm text-muted-foreground">{p.category}</TableCell>
                <TableCell className="text-end">{p.defaultSellingPrice} EGP</TableCell>
                <TableCell className="text-end">{p.defaultCost} EGP</TableCell>
                <TableCell>
                  <div className="flex flex-wrap gap-1">
                    {(p.colors ?? []).slice(0, 3).map(c => <Badge key={c} variant="outline" className="text-xs">{c}</Badge>)}
                    {(p.colors ?? []).length > 3 && <Badge variant="outline" className="text-xs">+{p.colors.length - 3}</Badge>}
                  </div>
                </TableCell>
                <TableCell>
                  <Badge variant={p.isActive ? "default" : "secondary"} className="text-xs">
                    {p.isActive ? t("active") : t("inactive")}
                  </Badge>
                </TableCell>
                <TableCell>
                  <div className="flex gap-1">
                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEdit(p)}><Pencil className="h-3.5 w-3.5" /></Button>
                    <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => handleDelete(p.id)}><Trash2 className="h-3.5 w-3.5" /></Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>{editId ? t("edit") : t("create")} {t("product")}</DialogTitle></DialogHeader>
          <div className="space-y-4 py-2 max-h-[70vh] overflow-y-auto px-1">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5"><Label>{t("name_ar")}</Label><Input value={form.nameAr} onChange={e => setForm(f => ({ ...f, nameAr: e.target.value }))} /></div>
              <div className="space-y-1.5"><Label>{t("name_en")}</Label><Input value={form.nameEn} onChange={e => setForm(f => ({ ...f, nameEn: e.target.value }))} /></div>
            </div>
            <div className="space-y-1.5"><Label>{t("category")}</Label><Input value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))} /></div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5"><Label>{t("selling_price")}</Label><Input type="number" value={form.defaultSellingPrice} onChange={e => setForm(f => ({ ...f, defaultSellingPrice: parseFloat(e.target.value) }))} /></div>
              <div className="space-y-1.5"><Label>{t("cost")}</Label><Input type="number" value={form.defaultCost} onChange={e => setForm(f => ({ ...f, defaultCost: parseFloat(e.target.value) }))} /></div>
            </div>
            <div className="space-y-1.5"><Label>{t("sizes")}</Label><TagInput values={form.sizes} onChange={v => setForm(f => ({ ...f, sizes: v }))} placeholder="S, M, L..." /></div>
            <div className="space-y-1.5"><Label>{t("colors")}</Label><TagInput values={form.colors} onChange={v => setForm(f => ({ ...f, colors: v }))} placeholder={lang === "ar" ? "اللون..." : "Color..."} /></div>
            <div className="flex items-center gap-2"><Switch checked={form.isActive} onCheckedChange={v => setForm(f => ({ ...f, isActive: v }))} /><Label>{t("active")}</Label></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>{t("cancel")}</Button>
            <Button onClick={handleSave} disabled={createProduct.isPending || updateProduct.isPending}>{t("save")}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
