"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function TesteSupabasePage() {
  const [status, setStatus] = useState("Testando conexão...");

  useEffect(() => {
    async function testarConexao() {
      const supabase = createClient();

      const { error } = await supabase
        .from("customers")
        .select("id")
        .limit(1);

      if (error) {
        setStatus(`Erro: ${error.message}`);
        return;
      }

      setStatus("Conexão com o Supabase funcionando!");
    }

    testarConexao();
  }, []);

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#0B0F14] p-6 text-[#F8FAFC]">
      <div className="rounded-xl border border-[#263241] bg-[#141A22] p-8">
        <h1 className="mb-3 text-xl font-semibold">MOTRIX</h1>
        <p className="text-[#94A3B8]">{status}</p>
      </div>
    </main>
  );
}