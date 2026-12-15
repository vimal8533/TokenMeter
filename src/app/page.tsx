"use client";

import { useState } from "react";
import { AppHeader } from "@/components/calculator/AppHeader";
import {
  CostAnalysisPanel,
  type SubmittedResults,
} from "@/components/calculator/CostAnalysisPanel";
import { WorkloadForm } from "@/components/calculator/WorkloadForm";
import { MODEL_PRICING } from "@/data/pricing";

const MODELS_BY_PROVIDER = {
  OpenAI: ["GPT-4o", "GPT-4o mini", "o3-mini"],
  Google: ["Gemini 2.5 Pro", "Gemini 2.5 Flash", "Gemini 2.0 Flash"],
  Anthropic: ["Claude 3.7 Sonnet", "Claude 3.5 Haiku", "Claude 3 Opus"],
} as const;

type Provider = keyof typeof MODELS_BY_PROVIDER;

function parseNonNegativeNumber(value: string): number | null {
  if (value.trim() === "") {
    return null;
  }

  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < 0) {
    return null;
  }

  return parsed;
}

function parsePercentage(value: string): number | null {
  const parsed = parseNonNegativeNumber(value);
  if (parsed === null || parsed > 100) {
    return null;
  }

  return parsed;
}

function formatUsd(amount: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 4,
  }).format(amount);
}

