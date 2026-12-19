# MOTRIX

Sistema web de gestão para autocenter, em desenvolvimento para o Autocenter 501. O objetivo é organizar o atendimento da oficina — do cadastro do atendimento ao acompanhamento do serviço — em uma interface simples, pensada para uso no balcão e em tablet.

> Status: projeto em desenvolvimento. A estrutura atual já inclui o dashboard e o fluxo de atendimentos; novas funcionalidades estão sendo construídas.

## Funcionalidades

- Dashboard com visão geral da operação
- Cadastro de atendimentos (novo atendimento)
- Página de detalhe do atendimento para acompanhamento
- Layout responsivo com navegação lateral (sidebar)
- Integração com Supabase (banco de dados e autenticação via `@supabase/ssr`)

### Em construção / roadmap

- Checklist de inspeção do veículo em tablet
- Consulta de placa e tabela FIPE
- Impressão de ordem de serviço / checklist

## Stack

- [Next.js](https://nextjs.org) 16 (App Router)
- [React](https://react.dev) 19
- [TypeScript](https://www.typescriptlang.org)
- [Tailwind CSS](https://tailwindcss.com) 4
- [Supabase](https://supabase.com)
- [Lucide](https://lucide.dev) (ícones)

## Como rodar

Pré-requisitos: Node.js instalado e um projeto no Supabase.

```bash
# instalar as dependências
npm install

# rodar em desenvolvimento
npm run dev
```

Depois, abra [http://localhost:3000](http://localhost:3000) no navegador.

Configure as variáveis de ambiente do Supabase em um arquivo `.env.local` (URL e chave do projeto) antes de rodar.

## Autor

Desenvolvido por [Tiago de Morais Rocha](https://github.com/tiagotmr1) — desenvolvedor full stack júnior e assistente de TI em Campo Grande/MS.
