import { useState } from "react";
import { useLanguage } from "@/lib/LanguageContext";
import {
  useGetSalesReport, useGetOrdersByStatus, useGetOrdersByProvince, useGetTopProducts,
  useGetExpensesByCategory, useGetProfitReport, useGetInventoryValue,
  getGetSalesReportQueryKey, getGetOrdersByStatusQueryKey, getGetOrdersByProvinceQueryKey,
  getGetTopProductsQueryKey, getGetExpensesByCategoryQueryKey, getGetProfitReportQueryKey, getGetInventoryValueQueryKey,
} from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from "recharts";

const TABS = ["sales", "profit", "orders", "products", "expenses", "inventory"];
const STATUS_COLORS: Record<string, string> = { pending: "#f59e0b", confirmed: "#3b82f6", shipped: "#6366f1", delivered: "#10b981", returned: "#f97316", cancelled: "#ef4444" };
const PIE_COLORS = ["#0ea5e9", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#f97316", "#06b6d4"];

function fmt(n: number) { return `EGP ${n.toLocaleString("en-EG", { maximumFractionDigits: 0 })}`; }

export default function ReportsPage() {
  const { t, lang } = useLanguage();
  const [activeTab, setActiveTab] = useState("sales");

  const tabLabels: Record<string, string> = {
    sales: lang === "ar" ? "المبيعات" : "Sales",
    profit: lang === "ar" ? "الأرباح" : "Profit",
    orders: lang === "ar" ? "الطلبات" : "Orders",
    products: lang === "ar" ? "المنتجات" : "Products",
    expenses: lang === "ar" ? "المصروفات" : "Expenses",
    inventory: lang === "ar" ? "المخزون" : "Inventory",
  };

  const salesReport = useGetSalesReport({ groupBy: "month" }, { query: { queryKey: getGetSalesReportQueryKey({ groupBy: "month" }) } });
  const ordersByStatus = useGetOrdersByStatus({ query: { queryKey: getGetOrdersByStatusQueryKey() } });
  const ordersByProvince = useGetOrdersByProvince({ query: { queryKey: getGetOrdersByProvinceQueryKey() } });
  const topProducts = useGetTopProducts({ query: { queryKey: getGetTopProductsQueryKey() } });
  const expensesByCategory = useGetExpensesByCategory({}, { query: { queryKey: getGetExpensesByCategoryQueryKey() } });
  const profitReport = useGetProfitReport({}, { query: { queryKey: getGetProfitReportQueryKey() } });
  const inventoryValue = useGetInventoryValue({ query: { queryKey: getGetInventoryValueQueryKey() } });

  const salesData = (salesReport.data ?? []).map(r => ({ name: r.period, revenue: r.revenue, profit: r.grossProfit }));
  const statusData = (ordersByStatus.data ?? []).map(r => ({ name: lang === "ar" ? t(r.status as any) : r.status, value: r.count, fill: STATUS_COLORS[r.status] ?? "#94a3b8" }));
  const provinceData = (ordersByProvince.data ?? []).sort((a, b) => b.count - a.count).slice(0, 10).map(r => ({ name: r.province, count: r.count }));
  const topProductsData = (topProducts.data ?? []).slice(0, 8).map(r => ({ name: lang === "ar" ? r.productNameAr : r.productNameEn, sold: r.totalSold, revenue: r.totalRevenue }));
  const expData = (expensesByCategory.data ?? []).map((r, i) => ({ name: r.category, value: r.total, fill: PIE_COLORS[i % PIE_COLORS.length] }));

  const p = profitReport.data;

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold">{t("reports")}</h1>
      <div className="flex flex-wrap gap-2 border-b pb-3">
        {TABS.map(tab => (
          <button key={tab} onClick={() => setActiveTab(tab)}
            className={`px-4 py-1.5 rounded-full text-sm font-medium transition-colors ${activeTab === tab ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}>
            {tabLabels[tab]}
          </button>
        ))}
      </div>

      {activeTab === "sales" && (
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-base">{lang === "ar" ? "المبيعات الشهرية" : "Monthly Sales"}</CardTitle></CardHeader>
          <CardContent>
            {salesReport.isLoading ? <Skeleton className="h-[300px]" /> : salesData.length === 0 ? (
              <p className="text-center py-20 text-muted-foreground">{lang === "ar" ? "لا توجد بيانات" : "No data"}</p>
            ) : (
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={salesData}>
                  <XAxis dataKey="name" stroke="#888" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis stroke="#888" fontSize={12} tickLine={false} axisLine={false} tickFormatter={v => `${Math.round(v / 1000)}k`} />
                  <Tooltip formatter={(v: number) => fmt(v)} />
                  <Legend />
                  <Bar dataKey="revenue" name={lang === "ar" ? "الإيراد" : "Revenue"} fill="hsl(196 80% 35%)" radius={[3, 3, 0, 0]} />
                  <Bar dataKey="profit" name={lang === "ar" ? "الربح" : "Profit"} fill="hsl(196 60% 65%)" radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      )}

      {activeTab === "profit" && (
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          {profitReport.isLoading ? Array.from({ length: 6 }).map((_, i) => <Card key={i}><CardContent className="p-4"><Skeleton className="h-16" /></CardContent></Card>) : p && [
            { label: lang === "ar" ? "الإيراد" : "Revenue", value: fmt(p.revenue), color: "text-green-600" },
            { label: lang === "ar" ? "تكلفة البضاعة" : "COGS", value: fmt(p.cogs), color: "text-destructive" },
            { label: lang === "ar" ? "إجمالي الربح" : "Gross Profit", value: fmt(p.grossProfit), color: "text-primary" },
            { label: lang === "ar" ? "هامش الربح" : "Gross Margin", value: `${(p.grossMargin * 100).toFixed(1)}%`, color: "text-primary" },
            { label: lang === "ar" ? "مصروفات تشغيل" : "Op. Expenses", value: fmt(p.operatingExpenses), color: "text-destructive" },
            { label: lang === "ar" ? "صافي الربح" : "Net Profit", value: fmt(p.netProfit), color: p.netProfit >= 0 ? "text-green-600" : "text-destructive" },
            { label: lang === "ar" ? "شحن العملاء" : "Shipping Collected", value: fmt(p.shippingCollected), color: "text-green-600" },
            { label: lang === "ar" ? "تكلفة الشحن الفعلية" : "Actual Shipping", value: fmt(p.actualShippingCost), color: "text-destructive" },
            { label: lang === "ar" ? "ربح الشحن" : "Shipping P&L", value: fmt(p.shippingProfitLoss), color: p.shippingProfitLoss >= 0 ? "text-green-600" : "text-destructive" },
          ].map(item => (
            <Card key={item.label}><CardContent className="p-4"><p className="text-xs text-muted-foreground">{item.label}</p><p className={`text-xl font-bold ${item.color}`}>{item.value}</p></CardContent></Card>
          ))}
        </div>
      )}

      {activeTab === "orders" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-base">{lang === "ar" ? "حسب الحالة" : "By Status"}</CardTitle></CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={280}>
                <PieChart>
                  <Pie data={statusData} cx="50%" cy="50%" innerRadius={60} outerRadius={90} paddingAngle={3} dataKey="value">
                    {statusData.map((e, i) => <Cell key={i} fill={e.fill} />)}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-base">{lang === "ar" ? "حسب المحافظة" : "By Province"}</CardTitle></CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={provinceData} layout="vertical">
                  <XAxis type="number" stroke="#888" fontSize={11} tickLine={false} axisLine={false} />
                  <YAxis type="category" dataKey="name" stroke="#888" fontSize={10} tickLine={false} axisLine={false} width={90} />
                  <Tooltip />
                  <Bar dataKey="count" name={lang === "ar" ? "الطلبات" : "Orders"} fill="hsl(196 80% 35%)" radius={[0, 3, 3, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>
      )}

      {activeTab === "products" && (
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-base">{lang === "ar" ? "أكثر المنتجات مبيعاً" : "Top Products"}</CardTitle></CardHeader>
          <CardContent>
            {topProducts.isLoading ? <Skeleton className="h-[300px]" /> : (
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={topProductsData} layout="vertical">
                  <XAxis type="number" stroke="#888" fontSize={11} tickLine={false} axisLine={false} />
                  <YAxis type="category" dataKey="name" stroke="#888" fontSize={10} tickLine={false} axisLine={false} width={130} />
                  <Tooltip formatter={(v: number, n: string) => n === "revenue" ? fmt(v) : v} />
                  <Legend />
                  <Bar dataKey="sold" name={lang === "ar" ? "الكميات" : "Units Sold"} fill="hsl(196 80% 35%)" radius={[0, 3, 3, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      )}

      {activeTab === "expenses" && (
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-base">{lang === "ar" ? "المصروفات حسب الفئة" : "Expenses by Category"}</CardTitle></CardHeader>
          <CardContent>
            {expensesByCategory.isLoading ? <Skeleton className="h-[300px]" /> : expData.length === 0 ? (
              <p className="text-center py-20 text-muted-foreground">{lang === "ar" ? "لا توجد بيانات" : "No data"}</p>
            ) : (
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie data={expData} cx="50%" cy="50%" outerRadius={100} dataKey="value" label={({ name, value }) => `${name}: ${value.toLocaleString()}`} labelLine={false}>
                    {expData.map((e, i) => <Cell key={i} fill={e.fill} />)}
                  </Pie>
                  <Tooltip formatter={(v: number) => fmt(v)} />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      )}

      {activeTab === "inventory" && (
        <div className="space-y-4">
          {inventoryValue.isLoading ? <Skeleton className="h-24" /> : inventoryValue.data && (
            <div className="grid grid-cols-3 gap-4">
              <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">{lang === "ar" ? "القيمة الإجمالية" : "Total Value"}</p><p className="text-xl font-bold text-primary">{fmt(inventoryValue.data.totalValue)}</p></CardContent></Card>
              <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">{lang === "ar" ? "عدد الأصناف" : "Items"}</p><p className="text-xl font-bold">{inventoryValue.data.totalItems}</p></CardContent></Card>
              <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">{lang === "ar" ? "إجمالي الوحدات" : "Total Units"}</p><p className="text-xl font-bold">{inventoryValue.data.totalUnits}</p></CardContent></Card>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
