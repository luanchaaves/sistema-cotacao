# Diretrizes de Contribuição e Engenharia Segura — RoboLed Partner

Bem-vindo ao repositório oficial da RoboLed Partner. Todo o desenvolvimento deve seguir rigorosamente as diretrizes estabelecidas pelo programa **RoboLed Shield**.

---

## 1. Princípios de Engenharia
1. **Security by Design**: Nenhuma funcionalidade deve ser implementada sem análise de modelo de ameaças e validação de permissões.
2. **Zero Trust & RBAC**: Todo endpoint novo deve exigir autenticação e verificação explícita de escopo/permissão de perfil.
3. **Data Protection & LGPD**: Dados sensíveis (CPF, CNPJ, senhas, telefones, valores monetários) devem ser tratados com criptografia AES-256-GCM em repouso e TLS 1.3 em trânsito.
4. **Resiliência e Continuidade**: Mudanças no schema de banco de dados devem ser retrocompatíveis e migradas sem tempo de inatividade ou perda de dados.

---

## 2. Padrão de Branches e Commits

### Estratégia de Branching
- `main`: Branch de produção protegida. Apenas merges autorizados via Pull Request e Quality Gate 100% aprovado.
- `develop`: Branch de integração e homologação contínua.
- `feature/*`: Novas funcionalidades ou melhorias de arquitetura.
- `security/*` ou `fix/*`: Correções de segurança e hotfixes críticos.

### Padrão de Commits (Conventional Commits)
- `feat(modulo): mensagem` — Nova funcionalidade.
- `fix(modulo): mensagem` — Correção de bug.
- `sec(modulo): mensagem` — Implementação ou correção de segurança.
- `test(modulo): mensagem` — Adição ou refatoração de testes.
- `docs(modulo): mensagem` — Atualização de documentação.
- `refactor(modulo): mensagem` — Refatoração de código sem alteração de comportamento.

---

## 3. Checklist Obrigatório para Pull Requests
Antes de abrir um PR ou solicitar merge, garanta que:
- [ ] Todos os testes automatizados locais estejam passando (`npm test` / `npm run test:run`).
- [ ] O linter e a compilação TypeScript executem sem erros (`npm run build`).
- [ ] Nenhum segredo, senha, chave privada ou token esteja exposto no código ou histórico.
- [ ] Todos os novos inputs de API possuam validação Zod / Joi tipada.
- [ ] Logs operacionais não imprimam dados pessoais identificáveis (PII) ou tokens JWT.
- [ ] `CHANGELOG.md` e documentações técnicas pertinentes estejam devidamente atualizados.