export default function Home() {
  const [provider, setProvider] = useState<Provider>("OpenAI");
  const [model, setModel] = useState<string>(MODELS_BY_PROVIDER.OpenAI[0]);
  const [monthlyRequests, setMonthlyRequests] = useState("");
  const [inputTokens, setInputTokens] = useState("");
  const [outputTokens, setOutputTokens] = useState("");
  const [repeatedPrefixPercentage, setRepeatedPrefixPercentage] = useState("0");
  const [batchEligiblePercentage, setBatchEligiblePercentage] = useState("0");
  const [requestsError, setRequestsError] = useState("");
  const [inputTokensError, setInputTokensError] = useState("");
  const [outputTokensError, setOutputTokensError] = useState("");
  const [prefixError, setPrefixError] = useState("");
  const [batchError, setBatchError] = useState("");
  const [submittedValues, setSubmittedValues] =
    useState<SubmittedResults | null>(null);

  function handleProviderChange(event: React.ChangeEvent<HTMLSelectElement>) {
    const selectedProvider = event.target.value as Provider;
    setProvider(selectedProvider);
    setModel(MODELS_BY_PROVIDER[selectedProvider][0]);
  }

  function handleRequestsChange(event: React.ChangeEvent<HTMLInputElement>) {
    setMonthlyRequests(event.target.value);
    if (requestsError) {
      setRequestsError("");
    }
  }

  function handleInputTokensChange(event: React.ChangeEvent<HTMLInputElement>) {
    setInputTokens(event.target.value);
    if (inputTokensError) {
      setInputTokensError("");
    }
  }

  function handleOutputTokensChange(
    event: React.ChangeEvent<HTMLInputElement>,
  ) {
    setOutputTokens(event.target.value);
    if (outputTokensError) {
      setOutputTokensError("");
    }
  }

  function handlePrefixChange(event: React.ChangeEvent<HTMLInputElement>) {
    setRepeatedPrefixPercentage(event.target.value);
    if (prefixError) {
      setPrefixError("");
    }
  }

  function handleBatchChange(event: React.ChangeEvent<HTMLInputElement>) {
    setBatchEligiblePercentage(event.target.value);
    if (batchError) {
      setBatchError("");
    }
  }

  function handleReset() {
    setProvider("OpenAI");
    setModel(MODELS_BY_PROVIDER.OpenAI[0]);
    setMonthlyRequests("");
    setInputTokens("");
    setOutputTokens("");
    setRepeatedPrefixPercentage("0");
    setBatchEligiblePercentage("0");
    setRequestsError("");
    setInputTokensError("");
    setOutputTokensError("");
    setPrefixError("");
    setBatchError("");
    setSubmittedValues(null);
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const requests = parseNonNegativeNumber(monthlyRequests);
    const inputPerRequest = parseNonNegativeNumber(inputTokens);
    const outputPerRequest = parseNonNegativeNumber(outputTokens);
    const prefixPercent = parsePercentage(repeatedPrefixPercentage);
    const batchPercent = parsePercentage(batchEligiblePercentage);

    const nextRequestsError =
      requests === null
        ? "Enter a valid non-negative number of monthly requests."
        : "";
    const nextInputError =
      inputPerRequest === null
        ? "Enter a valid non-negative number of input tokens."
        : "";
    const nextOutputError =
      outputPerRequest === null
        ? "Enter a valid non-negative number of output tokens."
        : "";
    const nextPrefixError =
      prefixPercent === null
        ? "Repeated Prefix Percentage must be between 0 and 100."
        : "";
    const nextBatchError =
      batchPercent === null
        ? "Batch Eligible Percentage must be between 0 and 100."
        : "";

    setRequestsError(nextRequestsError);
    setInputTokensError(nextInputError);
    setOutputTokensError(nextOutputError);
    setPrefixError(nextPrefixError);
    setBatchError(nextBatchError);

    if (
      requests === null ||
      inputPerRequest === null ||
      outputPerRequest === null ||
      prefixPercent === null ||
      batchPercent === null
    ) {
      return;
    }

    const totalInputTokens = requests * inputPerRequest;
    const totalOutputTokens = requests * outputPerRequest;

    const pricing = MODEL_PRICING[model];

    if (
      pricing &&
      pricing.inputPerMillion !== null &&
      pricing.outputPerMillion !== null
    ) {
      const inputCost =
        (totalInputTokens / 1_000_000) * pricing.inputPerMillion;
      const outputCost =
        (totalOutputTokens / 1_000_000) * pricing.outputPerMillion;
      const monthlyCost = inputCost + outputCost;
      const yearlyCost = monthlyCost * 12;

      setSubmittedValues({
        provider,
        model,
        inputRatePerMillion: pricing.inputPerMillion,
        outputRatePerMillion: pricing.outputPerMillion,
        monthlyRequests: requests,
        inputTokens: inputPerRequest,
        outputTokens: outputPerRequest,
        repeatedPrefixPercentage: prefixPercent,
        batchEligiblePercentage: batchPercent,
        totalInputTokens,
        totalOutputTokens,
        costs: {
          inputCost,
          outputCost,
          monthlyCost,
          yearlyCost,
        },
      });
      return;
    }

    setSubmittedValues({
      provider,
      model,
      inputRatePerMillion: null,
      outputRatePerMillion: null,
      monthlyRequests: requests,
      inputTokens: inputPerRequest,
      outputTokens: outputPerRequest,
      repeatedPrefixPercentage: prefixPercent,
      batchEligiblePercentage: batchPercent,
      totalInputTokens,
      totalOutputTokens,
      costs: null,
      pricingMessage:
        pricing?.note ??
        `Official pricing is currently unavailable for ${model}.`,
    });
  }

  const providers = Object.keys(MODELS_BY_PROVIDER) as Provider[];
  const availableModels = MODELS_BY_PROVIDER[provider];
  const selectedPricing = MODEL_PRICING[model];
  const hasValidationError = Boolean(
    requestsError ||
      inputTokensError ||
      outputTokensError ||
      prefixError ||
      batchError,
  );

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <AppHeader />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        <div className="mb-6">
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">
            API Workload Cost Calculator
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Estimate monthly and annual token spend using verified standard-tier
            provider rates.
          </p>
        </div>

        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <WorkloadForm
              providers={providers}
              availableModels={availableModels}
              selectedPricing={selectedPricing}
              provider={provider}
              model={model}
              monthlyRequests={monthlyRequests}
              inputTokens={inputTokens}
              outputTokens={outputTokens}
              repeatedPrefixPercentage={repeatedPrefixPercentage}
              batchEligiblePercentage={batchEligiblePercentage}
              requestsError={requestsError}
              inputTokensError={inputTokensError}
              outputTokensError={outputTokensError}
              prefixError={prefixError}
              batchError={batchError}
              onProviderChange={handleProviderChange}
              onModelChange={(e) => setModel(e.target.value)}
              onMonthlyRequestsChange={handleRequestsChange}
              onInputTokensChange={handleInputTokensChange}
              onOutputTokensChange={handleOutputTokensChange}
              onPrefixChange={handlePrefixChange}
              onBatchChange={handleBatchChange}
              onReset={handleReset}
              onSubmit={handleSubmit}
            />
          </div>

          <div className="lg:col-span-6">
            <CostAnalysisPanel
              selectedProvider={provider}
              selectedModel={model}
              hasValidationError={hasValidationError}
              submittedValues={submittedValues}
              formatUsd={formatUsd}
            />
          </div>
        </div>
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col justify-between gap-2 px-4 py-4 text-xs text-slate-500 sm:flex-row sm:px-6 lg:px-8">
          <span>TokenMeter · Standard-tier LLM cost estimation</span>
          <span>
            Rates verified from official provider tables (2026-12-15) · Excludes
            caching &amp; batch discounts
          </span>
        </div>
      </footer>
    </div>
  );
}
