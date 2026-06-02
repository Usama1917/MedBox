import { useLanguage } from "@/lib/LanguageContext";
import { Link } from "wouter";
import { useListInventoryMovements, getListInventoryMovementsQueryKey } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowLeft } from "lucide-react";

const TYPE_BADGE: Record<string, string> = {
  stock_in: "bg-green-100 text-green-800",
  stock_out: "bg-red-100 text-red-800",
  return: "bg-orange-100 text-orange-800",
  manual_adjustment: "bg-blue-100 text-blue-800",
  manufacturing_output: "bg-purple-100 text-purple-800",
};

export default function InventoryMovementsPage() {
  const { t, lang } = useLanguage();
  const { data: movements, isLoading } = useListInventoryMovements({ query: { queryKey: getListInventoryMovementsQueryKey() } });

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" asChild><Link href="/inventory"><ArrowLeft className="h-4 w-4" /></Link></Button>
        <h1 className="text-2xl font-bold">{t("inventory_movements")}</h1>
      </div>
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>#</TableHead>
              <TableHead>{lang === "ar" ? "المنتج" : "Product"}</TableHead>
              <TableHead>{t("color")}</TableHead>
              <TableHead>{t("size")}</TableHead>
              <TableHead className="text-center">{t("quantity")}</TableHead>
              <TableHead>{lang === "ar" ? "النوع" : "Type"}</TableHead>
              <TableHead>{t("date")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? Array.from({ length: 6 }).map((_, i) => (
              <TableRow key={i}>{Array.from({ length: 7 }).map((_, j) => <TableCell key={j}><Skeleton className="h-4" /></TableCell>)}</TableRow>
            )) : (movements ?? []).length === 0 ? (
              <TableRow><TableCell colSpan={7} className="text-center py-10 text-muted-foreground">{lang === "ar" ? "لا توجد حركات" : "No movements"}</TableCell></TableRow>
            ) : [...(movements ?? [])].reverse().map(m => (
              <TableRow key={m.id}>
                <TableCell className="font-mono text-xs text-muted-foreground">#{m.id}</TableCell>
                <TableCell className="font-medium">{lang === "ar" ? m.productNameAr : m.productNameEn}</TableCell>
                <TableCell>{m.color}</TableCell>
                <TableCell>{m.size}</TableCell>
                <TableCell className="text-center font-bold">{m.quantity}</TableCell>
                <TableCell>
                  <Badge className={`text-xs ${TYPE_BADGE[m.movementType] ?? ""}`} variant="outline">
                    {t(m.movementType as any) ?? m.movementType}
                  </Badge>
                </TableCell>
                <TableCell className="text-sm text-muted-foreground">
                  {new Date(m.createdAt).toLocaleDateString(lang === "ar" ? "ar-EG" : "en-US")}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
