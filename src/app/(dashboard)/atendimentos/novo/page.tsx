"use client";

import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { ArrowLeft, Car, CheckCircle2, Search } from "lucide-react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";


type VehicleResult = {
  id: string;
  plate: string;
  brand: string | null;
  model: string | null;
  vehicle_year: number | null;
  color: string | null;
  current_mileage: number | null;
  customer_id: string;
  customers: {
    id: string;
    full_name: string;
    phone: string | null;
    whatsapp: string | null;
  } | null;
};

export default function NewServiceOrderPage() {
  const supabase = createClient();
  const router = useRouter();


  const [plate, setPlate] = useState("");
  const [vehicle, setVehicle] = useState<VehicleResult | null>(null);
  const [searching, setSearching] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  const [customerName, setCustomerName] = useState("");
  const [customerWhatsapp, setCustomerWhatsapp] = useState("");
  const [brand, setBrand] = useState("");
  const [model, setModel] = useState("");
  const [vehicleYear, setVehicleYear] = useState("");
  const [color, setColor] = useState("");
  const [mileage, setMileage] = useState("");
  const [customerRequest, setCustomerRequest] = useState("");
  const [fuelLevel, setFuelLevel] = useState("");
  const [belongings, setBelongings] = useState("");
  const [generalNotes, setGeneralNotes] = useState("");

  function normalizePlate(value: string) {
    return value.replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
  }

  async function searchVehicle() {
    const normalizedPlate = normalizePlate(plate);

    if (!normalizedPlate) {
      setMessage("Informe a placa do veículo.");
      return;
    }

    setSearching(true);
    setMessage("");
    setVehicle(null);

    const { data, error } = await supabase
      .from("vehicles")
      .select(`
        id,
        plate,
        brand,
        model,
        vehicle_year,
        color,
        current_mileage,
        customer_id,
        customers (
          id,
          full_name,
          phone,
          whatsapp
        )
      `)
      .eq("plate", normalizedPlate)
      .maybeSingle();

    setSearching(false);

    if (error) {
      setMessage(`Erro ao pesquisar veículo: ${error.message}`);
      return;
    }

    if (data) {
      const foundVehicle = data as unknown as VehicleResult;

      setVehicle(foundVehicle);
      setCustomerName(foundVehicle.customers?.full_name ?? "");
      setCustomerWhatsapp(
        foundVehicle.customers?.whatsapp ??
          foundVehicle.customers?.phone ??
          "",
      );
      setBrand(foundVehicle.brand ?? "");
      setModel(foundVehicle.model ?? "");
      setVehicleYear(foundVehicle.vehicle_year?.toString() ?? "");
      setColor(foundVehicle.color ?? "");
      setMileage(foundVehicle.current_mileage?.toString() ?? "");
      setMessage("Veículo encontrado.");
      return;
    }

    setMessage(
      "Veículo não encontrado. Preencha os dados para realizar um novo cadastro.",
    );
  }

  async function createServiceOrder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!plate || !customerName || !brand || !model) {
      setMessage(
        "Preencha a placa, o nome do cliente, a marca e o modelo do veículo.",
      );
      return;
    }

    setSaving(true);
    setMessage("");

    try {
      let customerId = vehicle?.customer_id;
      let vehicleId = vehicle?.id;

      if (!customerId) {
        const { data: customer, error: customerError } = await supabase
          .from("customers")
          .insert({
            full_name: customerName,
            whatsapp: customerWhatsapp || null,
          })
          .select("id")
          .single();

        if (customerError) {
          throw new Error(
            `Erro ao cadastrar cliente: ${customerError.message}`,
          );
        }

        customerId = customer.id;
      }

      if (!vehicleId) {
        const { data: newVehicle, error: vehicleError } = await supabase
          .from("vehicles")
          .insert({
            customer_id: customerId,
            plate: normalizePlate(plate),
            brand,
            model,
            vehicle_year: vehicleYear ? Number(vehicleYear) : null,
            color: color || null,
            current_mileage: mileage ? Number(mileage) : null,
          })
          .select("id")
          .single();

        if (vehicleError) {
          throw new Error(
            `Erro ao cadastrar veículo: ${vehicleError.message}`,
          );
        }

        vehicleId = newVehicle.id;
      }

      const { data: order, error: orderError } = await supabase
        .from("service_orders")
        .insert({
          customer_id: customerId,
          vehicle_id: vehicleId,
          status: "open",
          mileage: mileage ? Number(mileage) : null,
          fuel_level: fuelLevel || null,
          belongings: belongings || null,
          customer_request: customerRequest || null,
          general_notes: generalNotes || null,
        })
        .select("id, order_number")
        .single();

      if (orderError) {
        throw new Error(`Erro ao abrir atendimento: ${orderError.message}`);
      }

      router.push(`/atendimentos/${order.id}`);
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Erro inesperado.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex items-center gap-4">
        <Link
          href="/dashboard"
          className="rounded-lg border border-[#263241] p-2 text-[#94A3B8] transition hover:bg-[#141A22] hover:text-white"
        >
          <ArrowLeft size={20} />
        </Link>

        <div>
          <p className="text-sm text-[#94A3B8]">Atendimentos</p>
          <h1 className="text-2xl font-bold text-[#F8FAFC]">
            Novo atendimento
          </h1>
        </div>
      </div>

      <form onSubmit={createServiceOrder} className="space-y-6">
        <section className="rounded-xl border border-[#263241] bg-[#141A22] p-5 sm:p-6">
          <div className="mb-5 flex items-center gap-3">
            <div className="rounded-lg bg-[#2563EB]/15 p-2 text-[#60A5FA]">
              <Search size={20} />
            </div>

            <div>
              <h2 className="font-semibold text-[#F8FAFC]">
                Pesquisa do veículo
              </h2>
              <p className="text-sm text-[#94A3B8]">
                Pesquise por placa para localizar um cadastro existente.
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <input
              value={plate}
              onChange={(event) => setPlate(normalizePlate(event.target.value))}
              placeholder="Digite a placa"
              maxLength={7}
              className="w-full rounded-lg border border-[#263241] bg-[#0B0F14] px-4 py-3 uppercase text-[#F8FAFC] outline-none placeholder:text-[#64748B] focus:border-[#2563EB]"
            />

            <button
              type="button"
              onClick={searchVehicle}
              disabled={searching}
              className="flex items-center justify-center gap-2 rounded-lg bg-[#2563EB] px-5 py-3 font-semibold text-white transition hover:bg-[#3B82F6] disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Search size={18} />
              {searching ? "Pesquisando..." : "Pesquisar placa"}
            </button>
          </div>

          {message && (
            <div className="mt-4 flex items-center gap-2 rounded-lg border border-[#263241] bg-[#0B0F14] p-3 text-sm text-[#94A3B8]">
              {message.includes("sucesso") || message.includes("encontrado") ? (
                <CheckCircle2 size={18} className="text-[#10B981]" />
              ) : null}
              {message}
            </div>
          )}
        </section>

        <section className="rounded-xl border border-[#263241] bg-[#141A22] p-5 sm:p-6">
          <div className="mb-5 flex items-center gap-3">
            <div className="rounded-lg bg-[#2563EB]/15 p-2 text-[#60A5FA]">
              <Car size={20} />
            </div>

            <div>
              <h2 className="font-semibold text-[#F8FAFC]">
                Cliente e veículo
              </h2>
              <p className="text-sm text-[#94A3B8]">
                Confira ou preencha os dados do atendimento.
              </p>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <Field
              label="Nome do cliente"
              value={customerName}
              onChange={setCustomerName}
              placeholder="Nome completo"
              required
            />

            <Field
              label="WhatsApp"
              value={customerWhatsapp}
              onChange={setCustomerWhatsapp}
              placeholder="(00) 00000-0000"
            />

            <Field
              label="Marca"
              value={brand}
              onChange={setBrand}
              placeholder="Ex.: Toyota"
              required
            />

            <Field
              label="Modelo"
              value={model}
              onChange={setModel}
              placeholder="Ex.: Corolla"
              required
            />

            <Field
              label="Ano"
              value={vehicleYear}
              onChange={setVehicleYear}
              placeholder="Ex.: 2022"
              type="number"
            />

            <Field
              label="Cor"
              value={color}
              onChange={setColor}
              placeholder="Ex.: Preto"
            />

            <Field
              label="Quilometragem"
              value={mileage}
              onChange={setMileage}
              placeholder="Ex.: 85000"
              type="number"
            />

            <div>
              <label className="mb-2 block text-sm text-[#CBD5E1]">
                Nível de combustível
              </label>

              <select
                value={fuelLevel}
                onChange={(event) => setFuelLevel(event.target.value)}
                className="w-full rounded-lg border border-[#263241] bg-[#0B0F14] px-4 py-3 text-[#F8FAFC] outline-none focus:border-[#2563EB]"
              >
                <option value="">Selecione</option>
                <option value="empty">Reserva</option>
                <option value="quarter">1/4</option>
                <option value="half">1/2</option>
                <option value="three_quarters">3/4</option>
                <option value="full">Cheio</option>
              </select>
            </div>
          </div>
        </section>

        <section className="rounded-xl border border-[#263241] bg-[#141A22] p-5 sm:p-6">
          <h2 className="mb-5 font-semibold text-[#F8FAFC]">
            Informações da chegada
          </h2>

          <div className="space-y-4">
            <TextArea
              label="Solicitação do cliente"
              value={customerRequest}
              onChange={setCustomerRequest}
              placeholder="Descreva o que o cliente relatou..."
            />

            <TextArea
              label="Objetos deixados no veículo"
              value={belongings}
              onChange={setBelongings}
              placeholder="Ex.: mochila no banco traseiro..."
            />

            <TextArea
              label="Observações gerais"
              value={generalNotes}
              onChange={setGeneralNotes}
              placeholder="Outras observações da recepção..."
            />
          </div>
        </section>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-[#2563EB] px-6 py-3 font-semibold text-white transition hover:bg-[#3B82F6] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {saving ? "Salvando..." : "Abrir atendimento"}
          </button>
        </div>
      </form>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  placeholder,
  type = "text",
  required = false,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  type?: string;
  required?: boolean;
}) {
  return (
    <div>
      <label className="mb-2 block text-sm text-[#CBD5E1]">
        {label}
        {required && <span className="ml-1 text-[#F43F5E]">*</span>}
      </label>

      <input
        required={required}
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="w-full rounded-lg border border-[#263241] bg-[#0B0F14] px-4 py-3 text-[#F8FAFC] outline-none placeholder:text-[#64748B] focus:border-[#2563EB]"
      />
    </div>
  );
}

function TextArea({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}) {
  return (
    <div>
      <label className="mb-2 block text-sm text-[#CBD5E1]">{label}</label>

      <textarea
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        rows={3}
        className="w-full resize-none rounded-lg border border-[#263241] bg-[#0B0F14] px-4 py-3 text-[#F8FAFC] outline-none placeholder:text-[#64748B] focus:border-[#2563EB]"
      />
    </div>
  );
}