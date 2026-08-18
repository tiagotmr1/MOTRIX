"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, Check, Save } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type ChecklistStatus =
  | "ok"
  | "damaged"
  | "missing"
  | "not_checked"
  | "not_applicable";

type ChecklistItem = {
  id?: string;
  category: string;
  item_name: string;
  status: ChecklistStatus;
  observation: string;
};

const defaultItems = [
  ["Parte externa", "Frente do veículo"],
  ["Parte externa", "Traseira do veículo"],
  ["Parte externa", "Lateral esquerda"],
  ["Parte externa", "Lateral direita"],
  ["Parte externa", "Capô"],
  ["Parte externa", "Teto"],
  ["Parte externa", "Porta-malas"],
  ["Vidros e iluminação", "Para-brisa"],
  ["Vidros e iluminação", "Vidros laterais"],
  ["Vidros e iluminação", "Retrovisores"],
  ["Vidros e iluminação", "Faróis"],
  ["Vidros e iluminação", "Lanternas"],
  ["Pneus e rodas", "Pneu dianteiro esquerdo"],
  ["Pneus e rodas", "Pneu dianteiro direito"],
  ["Pneus e rodas", "Pneu traseiro esquerdo"],
  ["Pneus e rodas", "Pneu traseiro direito"],
  ["Pneus e rodas", "Rodas"],
  ["Parte interna", "Bancos"],
  ["Parte interna", "Painel"],
  ["Parte interna", "Volante"],
  ["Parte interna", "Tapetes"],
  ["Parte interna", "Porta-luvas"],
  ["Acessórios", "Estepe"],
  ["Acessórios", "Macaco"],
  ["Acessórios", "Chave de roda"],
  ["Acessórios", "Objetos deixados no veículo"],
];

const statusOptions: {
  value: ChecklistStatus;
  label: string;
  className: string;
}[] = [
  {
    value: "ok",
    label: "Conforme",
    className: "border-[#10B981] bg-[#10B981]/15 text-[#34D399]",
  },
  {
    value: "damaged",
    label: "Com avaria",
    className: "border-[#F43F5E] bg-[#F43F5E]/15 text-[#FB7185]",
  },
  {
    value: "missing",
    label: "Ausente",
    className: "border-[#F59E0B] bg-[#F59E0B]/15 text-[#FBBF24]",
  },
  {
    value: "not_applicable",
    label: "N/A",
    className: "border-[#64748B] bg-[#64748B]/15 text-[#CBD5E1]",
  },
];

