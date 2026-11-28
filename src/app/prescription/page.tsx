"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { Camera, ImagePlus, X, AlertTriangle, MessageCircle, ShieldCheck } from "lucide-react";
import { useI18n } from "@/lib/i18n/I18nProvider";
import { useSettings } from "@/lib/SettingsProvider";
import { createClient, ensureAnonymousSession } from "@/lib/supabase/client";
import { buildPrescriptionMessage, buildWhatsAppUrl } from "@/lib/whatsapp";

const MAX_FILE_BYTES = 8 * 1024 * 1024;
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];
// Signed URL validity for the uploaded prescription image — long enough
// for the pharmacy to open the WhatsApp message and view it, short
// enough not to leave the file reachable indefinitely.
const SIGNED_URL_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

type Status = "idle" | "uploading" | "success" | "error";

export default function PrescriptionPage() {
  const { t, field, locale } = useI18n();
  const settings = useSettings();

  const cameraInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);

  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [notes, setNotes] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [errorMsg, setErrorMsg] = useState("");
  const [waUrl, setWaUrl] = useState<string | null>(null);

  const handleFile = (selected: File | undefined) => {
    if (!selected) return;
    if (!ALLOWED_TYPES.includes(selected.type)) {
      setErrorMsg(t("prescription.fileTypeInvalid"));
      return;
    }
    if (selected.size > MAX_FILE_BYTES) {
      setErrorMsg(t("prescription.fileTooLarge"));
      return;
    }
    setErrorMsg("");
    setFile(selected);
    setPreview(URL.createObjectURL(selected));
    setStatus("idle");
    setWaUrl(null);
  };

  const removeImage = () => {
    setFile(null);
    setPreview(null);
    if (cameraInputRef.current) cameraInputRef.current.value = "";
    if (galleryInputRef.current) galleryInputRef.current.value = "";
  };

  const submit = async () => {
    if (!file) {
      setErrorMsg(t("prescription.imageRequired"));
      return;
    }
    setErrorMsg("");
    setStatus("uploading");

    try {
      const supabase = createClient();
      // Invisible to the customer — just gives this browser a private
      // session so the uploaded file can be scoped to "their own
      // upload" instead of being made fully public. See
      // src/lib/supabase/client.ts and supabase/migration_002_*.sql.
      await ensureAnonymousSession(supabase);

      const ext = file.name.split(".").pop() || "jpg";
      const path = `${crypto.randomUUID()}.${ext}`;

      const { error: uploadError } = await supabase.storage
        .from("prescriptions")
        .upload(path, file, { cacheControl: "3600", upsert: false });
      if (uploadError) throw uploadError;

      const { data: signedData, error: signError } = await supabase.storage
        .from("prescriptions")
        .createSignedUrl(path, SIGNED_URL_TTL_SECONDS);
      if (signError || !signedData?.signedUrl) throw signError || new Error("no signed url");

      const message = buildPrescriptionMessage({
        locale,
        pharmacyName: field(settings, "pharmacy_name"),
        customerName: name,
        customerPhone: phone,
        notes,
        imageUrl: signedData.signedUrl,
      });
      const url = buildWhatsAppUrl(settings.whatsapp_number, message);
      setWaUrl(url);
      setStatus("success");

      const win = window.open(url, "_blank");
      if (!win) {
        // Popup blocked — the success panel below still shows a
        // tappable "Open WhatsApp" link, so nothing is lost.
      }
    } catch {
      setStatus("error");
      setErrorMsg(t("prescription.uploadFailed"));
    }
  };

  return (
    <div className="mx-auto max-w-xl px-4 py-8 sm:px-6">
      <h1 className="mb-2 font-display text-2xl font-extrabold text-ink-900">
        {t("prescription.pageTitle")}
      </h1>
      <p className="mb-6 text-sm text-ink-500">{t("prescription.intro")}</p>

      <div className="mb-5 flex items-start gap-2 rounded-card border border-teal-200 bg-teal-50/60 p-3.5 text-sm text-teal-900">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
        <span>{t("prescription.warning")}</span>
      </div>

      {!preview ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <button
            onClick={() => cameraInputRef.current?.click()}
            className="flex flex-col items-center justify-center gap-2 rounded-card border-2 border-dashed border-teal-200 bg-white py-10 text-teal-900 transition hover:border-teal-700 hover:bg-teal-50"
          >
            <Camera className="h-8 w-8" />
            <span className="text-sm font-bold">{t("prescription.takePhoto")}</span>
          </button>
          <button
            onClick={() => galleryInputRef.current?.click()}
            className="flex flex-col items-center justify-center gap-2 rounded-card border-2 border-dashed border-teal-200 bg-white py-10 text-teal-900 transition hover:border-teal-700 hover:bg-teal-50"
          >
            <ImagePlus className="h-8 w-8" />
            <span className="text-sm font-bold">{t("prescription.chooseFromGallery")}</span>
          </button>
        </div>
      ) : (
        <div className="relative mb-5 overflow-hidden rounded-card border border-teal-100">
          <div className="relative aspect-[4/3] w-full bg-teal-50">
            <Image src={preview} alt="prescription preview" fill className="object-contain" />
          </div>
          <button
            onClick={removeImage}
            className="absolute top-2 rtl:left-2 ltr:right-2 flex h-8 w-8 items-center justify-center rounded-full bg-black/60 text-white hover:bg-black/80"
            aria-label={t("prescription.removeImage")}
          >
            <X className="h-4 w-4" />
          </button>
          <button
            onClick={() => (file?.name.match(/camera/i) ? cameraInputRef.current : galleryInputRef.current)?.click()}
            className="absolute bottom-2 rtl:right-2 ltr:left-2 rounded-full bg-white/90 px-3 py-1.5 text-xs font-bold text-teal-900 shadow"
          >
            {t("prescription.replaceImage")}
          </button>
        </div>
      )}

      {/* Hidden inputs: capture="environment" hints mobile browsers to
          open the camera directly; the gallery input has no capture
          attribute so it opens the normal file/photo picker. */}
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(e) => handleFile(e.target.files?.[0])}
      />
      <input
        ref={galleryInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => handleFile(e.target.files?.[0])}
      />

      {errorMsg && status !== "success" && (
        <p className="mb-4 text-sm font-semibold text-maroon-700">{errorMsg}</p>
      )}

      {status !== "success" && (
        <div className="space-y-4 rounded-card border border-teal-100 bg-white p-5">
          <h2 className="font-display text-sm font-bold text-ink-900">
            {t("prescription.customerInfoOptional")}
          </h2>
          <div>
            <label className="mb-1 block text-sm font-semibold text-ink-700">
              {t("prescription.fullNameOptional")}
            </label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-lg border border-teal-100 px-3.5 py-2.5 text-sm outline-none focus:border-teal-700"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-semibold text-ink-700">
              {t("prescription.phoneOptional")}
            </label>
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              type="tel"
              dir="ltr"
              className="w-full rounded-lg border border-teal-100 px-3.5 py-2.5 text-sm outline-none focus:border-teal-700"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-semibold text-ink-700">
              {t("prescription.notesOptional")}
            </label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={t("prescription.notesPlaceholder")}
              rows={2}
              className="w-full rounded-lg border border-teal-100 px-3.5 py-2.5 text-sm outline-none focus:border-teal-700"
            />
          </div>

          <button
            onClick={submit}
            disabled={status === "uploading"}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-[#25D366] py-3 text-sm font-bold text-white transition hover:brightness-95 disabled:opacity-60"
          >
            <MessageCircle className="h-4 w-4" />
            {status === "uploading" ? t("prescription.uploading") : t("prescription.sendButton")}
          </button>

          <p className="flex items-start gap-1.5 text-xs text-ink-400">
            <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            {t("prescription.privacyNote")}
          </p>
        </div>
      )}

      {status === "success" && waUrl && (
        <div className="rounded-card border border-teal-100 bg-teal-50/60 p-6 text-center">
          <ShieldCheck className="mx-auto mb-3 h-10 w-10 text-teal-700" />
          <h2 className="mb-1 font-display text-base font-bold text-ink-900">
            {t("prescription.uploadSuccessTitle")}
          </h2>
          <p className="mb-4 text-sm text-ink-600">{t("prescription.uploadSuccessBody")}</p>
          <a
            href={waUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-full bg-[#25D366] px-6 py-3 text-sm font-bold text-white"
          >
            <MessageCircle className="h-4 w-4" />
            {t("prescription.openWhatsApp")}
          </a>
        </div>
      )}
    </div>
  );
}
