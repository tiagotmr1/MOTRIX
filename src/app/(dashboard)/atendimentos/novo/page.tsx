"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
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
  fuel_type: string | null;
  customer_id: string;
  customers: {
    id: string;
    full_name: string;
    phone: string | null;
    whatsapp: string | null;
    customer_type: "individual" | "company" | null;
  } | null;
};

type CustomerType = "individual" | "company";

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
  const [customerType, setCustomerType] =
    useState<CustomerType>("individual");

  const [brand, setBrand] = useState("");
  const [model, setModel] = useState("");
  const [vehicleYear, setVehicleYear] = useState("");
  const [color, setColor] = useState("");
  const [mileage, setMileage] = useState("");
  const [fuelType, setFuelType] = useState("");

  const [fuelLevel, setFuelLevel] = useState("");
  const [belongings, setBelongings] = useState("");
  const [customerRequest, setCustomerRequest] = useState("");
  const [generalNotes, setGeneralNotes] = useState("");

  const [paymentMethod, setPaymentMethod] = useState("");
  const [installments, setInstallments] = useState("1");

  function normalizePlate(value: string) {
    return value.replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
  }

  function clearVehicleData() {
    setVehicle(null);
    setCustomerName("");
    setCustomerWhatsapp("");
    setCustomerType("individual");
    setBrand("");
    setModel("");
    setVehicleYear("");
    setColor("");
    setMileage("");
    setFuelType("");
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
      .select(
        `
        id,
        plate,
        brand,
        model,
        vehicle_year,
        color,
        current_mileage,
        fuel_type,
        customer_id,
        customers (
          id,
          full_name,
          phone,
          whatsapp,
          customer_type
        )
      `,
      )
      .eq("plate", normalizedPlate)
      .maybeSingle();

    setSearching(false);

    if (error) {
      setMessage(`Erro ao pesquisar veículo: ${error.message}`);
      return;
    }

    if (!data) {
      clearVehicleData();
      setPlate(normalizedPlate);
      setMessage(
        "Veículo não encontrado. Preencha os dados para realizar um novo cadastro.",
      );
      return;
    }

    const foundVehicle = data as unknown as VehicleResult;

    setVehicle(foundVehicle);
    setPlate(foundVehicle.plate);
    setCustomerName(foundVehicle.customers?.full_name ?? "");
    setCustomerWhatsapp(
      foundVehicle.customers?.whatsapp ??
        foundVehicle.customers?.phone ??
        "",
    );
    setCustomerType(
      foundVehicle.customers?.customer_type ?? "individual",
    );
    setBrand(foundVehicle.brand ?? "");
    setModel(foundVehicle.model ?? "");
    setVehicleYear(foundVehicle.vehicle_year?.toString() ?? "");
    setColor(foundVehicle.color ?? "");
    setMileage(foundVehicle.current_mileage?.toString() ?? "");
    setFuelType(foundVehicle.fuel_type ?? "");
    setMessage("Veículo encontrado.");
  }

  async function createServiceOrder(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    const normalizedPlate = normalizePlate(plate);

    if (
      !normalizedPlate ||
      !customerName.trim() ||
      !brand.trim() ||
      !model.trim()
    ) {
      setMessage(
        "Preencha a placa, o nome do cliente, a marca e o modelo do veículo.",
      );
      return;
    }

    const parsedInstallments = Number(installments);

    if (
      !Number.isInteger(parsedInstallments) ||
      parsedInstallments < 1
    ) {
      setMessage("Informe uma quantidade válida de parcelas.");
      return;
    }

    setSaving(true);
    setMessage("");

    try {
      let customerId = vehicle?.customer_id ?? null;
      let vehicleId = vehicle?.id ?? null;

      if (!customerId) {
        const { data: customer, error: customerError } =
          await supabase
            .from("customers")
            .insert({
              full_name: customerName.trim(),
              whatsapp: customerWhatsapp.trim() || null,
              customer_type: customerType,
            })
            .select("id")
            .single();

        if (customerError) {
          throw new Error(
            `Erro ao cadastrar cliente: ${customerError.message}`,
          );
        }

        customerId = customer.id;
      } else {
        const { error: customerUpdateError } = await supabase
          .from("customers")
          .update({
            full_name: customerName.trim(),
            whatsapp: customerWhatsapp.trim() || null,
            customer_type: customerType,
          })
          .eq("id", customerId);

        if (customerUpdateError) {
          throw new Error(
            `Erro ao atualizar cliente: ${customerUpdateError.message}`,
          );
        }
      }

      if (!vehicleId) {
        const { data: newVehicle, error: vehicleError } =
          await supabase
            .from("vehicles")
            .insert({
              customer_id: customerId,
              plate: normalizedPlate,
              brand: brand.trim(),
              model: model.trim(),
              vehicle_year: vehicleYear
                ? Number(vehicleYear)
                : null,
              color: color.trim() || null,
              current_mileage: mileage
                ? Number(mileage)
                : null,
              fuel_type: fuelType || null,
            })
            .select("id")
            .single();

        if (vehicleError) {
          throw new Error(
            `Erro ao cadastrar veículo: ${vehicleError.message}`,
          );
        }

        vehicleId = newVehicle.id;
      } else {
        const { error: vehicleUpdateError } = await supabase
          .from("vehicles")
          .update({
            brand: brand.trim(),
            model: model.trim(),
            vehicle_year: vehicleYear
              ? Number(vehicleYear)
              : null,
            color: color.trim() || null,
            current_mileage: mileage
              ? Number(mileage)
              : null,
            fuel_type: fuelType || null,
          })
          .eq("id", vehicleId);

        if (vehicleUpdateError) {
          throw new Error(
            `Erro ao atualizar veículo: ${vehicleUpdateError.message}`,
          );
        }
      }

      const { data: order, error: orderError } = await supabase
        .from("service_orders")
        .insert({
          customer_id: customerId,
          vehicle_id: vehicleId,
          status: "open",
          mileage: mileage ? Number(mileage) : null,
          fuel_level: fuelLevel || null,
          belongings: belongings.trim() || null,
          customer_request: customerRequest.trim() || null,
          general_notes: generalNotes.trim() || null,
          payment_method: paymentMethod || null,
          installments: parsedInstallments,
        })
        .select("id, order_number")
        .single();

      if (orderError) {
        throw new Error(
          `Erro ao abrir atendimento: ${orderError.message}`,
        );
      }

      router.push(`/atendimentos/${order.id}`);
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Erro inesperado ao abrir atendimento.",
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
              onChange={(event) =>
                setPlate(normalizePlate(event.target.value))
              }
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  void searchVehicle();
                }
              }}
              placeholder="Digite a placa"
              maxLength={7}
              className="w-full rounded-lg border border-[#263241] bg-[#0B0F14] px-4 py-3 uppercase text-[#F8FAFC] outline-none placeholder:text-[#64748B] focus:border-[#2563EB]"
            />

            <button
              type="button"
              onClick={() => void searchVehicle()}
              disabled={searching}
              className="flex items-center justify-center gap-2 rounded-lg bg-[#2563EB] px-5 py-3 font-semibold text-white transition hover:bg-[#3B82F6] disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Search size={18} />
              {searching ? "Pesquisando..." : "Pesquisar placa"}
            </button>
          </div>

          {message && (
            <div className="mt-4 flex items-center gap-2 rounded-lg border border-[#263241] bg-[#0B0F14] p-3 text-sm text-[#94A3B8]">
              {message.includes("encontrado") ||
              message.includes("sucesso") ? (
                <CheckCircle2
                  size={18}
                  className="text-[#10B981]"
                />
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

            <SelectField
              label="Tipo de cliente"
              value={customerType}
              onChange={(value) =>
                setCustomerType(value as CustomerType)
              }
              options={[
                { value: "individual", label: "Pessoa física" },
                { value: "company", label: "Pessoa jurídica" },
              ]}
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

            <SelectField
              label="Tipo de combustível"
              value={fuelType}
              onChange={setFuelType}
              options={[
                { value: "", label: "Selecione" },
                { value: "gasoline", label: "Gasolina" },
                { value: "ethanol", label: "Etanol" },
                { value: "flex", label: "Flex" },
                { value: "diesel", label: "Diesel" },
                { value: "electric", label: "Elétrico" },
                { value: "hybrid", label: "Híbrido" },
                { value: "other", label: "Outro" },
              ]}
            />

            <SelectField
              label="Nível de combustível"
              value={fuelLevel}
              onChange={setFuelLevel}
              options={[
                { value: "", label: "Selecione" },
                { value: "empty", label: "Reserva" },
                { value: "quarter", label: "1/4" },
                { value: "half", label: "1/2" },
                {
                  value: "three_quarters",
                  label: "3/4",
                },
                { value: "full", label: "Cheio" },
              ]}
            />

            <SelectField
              label="Forma de pagamento"
              value={paymentMethod}
              onChange={setPaymentMethod}
              options={[
                { value: "", label: "Selecione" },
                { value: "cash", label: "Dinheiro" },
                { value: "pix", label: "Pix" },
                { value: "card", label: "Cartão" },
                { value: "other", label: "Outro" },
              ]}
            />

            <Field
              label="Quantidade de parcelas"
              value={installments}
              onChange={setInstallments}
              placeholder="Ex.: 1"
              type="number"
              min="1"
            />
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
  min,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  type?: string;
  required?: boolean;
  min?: string;
}) {
  return (
    <div>
      <label className="mb-2 block text-sm text-[#CBD5E1]">
        {label}
        {required && (
          <span className="ml-1 text-[#F43F5E]">*</span>
        )}
      </label>

      <input
        required={required}
        type={type}
        min={min}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="w-full rounded-lg border border-[#263241] bg-[#0B0F14] px-4 py-3 text-[#F8FAFC] outline-none placeholder:text-[#64748B] focus:border-[#2563EB]"
      />
    </div>
  );
}

function SelectField({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: Array<{
    value: string;
    label: string;
  }>;
}) {
  return (
    <div>
      <label className="mb-2 block text-sm text-[#CBD5E1]">
        {label}
      </label>

      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="w-full rounded-lg border border-[#263241] bg-[#0B0F14] px-4 py-3 text-[#F8FAFC] outline-none focus:border-[#2563EB]"
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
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
      <label className="mb-2 block text-sm text-[#CBD5E1]">
        {label}
      </label>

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