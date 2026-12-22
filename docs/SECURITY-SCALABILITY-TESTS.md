# bet-tracker — Auditoria de Segurança, Escalabilidade e Testes

> **Atualização (Dez/2026):** vários itens abaixo já foram corrigidos no branch
> `melhorias/seguranca-escalabilidade-testes`. Procure os marcadores
> **[CORRIGIDO]**. O estado "atual" descrito nas seções seguintes é o do
> diagnóstico original.

## Status de implementação

| Item | Status |
|---|---|
| 1.1 Sem autenticação / sem autorização por dono | **[CORRIGIDO]** auth exigida; `@restrict` por dono; produção fail-closed |
| 1.2 Injeção de OData por interpolação | **[CORRIGIDO]** `odata.ts` com escaping/validação de UUID |
| 1.3 Autorização de dono nas actions | **[CORRIGIDO]** createBet/updateBetResult derivam o dono e checam propriedade |
| 1.4 CORS / headers de segurança | **[CORRIGIDO]** same-origin via proxy; CSP + nosniff + X-Frame-Options + Referrer-Policy no Nginx; limites de body (1mb) no Nginx e no CAP |
| 1.5 500 vaza `error.message` | **[CORRIGIDO]** mensagem genérica + correlation id + log server-side |
| 1.6 Validação de entrada rasa | **[CORRIGIDO]** stake finito, odds ≥ 1, contagem por tipo, cap de seleções |
| 1.7 `currentCapital` read-modify-write | **[CORRIGIDO]** incremento atômico `+=`/`-=` (verificado no Postgres) |
| 3.1 SQLite em produção (PostgreSQL) | **[CORRIGIDO]** perfil `pg`/produção em Postgres; deploy separado do serving; ferramenta de migração + portabilidade de casing |
| 3.2 Stats em memória | **[CORRIGIDO]** `getDashboardStats` agrega no servidor; dashboard não baixa todas as apostas |
| 3.3 Lista sem paginação | **[CORRIGIDO]** `/Bets` paginado (`$top`/`$skip`/`$count`), filtros no servidor, page size default/max |
| Containers (non-root, artefatos mínimos) | **[CORRIGIDO]** backend roda como `node`; frontend Nginx unprivileged; sem `COPY . .` no backend |
| CI | **[CORRIGIDO]** workflow GitHub Actions: typecheck, testes+coverage (backend/frontend), build, imagens |
| Testes / coverage | **[EM ANDAMENTO]** backend 235 testes (~97.5% stmts, 85.5% branches); frontend 65 testes (api/lib cobertos; hooks/componentes ainda via E2E) |

---

Análise feita em Dez/2026 sobre o estado atual do repositório. Resultados
organizados por severidade. Cada item aponta o arquivo e uma recomendação.

> **Resumo executivo:** o código é limpo, bem camadado e com cobertura de
> backend muito alta. Os riscos reais **não estão na lógica de negócio**, e sim
> na **falta total de autenticação/autorização** e em **injeção de OData via
> string** no frontend. Nenhuma chave/segredo foi encontrado hardcoded.

---

## 1. Segurança

### 🔴 Crítico

#### 1.1 Nenhuma autenticação ou autorização
O serviço roda com `auth.kind = "dummy"` e **nenhuma** anotação `@requires` /
`@restrict` em qualquer entidade (`srv/user-service.cds`). Qualquer um que
alcance a porta 4004 pode ler, criar, alterar e apagar **todos** os dados de
**todos** os usuários — inclusive mexer no `currentCapital` de bankrolls alheios.

- O `docker-compose.yml` mitiga isso prendendo as portas em `127.0.0.1`, e o
  comentário no topo documenta o risco. Isso é um *band-aid de deploy*, não uma
  defesa da aplicação.
- O usuário é escolhido pelo **nome hardcoded "Pedro Engel"** no cliente
  (`queries.ts` → `fetchUser`), não por identidade autenticada. Não existe
  conceito de "dono do recurso" aplicado no servidor.

**Recomendação:** antes de qualquer exposição fora de localhost, adicionar auth
real (JWT/XSUAA ou ao menos basic-auth) e `@restrict` por papel/dono nas
entidades. Scoping por `user_ID` deve ser imposto no backend (hook `before`
READ), nunca confiando no `$filter` do cliente.

#### 1.2 Injeção de OData por interpolação de string
Os filtros são montados concatenando valores direto na query path:

```ts
// api/queries.ts
`/Bankrolls?$filter=user_ID eq '${userId}'`
`/Bets?...&$filter=bankroll_ID eq '${bankrollId}'`
// api/mutations.ts
`/Bets('${id}')`   `/Selections('${id}')`  // em PATCH/DELETE
```

Hoje os valores são UUIDs vindos do próprio backend, então o risco prático é
baixo — mas o **padrão** é inseguro. Um valor com aspas (`'`) quebra ou
manipula a query. Isso é injeção de OData, o análogo de SQL injection.

