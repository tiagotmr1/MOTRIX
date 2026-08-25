"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Camera,
  Car,
  ClipboardCheck,
  Clock3,
  FileText,
  UserRound,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type Order = {
  id: string;
  order_number: number;
  status: string;
  entry_at: string;
  mileage: number | null;
  fuel_level: string | null;
  customer_request: string | null;
  general_notes: string | null;
  customers: {
    full_name: string;
    whatsapp: string | null;
  } | null;
  vehicles: {
    plate: string;
    brand: string | null;
    model: string | null;
    vehicle_year: number | null;
    color: string | null;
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

export default function ServiceOrderPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const supabase = createClient();

  const orderId = params.id;

  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadOrder() {
      if (!orderId) {
        setError("Atendimento não informado.");
        setLoading(false);
        return;
      }

      setLoading(true);
      setError("");

      const { data, error: orderError } = await supabase
        .from("service_orders")
        .select(
          `
          id,
          order_number,
          status,
          entry_at,
          mileage,
          fuel_level,
          customer_request,
          general_notes,
          customers (
            full_name,
            whatsapp
          ),
          vehicles (
            plate,
            brand,
            model,
            vehicle_year,
            color
          )
        `,
        )
        .eq("id", orderId)
        .single();

      if (cancelled) {
        return;
      }

      if (orderError) {
        setError(orderError.message);
        setOrder(null);
      } else {
        setOrder(data as unknown as Order);
      }

      setLoading(false);
    }

    void loadOrder();

    return () => {
      cancelled = true;
    };
  }, [orderId, supabase]);

  async function updateStatus(status: string) {
    if (!order || updatingStatus || status === order.status) {
      return;
    }

    const previousStatus = order.status;

    setUpdatingStatus(true);
    setError("");
    setOrder((currentOrder) =>
      currentOrder
        ? { ...currentOrder, status }
        : currentOrder,
    );

    const { error: updateError } = await supabase
      .from("service_orders")
      .update({ status })
      .eq("id", order.id);

    if (updateError) {
      setOrder((currentOrder) =>
        currentOrder
          ? { ...currentOrder, status: previousStatus }
          : currentOrder,
      );
      setError(updateError.message);
    }

    setUpdatingStatus(false);
  }

  function formatDate(value: string) {
    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
      return "Data não informada";
    }

    return date.toLocaleString("pt-BR");
  }

  if (loading) {
    return (
      <div className="flex min-h-96 items-center justify-center text-[#94A3B8]">
        Carregando atendimento...
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="rounded-xl border border-[#F43F5E]/30 bg-[#141A22] p-6 text-[#F43F5E]">
        <p>Não foi possível carregar o atendimento.</p>

        {error && (
          <p className="mt-2 text-sm text-[#FDA4AF]">{error}</p>
        )}

        <button
          type="button"
          onClick={() => router.back()}
          className="mt-4 rounded-lg bg-[#2563EB] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#3B82F6]"
        >
          Voltar
        </button>
      </div>
    );
  }

  const vehicle = order.vehicles;
  const customer = order.customers;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex items-center gap-4">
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
              Ordem de serviço
            </p>

            <h1 className="text-2xl font-bold text-[#F8FAFC]">
              Atendimento #{order.order_number}
            </h1>
          </div>
        </div>

        <select
          value={order.status}
          disabled={updatingStatus}
          onChange={(event) => {
            void updateStatus(event.target.value);
          }}
          aria-label="Status do atendimento"
          className="rounded-lg border border-[#263241] bg-[#141A22] px-4 py-3 text-sm text-[#F8FAFC] outline-none focus:border-[#2563EB] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {Object.entries(statusLabels).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </header>

      {error && (
        <div className="flex items-center gap-2 rounded-lg border border-[#F43F5E]/30 bg-[#F43F5E]/10 p-3 text-sm text-[#FDA4AF]">
          {error}
        </div>
      )}

      <section className="grid gap-4 md:grid-cols-2">
        <InfoCard
          icon={<UserRound size={20} />}
          title="Cliente"
          items={[
            customer?.full_name ?? "Não informado",
            customer?.whatsapp ?? "WhatsApp não informado",
          ]}
        />

        <InfoCard
          icon={<Car size={20} />}
          title="Veículo"
          items={[
            `${vehicle?.brand ?? ""} ${vehicle?.model ?? ""}`.trim() ||
              "Veículo não informado",
            `Placa: ${vehicle?.plate ?? "Não informada"}`,
            `${vehicle?.color ?? ""} ${
              vehicle?.vehicle_year ?? ""
            }`.trim() || "Cor e ano não informados",
          ]}
        />
      </section>

      <section className="grid gap-4 sm:grid-cols-3">
        <Metric
          icon={<Clock3 size={18} />}
          label="Entrada"
          value={formatDate(order.entry_at)}
        />

        <Metric
          label="Quilometragem"
          value={
            order.mileage !== null
              ? `${order.mileage.toLocaleString("pt-BR")} km`
              : "Não informada"
          }
        />

        <Metric
          label="Status"
          value={statusLabels[order.status] ?? order.status}
        />
      </section>

      <section className="rounded-xl border border-[#263241] bg-[#141A22] p-5">
        <h2 className="mb-4 font-semibold text-[#F8FAFC]">
          Informações da chegada
        </h2>

        <div className="grid gap-5 md:grid-cols-3">
          <InfoText
            label="Nível de combustível"
            value={formatFuelLevel(order.fuel_level)}
          />

          <InfoText
            label="Solicitação do cliente"
            value={order.customer_request}
          />

          <InfoText
            label="Observações gerais"
            value={order.general_notes}
          />
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        <ActionCard
          icon={<ClipboardCheck size={22} />}
          title="Checklist"
          description="Registre o estado do veículo."
          onClick={() =>
            router.push(`/atendimentos/${order.id}/checklist`)
          }
        />

        <ActionCard
          icon={<Camera size={22} />}
          title="Fotos"
          description="Adicione fotos da entrada."
          onClick={() =>
            router.push(`/atendimentos/${order.id}/fotos`)
          }
        />

        <ActionCard
  icon={<FileText size={22} />}
  title="Orçamento"
  description="Abrir orçamento do atendimento."
  onClick={() => {
    router.push(`/atendimentos/${order.id}/orcamento`);
  }}
