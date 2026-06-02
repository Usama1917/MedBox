import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { useLanguage } from "@/lib/LanguageContext";
import { useAuth } from "@/lib/AuthContext";
import {
  useListProducts, useListCustomers, useListShippingRules, useCreateOrder, useCreateCustomer,
  getListOrdersQueryKey, getListCustomersQueryKey,
} from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";

export default function NewOrderPage() {
  const { t, lang } = useLanguage();
  const { isAdmin } = useAuth();
  const [, setLocation] = useLocation();
  const qc = useQueryClient();

  const [phone1, setPhone1] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [phone2, setPhone2] = useState("");
  const [province, setProvince] = useState("");
  const [address, setAddress] = useState("");
  const [isExistingCustomer, setIsExistingCustomer] = useState<boolean | null>(null);
  const [existingCustomerId, setExistingCustomerId] = useState<number | null>(null);
  const [phoneSearchValue, setPhoneSearchValue] = useState("");

  const [selectedProductId, setSelectedProductId] = useState<number | null>(null);
  const [selectedColor, setSelectedColor] = useState("");
  const [selectedSize, setSelectedSize] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [sellingPrice, setSellingPrice] = useState(0);
  const [productCost, setProductCost] = useState(0);
  const [actualShippingCost, setActualShippingCost] = useState(0);
  const [customerShippingPrice, setCustomerShippingPrice] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [notes, setNotes] = useState("");

  const { data: products } = useListProducts();
  const { data: shippingRules } = useListShippingRules();
  const { data: foundCustomers } = useListCustomers(
    { phone: phoneSearchValue },
    { query: { enabled: phoneSearchValue.length >= 10, queryKey: getListCustomersQueryKey({ phone: phoneSearchValue }) } }
  );

  const createOrder = useCreateOrder();
  const createCustomer = useCreateCustomer();

  const activeProducts = (products ?? []).filter(p => p.isActive);
  const selectedProduct = activeProducts.find(p => p.id === selectedProductId) ?? null;

  useEffect(() => {
    if (phoneSearchValue.length >= 10 && foundCustomers !== undefined) {
      if (foundCustomers.length > 0) {
        const c = foundCustomers[0];
        setCustomerName(c.name);
        setPhone2(c.phone2 ?? "");
        setProvince(c.province);
        setAddress(c.address ?? "");
        setIsExistingCustomer(true);
        setExistingCustomerId(c.id);
      } else {
        setIsExistingCustomer(false);
        setExistingCustomerId(null);
      }
    }
  }, [foundCustomers, phoneSearchValue]);

  function onProductChange(idStr: string) {
    const id = parseInt(idStr, 10);
    setSelectedProductId(id);
    setSelectedColor("");
    setSelectedSize("");
    const p = activeProducts.find(x => x.id === id);
    if (p) {
      setSellingPrice(p.defaultSellingPrice);
      setProductCost(p.defaultCost);
    }
  }

  function onSizeChange(size: string) {
    setSelectedSize(size);
    if (!selectedProduct) return;
    try {
      const priceOverrides = selectedProduct.sizePriceOverrides ? JSON.parse(selectedProduct.sizePriceOverrides) : {};
      const costOverrides = selectedProduct.sizeCostOverrides ? JSON.parse(selectedProduct.sizeCostOverrides) : {};
      if (priceOverrides[size] !== undefined) setSellingPrice(parseFloat(priceOverrides[size]));
      else setSellingPrice(selectedProduct.defaultSellingPrice);
      if (isAdmin && costOverrides[size] !== undefined) setProductCost(parseFloat(costOverrides[size]));
      else if (isAdmin) setProductCost(selectedProduct.defaultCost);
    } catch { /* ignore parse errors */ }
  }

  function onProvinceChange(p: string) {
    setProvince(p);
    const rule = (shippingRules ?? []).find(r => r.province === p);
    if (rule) {
      setActualShippingCost(rule.actualCost);
      setCustomerShippingPrice(rule.customerPrice);
    }
  }

  const orderSummaryAr = selectedProduct
    ? `المنتج: ${selectedProduct.nameAr} - اللون: ${selectedColor} - المقاس: ${selectedSize} - السعر: ${sellingPrice} - الشحن: ${customerShippingPrice}`
    : "";
  const orderSummaryEn = selectedProduct
    ? `Product: ${selectedProduct.nameEn} - Color: ${selectedColor} - Size: ${selectedSize} - Price: ${sellingPrice} - Shipping: ${customerShippingPrice}`
    : "";

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedProductId || !selectedColor || !selectedSize || !province || !phone1 || !customerName) {
      toast.error(lang === "ar" ? "يرجى ملء جميع الحقول المطلوبة" : "Please fill all required fields");
      return;
    }

    try {
      let customerId = existingCustomerId;
      if (!customerId) {
        const newCustomer = await createCustomer.mutateAsync({ data: { name: customerName, phone1, phone2: phone2 || undefined, province, address: address || undefined } });
        customerId = newCustomer.id;
        qc.invalidateQueries({ queryKey: getListCustomersQueryKey() });
      }
      await createOrder.mutateAsync({
        data: {
          customerId,
          productId: selectedProductId,
          color: selectedColor,
          size: selectedSize,
          quantity,
          sellingPrice,
          productCost: isAdmin ? productCost : 0,
          customerShippingPrice,
          actualShippingCost,
          paymentMethod,
          province,
          address,
          orderDate: new Date().toISOString(),
          notes: notes || undefined,
        },
      });
      qc.invalidateQueries({ queryKey: getListOrdersQueryKey() });
      toast.success(lang === "ar" ? "تم إنشاء الطلب" : "Order created");
      setLocation("/orders");
    } catch (err: any) {
      toast.error(err?.data?.error ?? (lang === "ar" ? "حدث خطأ" : "Error creating order"));
    }
  }

  const selectedShippingRule = (shippingRules ?? []).find(r => r.province === province);

  return (
    <div className="max-w-3xl mx-auto space-y-6" data-testid="new-order-page">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => setLocation("/orders")}><ArrowLeft className="h-4 w-4" /></Button>
        <h1 className="text-2xl font-bold">{t("new_order")}</h1>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Customer Info */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              {lang === "ar" ? "بيانات العميل" : "Customer Info"}
              {isExistingCustomer !== null && (
                <Badge variant={isExistingCustomer ? "default" : "secondary"} className="text-xs">
                  {isExistingCustomer ? (lang === "ar" ? "عميل موجود" : "Existing") : (lang === "ar" ? "عميل جديد" : "New")}
                </Badge>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="phone1">{t("phone1")} *</Label>
                <Input
                  id="phone1" value={phone1} data-testid="input-phone1"
                  onChange={e => { setPhone1(e.target.value); if (e.target.value.length >= 10) setPhoneSearchValue(e.target.value); else { setPhoneSearchValue(""); setIsExistingCustomer(null); setExistingCustomerId(null); } }}
                  placeholder="01XXXXXXXXX" required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="phone2">{t("phone2")}</Label>
                <Input id="phone2" value={phone2} onChange={e => setPhone2(e.target.value)} data-testid="input-phone2" />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="name">{t("customer_name")} *</Label>
              <Input id="name" value={customerName} onChange={e => setCustomerName(e.target.value)} required data-testid="input-customer-name" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>{t("province")} *</Label>
                <Select value={province} onValueChange={onProvinceChange}>
                  <SelectTrigger data-testid="select-province"><SelectValue placeholder={lang === "ar" ? "اختر المحافظة" : "Select province"} /></SelectTrigger>
                  <SelectContent>
                    {(shippingRules ?? []).map(r => (
                      <SelectItem key={r.province} value={r.province}>
                        {lang === "ar" ? r.provinceAr : r.province}
                        {" "}<span className="text-muted-foreground text-xs">({r.customerPrice} EGP)</span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {selectedShippingRule && (
                  <p className="text-xs text-muted-foreground">{lang === "ar" ? "تكلفة الشحن الفعلية:" : "Actual cost:"} {selectedShippingRule.actualCost} EGP</p>
                )}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="address">{t("address")}</Label>
                <Input id="address" value={address} onChange={e => setAddress(e.target.value)} data-testid="input-address" />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Product Info */}
        <Card>
          <CardHeader className="pb-3"><CardTitle className="text-base">{lang === "ar" ? "بيانات المنتج" : "Product Info"}</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1.5">
              <Label>{t("product")} *</Label>
              <Select value={selectedProductId ? String(selectedProductId) : ""} onValueChange={onProductChange}>
                <SelectTrigger data-testid="select-product"><SelectValue placeholder={lang === "ar" ? "اختر المنتج" : "Select product"} /></SelectTrigger>
                <SelectContent>
                  {activeProducts.map(p => (
                    <SelectItem key={p.id} value={String(p.id)}>
                      {lang === "ar" ? p.nameAr : p.nameEn}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {selectedProduct && (
              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <Label>{t("color")} *</Label>
                  <Select value={selectedColor} onValueChange={setSelectedColor}>
                    <SelectTrigger data-testid="select-color"><SelectValue placeholder={lang === "ar" ? "اللون" : "Color"} /></SelectTrigger>
                    <SelectContent>{selectedProduct.colors.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>{t("size")} *</Label>
                  <Select value={selectedSize} onValueChange={onSizeChange}>
                    <SelectTrigger data-testid="select-size"><SelectValue placeholder={lang === "ar" ? "المقاس" : "Size"} /></SelectTrigger>
                    <SelectContent>{selectedProduct.sizes.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>{t("quantity")}</Label>
                  <Input type="number" min={1} value={quantity} onChange={e => setQuantity(parseInt(e.target.value, 10))} data-testid="input-quantity" />
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>{t("selling_price")} (EGP)</Label>
                <Input type="number" value={sellingPrice} onChange={e => setSellingPrice(parseFloat(e.target.value))} data-testid="input-selling-price" />
              </div>
              {isAdmin && (
                <div className="space-y-1.5">
                  <Label>{t("cost")} (EGP)</Label>
                  <Input type="number" value={productCost} onChange={e => setProductCost(parseFloat(e.target.value))} data-testid="input-product-cost" />
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>{t("shipping_cost")} - {lang === "ar" ? "للعميل" : "Customer"} (EGP)</Label>
                <Input type="number" value={customerShippingPrice} onChange={e => setCustomerShippingPrice(parseFloat(e.target.value))} data-testid="input-customer-shipping" />
              </div>
              {isAdmin && (
                <div className="space-y-1.5">
                  <Label>{t("actual_shipping")} (EGP)</Label>
                  <Input type="number" value={actualShippingCost} onChange={e => setActualShippingCost(parseFloat(e.target.value))} data-testid="input-actual-shipping" />
                </div>
              )}
            </div>

            <div className="space-y-1.5">
              <Label>{t("payment_method")}</Label>
              <Select value={paymentMethod} onValueChange={setPaymentMethod}>
                <SelectTrigger data-testid="select-payment"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="cash">{lang === "ar" ? "كاش" : "Cash"}</SelectItem>
                  <SelectItem value="instapay">InstaPay</SelectItem>
                  <SelectItem value="bank_transfer">{lang === "ar" ? "تحويل بنكي" : "Bank Transfer"}</SelectItem>
                  <SelectItem value="vodafone_cash">Vodafone Cash</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label>{t("notes")}</Label>
              <Textarea value={notes} onChange={e => setNotes(e.target.value)} data-testid="input-notes" rows={2} />
            </div>
          </CardContent>
        </Card>

        {/* Order Summary */}
        {orderSummaryAr && (
          <Card className="bg-muted/50">
            <CardHeader className="pb-2"><CardTitle className="text-sm">{lang === "ar" ? "ملخص الطلب" : "Order Summary"}</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              <p className="text-sm font-arabic text-right" dir="rtl">{orderSummaryAr}</p>
              <p className="text-sm" dir="ltr">{orderSummaryEn}</p>
              <div className="flex gap-4 pt-2 text-sm font-semibold">
                <span>{lang === "ar" ? "الإجمالي:" : "Total:"} {(sellingPrice * quantity + customerShippingPrice).toLocaleString()} EGP</span>
              </div>
            </CardContent>
          </Card>
        )}

        <div className="flex gap-3">
          <Button type="submit" disabled={createOrder.isPending || createCustomer.isPending} className="flex-1" data-testid="btn-submit-order">
            {createOrder.isPending ? (lang === "ar" ? "جاري الحفظ..." : "Saving...") : t("create")}
          </Button>
          <Button type="button" variant="outline" onClick={() => setLocation("/orders")}>{t("cancel")}</Button>
        </div>
      </form>
    </div>
  );
}
