import { useState } from "react";
import { useLanguage } from "@/lib/LanguageContext";
import { useListUsers, useCreateUser, useUpdateUser, getListUsersQueryKey } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Plus, Pencil } from "lucide-react";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";

interface UserForm { username: string; password: string; role: string; nameAr: string; nameEn: string; isActive: boolean; }
const EMPTY: UserForm = { username: "", password: "", role: "employee", nameAr: "", nameEn: "", isActive: true };

export default function UsersPage() {
  const { t, lang } = useLanguage();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [form, setForm] = useState<UserForm>(EMPTY);

  const { data: users, isLoading } = useListUsers({ query: { queryKey: getListUsersQueryKey() } });
  const createUser = useCreateUser();
  const updateUser = useUpdateUser();

  function openCreate() { setEditId(null); setForm(EMPTY); setOpen(true); }
  function openEdit(u: any) {
    setEditId(u.id);
    setForm({ username: u.username, password: "", role: u.role, nameAr: u.nameAr, nameEn: u.nameEn, isActive: u.isActive });
    setOpen(true);
  }

  async function handleSave() {
    try {
      if (editId) {
        const data: any = { role: form.role, nameAr: form.nameAr, nameEn: form.nameEn, isActive: form.isActive };
        if (form.password) data.password = form.password;
        await updateUser.mutateAsync({ id: editId, data });
      } else {
        if (!form.username || !form.password || !form.nameAr || !form.nameEn) { toast.error(lang === "ar" ? "يرجى ملء جميع الحقول" : "Fill all fields"); return; }
        await createUser.mutateAsync({ data: { ...form, role: form.role as any } });
      }
      qc.invalidateQueries({ queryKey: getListUsersQueryKey() });
      toast.success(lang === "ar" ? "تم الحفظ" : "Saved");
      setOpen(false);
    } catch (e: any) { toast.error(e?.data?.error ?? "Error"); }
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">{t("users")}</h1>
        <Button onClick={openCreate}><Plus className="me-2 h-4 w-4" />{t("create")}</Button>
      </div>
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{lang === "ar" ? "اسم المستخدم" : "Username"}</TableHead>
              <TableHead>{t("name_ar")}</TableHead>
              <TableHead>{t("name_en")}</TableHead>
              <TableHead>{lang === "ar" ? "الدور" : "Role"}</TableHead>
              <TableHead>{lang === "ar" ? "الحالة" : "Status"}</TableHead>
              <TableHead className="w-16"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? Array.from({ length: 3 }).map((_, i) => (
              <TableRow key={i}>{Array.from({ length: 6 }).map((_, j) => <TableCell key={j}><Skeleton className="h-4" /></TableCell>)}</TableRow>
            )) : (users ?? []).map(u => (
              <TableRow key={u.id} data-testid={`row-user-${u.id}`}>
                <TableCell className="font-mono text-sm font-medium">{u.username}</TableCell>
                <TableCell>{u.nameAr}</TableCell>
                <TableCell>{u.nameEn}</TableCell>
                <TableCell>
                  <Badge variant={u.role === "admin" ? "default" : "secondary"} className="text-xs">{t(u.role as any)}</Badge>
                </TableCell>
                <TableCell>
                  <Badge variant={u.isActive ? "default" : "secondary"} className="text-xs">{u.isActive ? t("active") : t("inactive")}</Badge>
                </TableCell>
                <TableCell>
                  <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEdit(u)}><Pencil className="h-3.5 w-3.5" /></Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>{editId ? t("edit") : t("create")} {lang === "ar" ? "مستخدم" : "User"}</DialogTitle></DialogHeader>
          <div className="space-y-4 py-2">
            {!editId && <div className="space-y-1.5"><Label>{lang === "ar" ? "اسم المستخدم" : "Username"}</Label><Input value={form.username} onChange={e => setForm(f => ({ ...f, username: e.target.value }))} /></div>}
            <div className="space-y-1.5"><Label>{t("password")} {editId ? `(${lang === "ar" ? "اتركه فارغاً لعدم التغيير" : "leave blank to keep"})` : "*"}</Label><Input type="password" value={form.password} onChange={e => setForm(f => ({ ...f, password: e.target.value }))} /></div>
            <div className="space-y-1.5"><Label>{t("name_ar")}</Label><Input value={form.nameAr} onChange={e => setForm(f => ({ ...f, nameAr: e.target.value }))} /></div>
            <div className="space-y-1.5"><Label>{t("name_en")}</Label><Input value={form.nameEn} onChange={e => setForm(f => ({ ...f, nameEn: e.target.value }))} /></div>
            <div className="space-y-1.5"><Label>{lang === "ar" ? "الدور" : "Role"}</Label>
              <Select value={form.role} onValueChange={v => setForm(f => ({ ...f, role: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="admin">{t("admin")}</SelectItem>
                  <SelectItem value="employee">{t("employee")}</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {editId && <div className="flex items-center gap-2"><Switch checked={form.isActive} onCheckedChange={v => setForm(f => ({ ...f, isActive: v }))} /><Label>{t("active")}</Label></div>}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>{t("cancel")}</Button>
            <Button onClick={handleSave} disabled={createUser.isPending || updateUser.isPending}>{t("save")}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
