'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useRouter } from 'next/navigation';
import {
  X,
  ArrowLeft,
  ArrowRight,
  RotateCw,
  AlertCircle,
} from 'lucide-react';
import { useActiveAccount } from '@/lib/useActiveAccount';
import {
  launchCampaignWizard,
  ApiError,
} from '@/lib/api-client';
import type {
  CampaignDraft,
  ProductLite,
} from '@/lib/types/campaign';
import { Stepper, STEPS } from '@/components/campaigns/wizard/Stepper';
import { ForecastRail } from '@/components/campaigns/wizard/ForecastRail';
import { Step1Details } from '@/components/campaigns/wizard/Step1Details';
import { Step2Products } from '@/components/campaigns/wizard/Step2Products';
import { Step3Targeting } from '@/components/campaigns/wizard/Step3Targeting';
import { Step4Negatives } from '@/components/campaigns/wizard/Step4Negatives';
import { Step5Review } from '@/components/campaigns/wizard/Step5Review';
import { defaultDraft, toPayload, STEP_OF, validateStep } from '@/components/campaigns/wizard/helpers';
import { useToast } from '@/components/ui/toast';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';

function CreateCampaignContent() {
  const router = useRouter();

  const { account, rules, todayInTz } = useActiveAccount();
  const { showToast } = useToast();
  const todayStr = todayInTz();

  const [draft, setDraft] = useState<CampaignDraft>(() => defaultDraft(account, rules));
  const [isDirty, setIsDirty] = useState(false);

  // Step validation state
  const [stepErrors, setStepErrors] = useState<Record<number, boolean>>({});
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [warnings, setWarnings] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);

  // Close confirmation dialog
  const [closeConfirmOpen, setCloseConfirmOpen] = useState(false);

  // Initialize draft when account/rules load
  useEffect(() => {
    if (!account) return;
    setDraft(defaultDraft(account, rules));
  }, [account?.id]);

  const updateDraft = (updater: (prev: CampaignDraft) => CampaignDraft) => {
    setIsDirty(true);
    setDraft((prev) => updater(prev));
  };

  // Warn on page unload when dirty
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (isDirty) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isDirty]);

  // Navigate between steps with validation
  const goToStep = (targetStep: 1 | 2 | 3 | 4 | 5) => {
    if (targetStep < draft.step) {
      // Going back is always allowed
      setFieldErrors({});
      setDraft((prev) => ({ ...prev, step: targetStep }));
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    // Moving forward validates current step
    const val = validateStep(draft.step, draft, rules, todayStr);
    if (!val.valid) {
      setFieldErrors(val.errors);
      setStepErrors((prev) => ({ ...prev, [draft.step]: true }));
      const errorCount = Object.keys(val.errors).length;
      showToast({
        title: 'Validation failed',
        message: `Fix ${errorCount} field${errorCount > 1 ? 's' : ''} to continue.`,
        type: 'error',
      });

      // Scroll/focus first invalid element
      const firstKey = Object.keys(val.errors)[0];
      const fieldIdMap: Record<string, string> = {
        name: 'camp-name',
        daily_budget: 'camp-budget',
        ad_group_name: 'camp-adgroup-name',
        placement_top_pct: 'top-placement',
        placement_rest_pct: 'rest-placement',
        placement_product_page_pct: 'product-page-placement',
      };
      const el = document.querySelector(`[aria-invalid="true"], #${fieldIdMap[firstKey] || firstKey}`);
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }

    setFieldErrors({});
    setStepErrors((prev) => ({ ...prev, [draft.step]: false }));
    const maxReached = Math.max(draft.maxStepReached, targetStep);
    setDraft((prev) => ({
      ...prev,
      step: targetStep,
      maxStepReached: maxReached,
    }));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNext = () => {
    if (draft.step < 5) {
      goToStep((draft.step + 1) as 1 | 2 | 3 | 4 | 5);
    }
  };

  const handleBack = () => {
    if (draft.step > 1) {
      goToStep((draft.step - 1) as 1 | 2 | 3 | 4 | 5);
    }
  };

  const handleDiscardAndExit = () => {
    router.push('/campaigns');
  };

  // Launch campaign
  const handleLaunch = async (state: 'ENABLED' | 'PAUSED') => {
    if (submitting) return;
    setSubmitting(true);

    const payload = toPayload(draft, rules);
    payload.state = state;

    try {
      const res = await launchCampaignWizard(payload);
      showToast({
        title: 'Campaign created',
        message: `Campaign "${res.name}" launched successfully as ${state.toLowerCase()}.`,
        type: 'success',
      });

      router.push(`/campaigns?highlight=${res.id}`);
    } catch (err: any) {
      if (err instanceof ApiError && err.fields && err.fields.length > 0) {
        const newStepErrors: Record<number, boolean> = {};
        const newFieldErrors: Record<string, string> = {};

        err.fields.forEach((f) => {
          const stepNum = STEP_OF(f.field);
          newStepErrors[stepNum] = true;
          newFieldErrors[f.field] = f.message;
        });

        setStepErrors(newStepErrors);
        setFieldErrors(newFieldErrors);
        showToast({
          title: 'Launch rejected',
          message: err.message || 'Please fix the highlighted fields in the indicated steps.',
          type: 'error',
        });
      } else {
        showToast({
          title: 'Launch failed',
          message: err?.message || 'Could not launch campaign. Please check your inputs.',
          type: 'error',
        });
      }
    } finally {
      setSubmitting(false);
    }
  };

  const MP_COUNTRY_NAME: Record<string, string> = {
    IN: 'India', US: 'United States', UK: 'United Kingdom', GB: 'United Kingdom',
    CA: 'Canada', DE: 'Germany', FR: 'France', IT: 'Italy', ES: 'Spain',
    NL: 'Netherlands', JP: 'Japan', AU: 'Australia', AE: 'UAE', SA: 'Saudi Arabia',
    SG: 'Singapore', MX: 'Mexico', BR: 'Brazil',
  };
  const mpCode = (account?.marketplace || 'IN').toUpperCase();
  const countryName = MP_COUNTRY_NAME[mpCode] || mpCode;
  const nextStepName = STEPS[draft.step]?.title || 'Next';

  return (
    <div className="min-h-screen bg-graph-paper-faint flex flex-col font-mono text-xs text-text-main pb-28 sm:pb-20">
      {/* Top Bar */}
      <header className="bg-surface border-b border-border-dim sticky top-0 z-40 px-3 sm:px-6 py-2.5 sm:py-3 shadow-2xs flex items-center justify-between">
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
          <button
            type="button"
            onClick={() => {
              if (isDirty) setCloseConfirmOpen(true);
              else router.push('/campaigns');
            }}
            className="p-1 rounded text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors shrink-0"
            title="Close builder"
          >
            <X className="w-5 h-5" />
          </button>
          <div className="min-w-0">
            <span className="font-bold text-xs sm:text-sm uppercase tracking-wide text-slate-900 block truncate">
              Create Campaign
            </span>
            <span className="text-[10px] text-slate-400 font-medium block truncate">
              Sponsored Products • Step {draft.step} of 5: {STEPS[draft.step - 1].title}
            </span>
          </div>
        </div>

        {/* Top bar right actions */}
        <div className="flex items-center gap-3">
        </div>
      </header>

      {/* Main Layout: 1 column on < xl, 3 columns on >= xl */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-3 sm:p-4 md:p-6 grid grid-cols-1 xl:grid-cols-12 gap-4 sm:gap-6 items-start">
        {/* Left Col: Stepper (non-sticky on < xl, sticky on >= xl) */}
        <div className="xl:col-span-3 static xl:sticky xl:top-20">
          <Stepper
            currentStep={draft.step}
            maxStepReached={draft.maxStepReached}
            onStepClick={goToStep}
            stepErrors={stepErrors}
          />
        </div>

        {/* Center Col: Active Step Form (6 cols on xl) */}
        <div className="xl:col-span-6 space-y-4 min-w-0">
          {draft.step === 1 && (
            <Step1Details
              draft={draft}
              onChange={(updated) =>
                updateDraft((prev) => ({
                  ...prev,
                  details: { ...prev.details, ...updated },
                }))
              }
              rules={rules}
              countryName={countryName}
              errors={fieldErrors}
              todayStr={todayStr}
            />
          )}

          {draft.step === 2 && (
            <Step2Products
              draft={draft}
              onUpdateSelected={(selected: ProductLite[]) =>
                updateDraft((prev) => ({
                  ...prev,
                  products: { selected },
                }))
              }
              rules={rules}
              errors={fieldErrors}
              warnings={warnings}
            />
          )}

          {draft.step === 3 && (
            <Step3Targeting
              draft={draft}
              onChange={(updated) =>
                updateDraft((prev) => ({
                  ...prev,
                  targeting: { ...prev.targeting, ...updated },
                }))
              }
              onGoToStep1={() => goToStep(1)}
              rules={rules}
              errors={fieldErrors}
              warnings={warnings}
            />
          )}

          {draft.step === 4 && (
            <Step4Negatives
              draft={draft}
              onChange={(updated) =>
                updateDraft((prev) => ({
                  ...prev,
                  negatives: { ...prev.negatives, ...updated },
                }))
              }
              rules={rules}
              errors={fieldErrors}
              warnings={warnings}
            />
          )}

          {draft.step === 5 && (
            <Step5Review
              draft={draft}
              rules={rules}
              countryName={countryName}
              onGoToStep={goToStep}
              onLaunch={handleLaunch}
              submitting={submitting}
            />
          )}
        </div>

        {/* Right Col: Forecast & Summary Rail (non-sticky on < xl, sticky on >= xl) */}
        <div className="xl:col-span-3 static xl:sticky xl:top-20 min-w-0">
          <ForecastRail draft={draft} rules={rules} countryName={countryName} />
        </div>
      </main>

      {/* Sticky Bottom Footer */}
      <footer className="fixed bottom-0 left-0 right-0 z-40 bg-surface border-t border-border-dim px-3 sm:px-6 py-2.5 sm:py-3 shadow-lg flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => {
            if (isDirty) setCloseConfirmOpen(true);
            else router.push('/campaigns');
          }}
          className="text-slate-500 hover:text-spend font-medium text-xs px-2 py-1 shrink-0"
        >
          Discard
        </button>

        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          {draft.step > 1 && (
            <button
              type="button"
              onClick={handleBack}
              className="inline-flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-4 py-2 rounded border border-border-dim bg-white hover:bg-slate-50 text-slate-700 font-medium text-xs shadow-2xs"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back</span>
            </button>
          )}

          {draft.step < 5 ? (
            <button
              type="button"
              onClick={handleNext}
              className="inline-flex items-center gap-1 sm:gap-1.5 px-3.5 sm:px-5 py-2 rounded bg-primary hover:bg-indigo-800 text-white font-bold text-xs shadow-xs transition-colors"
            >
              <span className="hidden sm:inline">Next: {nextStepName}</span>
              <span className="sm:hidden">Next</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={submitting}
                onClick={() => handleLaunch('PAUSED')}
                className="px-2.5 sm:px-4 py-2 border border-border-dim rounded hover:bg-slate-50 font-medium text-xs text-slate-800"
              >
                <span className="hidden sm:inline">Launch as paused</span>
                <span className="sm:hidden">Paused</span>
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => handleLaunch('ENABLED')}
                className="px-3.5 sm:px-6 py-2 bg-primary text-white rounded font-bold text-xs shadow-xs hover:bg-indigo-800 flex items-center gap-1.5 sm:gap-2"
              >
                {submitting && <RotateCw className="w-3.5 h-3.5 animate-spin" />}
                <span>Launch campaign</span>
              </button>
            </div>
          )}
        </div>
      </footer>

      {/* Close & Discard Confirmation Dialog */}
      <ConfirmDialog
        open={closeConfirmOpen}
        onOpenChange={setCloseConfirmOpen}
        title="Discard campaign draft?"
        description="You have unsaved changes in this campaign wizard. Would you like to discard them and return to the campaigns list?"
        confirmLabel="Discard & exit"
        destructive
        onConfirm={handleDiscardAndExit}
      />
    </div>
  );
}

export default function CreateCampaignPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-graph-paper-faint p-6 flex items-center justify-center font-mono text-xs text-slate-400">
          Loading campaign wizard...
        </div>
      }
    >
      <CreateCampaignContent />
    </Suspense>
  );
}
