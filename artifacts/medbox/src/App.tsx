import { Switch, Route, Router as WouterRouter, Redirect } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "sonner";
import { AuthProvider, useAuth } from "@/lib/AuthContext";
import { LanguageProvider } from "@/lib/LanguageContext";
import AppLayout from "@/components/AppLayout";
import LoginPage from "@/pages/LoginPage";
import DashboardPage from "@/pages/DashboardPage";
import OrdersPage from "@/pages/OrdersPage";
import NewOrderPage from "@/pages/NewOrderPage";
import OrderDetailPage from "@/pages/OrderDetailPage";
import CustomersPage from "@/pages/CustomersPage";
import ProductsPage from "@/pages/ProductsPage";
import InventoryPage from "@/pages/InventoryPage";
import InventoryMovementsPage from "@/pages/InventoryMovementsPage";
import PurchasesPage from "@/pages/PurchasesPage";
import ManufacturingPage from "@/pages/ManufacturingPage";
import ExpensesPage from "@/pages/ExpensesPage";
import PaymentsPage from "@/pages/PaymentsPage";
import ReportsPage from "@/pages/ReportsPage";
import AccountingPage from "@/pages/AccountingPage";
import ShippingPage from "@/pages/ShippingPage";
import SettingsPage from "@/pages/SettingsPage";
import UsersPage from "@/pages/UsersPage";
import NotFound from "@/pages/not-found";

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1, staleTime: 30000 } },
});

function AdminRoute({ component: Component }: { component: () => React.ReactElement }) {
  const { isAdmin } = useAuth();
  if (!isAdmin) return <Redirect to="/" />;
  return <Component />;
}

function Router() {
  const { user } = useAuth();

  if (!user) {
    return (
      <Switch>
        <Route path="/login" component={LoginPage} />
        <Route component={() => <Redirect to="/login" />} />
      </Switch>
    );
  }

  return (
    <AppLayout>
      <Switch>
        <Route path="/" component={DashboardPage} />
        <Route path="/dashboard" component={DashboardPage} />
        <Route path="/orders/new" component={NewOrderPage} />
        <Route path="/orders/:id" component={OrderDetailPage} />
        <Route path="/orders" component={OrdersPage} />
        <Route path="/customers" component={CustomersPage} />
        <Route path="/products" component={() => <AdminRoute component={ProductsPage} />} />
        <Route path="/inventory/movements" component={() => <AdminRoute component={InventoryMovementsPage} />} />
        <Route path="/inventory" component={() => <AdminRoute component={InventoryPage} />} />
        <Route path="/purchases" component={() => <AdminRoute component={PurchasesPage} />} />
        <Route path="/manufacturing" component={() => <AdminRoute component={ManufacturingPage} />} />
        <Route path="/expenses" component={() => <AdminRoute component={ExpensesPage} />} />
        <Route path="/payments" component={() => <AdminRoute component={PaymentsPage} />} />
        <Route path="/reports" component={() => <AdminRoute component={ReportsPage} />} />
        <Route path="/accounting" component={() => <AdminRoute component={AccountingPage} />} />
        <Route path="/shipping" component={() => <AdminRoute component={ShippingPage} />} />
        <Route path="/shipping-rules" component={() => <AdminRoute component={ShippingPage} />} />
        <Route path="/settings" component={() => <AdminRoute component={SettingsPage} />} />
        <Route path="/users" component={() => <AdminRoute component={UsersPage} />} />
        <Route component={NotFound} />
      </Switch>
    </AppLayout>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <LanguageProvider>
        <AuthProvider>
          <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
            <Router />
          </WouterRouter>
          <Toaster position="top-center" richColors />
        </AuthProvider>
      </LanguageProvider>
    </QueryClientProvider>
  );
}

export default App;
