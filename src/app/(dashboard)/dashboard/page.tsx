import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Clock3,
  FileText,
  Plus,
  Wrench,
} from "lucide-react";

const stats = [
  {
    label: "Atendimentos hoje",
    value: "0",
    description: "Nenhum atendimento registrado",
    icon: Wrench,
    color: "text-[#60A5FA]",
    background: "bg-[#2563EB]/15",
  },
  {
    label: "Aguardando aprovação",
    value: "0",
    description: "Orçamentos pendentes",
    icon: Clock3,
    color: "text-[#FBBF24]",
    background: "bg-[#F59E0B]/15",
  },
  {
    label: "Em execução",
    value: "0",
    description: "Serviços em andamento",
    icon: FileText,
    color: "text-[#A78BFA]",
    background: "bg-[#8B5CF6]/15",
  },
  {
    label: "Prontos para entrega",
    value: "0",
    description: "Veículos finalizados",
    icon: CheckCircle2,
    color: "text-[#34D399]",
    background: "bg-[#10B981]/15",
  },
];

export default function DashboardPage() {
  return (
    <div className="space-y-8">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-sm text-[#94A3B8]">Visão geral da oficina</p>
          <h1 className="mt-1 text-2xl font-bold text-[#F8FAFC] sm:text-3xl">
            Olá, administrador
          </h1>
        </div>

        <button className="flex items-center justify-center gap-2 rounded-lg bg-[#2563EB] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#3B82F6]">
          <Plus size={18} />
          Novo atendimento
        </button>
      </header>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon;

          return (
            <div
              key={stat.label}
              className="rounded-xl border border-[#263241] bg-[#141A22] p-5"
            >
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm text-[#94A3B8]">{stat.label}</p>
                  <p className="mt-3 text-3xl font-bold text-[#F8FAFC]">
                    {stat.value}
                  </p>
                </div>

                <div
                  className={`flex h-10 w-10 items-center justify-center rounded-lg ${stat.background} ${stat.color}`}
                >
                  <Icon size={20} />
                </div>
              </div>

              <p className="mt-4 text-xs text-[#64748B]">
                {stat.description}
              </p>
            </div>
          );
        })}
      </section>

      <section className="grid gap-6 xl:grid-cols-[1fr_360px]">
        <div className="rounded-xl border border-[#263241] bg-[#141A22]">
          <div className="flex items-center justify-between border-b border-[#263241] p-5">
            <div>
              <h2 className="font-semibold text-[#F8FAFC]">
                Atendimentos recentes
              </h2>
              <p className="mt-1 text-sm text-[#94A3B8]">
                Acompanhe os últimos veículos recebidos
              </p>
            </div>

            <button className="flex items-center gap-1 text-sm text-[#60A5FA] hover:text-[#93C5FD]">
              Ver todos
              <ArrowUpRight size={16} />
            </button>
          </div>

          <div className="flex min-h-64 items-center justify-center p-6">
            <div className="text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#0B0F14] text-[#64748B]">
                <Wrench size={22} />
              </div>

              <h3 className="mt-4 font-medium text-[#F8FAFC]">
                Nenhum atendimento ainda
              </h3>

              <p className="mt-2 max-w-sm text-sm text-[#94A3B8]">
                Quando um novo veículo for registrado, ele aparecerá nesta
                lista.
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-[#263241] bg-[#141A22]">
          <div className="border-b border-[#263241] p-5">
            <h2 className="font-semibold text-[#F8FAFC]">Atenção necessária</h2>
            <p className="mt-1 text-sm text-[#94A3B8]">
              Pendências da operação
            </p>
          </div>

          <div className="space-y-3 p-5">
            <div className="flex items-start gap-3 rounded-lg border border-[#263241] bg-[#0B0F14] p-4">
              <AlertTriangle className="mt-0.5 text-[#F59E0B]" size={18} />

              <div>
                <p className="text-sm font-medium text-[#F8FAFC]">
                  Nenhuma pendência
                </p>
                <p className="mt-1 text-xs text-[#94A3B8]">
                  As pendências de orçamento e estoque aparecerão aqui.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}