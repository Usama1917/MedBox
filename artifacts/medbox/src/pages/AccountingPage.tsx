import { useLanguage } from "@/lib/LanguageContext";
import { useGetProfitReport, useGetDashboardSummary, getGetProfitReportQueryKey, getGetDashboardSummaryQueryKey } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

function fmt(n: number) { return `${n.toLocaleString("en-EG", { maximumFractionDigits: 0 })} EGP`; }

function FinRow({ label, value, positive }: { label: string; value: string; positive?: boolean }) {
  return (
    <div className="flex items-center justify-between py-3 border-b last:border-0">
      <span className="text-sm font-medium">{label}</span>
      <span className={`font-bold ${positive === true ? "text-green-600" : positive === false ? "text-destructive" : ""}`}>{value}</span>
    </div>
  );
}

export default function AccountingPage() {
  const { lang } = useLanguage();
  const profitReport = useGetProfitReport({}, { query: { queryKey: getGetProfitReportQueryKey() } });
  const dashboard = useGetDashboardSummary({ query: { queryKey: getGetDashboardSummaryQueryKey() } });

  const p = profitReport.data;
  const d = dashboard.data;
  const isLoading = profitReport.isLoading || dashboard.isLoading;

  if (isLoading) return <div className="space-y-4">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-12" />)}</div>;

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <h1 className="text-2xl font-bold">{lang === "ar" ? "الحسابات المالية" : "Accounting"}</h1>

      <Card>
        <CardContent className="p-0 divide-y">
          <div className="px-4 py-2 bg-muted/50 rounded-t-lg">
            <h2 className="text-sm font-semibold text-muted-foreground">{lang === "ar" ? "حساب الأرباح والخسائر" : "Profit & Loss"}</h2>
          </div>
          <div className="px-4">
            <FinRow label={lang === "ar" ? "إجمالي الإيرادات" : "Total Revenue"} value={fmt(p?.revenue ?? 0)} positive={true} />
            <FinRow label={lang === "ar" ? "تكلفة البضاعة المباعة (COGS)" : "Cost of Goods Sold (COGS)"} value={`- ${fmt(p?.cogs ?? 0)}`} positive={false} />
            <FinRow label={lang === "ar" ? "إجمالي الربح" : "Gross Profit"} value={fmt(p?.grossProfit ?? 0)} positive={(p?.grossProfit ?? 0) >= 0} />
            <FinRow label={lang === "ar" ? "هامش الربح الإجمالي" : "Gross Margin"} value={`${((p?.grossMargin ?? 0) * 100).toFixed(1)}%`} positive={(p?.grossMargin ?? 0) >= 0} />
            <FinRow label={lang === "ar" ? "مصروفات التشغيل" : "Operating Expenses"} value={`- ${fmt(p?.operatingExpenses ?? 0)}`} positive={false} />
            <FinRow label={lang === "ar" ? "صافي الربح" : "Net Profit"} value={fmt(p?.netProfit ?? 0)} positive={(p?.netProfit ?? 0) >= 0} />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-0">
          <div className="px-4 py-2 bg-muted/50 rounded-t-lg">
            <h2 className="text-sm font-semibold text-muted-foreground">{lang === "ar" ? "حسابات الشحن" : "Shipping P&L"}</h2>
          </div>
          <div className="px-4">
            <FinRow label={lang === "ar" ? "شحن محصّل من العملاء" : "Shipping Collected"} value={fmt(p?.shippingCollected ?? 0)} positive={true} />
            <FinRow label={lang === "ar" ? "تكلفة الشحن الفعلية" : "Actual Shipping Cost"} value={`- ${fmt(p?.actualShippingCost ?? 0)}`} positive={false} />
            <FinRow label={lang === "ar" ? "ربح / خسارة الشحن" : "Shipping Profit/Loss"} value={fmt(p?.shippingProfitLoss ?? 0)} positive={(p?.shippingProfitLoss ?? 0) >= 0} />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-0">
          <div className="px-4 py-2 bg-muted/50 rounded-t-lg">
            <h2 className="text-sm font-semibold text-muted-foreground">{lang === "ar" ? "المديونيات" : "Liabilities"}</h2>
          </div>
          <div className="px-4">
            <FinRow label={lang === "ar" ? "ديون المصانع" : "Factory Debt"} value={fmt(d?.factoryDebt ?? 0)} positive={false} />
            <FinRow label={lang === "ar" ? "قيمة المخزون" : "Inventory Value"} value={fmt(d?.inventoryValue ?? 0)} positive={true} />
            <FinRow label={lang === "ar" ? "النقد المحصّل" : "Cash Collected"} value={fmt(d?.cashCollected ?? 0)} positive={true} />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
