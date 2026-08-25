"use client";

import { ArrowLeft, FileText } from "lucide-react";
import { useParams, useRouter } from "next/navigation";

export default function BudgetPage() {
  const router = useRouter();
  const params = useParams<{ id: string }>();

  return (
    <main className="mx-auto max-w-5xl space-y-6">
      <header className="flex items-center gap-4">
        <button
          type="button"
          onClick={() => router.back()}
          aria-label="Voltar"
          className="rounded-lg border border-[#263241] p-2 text-[#94A3B8] transition hover:bg-[#141A22] hover:text-white"
        >
          <ArrowLeft size={20} />
        </button>

        <div>
          <p className="text-sm text-[#94A3B8]">
            Atendimento #{params.id}
          </p>

          <h1 className="text-2xl font-bold text-[#F8FAFC]">
            Orçamento
          </h1>
        </div>
      </header>

      <section className="rounded-xl border border-[#263241] bg-[#141A22] p-6">
        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-lg bg-[#2563EB]/15 text-[#60A5FA]">
          <FileText size={24} />
        </div>

        <h2 className="text-lg font-semibold text-[#F8FAFC]">
          Orçamento em desenvolvimento
        </h2>

        <p className="mt-2 text-sm text-[#94A3B8]">
          A tela de orçamento foi criada e será implementada nesta etapa.
        </p>

        <button
          type="button"
          onClick={() => router.back()}
          className="mt-6 rounded-lg bg-[#2563EB] px-5 py-3 font-semibold text-white transition hover:bg-[#3B82F6]"
        >
          Voltar para o atendimento
        </button>
      </section>
    </main>
  );
}