**Recomendação:** URL-encode todo valor interpolado (`encodeURIComponent`) e,
onde possível, usar parâmetros de key OData corretos. Centralizar a montagem de
`$filter` numa função única que escape aspas.

### 🟠 Alto

#### 1.3 Autorização de dono ausente nas actions
`createBet` recebe `userID` e `bankrollID` como parâmetros livres
(`bet-creation.ts`) e **não valida** se o bankroll pertence ao usuário, nem se o
chamador é aquele usuário. `updateBetResult` aceita qualquer `betId` e ajusta o
capital do bankroll correspondente sem checar propriedade.

**Recomendação:** validar no `business-rules` que `bankroll.user_ID === userID`
(e, com auth, que `userID === req.user.id`). Lançar um `BusinessError` 403.

#### 1.4 CORS / proxy e headers de segurança
O acesso cruzado hoje depende do proxy do Vite (dev) e do Nginx (container
frontend). Não há configuração explícita de CORS no CAP nem headers de
segurança (CSP, `X-Content-Type-Options`, `X-Frame-Options`, HSTS).

**Recomendação:** definir CORS restritivo no backend e adicionar headers de
segurança no Nginx do frontend quando for a produção.

### 🟡 Médio / Baixo

- **1.5 Mensagens de erro 500 vazam `error.message`.** `ErrorHandling.handleError`
  (`error-handling/error-handling.ts:16`) devolve `error.message` cru em erros
  não-`BusinessError`. Em produção isso pode expor detalhes internos. Logar o
  detalhe e devolver mensagem genérica no 500.
- **1.6 Validação de entrada rasa.** `bet-validation.ts` só checa `stake > 0` e
  "tem seleções". Não há limite superior de stake, validação de odds (`> 1`),
  nem de tamanho/formato de strings além do definido no CDS. Reforçar nas
  business rules.
- **1.7 `currentCapital` sem transação explícita.** `updateCurrentCapital`
  (`bankroll.repository.ts`) faz read-modify-write (SELECT depois UPDATE). Em
  SQLite single-writer o risco é baixo, mas com um DB concorrente isso é uma
  condição de corrida sobre dinheiro. Preferir UPDATE atômico
  (`currentCapital = currentCapital + :delta`) ou envolver numa transação CAP.

---

## 2. Chaves, segredos e dados confidenciais

**Nenhum segredo hardcoded foi encontrado.** Busca por
`password|secret|api_key|token|credential|AKIA|Bearer|private_key` só retornou
a dependência `js-tokens`, design tokens de CSS e exemplos na documentação.

Observações:

| Item | Situação | Ação sugerida |
|---|---|---|
| `.env` / `.env.*` | Não existem no repo; já ignorados no `.gitignore` | OK. Manter. |
| `cookies.json` | Já no `.gitignore` | OK |
| `db.sqlite` / `db/db.sqlite` | `*.sqlite` e `*.db` ignorados. **Mas há um `db.sqlite` versionado na raiz** (listado no diretório) | Confirmar que não contém dados reais sensíveis; se foi commitado antes do ignore, remover do histórico com `git rm --cached`. |
| Nome "Pedro Engel" | Hardcoded no frontend (`queries.ts`) e nos seeds | É dado pessoal / identificador. Baixo risco isolado, mas acopla o app a um usuário. Substituir por identidade autenticada. |
| `auth.kind=dummy` | Em `package.json` perfil `[production]` | É a ausência de segredo que preocupa, não um segredo exposto. Ver item 1.1. |

**Conclusão:** nada precisa ser "escondido" porque nada sensível está exposto
hoje. O cuidado futuro é: quando entrar JWT/XSUAA, as credenciais e bindings
**devem** ir para variáveis de ambiente / secret manager, nunca para o
`package.json` ou código. Confirmar o `db.sqlite` da raiz.

---

## 3. Escalabilidade

### 🟠 Gargalos reais

#### 3.1 SQLite como banco de produção
`package.json` perfil `[production]` usa `kind: "sqlite"` com arquivo em
`db/db.sqlite`, e o `docker-entrypoint.sh` roda `cds-deploy` a cada start.
SQLite é single-writer e preso a um volume local — **não escala horizontalmente**
e serializa toda escrita. Está adequado para uso pessoal, não multiusuário.

**Recomendação:** para múltiplos usuários, migrar para PostgreSQL/HANA
(`@cap-js/postgres`). CAP abstrai isso; o esforço fica nos repositories (que já
usam entidades tipadas, então a troca é baixa).

#### 3.2 `getBankrollStats` carrega tudo em memória
`get-bankroll-stats.handler.ts` faz `SELECT.from(Bets).where(bankroll_ID)`
trazendo **todas** as apostas do bankroll e agrega no Node
(`bankroll-stats.ts`). Com milhares de apostas isso fica caro em memória e CPU.

