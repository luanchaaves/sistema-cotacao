## Descrição das Alterações
Descreva de forma clara e concisa o objetivo deste Pull Request e quais problemas ou requisitos de negócio ele atende.

## Tipo de Mudança
- [ ] 🐛 Correção de bug (sem quebra de compatibilidade)
- [ ] ✨ Nova funcionalidade (sem quebra de compatibilidade)
- [ ] 🔒 Reforço / Correção de Segurança (DevSecOps)
- [ ] ♻️ Refatoração / Melhoria de Desempenho
- [ ] 📝 Atualização de Documentação
- [ ] ⚠️ Breaking Change (requer migração de banco de dados ou alteração contratual de API)

## Quality Gate & Checklist de Segurança
- [ ] Testes automatizados executados e 100% aprovados localmente (`npm test`).
- [ ] Compilação e tipagem TypeScript válidas (`npm run build`).
- [ ] Validação de inputs garantida via schemas Zod em todas as rotas alteradas.
- [ ] Verificação de autenticação e controle de acesso RBAC aplicada.
- [ ] Nenhuma credencial, chave criptográfica ou segredo presente no diff.
- [ ] Logs operacionais não expõem PII (LGPD compliance) nem dados de cartão/senhas.
- [ ] Migrações de banco de dados testadas e comprovadamente não-destrutivas.
- [ ] Registro de alterações incluído no `CHANGELOG.md`.
