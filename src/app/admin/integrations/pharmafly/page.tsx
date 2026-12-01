"use client";

import { useEffect, useState } from "react";
import AdminShell from "@/components/admin/AdminShell";
import { createClient } from "@/lib/supabase/client";
import { useI18n } from "@/lib/i18n/I18nProvider";
import { CheckCircle2, AlertCircle, Clock3, Link2, FileSpreadsheet, ShieldCheck } from "lucide-react";

type SyncRun = {
  id: string;
  source: string;
  status: "success" | "partial" | "failed";
  received_count: number;
  created_count: number;
  updated_count: number;
  error_count: number;
  message: string | null;
  created_at: string;
};

export default function PharmaFlyIntegrationPage() {
  const { locale } = useI18n();
  const ar = locale === "ar";
  const [runs, setRuns] = useState<SyncRun[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    const load = async () => {
      const supabase = createClient();
      const { data, error: queryError } = await supabase
        .from("pharmafly_sync_runs")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(10);
      setRuns((data as SyncRun[]) ?? []);
      setError(Boolean(queryError));
      setLoading(false);
    };
    load();
  }, []);

  const text = (a: string, e: string) => ar ? a : e;

  return (
    <AdminShell>
      <div className="mx-auto max-w-4xl space-y-6">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-ink-900">{text("ربط فارما فلاي", "PharmaFly Integration")}</h1>
          <p className="mt-2 text-sm text-ink-600">{text("متابعة تجهيز مزامنة الأدوية والأسعار والأرصدة من البرنامج المحلي.", "Track the setup for syncing products, prices and inventory from the desktop program.")}</p>
        </div>

        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5">
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
            <div>
              <h2 className="font-bold text-amber-900">{text("غير متصل حتى الآن", "Not connected yet")}</h2>
              <p className="mt-1 text-sm leading-6 text-amber-900">{text("نسخة فارما فلاي كلاسيك المحلية لا يظهر لها API رسمي منشور. الربط هنا مُجهز لاستقبال تصدير CSV رسمي فقط بعد تأكيد فارما فلاي لطريقة التصدير. لم يتم تشغيل المزامنة أو تعديل منتجات الموقع تلقائيًا.", "No official public local API is documented for PharmaFly Classic. The prepared bridge accepts an official CSV export only after PharmaFly confirms the export method. Sync is not enabled and products have not been auto-modified.")}</p>
            </div>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-teal-100 bg-white p-4">
            <FileSpreadsheet className="mb-2 h-5 w-5 text-teal-800" />
            <h3 className="font-bold text-ink-900">{text("طريقة الربط المبدئية", "Initial connector")}</h3>
            <p className="mt-1 text-sm text-ink-600">{text("تصدير CSV تلقائي إلى مجلد مراقب على جهاز الصيدلية.", "Automatic CSV export into a watched folder on the pharmacy PC.")}</p>
          </div>
          <div className="rounded-2xl border border-teal-100 bg-white p-4">
            <ShieldCheck className="mb-2 h-5 w-5 text-teal-800" />
            <h3 className="font-bold text-ink-900">{text("اتصال آمن", "Secure transport")}</h3>
            <p className="mt-1 text-sm text-ink-600">{text("الوسيط يرسل البيانات إلى الموقع عبر HTTPS باستخدام رمز ربط مخصص. لا نقرأ قاعدة بيانات البرنامج.", "The local bridge sends data over HTTPS using a dedicated token. It does not read the desktop app database.")}</p>
          </div>
          <div className="rounded-2xl border border-teal-100 bg-white p-4">
            <Clock3 className="mb-2 h-5 w-5 text-teal-800" />
            <h3 className="font-bold text-ink-900">{text("التحديث", "Refresh")}</h3>
            <p className="mt-1 text-sm text-ink-600">{text("الوسيط يراقب ملف التصدير. المنتجات بدون رصيد تبقى ظاهرة لكن غير قابلة للطلب.", "The bridge monitors the export file. Out-of-stock products remain visible but unavailable for ordering.")}</p>
          </div>
        </div>

        <div className="rounded-2xl border border-teal-100 bg-white p-5">
          <h2 className="mb-3 font-bold text-ink-900">{text("المطلوب من دعم فارما فلاي", "What PharmaFly support must confirm")}</h2>
          <ol className="list-decimal space-y-2 ps-5 text-sm leading-6 text-ink-700">
            <li>{text("هل نسخة Classic تدعم تصدير الأصناف (ID ثابت، باركود، اسم، سعر، رصيد)؟", "Does Classic export items (stable ID, barcode, name, price, quantity)?")}</li>
            <li>{text("هل يمكن جعل التصدير تلقائيًا إلى ملف CSV في مجلد محدد؟", "Can the CSV export be automated to a specified folder?")}</li>
            <li>{text("ما هي أسماء الأعمدة والترميز (UTF-8)؟ وهل يشمل الأصناف المتوقفة؟", "What are the CSV headers/encoding (UTF-8), and are inactive products included?")}</li>
            <li>{text("هل فيه تكلفة أو دعم فني مطلوب لتفعيل التصدير؟", "Is there a fee or support service required to enable exports?")}</li>
          </ol>
          <a href="https://pharmafly.com/" target="_blank" rel="noreferrer" className="mt-4 inline-flex items-center gap-2 rounded-full border border-teal-200 px-4 py-2 text-sm font-bold text-teal-900 hover:bg-teal-50">
            <Link2 className="h-4 w-4" /> {text("موقع فارما فلاي للتواصل", "PharmaFly support website")}
          </a>
        </div>

        <div className="rounded-2xl border border-teal-100 bg-white p-5">
          <h2 className="mb-3 font-bold text-ink-900">{text("آخر عمليات المزامنة", "Recent sync activity")}</h2>
          {loading ? <p className="text-sm text-ink-500">{text("جارٍ التحميل...", "Loading...")}</p> :
            error ? <p className="text-sm text-ink-600">{text("سجل المزامنة غير متاح حاليًا. تأكد من تطبيق تحديث قاعدة البيانات.", "Sync history is unavailable. Verify the database migration is applied.")}</p> :
            runs.length === 0 ? <p className="text-sm text-ink-500">{text("لم يتم تنفيذ أي مزامنة حتى الآن.", "No sync runs yet.")}</p> :
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] text-sm">
                <thead><tr className="border-b text-start text-ink-500"><th className="py-2 text-start">{text("الوقت", "Time")}</th><th className="py-2 text-start">{text("الحالة", "Status")}</th><th className="py-2 text-start">{text("استقبل", "Received")}</th><th className="py-2 text-start">{text("جديد", "Created")}</th><th className="py-2 text-start">{text("تحديث", "Updated")}</th><th className="py-2 text-start">{text("أخطاء", "Errors")}</th></tr></thead>
                <tbody>{runs.map(run => <tr key={run.id} className="border-b last:border-0">
                  <td className="py-2">{new Date(run.created_at).toLocaleString(ar ? "ar-EG" : "en-US")}</td>
                  <td className="py-2"><span className="inline-flex items-center gap-1">{run.status === "success" ? <CheckCircle2 className="h-4 w-4 text-green-700"/> : <AlertCircle className="h-4 w-4 text-amber-700"/>}{run.status}</span></td>
                  <td className="py-2">{run.received_count}</td><td className="py-2">{run.created_count}</td><td className="py-2">{run.updated_count}</td><td className="py-2">{run.error_count}</td>
                </tr>)}</tbody>
              </table>
            </div>}
        </div>
      </div>
    </AdminShell>
  );
}
