import type { CartItem, Locale } from "@/lib/types";
import { formatUnitLabel } from "@/lib/units";

interface BuildMessageArgs {
  locale: Locale;
  pharmacyName: string;
  customerName: string;
  customerPhone: string;
  customerAddress: string;
  notes: string;
  items: CartItem[];
  total: number;
}

export function buildWhatsAppMessage({
  locale,
  pharmacyName,
  customerName,
  customerPhone,
  customerAddress,
  notes,
  items,
  total,
}: BuildMessageArgs): string {
  const isAr = locale === "ar";
  const currency = isAr ? "جنيه" : "EGP";

  const lines: string[] = [];

  lines.push(
    isAr ? `طلب جديد من موقع ${pharmacyName} 🏥` : `New order from ${pharmacyName} website 🏥`
  );
  lines.push("");
  lines.push(isAr ? "اسم العميل:" : "Customer name:");
  lines.push(customerName);
  lines.push("");
  lines.push(isAr ? "رقم الهاتف:" : "Phone number:");
  lines.push(customerPhone);
  lines.push("");
  lines.push(isAr ? "العنوان:" : "Address:");
  lines.push(customerAddress);
  lines.push("");
  lines.push(isAr ? "المنتجات:" : "Products:");
  lines.push("");

  items.forEach((item, idx) => {
    const name = isAr ? item.name_ar : item.name_en;
    const lineTotal = item.price * item.quantity;
    const unitLabel = formatUnitLabel(item.purchase_unit, item.quantity, locale);
    lines.push(`${idx + 1}. ${name}`);
    lines.push(`   ${isAr ? "الكمية" : "Qty"}: ${item.quantity} ${unitLabel}`);
    lines.push(`   ${isAr ? "السعر" : "Price"}: ${item.price} ${currency}`);
    lines.push(`   ${isAr ? "الإجمالي" : "Total"}: ${lineTotal} ${currency}`);
    lines.push("");
  });

  lines.push("---");
  lines.push("");
  lines.push(isAr ? "إجمالي الطلب:" : "Order total:");
  lines.push(`${total} ${currency}`);

  if (notes && notes.trim()) {
    lines.push("");
    lines.push(isAr ? "ملاحظات:" : "Notes:");
    lines.push(notes.trim());
  }

  return lines.join("\n");
}

export function buildWhatsAppUrl(phoneNumber: string, message: string): string {
  const digits = phoneNumber.replace(/\D/g, "");
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

interface BuildPrescriptionMessageArgs {
  locale: Locale;
  pharmacyName: string;
  customerName: string;
  customerPhone: string;
  notes: string;
  imageUrl: string;
}

export function buildPrescriptionMessage({
  locale,
  pharmacyName,
  customerName,
  customerPhone,
  notes,
  imageUrl,
}: BuildPrescriptionMessageArgs): string {
  const isAr = locale === "ar";
  const lines: string[] = [];

  lines.push(
    isAr
      ? `طلب صرف روشتة من موقع ${pharmacyName} 💊`
      : `Prescription request from ${pharmacyName} website 💊`
  );
  lines.push("");

  if (customerName.trim()) {
    lines.push(isAr ? "اسم العميل:" : "Customer name:");
    lines.push(customerName.trim());
    lines.push("");
  }

  if (customerPhone.trim()) {
    lines.push(isAr ? "رقم الهاتف:" : "Phone number:");
    lines.push(customerPhone.trim());
    lines.push("");
  }

  if (notes.trim()) {
    lines.push(isAr ? "ملاحظات:" : "Notes:");
    lines.push(notes.trim());
    lines.push("");
  }

  lines.push(isAr ? "صورة الروشتة:" : "Prescription image:");
  lines.push(imageUrl);
  lines.push("");
  lines.push(
    isAr
      ? "(الرابط صالح لمدة محدودة لحماية خصوصية العميل)"
      : "(link valid for a limited time to protect customer privacy)"
  );

  return lines.join("\n");
}
