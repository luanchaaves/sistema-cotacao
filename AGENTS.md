# ROBOLED PARTNER — SISTEMA DE COTAÇÃO & PROPOSTAS COMERCIAIS
## Diretrizes de Engenharia e Operação de Agentes (RoboLed Shield)

### 1. Papel do Repositório
O `sistema-cotacao` é o motor de cálculo orçamentário e geração de propostas dinâmicas para clientes que contratam apresentações com robôs de LED de 2,80m e personagens temáticos.

### 2. Regras de Segurança & Integridade de Negócio
- Cálculos de preços, fretes e adicionais devem ser validados no backend via schemas Zod tipados.
- Nenhuma alteração nas tabelas de preços base ou políticas comerciais pode ser efetuada sem consentimento da direção comercial.
- Prevenção rigorosa contra injections e manipulação de parâmetros em formulários de solicitação.

### 3. Quality Gate
- Executar `npm test` antes de qualquer alteração (todos os 15 testes de sanitização, Zod e precificação devem passar).
- Garantir build Next.js com zero erros (`npm run build`).

<!-- BEGIN:nextjs-agent-rules -->
## This is NOT the Next.js you know
This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->