/>
      </section>
    </div>
  );
}

function formatFuelLevel(value: string | null) {
  const labels: Record<string, string> = {
    empty: "Reserva",
    quarter: "1/4",
    half: "1/2",
    three_quarters: "3/4",
    full: "Cheio",
  };

  return value ? labels[value] ?? value : "Não informado";
}

function InfoCard({
  icon,
  title,
  items,
}: {
  icon: React.ReactNode;
  title: string;
  items: string[];
}) {
  return (
    <div className="rounded-xl border border-[#263241] bg-[#141A22] p-5">
      <div className="mb-4 flex items-center gap-3 text-[#60A5FA]">
        {icon}
        <h2 className="font-semibold text-[#F8FAFC]">{title}</h2>
      </div>

      <div className="space-y-2 text-sm text-[#94A3B8]">
        {items.filter(Boolean).map((item, index) => (
          <p key={`${item}-${index}`}>{item}</p>
        ))}
      </div>
    </div>
  );
}

function Metric({
  icon,
  label,
  value,
}: {
  icon?: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-xl border border-[#263241] bg-[#141A22] p-4">
      <div className="flex items-center gap-2 text-xs text-[#64748B]">
        {icon}
        {label}
      </div>

      <p className="mt-2 text-sm font-medium text-[#F8FAFC]">
        {value}
      </p>
    </div>
  );
}

function InfoText({
  label,
  value,
}: {
  label: string;
  value: string | null;
}) {
  return (
    <div>
      <p className="mb-1 text-xs text-[#64748B]">{label}</p>
      <p className="text-sm text-[#CBD5E1]">
        {value || "Não informado"}
      </p>
    </div>
  );
}

function ActionCard({
  icon,
  title,
  description,
  onClick,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group rounded-xl border border-[#263241] bg-[#141A22] p-5 text-left transition hover:border-[#2563EB] hover:bg-[#172131]"
    >
      <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-lg bg-[#2563EB]/15 text-[#60A5FA]">
        {icon}
      </div>

      <h2 className="font-semibold text-[#F8FAFC]">{title}</h2>
      <p className="mt-1 text-sm text-[#94A3B8]">{description}</p>
    </button>
  );
}