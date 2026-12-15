"use client";

import { useState } from "react";
import { MODEL_PRICING } from "@/data/pricing";

const MODELS_BY_PROVIDER = {
  OpenAI: ["GPT-4o", "GPT-4o mini", "o3-mini"],
  Google: ["Gemini 2.5 Pro", "Gemini 2.5 Flash", "Gemini 2.0 Flash"],
  Anthropic: ["Claude 3.7 Sonnet", "Claude 3.5 Haiku", "Claude 3 Opus"],
} as const;

type Provider = keyof typeof MODELS_BY_PROVIDER;

interface SubmittedResults {
  provider: Provider;
  model: string;
  monthlyRequests: number;
  inputTokens: number;
  outputTokens: number;
  repeatedPrefixPercentage: number;
  batchEligiblePercentage: number;
  totalInputTokens: number;
  totalOutputTokens: number;
  costs: {
    inputCost: number;
    outputCost: number;
    monthlyCost: number;
    yearlyCost: number;
  } | null;
  pricingMessage?: string;
}

function parsePercentage(value: string): number | null {
  if (value.trim() === "") {
    return null;
  }

  const parsed = Number(value);
  if (Number.isNaN(parsed) || parsed < 0 || parsed > 100) {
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
  const [prefixError, setPrefixError] = useState("");
  const [batchError, setBatchError] = useState("");
  const [submittedValues, setSubmittedValues] =
    useState<SubmittedResults | null>(null);

  function handleProviderChange(event: React.ChangeEvent<HTMLSelectElement>) {
    const selectedProvider = event.target.value as Provider;
    setProvider(selectedProvider);
    setModel(MODELS_BY_PROVIDER[selectedProvider][0]);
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

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const prefixPercent = parsePercentage(repeatedPrefixPercentage);
    const batchPercent = parsePercentage(batchEligiblePercentage);

    const nextPrefixError =
      prefixPercent === null
        ? "Repeated Prefix Percentage must be between 0 and 100."
        : "";
    const nextBatchError =
      batchPercent === null
        ? "Batch Eligible Percentage must be between 0 and 100."
        : "";

    setPrefixError(nextPrefixError);
    setBatchError(nextBatchError);

    if (prefixPercent === null || batchPercent === null) {
      return;
    }

    const requests = Number(monthlyRequests) || 0;
    const inputPerRequest = Number(inputTokens) || 0;
    const outputPerRequest = Number(outputTokens) || 0;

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

  const availableModels = MODELS_BY_PROVIDER[provider];

  return (
    <div className="min-h-screen bg-gray-100 text-gray-900">
      <header className="border-b border-gray-200 bg-white">
        <div className="mx-auto flex max-w-2xl items-center justify-between px-4 py-4 sm:px-6">
          <span className="text-lg font-bold tracking-tight text-gray-900">
            TokenMeter
          </span>
          <span className="text-xs font-medium text-gray-500">
            LLM Usage Estimator
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-2xl px-4 py-8 sm:px-6 sm:py-12">
        <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-xs sm:p-8">
          <h1 className="text-2xl font-bold tracking-tight text-gray-900">
            Token Usage Calculator
          </h1>
          <p className="mt-1.5 text-sm leading-6 text-gray-600">
            Enter your monthly API requests and average tokens per request to
            calculate your total token volume.
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-5">
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="ai-provider"
                  className="block text-sm font-medium text-gray-700"
                >
                  AI Provider
                </label>
                <select
                  id="ai-provider"
                  value={provider}
                  onChange={handleProviderChange}
                  className="mt-1.5 block w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-gray-900 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 focus:outline-none"
                >
                  {(Object.keys(MODELS_BY_PROVIDER) as Provider[]).map(
                    (providerName) => (
                      <option key={providerName} value={providerName}>
                        {providerName}
                      </option>
                    ),
                  )}
                </select>
              </div>

              <div>
                <label
                  htmlFor="ai-model"
                  className="block text-sm font-medium text-gray-700"
                >
                  AI Model
                </label>
                <select
                  id="ai-model"
                  value={model}
                  onChange={(e) => setModel(e.target.value)}
                  className="mt-1.5 block w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-gray-900 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 focus:outline-none"
                >
                  {availableModels.map((modelName) => (
                    <option key={modelName} value={modelName}>
                      {modelName}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label
                htmlFor="monthly-requests"
                className="block text-sm font-medium text-gray-700"
              >
                Monthly API requests
              </label>
              <input
                id="monthly-requests"
                type="number"
                min="0"
                value={monthlyRequests}
                onChange={(e) => setMonthlyRequests(e.target.value)}
                placeholder="e.g. 10000"
                className="mt-1.5 block w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="input-tokens"
                className="block text-sm font-medium text-gray-700"
              >
                Input tokens per request
              </label>
              <input
                id="input-tokens"
                type="number"
                min="0"
                value={inputTokens}
                onChange={(e) => setInputTokens(e.target.value)}
                placeholder="e.g. 500"
                className="mt-1.5 block w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="output-tokens"
                className="block text-sm font-medium text-gray-700"
              >
                Output tokens per request
              </label>
              <input
                id="output-tokens"
                type="number"
                min="0"
                value={outputTokens}
                onChange={(e) => setOutputTokens(e.target.value)}
                placeholder="e.g. 200"
                className="mt-1.5 block w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="repeated-prefix-percentage"
                className="block text-sm font-medium text-gray-700"
              >
                Repeated Prefix Percentage
              </label>
              <input
                id="repeated-prefix-percentage"
                type="number"
                min="0"
                max="100"
                value={repeatedPrefixPercentage}
                onChange={handlePrefixChange}
                aria-describedby="repeated-prefix-help"
                className="mt-1.5 block w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 focus:outline-none"
              />
              <p
                id="repeated-prefix-help"
                className="mt-1.5 text-xs text-gray-500"
              >
                Percentage of input tokens that repeat at the beginning of each
                request.
              </p>
              {prefixError && (
                <p role="alert" className="mt-1 text-xs text-red-600">
                  {prefixError}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="batch-eligible-percentage"
                className="block text-sm font-medium text-gray-700"
              >
                Batch Eligible Percentage
              </label>
              <input
                id="batch-eligible-percentage"
                type="number"
                min="0"
                max="100"
                value={batchEligiblePercentage}
                onChange={handleBatchChange}
                aria-describedby="batch-eligible-help"
                className="mt-1.5 block w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 focus:outline-none"
              />
              <p
                id="batch-eligible-help"
                className="mt-1.5 text-xs text-gray-500"
              >
                Percentage of requests that can wait up to 24 hours for a
                response.
              </p>
              {batchError && (
                <p role="alert" className="mt-1 text-xs text-red-600">
                  {batchError}
                </p>
              )}
            </div>

            <button
              type="submit"
              className="w-full cursor-pointer rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 focus:ring-2 focus:ring-blue-600 focus:ring-offset-2 focus:outline-none"
            >
              Calculate Cost
            </button>
          </form>
        </div>

        {submittedValues && (
          <div className="mt-6 space-y-4">
            <section
              aria-label="Calculated token results"
              className="grid grid-cols-1 gap-4 sm:grid-cols-2"
            >
              <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-xs">
                <p className="text-xs font-semibold tracking-wide text-gray-500 uppercase">
                  Calculated Input Tokens
                </p>
                <p className="mt-2 text-2xl font-bold text-gray-900">
                  {submittedValues.totalInputTokens.toLocaleString()}
                </p>
                <p className="mt-1 text-xs text-gray-500">
                  {submittedValues.monthlyRequests.toLocaleString()} requests
                  &times; {submittedValues.inputTokens.toLocaleString()} input
                  tokens
                </p>
                <p className="mt-1 text-xs text-gray-500">
                  Repeated Prefix Percentage:{" "}
                  {submittedValues.repeatedPrefixPercentage}%
                </p>
              </div>

              <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-xs">
                <p className="text-xs font-semibold tracking-wide text-gray-500 uppercase">
                  Calculated Output Tokens
                </p>
                <p className="mt-2 text-2xl font-bold text-gray-900">
                  {submittedValues.totalOutputTokens.toLocaleString()}
                </p>
                <p className="mt-1 text-xs text-gray-500">
                  {submittedValues.monthlyRequests.toLocaleString()} requests
                  &times; {submittedValues.outputTokens.toLocaleString()} output
                  tokens
                </p>
                <p className="mt-1 text-xs text-gray-500">
                  Batch Eligible Percentage:{" "}
                  {submittedValues.batchEligiblePercentage}%
                </p>
              </div>
            </section>

            {submittedValues.costs ? (
              <section
                aria-label="Estimated cost in USD"
                className="rounded-xl border border-gray-200 bg-white p-5 shadow-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-sm font-semibold text-gray-900">
                    Estimated Cost (USD)
                  </h2>
                  <span className="text-xs text-gray-500">
                    {submittedValues.provider} &middot; {submittedValues.model}
                  </span>
                </div>

                <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="rounded-lg border border-gray-200 bg-gray-50 p-4">
                    <p className="text-xs font-medium text-gray-500">
                      Input Cost (Monthly)
                    </p>
                    <p className="mt-1 text-lg font-bold text-gray-900">
                      {formatUsd(submittedValues.costs.inputCost)}
                    </p>
                  </div>

                  <div className="rounded-lg border border-gray-200 bg-gray-50 p-4">
                    <p className="text-xs font-medium text-gray-500">
                      Output Cost (Monthly)
                    </p>
                    <p className="mt-1 text-lg font-bold text-gray-900">
                      {formatUsd(submittedValues.costs.outputCost)}
                    </p>
                  </div>

                  <div className="rounded-lg border border-blue-200 bg-blue-50 p-4">
                    <p className="text-xs font-medium text-blue-700">
                      Total Monthly Cost
                    </p>
                    <p className="mt-1 text-lg font-bold text-blue-900">
                      {formatUsd(submittedValues.costs.monthlyCost)}
                    </p>
                  </div>

                  <div className="rounded-lg border border-blue-200 bg-blue-50 p-4">
                    <p className="text-xs font-medium text-blue-700">
                      Yearly Cost (12 Months)
                    </p>
                    <p className="mt-1 text-lg font-bold text-blue-900">
                      {formatUsd(submittedValues.costs.yearlyCost)}
                    </p>
                  </div>
                </div>
              </section>
            ) : (
              <section
                aria-label="Pricing unavailable notice"
                className="rounded-xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900"
              >
                <p className="font-semibold">
                  Pricing unavailable for {submittedValues.provider} &middot;{" "}
                  {submittedValues.model}
                </p>
                <p className="mt-1 text-amber-800">
                  {submittedValues.pricingMessage}
                </p>
              </section>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
