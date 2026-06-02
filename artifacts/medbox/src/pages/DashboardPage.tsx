import { useLanguage } from "@/lib/LanguageContext";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from "recharts";
import {
  useGetDashboardSummary,
  useGetSalesReport,
  useGetOrdersByStatus,
  useGetTopProducts,
  useGetLowStock,
  getGetDashboardSummaryQueryKey,
  getGetSalesReportQueryKey,
  getGetOrdersByStatusQueryKey,
  getGetTopProductsQueryKey,
  getGetLowStockQueryKey,
} from "@workspace/api-client-react";
import { TrendingUp, ShoppingCart, DollarSign, Boxes, AlertTriangle, Factory } from "lucide-react";

const STATUS_COLORS: Record<string, string> = {
  pending: "#f59e0b",
  confirmed: "#3b82f6",
  shipped: "#6366f1",
  delivered: "#10b981",
  returned: "#f97316",
  cancelled: "#ef4444",
};

function KpiCard({ title, value, icon: Icon, color, isLoading }: { title: string; value: string; icon: any; color: string; isLoading: boolean }) {
  return (
    <Card>
      <CardContent className="p-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-muted-foreground mb-1">{title}</p>
            {isLoading ? <Skeleton className="h-8 w-28" /> : <p className={`text-2xl font-bold ${color}`}>{value}</p>}
          </div>
          <div className={`p-3 rounded-full bg-muted`}>
            <Icon className={`h-5 w-5 ${color}`} />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function fmt(n: number) {
  return `EGP ${n.toLocaleString("en-EG", { maximumFractionDigits: 0 })}`;
}

export default function DashboardPage() {
  const { t, lang } = useLanguage();

  const summary = useGetDashboardSummary({ query: { queryKey: getGetDashboardSummaryQueryKey() } });
  const salesReport = useGetSalesReport({ groupBy: "month" }, { query: { queryKey: getGetSalesReportQueryKey({ groupBy: "month" }) } });
  const ordersByStatus = useGetOrdersByStatus({ query: { queryKey: getGetOrdersByStatusQueryKey() } });
  const topProducts = useGetTopProducts({ query: { queryKey: getGetTopProductsQueryKey() } });
  const lowStock = useGetLowStock({ query: { queryKey: getGetLowStockQueryKey() } });

  const d = summary.data;
  const isLoading = summary.isLoading;

  const salesData = (salesReport.data ?? []).map(r => ({
    name: r.period,
    revenue: r.revenue,
    profit: r.grossProfit,
  }));

  const statusData = (ordersByStatus.data ?? []).map(r => ({
    name: lang === "ar" ? t(r.status as any) : r.status,
    value: r.count,
    fill: STATUS_COLORS[r.status] ?? "#94a3b8",
  }));

  const topProductsData = (topProducts.data ?? []).slice(0, 6).map(r => ({
    name: lang === "ar" ? r.productNameAr : r.productNameEn,
    sold: r.totalSold,
  }));

  return (
    <div className="space-y-6" data-testid="dashboard">
      <h1 className="text-2xl font-bold tracking-tight">{t("dashboard")}</h1>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <KpiCard title={t("revenue")} value={fmt(d?.totalRevenue ?? 0)} icon={DollarSign} color="text-green-600" isLoading={isLoading} />
        <KpiCard title={t("total_orders")} value={String(d?.totalOrders ?? 0)} icon={ShoppingCart} color="text-blue-600" isLoading={isLoading} />
        <KpiCard title={t("net_profit")} value={fmt(d?.netProfit ?? 0)} icon={TrendingUp} color="text-purple-600" isLoading={isLoading} />
        <KpiCard title={t("inventory_value")} value={fmt(d?.inventoryValue ?? 0)} icon={Boxes} color="text-primary" isLoading={isLoading} />
        <KpiCard title={t("factory_debt")} value={fmt(d?.factoryDebt ?? 0)} icon={Factory} color="text-amber-600" isLoading={isLoading} />
        <KpiCard title={t("low_stock")} value={String(lowStock.data?.length ?? 0)} icon={AlertTriangle} color="text-destructive" isLoading={lowStock.isLoading} />
      </div>

      {/* Order Status Summary */}
      {!isLoading && d && (
        <div className="grid grid-cols-3 md:grid-cols-6 gap-3">
          {[
            { key: "pending", count: d.pendingOrders, bg: "bg-amber-50 border-amber-200", text: "text-amber-700" },
            { key: "shipped", count: d.shippedOrders, bg: "bg-indigo-50 border-indigo-200", text: "text-indigo-700" },
            { key: "delivered", count: d.deliveredOrders, bg: "bg-green-50 border-green-200", text: "text-green-700" },
            { key: "returned", count: d.returnedOrders, bg: "bg-orange-50 border-orange-200", text: "text-orange-700" },
          ].map(s => (
            <div key={s.key} className={`rounded-lg border p-3 ${s.bg}`}>
              <p className={`text-xs font-medium ${s.text}`}>{t(s.key as any)}</p>
              <p className={`text-xl font-bold ${s.text}`}>{s.count}</p>
            </div>
          ))}
        </div>
      )}

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">{t("revenue")} / {t("gross_profit")}</CardTitle>
          </CardHeader>
          <CardContent>
            {salesReport.isLoading ? <Skeleton className="h-[260px]" /> : (
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={salesData} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
                  <XAxis dataKey="name" stroke="#888" fontSize={11} tickLine={false} axisLine={false} />
                  <YAxis stroke="#888" fontSize={11} tickLine={false} axisLine={false} tickFormatter={v => `${Math.round(v / 1000)}k`} />
                  <Tooltip formatter={(v: number) => fmt(v)} />
                  <Legend />
                  <Bar dataKey="revenue" name={lang === "ar" ? "الإيراد" : "Revenue"} fill="hsl(196 80% 35%)" radius={[3, 3, 0, 0]} />
                  <Bar dataKey="profit" name={lang === "ar" ? "الربح" : "Profit"} fill="hsl(196 60% 65%)" radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">{t("orders")} {lang === "ar" ? "حسب الحالة" : "by Status"}</CardTitle>
          </CardHeader>
          <CardContent>
            {ordersByStatus.isLoading ? <Skeleton className="h-[260px]" /> : (
              <ResponsiveContainer width="100%" height={260}>
                <PieChart>
                  <Pie data={statusData} cx="50%" cy="50%" innerRadius={55} outerRadius={80} paddingAngle={3} dataKey="value">
                    {statusData.map((entry, i) => <Cell key={i} fill={entry.fill} />)}
                  </Pie>
                  <Tooltip />
                  <Legend formatter={(v) => <span className="text-xs">{v}</span>} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">{lang === "ar" ? "أكثر المنتجات مبيعاً" : "Top Products"}</CardTitle>
          </CardHeader>
          <CardContent>
            {topProducts.isLoading ? <Skeleton className="h-[220px]" /> : (
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={topProductsData} layout="vertical" margin={{ top: 0, right: 10, left: 10, bottom: 0 }}>
                  <XAxis type="number" stroke="#888" fontSize={11} tickLine={false} axisLine={false} />
                  <YAxis type="category" dataKey="name" stroke="#888" fontSize={10} tickLine={false} axisLine={false} width={100} />
                  <Tooltip />
                  <Bar dataKey="sold" name={lang === "ar" ? "المباع" : "Sold"} fill="hsl(196 80% 35%)" radius={[0, 3, 3, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base text-destructive">{t("low_stock")}</CardTitle>
          </CardHeader>
          <CardContent>
            {lowStock.isLoading ? <Skeleton className="h-[220px]" /> : (
              <div className="space-y-2 max-h-[220px] overflow-y-auto">
                {(lowStock.data ?? []).length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-8">{lang === "ar" ? "لا توجد نواقص" : "No low stock items"}</p>
                ) : (lowStock.data ?? []).map(item => (
                  <div key={item.id} className="flex items-center justify-between py-1.5 border-b last:border-0">
                    <div>
                      <p className="text-sm font-medium">{lang === "ar" ? item.productNameAr : item.productNameEn}</p>
                      <p className="text-xs text-muted-foreground">{item.color} — {item.size}</p>
                    </div>
                    <Badge variant="destructive" className="text-xs">{item.quantity}</Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
