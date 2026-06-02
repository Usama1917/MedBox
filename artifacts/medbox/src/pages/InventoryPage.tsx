import { useLanguage } from "@/lib/LanguageContext";
import { Link } from "wouter";
import { useListInventory, getListInventoryQueryKey } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowRight } from "lucide-react";

export default function InventoryPage() {
  const { t, lang } = useLanguage();
  const { data: items, isLoading } = useListInventory({ query: { queryKey: getListInventoryQueryKey() } });

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">{t("inventory")}</h1>
        <Button variant="outline" asChild>
          <Link href="/inventory/movements">{t("inventory_movements")} <ArrowRight className="ms-2 h-4 w-4" /></Link>
        </Button>
      </div>
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{lang === "ar" ? "المنتج" : "Product"}</TableHead>
              <TableHead>{t("color")}</TableHead>
              <TableHead>{t("size")}</TableHead>
              <TableHead className="text-center">{t("quantity")}</TableHead>
              <TableHead className="text-center">{lang === "ar" ? "الحد الأدنى" : "Min Alert"}</TableHead>
              <TableHead className="text-end">{lang === "ar" ? "قيمة التكلفة" : "Cost Value"}</TableHead>
              <TableHead>{lang === "ar" ? "الحالة" : "Status"}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? Array.from({ length: 6 }).map((_, i) => (
              <TableRow key={i}>{Array.from({ length: 7 }).map((_, j) => <TableCell key={j}><Skeleton className="h-4" /></TableCell>)}</TableRow>
            )) : (items ?? []).length === 0 ? (
              <TableRow><TableCell colSpan={7} className="text-center py-10 text-muted-foreground">{lang === "ar" ? "المخزون فارغ" : "Inventory is empty"}</TableCell></TableRow>
            ) : (items ?? []).map(item => {
              const isLow = item.quantity <= item.minStockAlert;
              return (
                <TableRow key={item.id} data-testid={`row-inv-${item.id}`} className={isLow ? "bg-destructive/5" : ""}>
                  <TableCell className="font-medium">{lang === "ar" ? item.productNameAr : item.productNameEn}</TableCell>
                  <TableCell>{item.color}</TableCell>
                  <TableCell>{item.size}</TableCell>
                  <TableCell className={`text-center font-bold ${isLow ? "text-destructive" : ""}`}>{item.quantity}</TableCell>
                  <TableCell className="text-center text-muted-foreground">{item.minStockAlert}</TableCell>
                  <TableCell className="text-end">{(item.costValue * item.quantity).toLocaleString()} EGP</TableCell>
                  <TableCell>
                    {isLow
                      ? <Badge variant="destructive" className="text-xs">{t("low_stock")}</Badge>
                      : <Badge variant="secondary" className="text-xs">{lang === "ar" ? "كافٍ" : "OK"}</Badge>}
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
