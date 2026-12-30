"use client";

import { useEffect, useState } from "react";
import {
  canOpenCategory,
  fetchStageCategoryAccess,
  type StageCategoryAccess,
  type SubscriptionTier,
} from "./category-access";

import { pickLocaleText, pickLocalizedField } from "@/i18n/text";

type Props = {
  apiBaseUrl: string;
  stageId: number;
  tier: SubscriptionTier;
  locale: "ar" | "en" | "nl";
  onOpenCategory: (categoryId: number) => void;
  onUpgrade?: () => void;
};

export function StageCategoryAccessGrid({
  apiBaseUrl,
  stageId,
  tier,
  locale,
  onOpenCategory,
  onUpgrade,
}: Props) {
  const [data, setData] = useState<StageCategoryAccess | null>(null);
  const [error, setError] = useState(false);
  const [loading, setLoading] = useState(true);
  const ar = locale === "ar";

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(false);
    setData(null);
    fetchStageCategoryAccess(apiBaseUrl, stageId, controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) setData(result);
      })
      .catch(() => {
        if (!controller.signal.aborted) setError(true);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [apiBaseUrl, stageId]);

  if (loading) return <p role="status">{pickLocaleText(locale, "جارٍ تحميل الفئات…", "Loading categories…", "Onderwerpen laden…")}</p>;
  if (error || !data) return <p role="alert">{pickLocaleText(locale, "تعذّر تحميل الفئات.", "Could not load categories.", "Kan de onderwerpen niet laden.")}</p>;

  return (
    <section dir={ar ? "rtl" : "ltr"} aria-label={pickLocaleText(locale, "فئات الرياضيات", "Math categories", "Wiskundeonderwerpen")}>
      <p className="mb-4 text-sm text-gray-600">
        {tier === "Premium"
          ? pickLocaleText(locale, "Premium: جميع الفئات متاحة، دون حد يومي.", "Premium: all categories, no daily limit.", "Premium: alle onderwerpen, geen daglimiet.")
          : pickLocaleText(locale, "Free: فئتان مجانيتان لكل مرحلة، دون حد يومي للمسائل.", "Free: two categories per stage, unlimited daily practice.", "Gratis: twee onderwerpen per niveau, onbeperkt dagelijks oefenen.")}
      </p>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {data.categories.map((category) => {
          const unlocked = canOpenCategory(category, tier);
          return (
            <div key={category.id} className="rounded-xl border p-4">
              <div className="flex items-center justify-between gap-2">
                <span aria-hidden="true">{category.icon}</span>
                <span className="text-xs">{unlocked ? pickLocaleText(locale, "متاحة", "Unlocked", "Ontgrendeld") : pickLocaleText(locale, "مقفلة", "Locked", "Vergrendeld")}</span>
              </div>
              <h3 className="my-3 font-semibold">{pickLocalizedField(locale, { ar: category.nameAr, en: category.nameEn, nl: (category as { nameNl?: string | null }).nameNl })}</h3>
              {unlocked ? (
                <button type="button" className="rounded-lg bg-emerald-700 px-4 py-2 text-white"
                  onClick={() => onOpenCategory(category.id)}>
                  {pickLocaleText(locale, "ابدأ الحل", "Start solving", "Begin met oplossen")}
                </button>
              ) : (
                <button type="button" className="rounded-lg border px-4 py-2"
                  disabled={!onUpgrade} onClick={onUpgrade}>
                  {pickLocaleText(locale, "افتح مع Premium", "Unlock with Premium", "Ontgrendel met Premium")}
                </button>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
