"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { FileText, Plus, Search } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type BudgetOrder = {
  id: string;
  order_number: number;
  status: string;
  entry_at: string;
  customers: {
    full_name: string;
  } | null;
  vehicles: {
    plate: string;
    brand: string | null;
    model: string | null;
  } | null;
};

const statusLabels: Record<string, string> = {
  open: "Aberto",
  checklist: "Em checklist",
  evaluation: "Em avaliação",
  budget_pending: "Aguardando aprovação",
  approved: "Aprovado",
  in_progress: "Em execução",
  completed: "Concluído",
  delivered: "Entregue",
  cancelled: "Cancelado",
};

export default function BudgetsPage() {
  const supabase = createClient();

  const [orders, setOrders] = useState<BudgetOrder[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadOrders() {
      setLoading(true);
      setError("");

      const { data, error: ordersError } = await supabase
        .from("service_orders")
        .select(
          `
          id,
          order_number,
          status,
          entry_at,
          customers (
            full_name
          ),
          vehicles (
            plate,
            brand,
            model
          )
        `,
        )
        .in("status", ["budget_pending", "approved"])
        .order("entry_at", { ascending: false });

      if (cancelled) {
        return;
      }

      if (ordersError) {
        setError(ordersError.message);
        setOrders([]);
      } else {
        setOrders((data ?? []) as unknown as BudgetOrder[]);
      }

      setLoading(false);
    }

    void loadOrders();

    return () => {
      cancelled = true;
    };
  }, [supabase]);

  const filteredOrders = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    if (!normalizedSearch) {
      return orders;
    }

    return orders.filter((order) => {
      const customerName =
        order.customers?.full_name.toLowerCase() ?? "";

      const vehicleName = [
        order.vehicles?.brand,
        order.vehicles?.model,
        order.vehicles?.plate,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return (
        customerName.includes(normalizedSearch) ||
        vehicleName.includes(normalizedSearch) ||
        String(order.order_number).includes(normalizedSearch)
      );
    });
  }, [orders, search]);

  const pendingCount = orders.filter(
    (order) => order.status === "budget_pending",
  ).length;

  const approvedCount = orders.filter(
    (order) => order.status === "approved",
  ).length;

  return (
    <main className="mx-auto max-w-6xl space-y-6">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-sm text-[#94A3B8]">
            Gestão financeira
          </p>

          <h1 className="text-2xl font-bold text-[#F8FAFC]">
            Orçamentos
          </h1>

          <p className="mt-1 text-sm text-[#94A3B8]">
            Consulte e acompanhe os orçamentos dos atendimentos.
          </p>
        </div>

        <Link
          href="/atendimentos/novo"
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#2563EB] px-5 py-3 font-semibold text-white transition hover:bg-[#3B82F6]"
        >
          <Plus size={18} />
          Novo atendimento
        </Link>
      </header>

      <section className="grid gap-4 sm:grid-cols-3">
        <SummaryCard
          label="Total"
          value={orders.length.toString()}
        />

        <SummaryCard
          label="Pendentes"
          value={pendingCount.toString()}
        />

        <SummaryCard
          label="Aprovados"
          value={approvedCount.toString()}
        />
      </section>

      <section className="rounded-xl border border-[#263241] bg-[#141A22] p-5 sm:p-6">
        <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-semibold text-[#F8FAFC]">
              Lista de orçamentos
            </h2>

            <p className="text-sm text-[#94A3B8]">
              Atendimentos que aguardam ou já receberam aprovação.
            </p>
          </div>

          <div className="relative">
            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-[#64748B]"
            />

            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Pesquisar orçamento"
              className="rounded-lg border border-[#263241] bg-[#0B0F14] py-2 pl-10 pr-4 text-sm text-[#F8FAFC] outline-none placeholder:text-[#64748B] focus:border-[#2563EB]"
            />
          </div>
        </div>

        {loading && (
          <div className="rounded-lg border border-[#263241] p-8 text-center text-sm text-[#94A3B8]">
            Carregando orçamentos...
          </div>
        )}

        {!loading && error && (
          <div className="rounded-lg border border-[#F43F5E]/30 bg-[#F43F5E]/10 p-5 text-sm text-[#FDA4AF]">
            Não foi possível carregar os orçamentos.
            <p className="mt-2">{error}</p>
          </div>
        )}

        {!loading && !error && filteredOrders.length === 0 && (
          <div className="rounded-lg border border-dashed border-[#263241] p-8 text-center">
            <FileText
              size={36}
              className="mx-auto text-[#64748B]"
            />

            <h3 className="mt-4 font-semibold text-[#F8FAFC]">
              Nenhum orçamento cadastrado
            </h3>

            <p className="mx-auto mt-2 max-w-md text-sm text-[#94A3B8]">
              Os orçamentos aparecerão aqui quando um atendimento estiver aguardando aprovação ou aprovado.
            </p>

            <Link
              href="/atendimentos/novo"
              className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#2563EB] px-5 py-3 font-semibold text-white transition hover:bg-[#3B82F6]"
            >
              <Plus size={18} />
              Abrir atendimento
            </Link>
          </div>
        )}

        {!loading && !error && filteredOrders.length > 0 && (
          <div className="space-y-3">
            {filteredOrders.map((order) => (
              <Link
                key={order.id}
                href={`/atendimentos/${order.id}`}
                className="flex flex-col justify-between gap-4 rounded-lg border border-[#263241] bg-[#0B0F14] p-4 transition hover:border-[#2563EB] sm:flex-row sm:items-center"
              >
                <div>
                  <p className="font-semibold text-[#F8FAFC]">
                    OS #{order.order_number}
                  </p>

                  <p className="text-sm text-[#94A3B8]">
                    {order.customers?.full_name ??
                      "Cliente não informado"}
                  </p>

                  <p className="text-sm text-[#64748B]">
                    {[
                      order.vehicles?.brand,
                      order.vehicles?.model,
                      order.vehicles?.plate
                        ? `(${order.vehicles.plate})`
                        : null,
                    ]
                      .filter(Boolean)
                      .join(" ") || "Veículo não informado"}
                  </p>
                </div>

                <span className="w-fit rounded-full bg-[#2563EB]/15 px-3 py-1 text-xs font-medium text-[#60A5FA]">
                  {statusLabels[order.status] ?? order.status}
                </span>
              </Link>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}

function SummaryCard({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-xl border border-[#263241] bg-[#141A22] p-5">
      <p className="text-sm text-[#94A3B8]">{label}</p>

      <p className="mt-2 text-2xl font-bold text-[#F8FAFC]">
        {value}
      </p>
    </div>
  );
}