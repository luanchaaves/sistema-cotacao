# Política de Segurança — RoboLed Partner

## 1. Visão Geral e Compromisso
A RoboLed Partner adota um modelo de segurança contínua (*Security by Design* e *DevSecOps*), garantindo a proteção de dados comerciais, contratos de locação de robôs e personagens de LED, cotações financeiras e dados pessoais em estrita conformidade com a LGPD (Lei Geral de Proteção de Dados - Lei nº 13.709/2018).

## 2. Versões Suportadas
Apenas as versões ativas do ciclo Enterprise recebem atualizações de segurança e patches regulares.

| Versão | Suporte Ativo | Patches de Segurança |
| :--- | :--- | :--- |
| `2.1.x` (Shield Enterprise) | :white_check_mark: Sim | :white_check_mark: Sim |
| `2.0.x` (Shield V2) | :white_check_mark: Sim | :white_check_mark: Sim |
| `< 2.0.0` (Legado) | :x: Não | :x: Fim do ciclo de vida |

## 3. Reporte Responsável de Vulnerabilidades
Se você identificar uma falha de segurança, vulnerabilidade ou vazamento potencial nos ativos da RoboLed Partner:

1. **Não divulgue publicamente** o problema antes que uma correção tenha sido desenvolvida e implantada.
2. **Canal Oficial**: Envie um e-mail com detalhes técnicos para `seguranca@roboledpartner.com.br` (ou abra um [Security Advisory Privado](https://github.com/luanchaves/sistema-contrato/security/advisories)).
3. **Informações Necessárias**:
   - Descrição detalhada da vulnerabilidade;
   - Prova de conceito (PoC) reproduzível em ambiente isolado;
   - Impacto estimado (confidencialidade, integridade, disponibilidade);
   - Versão e ambiente afetado.

## 4. Prazos de Resposta e SLAs
- **Confirmação inicial do recebimento**: até 24 horas úteis.
- **Triagem e avaliação de impacto**: até 48 horas úteis.
- **Correção e deploy para falhas Críticas (CVSS >= 9.0)**: até 72 horas.
- **Correções para severidade Alta/Média**: até 7 dias corridos.

## 5. Diretrizes Inegociáveis de Segurança
- Proibido qualquer teste de negação de serviço (DoS/DDoS) contra a infraestrutura de produção.
- Proibido qualquer teste que possa causar corrupção ou perda de dados de clientes e contratos.
- Proibido o acesso não autorizado a dados de terceiros ou exfiltração de dados comerciais.
- Toda investigação defensiva deve se limitar à análise estática e ambientes isolados de teste.