**Recomendação:** mover as agregações (COUNT, SUM, por tipster/bookmaker) para o
banco via projeções/`GROUP BY` do CDS, trazendo só os totais.

#### 3.3 `fetchBets` com `$expand` profundo e filtro no cliente
`queries.ts` → `fetchBets` faz expand aninhado pesado
(`selections → sport/marketType/competition/match → teams`) e **não pagina**;
`useBets` então **filtra no cliente**. Isso puxa a coleção inteira a cada visita
da lista/dashboard.

**Recomendação:** paginar (`$top`/`$skip`), empurrar os filtros para `$filter`
no servidor, e limitar o expand ao que a tela realmente usa.

#### 3.4 N+1 leve em `updateBetResult`
`settle` faz `getBetWithSelections` + `getBetFinancials` (duas leituras do mesmo
bet) + `settleBet` + update de capital. Dá para reduzir reutilizando os dados já
carregados.

### 🟢 Pontos bons de escalabilidade

- Arquitetura em camadas limpa (routes → handler → business-rules →
  repositories) facilita refatorar o acesso a dados sem tocar a lógica.
- Repositories usam entidades tipadas do `#cds-models` — troca de DB é de baixo
  atrito.
- Frontend com TanStack Query já tem cache/`staleTime` e dedupe de requests.

---

## 4. Testes e cobertura

### Backend — excelente ✅

`npm test` → **161 testes, 12 suites, todos passando.** Cobertura (`jest --coverage`):

| Escopo | % Stmts | % Branch | % Funcs | % Lines |
|---|---|---|---|---|
| **Total** | **97.4** | **80.6** | **100** | **98.6** |
| business-rules | 100 | 98.5 | 100 | 100 |
| handlers (on + before) | 100 | 100 | 100 | 100 |
| errors / response-messages | 100 | 100 | 100 | 100 |
| repositories | 95.1 | 65 | 100 | 100 |
| error-handling | 88.9 | 50 | 100 | 88.9 |

- Mistura correta: integração (`cds.test` com DB in-memory) + unitários (regras
  puras e orquestração de handlers com mocks).
- **Lacunas de branch:** repositories (65%) — caminhos de null-coalesce
  (`|| null` / `|| []`) e o `in: ids` vazio pouco exercitados; e a linha 16 do
  `error-handling.ts` (o ramo do erro genérico 500) não é coberta.

**Recomendação:** adicionar 2–3 testes cobrindo o ramo 500 do `ErrorHandling`
(erro não-`BusinessError`) e os caminhos "não encontrado" dos repositories para
subir o branch coverage.

### Frontend — fraco ⚠️

- **Unitários:** apenas **1 arquivo** — `src/lib/betStats.test.ts` (33 testes,
  passando). Cobre só a lógica pura de estatísticas.
- **Sem cobertura mensurável:** `@vitest/coverage-v8` **não está instalado**
  (`vitest run --coverage` falha). Não dá para medir % hoje.
- **E2E:** 3 specs Playwright (`create-bet`, `list-bets`, `settle-bet`) — bom
  sinal, cobrem fluxos principais.
- **Sem teste:** ~40 componentes/páginas, todos os 6 hooks (`useBets`,
  `useUser`, `useMutations`, etc.), a camada `api/` (`client.ts`, `queries.ts`,
  `mutations.ts`) e o `BankrollContext`. Zero testes de render/interação de
  componente.

**Recomendações (frontend):**
1. Instalar `@vitest/coverage-v8` e passar a medir cobertura.
2. Testar a camada `api/` — especialmente o escaping dos `$filter` (liga com o
   item 1.2) e o parsing de erro do `apiFetch`.
3. Testes de componente (React Testing Library) para `useBets` (filtros),
   `BankrollContext` (seleção/persistência) e os forms de criação/settle.

---

## 5. Lista priorizada de ações

| # | Prioridade | Área | Ação |
|---|---|---|---|
| 1 | 🔴 | Segurança | Adicionar autenticação + `@restrict`/scoping por dono antes de qualquer exposição não-localhost |
| 2 | 🔴 | Segurança | Escapar/`encodeURIComponent` toda interpolação em `$filter` e keys OData |
| 3 | 🟠 | Segurança | Validar propriedade (bankroll↔user) em `createBet` e `updateBetResult` |
| 4 | 🟠 | Escala | Planejar migração SQLite → Postgres/HANA para multiusuário |
| 5 | 🟠 | Escala | Agregar `getBankrollStats` no banco; paginar + filtrar `fetchBets` no servidor |
| 6 | 🟡 | Segurança | 500 genérico (não vazar `error.message`); tornar `updateCurrentCapital` atômico |
| 7 | 🟡 | Testes | Instalar coverage no frontend; testar camada `api/`, hooks e contexto |
| 8 | 🟢 | Repo | Confirmar/remover `db.sqlite` versionado na raiz; cobrir branches faltantes do backend |
