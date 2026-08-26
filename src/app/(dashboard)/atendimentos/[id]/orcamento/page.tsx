"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  FileText,
  Plus,
  Trash2,
} from "lucide-react";
import { useParams, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type ItemType = "service" | "part";

type BudgetItem = {
  id: string;
  description: string;
  item_type: ItemType;
  quantity: number;
  unit_price: number;
};

type Order = {
  id: string;
  order_number: number;
  customers: {
    full_name: string;
  } | null;
  vehicles: {
    plate: string;
    brand: string | null;
    model: string | null;
  } | null;
};

type ExistingBudget = {
  notes: string | null;
  discount: number | null;
  budget_items: BudgetItem[] | null;
};

export default function BudgetPage() {
  const supabase = createClient();
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const orderId = params.id;

  const [order, setOrder] = useState<Order | null>(null);
  const [items, setItems] = useState<BudgetItem[]>([]);
  const [notes, setNotes] = useState("");
  const [discount, setDiscount] = useState("0");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadBudget() {
      setLoading(true);
      setMessage("");

      const { data: orderData, error: orderError } =
        await supabase
          .from("service_orders")
          .select(
            `
            id,
            order_number,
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
          .eq("id", orderId)
          .single();

      if (cancelled) {
        return;
      }

      if (orderError) {
        setMessage(
          `Erro ao carregar atendimento: ${orderError.message}`,
        );
        setLoading(false);
        return;
      }

      setOrder(orderData as unknown as Order);

      const { data: budgetData, error: budgetError } =
        await supabase
          .from("budgets")
          .select(
            `
            notes,
            discount,
            budget_items (
              id,
              description,
              item_type,
              quantity,
              unit_price
            )
          `,
          )
          .eq("service_order_id", orderId)
          .maybeSingle();

      if (budgetError) {
        setMessage(
          `Erro ao carregar orçamento: ${budgetError.message}`,
        );
      }

      if (budgetData) {
        const budget = budgetData as ExistingBudget;

        setNotes(budget.notes ?? "");
        setDiscount(String(budget.discount ?? 0));
        setItems(budget.budget_items ?? []);
      }

      setLoading(false);
    }

    if (orderId) {
      void loadBudget();
    }

    return () => {
      cancelled = true;
    };
  }, [orderId, supabase]);

  const subtotal = useMemo(() => {
    return items.reduce((total, item) => {
      const quantity = Number(item.quantity) || 0;
      const unitPrice = Number(item.unit_price) || 0;

      return total + quantity * unitPrice;
    }, 0);
  }, [items]);

  const discountValue = Math.max(Number(discount) || 0, 0);
  const total = Math.max(subtotal - discountValue, 0);

  function addItem(itemType: ItemType) {
    setItems((currentItems) => [
      ...currentItems,
      {
        id: crypto.randomUUID(),
        description: "",
        item_type: itemType,
        quantity: 1,
        unit_price: 0,
      },
    ]);
  }

  function updateItem(
    id: string,
    field: keyof BudgetItem,
    value: string | number,
  ) {
    setItems((currentItems) =>
      currentItems.map((item) =>
        item.id === id
          ? {
              ...item,
              [field]: value,
            }
          : item,
      ),
    );
  }

  function removeItem(id: string) {
    setItems((currentItems) =>
      currentItems.filter((item) => item.id !== id),
    );
  }

  async function saveBudget(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (!order) {
      return;
    }

    const validItems = items.filter(
      (item) => item.description.trim().length > 0,
    );

    if (validItems.length === 0) {
      setMessage("Adicione pelo menos um serviço ou uma peça.");
      return;
    }

    setSaving(true);
    setMessage("");

    try {
      const { data: budget, error: budgetError } =
        await supabase
          .from("budgets")
          .upsert(
            {
              service_order_id: order.id,
              status: "pending",
              notes: notes.trim() || null,
              subtotal,
              discount: discountValue,
              total,
              updated_at: new Date().toISOString(),
            },
            {
              onConflict: "service_order_id",
            },
          )
          .select("id")
          .single();

      if (budgetError) {
        throw new Error(
          `Erro ao salvar orçamento: ${budgetError.message}`,
        );
      }

      const { error: deleteError } = await supabase
        .from("budget_items")
        .delete()
        .eq("budget_id", budget.id);

      if (deleteError) {
        throw new Error(
          `Erro ao atualizar itens: ${deleteError.message}`,
        );
      }

      const { error: itemsError } = await supabase
        .from("budget_items")
        .insert(
          validItems.map((item) => ({
            budget_id: budget.id,
            description: item.description.trim(),
            item_type: item.item_type,
            quantity: Number(item.quantity) || 1,
            unit_price: Number(item.unit_price) || 0,
            total:
              (Number(item.quantity) || 1) *
              (Number(item.unit_price) || 0),
          })),
        );

      if (itemsError) {
        throw new Error(
          `Erro ao salvar itens: ${itemsError.message}`,
        );
      }

      const { error: orderError } = await supabase
        .from("service_orders")
        .update({
          status: "budget_pending",
        })
        .eq("id", order.id);

      if (orderError) {
        throw new Error(
          `Erro ao atualizar atendimento: ${orderError.message}`,
        );
      }

      setMessage("Orçamento salvo com sucesso.");
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Erro inesperado ao salvar orçamento.",
      );
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-96 items-center justify-center text-[#94A3B8]">
        Carregando orçamento...
      </div>
    );
  }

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
            OS #{order?.order_number ?? orderId}
          </p>

          <h1 className="text-2xl font-bold text-[#F8FAFC]">
            Orçamento
          </h1>
        </div>
      </header>

      {message && (
        <div className="rounded-lg border border-[#263241] bg-[#141A22] p-4 text-sm text-[#CBD5E1]">
          {message}
        </div>
      )}

      <form onSubmit={saveBudget} className="space-y-6">
        <section className="rounded-xl border border-[#263241] bg-[#141A22] p-5">
          <div className="mb-5 flex items-center gap-3">
            <FileText size={22} className="text-[#60A5FA]" />

            <div>
              <h2 className="font-semibold text-[#F8FAFC]">
                Itens do orçamento
              </h2>

              <p className="text-sm text-[#94A3B8]">
                {order?.customers?.full_name ??
                  "Cliente não informado"}{" "}
                ·{" "}
                {order?.vehicles?.brand ?? ""}{" "}
                {order?.vehicles?.model ?? ""}{" "}
                {order?.vehicles?.plate
                  ? `(${order.vehicles.plate})`
                  : ""}
              </p>
            </div>
          </div>

          <div className="space-y-3">
            {items.length === 0 && (
              <div className="rounded-lg border border-dashed border-[#263241] p-6 text-center text-sm text-[#94A3B8]">
                Nenhum item adicionado.
              </div>
            )}

            {items.map((item) => (
              <div
                key={item.id}
                className="grid gap-3 rounded-lg border border-[#263241] bg-[#0B0F14] p-4 md:grid-cols-[1fr_150px_110px_140px_auto]"
              >
                <input
                  value={item.description}
                  onChange={(event) =>
                    updateItem(
                      item.id,
                      "description",
                      event.target.value,
                    )
                  }
                  placeholder="Descrição do serviço ou peça"
                  className="rounded-lg border border-[#263241] bg-[#141A22] px-3 py-2 text-sm text-[#F8FAFC] outline-none placeholder:text-[#64748B] focus:border-[#2563EB]"
                />

                <select
                  value={item.item_type}
                  onChange={(event) =>
                    updateItem(
                      item.id,
                      "item_type",
                      event.target.value as ItemType,
                    )
                  }
                  className="rounded-lg border border-[#263241] bg-[#141A22] px-3 py-2 text-sm text-[#F8FAFC] outline-none focus:border-[#2563EB]"
                >
                  <option value="service">Serviço</option>
                  <option value="part">Peça</option>
                </select>

                <input
                  type="number"
                  min="1"
                  step="0.01"
                  value={item.quantity}
                  onChange={(event) =>
                    updateItem(
                      item.id,
                      "quantity",
                      Number(event.target.value),
                    )
                  }
                  placeholder="Qtd."
                  className="rounded-lg border border-[#263241] bg-[#141A22] px-3 py-2 text-sm text-[#F8FAFC] outline-none placeholder:text-[#64748B] focus:border-[#2563EB]"
                />

                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={item.unit_price}
                  onChange={(event) =>
                    updateItem(
                      item.id,
                      "unit_price",
                      Number(event.target.value),
                    )
                  }
                  placeholder="Preço unitário"
                  className="rounded-lg border border-[#263241] bg-[#141A22] px-3 py-2 text-sm text-[#F8FAFC] outline-none placeholder:text-[#64748B] focus:border-[#2563EB]"
                />

                <button
                  type="button"
                  onClick={() => removeItem(item.id)}
                  aria-label="Remover item"
                  className="flex items-center justify-center rounded-lg border border-[#F43F5E]/30 px-3 py-2 text-[#F43F5E] transition hover:bg-[#F43F5E]/10"
                >
                  <Trash2 size={18} />
                </button>
              </div>
            ))}
          </div>

          <div className="mt-4 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => addItem("service")}
              className="inline-flex items-center gap-2 rounded-lg border border-[#263241] px-4 py-2 text-sm text-[#CBD5E1] transition hover:border-[#2563EB] hover:text-white"
            >
              <Plus size={16} />
              Adicionar serviço
            </button>

            <button
              type="button"
              onClick={() => addItem("part")}
              className="inline-flex items-center gap-2 rounded-lg border border-[#263241] px-4 py-2 text-sm text-[#CBD5E1] transition hover:border-[#2563EB] hover:text-white"
            >
              <Plus size={16} />
              Adicionar peça
            </button>
          </div>
        </section>

        <section className="grid gap-6 rounded-xl border border-[#263241] bg-[#141A22] p-5 md:grid-cols-2">
          <div>
            <label className="mb-2 block text-sm text-[#CBD5E1]">
              Observações
            </label>

            <textarea
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              rows={5}
              placeholder="Condições, prazo e observações..."
              className="w-full resize-none rounded-lg border border-[#263241] bg-[#0B0F14] px-4 py-3 text-sm text-[#F8FAFC] outline-none placeholder:text-[#64748B] focus:border-[#2563EB]"
            />
          </div>

          <div className="space-y-4">
            <TotalLine label="Subtotal" value={subtotal} />

            <div>
              <label className="mb-2 block text-sm text-[#CBD5E1]">
                Desconto
              </label>

              <input
                type="number"
                min="0"
                step="0.01"
                value={discount}
                onChange={(event) => setDiscount(event.target.value)}
                className="w-full rounded-lg border border-[#263241] bg-[#0B0F14] px-4 py-3 text-[#F8FAFC] outline-none focus:border-[#2563EB]"
              />
            </div>

            <TotalLine label="Total" value={total} highlight />
          </div>
        </section>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-[#2563EB] px-6 py-3 font-semibold text-white transition hover:bg-[#3B82F6] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {saving ? "Salvando..." : "Salvar orçamento"}
          </button>
        </div>
      </form>
    </main>
  );
}

function TotalLine({
  label,
  value,
  highlight = false,
}: {
  label: string;
  value: number;
  highlight?: boolean;
}) {
  return (
    <div
      className={`flex items-center justify-between border-b border-[#263241] pb-3 ${
        highlight
          ? "text-lg font-bold text-[#F8FAFC]"
          : "text-[#CBD5E1]"
      }`}
    >
      <span>{label}</span>

      <span>
        {value.toLocaleString("pt-BR", {
          style: "currency",
          currency: "BRL",
        })}
      </span>
    </div>
  );
}