export default function ChecklistPage() {
  const params = useParams();
  const router = useRouter();
  const supabase = createClient();

  const [items, setItems] = useState<ChecklistItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  const orderId = params.id as string;

  useEffect(() => {
    async function loadChecklist() {
      const { data, error } = await supabase
        .from("checklist_items")
        .select("id, category, item_name, status, observation")
        .eq("service_order_id", orderId)
        .order("category")
        .order("item_name");

      if (error) {
        setMessage(error.message);
        setLoading(false);
        return;
      }

      if (data && data.length > 0) {
        setItems(
          data.map((item) => ({
            ...item,
            observation: item.observation ?? "",
          })),
        );
        setLoading(false);
        return;
      }

      setItems(
        defaultItems.map(([category, item_name]) => ({
          category,
          item_name,
          status: "not_checked",
          observation: "",
        })),
      );

      setLoading(false);
    }

    loadChecklist();
  }, [orderId]);

  const groupedItems = useMemo(() => {
    return items.reduce<Record<string, ChecklistItem[]>>((groups, item) => {
      if (!groups[item.category]) {
        groups[item.category] = [];
      }

      groups[item.category].push(item);
      return groups;
    }, {});
  }, [items]);

  const completedItems = items.filter(
    (item) => item.status !== "not_checked",
  ).length;

  function updateItem(
    index: number,
    changes: Partial<ChecklistItem>,
  ) {
    setItems((currentItems) =>
      currentItems.map((item, itemIndex) =>
        itemIndex === index ? { ...item, ...changes } : item,
      ),
    );
  }

  async function saveChecklist() {
    if (items.length === 0) return;

    setSaving(true);
    setMessage("");

    const payload = items.map((item) => ({
      ...(item.id ? { id: item.id } : {}),
      service_order_id: orderId,
      category: item.category,
      item_name: item.item_name,
      status: item.status,
      observation: item.observation || null,
    }));

    const { data, error } = await supabase
      .from("checklist_items")
      .upsert(payload, {
      onConflict: "service_order_id,item_name",
    })
     .select("id, category, item_name, status, observation");

    if (error) {
      setMessage(`Erro ao salvar checklist: ${error.message}`);
      setSaving(false);
      return;
    }

    setItems(
      (data ?? []).map((item) => ({
        ...item,
        observation: item.observation ?? "",
      })),
    );

    await supabase
      .from("service_orders")
      .update({ status: "checklist" })
      .eq("id", orderId);

    setMessage("Checklist salvo com sucesso.");
    setSaving(false);
  }

  if (loading) {
    return (
      <div className="flex min-h-96 items-center justify-center text-[#94A3B8]">
        Carregando checklist...
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6 pb-24">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex items-center gap-4">
          <button
            onClick={() => router.back()}
            className="rounded-lg border border-[#263241] p-2 text-[#94A3B8] hover:bg-[#141A22] hover:text-white"
          >
            <ArrowLeft size={20} />
          </button>

          <div>
            <p className="text-sm text-[#94A3B8]">Ordem de serviço</p>
            <h1 className="text-2xl font-bold text-[#F8FAFC]">
              Checklist do veículo
            </h1>
          </div>
        </div>

        <div className="rounded-lg border border-[#263241] bg-[#141A22] px-4 py-3 text-sm text-[#94A3B8]">
          {completedItems} de {items.length} itens verificados
        </div>
      </header>

      {message && (
        <div className="flex items-center gap-2 rounded-lg border border-[#10B981]/30 bg-[#10B981]/10 px-4 py-3 text-sm text-[#34D399]">
          <Check size={18} />
          {message}
        </div>
      )}

      <div className="space-y-5">
        {Object.entries(groupedItems).map(([category, categoryItems]) => (
          <section
            key={category}
            className="rounded-xl border border-[#263241] bg-[#141A22] p-4 sm:p-6"
          >
            <h2 className="mb-4 text-lg font-semibold text-[#F8FAFC]">
              {category}
            </h2>

            <div className="space-y-4">
              {categoryItems.map((item) => {
                const itemIndex = items.indexOf(item);
                const selectedStatus = statusOptions.find(
                  (option) => option.value === item.status,
                );

                return (
                  <div
                    key={`${item.category}-${item.item_name}`}
                    className="rounded-lg border border-[#263241] bg-[#0B0F14] p-4"
                  >
                    <div className="flex flex-col gap-4">
                      <div className="flex items-center justify-between gap-3">
                        <p className="font-medium text-[#F8FAFC]">
                          {item.item_name}
                        </p>

                        {item.status !== "not_checked" && (
                          <Check className="text-[#10B981]" size={19} />
                        )}
                      </div>

                      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                        {statusOptions.map((option) => {
                          const isSelected = item.status === option.value;

                          return (
                            <button
                              key={option.value}
                              type="button"
                              onClick={() =>
                                updateItem(itemIndex, {
                                  status: option.value,
                                })
                              }
                              className={`min-h-12 rounded-lg border px-3 py-3 text-sm font-medium transition ${
                                isSelected
                                  ? option.className
                                  : "border-[#263241] text-[#94A3B8] hover:bg-[#141A22]"
                              }`}
                            >
                              {option.label}
                            </button>
                          );
                        })}
                      </div>

                      <input
                        value={item.observation}
                        onChange={(event) =>
                          updateItem(itemIndex, {
                            observation: event.target.value,
                          })
                        }
                        placeholder="Observação opcional"
                        className="w-full rounded-lg border border-[#263241] bg-[#141A22] px-3 py-3 text-sm text-[#F8FAFC] outline-none placeholder:text-[#64748B] focus:border-[#2563EB]"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        ))}
      </div>

      <div className="fixed bottom-0 left-0 right-0 border-t border-[#263241] bg-[#10151D]/95 p-4 backdrop-blur">
        <div className="mx-auto flex max-w-5xl justify-end">
          <button
            type="button"
            onClick={saveChecklist}
            disabled={saving}
            className="flex min-h-12 items-center gap-2 rounded-lg bg-[#2563EB] px-6 py-3 font-semibold text-white transition hover:bg-[#3B82F6] disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Save size={18} />
            {saving ? "Salvando..." : "Salvar checklist"}
          </button>
        </div>
      </div>
    </div>
  );
}