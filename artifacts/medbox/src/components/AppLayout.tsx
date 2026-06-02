import React from "react";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/lib/AuthContext";
import { useLanguage } from "@/lib/LanguageContext";
import {
  LayoutDashboard,
  ShoppingCart,
  Users,
  Package,
  Boxes,
  ShoppingBag,
  Factory,
  Receipt,
  CreditCard,
  BarChart3,
  Calculator,
  Truck,
  Settings,
  UserCog,
  Menu,
  LogOut
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";

interface AppLayoutProps {
  children: React.ReactNode;
}

export default function AppLayout({ children }: AppLayoutProps) {
  const { user, logout, isAdmin } = useAuth();
  const { lang, setLang, t } = useLanguage();
  const [location] = useLocation();

  const toggleLanguage = () => {
    setLang(lang === "ar" ? "en" : "ar");
  };

  const adminMenu = [
    { name: t("dashboard"), path: "/dashboard", icon: LayoutDashboard },
    { name: t("orders"), path: "/orders", icon: ShoppingCart },
    { name: t("customers"), path: "/customers", icon: Users },
    { name: t("products"), path: "/products", icon: Package },
    { name: t("inventory"), path: "/inventory", icon: Boxes },
    { name: t("purchases"), path: "/purchases", icon: ShoppingBag },
    { name: t("manufacturing"), path: "/manufacturing", icon: Factory },
    { name: t("expenses"), path: "/expenses", icon: Receipt },
    { name: t("payments"), path: "/payments", icon: CreditCard },
    { name: t("reports"), path: "/reports", icon: BarChart3 },
    { name: t("accounting"), path: "/accounting", icon: Calculator },
    { name: t("shipping_rules"), path: "/shipping-rules", icon: Truck },
    { name: t("settings"), path: "/settings", icon: Settings },
    { name: t("users"), path: "/users", icon: UserCog },
  ];

  const employeeMenu = [
    { name: t("orders"), path: "/orders", icon: ShoppingCart },
    { name: t("new_order"), path: "/orders/new", icon: ShoppingCart },
    { name: t("customers"), path: "/customers", icon: Users },
  ];

  const menuItems = isAdmin ? adminMenu : employeeMenu;

  const SidebarContent = () => (
    <div className="flex h-full flex-col bg-sidebar text-sidebar-foreground border-r border-sidebar-border">
      <div className="flex h-16 items-center px-4 py-4 border-b border-sidebar-border">
        <h1 className="text-xl font-bold text-sidebar-primary tracking-wide">
          {t("app_name")}
        </h1>
      </div>
      <div className="flex-1 overflow-y-auto py-4">
        <nav className="space-y-1 px-2">
          {menuItems.map((item) => {
            const isActive = location === item.path || (location.startsWith(item.path) && item.path !== "/");
            return (
              <Link key={item.path} href={item.path}>
                <div
                  className={`group flex items-center rounded-md px-3 py-2 text-sm font-medium hover:bg-sidebar-accent hover:text-sidebar-accent-foreground cursor-pointer ${
                    isActive ? "bg-sidebar-accent text-sidebar-accent-foreground" : ""
                  }`}
                >
                  <item.icon
                    className={`me-3 h-5 w-5 flex-shrink-0 ${
                      isActive ? "text-sidebar-primary" : "text-sidebar-foreground/70 group-hover:text-sidebar-foreground"
                    }`}
                  />
                  {item.name}
                </div>
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-background text-foreground" dir={lang === "ar" ? "rtl" : "ltr"}>
      {/* Desktop Sidebar */}
      <div className="hidden md:flex md:w-64 md:flex-col md:fixed md:inset-y-0 z-20">
        <SidebarContent />
      </div>

      <div className="flex flex-1 flex-col md:ps-64">
        {/* Top Header */}
        <header className="sticky top-0 z-10 flex h-16 flex-shrink-0 items-center gap-x-4 border-b bg-card px-4 shadow-sm sm:gap-x-6 sm:px-6 lg:px-8">
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="md:hidden">
                <Menu className="h-5 w-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side={lang === "ar" ? "right" : "left"} className="p-0 w-64 border-none">
              <SidebarContent />
            </SheetContent>
          </Sheet>

          <div className="flex flex-1 gap-x-4 self-stretch lg:gap-x-6">
            <div className="flex flex-1"></div>
            <div className="flex items-center gap-x-4 lg:gap-x-6">
              <Button variant="outline" size="sm" onClick={toggleLanguage}>
                {lang === "ar" ? "English" : "عربي"}
              </Button>

              <div className="flex items-center gap-2">
                <span className="text-sm font-medium">
                  {lang === "ar" ? user?.nameAr : user?.nameEn}
                </span>
                <span className="inline-flex items-center rounded-md bg-primary/10 px-2 py-1 text-xs font-medium text-primary ring-1 ring-inset ring-primary/20">
                  {user?.role === "admin" ? t("admin") : t("employee")}
                </span>
              </div>
              <Button variant="ghost" size="icon" onClick={logout}>
                <LogOut className="h-5 w-5" />
              </Button>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1">
          <div className="py-6 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}