import { useState, useEffect } from "react";
import { useLanguage } from "@/lib/LanguageContext";
import { useGetSettings, useUpdateSettings, getGetSettingsQueryKey } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";

export default function SettingsPage() {
  const { t, lang } = useLanguage();
  const qc = useQueryClient();
  const { data: settings, isLoading } = useGetSettings({ query: { queryKey: getGetSettingsQueryKey() } });
  const updateSettings = useUpdateSettings();

  const [companyNameAr, setCompanyNameAr] = useState("");
  const [companyNameEn, setCompanyNameEn] = useState("");
  const [defaultLanguage, setDefaultLanguage] = useState("ar");

  useEffect(() => {
    if (settings) {
      setCompanyNameAr(settings.companyNameAr);
      setCompanyNameEn(settings.companyNameEn);
      setDefaultLanguage(settings.defaultLanguage);
    }
  }, [settings]);

  async function handleSave() {
    try {
      await updateSettings.mutateAsync({ data: { companyNameAr, companyNameEn, defaultLanguage: defaultLanguage as any } });
      qc.invalidateQueries({ queryKey: getGetSettingsQueryKey() });
      toast.success(lang === "ar" ? "تم الحفظ" : "Settings saved");
    } catch (e: any) { toast.error(e?.data?.error ?? "Error"); }
  }

  if (isLoading) return <div className="space-y-4 max-w-lg">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-12" />)}</div>;

  return (
    <div className="max-w-lg mx-auto space-y-6">
      <h1 className="text-2xl font-bold">{t("settings")}</h1>
      <Card>
        <CardHeader className="pb-3"><CardTitle className="text-base">{lang === "ar" ? "إعدادات الشركة" : "Company Settings"}</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-1.5">
            <Label>{lang === "ar" ? "اسم الشركة (عربي)" : "Company Name (AR)"}</Label>
            <Input value={companyNameAr} onChange={e => setCompanyNameAr(e.target.value)} data-testid="input-company-ar" />
          </div>
          <div className="space-y-1.5">
            <Label>{lang === "ar" ? "اسم الشركة (إنجليزي)" : "Company Name (EN)"}</Label>
            <Input value={companyNameEn} onChange={e => setCompanyNameEn(e.target.value)} data-testid="input-company-en" />
          </div>
          <div className="space-y-1.5">
            <Label>{lang === "ar" ? "اللغة الافتراضية" : "Default Language"}</Label>
            <Select value={defaultLanguage} onValueChange={setDefaultLanguage}>
              <SelectTrigger data-testid="select-language"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="ar">العربية</SelectItem>
                <SelectItem value="en">English</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <Button onClick={handleSave} disabled={updateSettings.isPending} data-testid="btn-save-settings">
            {updateSettings.isPending ? (lang === "ar" ? "جاري الحفظ..." : "Saving...") : t("save")}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
