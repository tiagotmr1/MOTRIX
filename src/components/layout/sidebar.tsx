"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  ClipboardList,
  FileText,
  LayoutDashboard,
  Package,
  Settings,
  Users,
  Car,
  Plus,
} from "lucide-react";

const menuItems = [
  {
    label: "Dashboard",
    href: "/dashboard",
    icon: LayoutDashboard,
  },
  {
    label: "Atendimentos",
    href: "/atendimentos",
    icon: ClipboardList,
  },
  {
    label: "Clientes",
    href: "/clientes",
    icon: Users,
  },
  {
    label: "Veículos",
    href: "/veiculos",
    icon: Car,
  },
  {
    label: "Orçamentos",
    href: "/orcamentos",
    icon: FileText,
  },
  {
    label: "Estoque",
    href: "/estoque",
    icon: Package,
  },
  {
    label: "Relatórios",
    href: "/relatorios",
    icon: BarChart3,
  },
  {
    label: "Configurações",
    href: "/configuracoes",
    icon: Settings,
  },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="hidden min-h-screen w-64 shrink-0 border-r border-[#263241] bg-[#10151D] md:flex md:flex-col">
      <div className="border-b border-[#263241] px-6 py-5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#2563EB]">
            <Car size={22} strokeWidth={2.5} />
          </div>

          <div>
            <h1 className="text-lg font-bold tracking-wide text-[#F8FAFC]">
              MOTRIX
            </h1>
            <p className="text-xs text-[#94A3B8]">501 AUTOCENTER</p>
          </div>
        </div>
      </div>

      <div className="px-4 pt-5">
        <Link
          href="/atendimentos/novo"
          className="flex items-center justify-center gap-2 rounded-lg bg-[#2563EB] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#3B82F6]"
        >
          <Plus size={18} />
          Novo atendimento
        </Link>
      </div>

      <nav className="flex-1 space-y-1 px-3 py-6">
        <p className="mb-3 px-3 text-xs font-semibold uppercase tracking-wider text-[#64748B]">
          Menu principal
        </p>

        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href;

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 rounded-lg px-3 py-3 text-sm transition ${
                isActive
                  ? "bg-[#2563EB]/15 font-semibold text-[#60A5FA]"
                  : "text-[#94A3B8] hover:bg-[#141A22] hover:text-[#F8FAFC]"
              }`}
            >
              <Icon size={19} />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-[#263241] p-4">
        <div className="rounded-lg bg-[#141A22] p-3">
          <p className="text-xs text-[#64748B]">Unidade atual</p>
          <p className="mt-1 text-sm font-medium text-[#F8FAFC]">
            501 AUTOCENTER
          </p>
        </div>
      </div>
    </aside>
  );
}