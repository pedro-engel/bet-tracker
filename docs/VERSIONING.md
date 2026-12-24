# Versionamento e publicação de imagens

## Fonte da versão e tags

`VERSION`, na raiz, é a única fonte da **versão funcional da aplicação**, comum
ao backend e frontend. O ponto inicial é `0.1.0`. O arquivo aceita somente
`MAJOR.MINOR.PATCH`, sem `v`, espaços, zeros à esquerda, sufixos ou linhas extras
(uma quebra de linha final LF/CRLF é permitida).

A CI publica no Docker Hub:

- `<DOCKERHUB_USERNAME>/bet-tracker-backend`
- `<DOCKERHUB_USERNAME>/bet-tracker-frontend`

As duas imagens recebem a mesma **tag de build**:

```text
<VERSION>-build.<github.run_number>.<github.run_attempt>-sha.<github.sha>
0.1.0-build.42.1-sha.0123456789abcdef0123456789abcdef01234567
```

O SHA tem 40 caracteres. Um novo push gera outro número de execução; um rerun
incrementa a tentativa. Assim, até um commit só de documentação, ou um rerun do
mesmo commit, recebe uma tag nova sem alterar `VERSION`. A CI valida os campos
e o limite Docker de 128 caracteres antes do login/build.

Essa é uma tag Docker válida e também tem sintaxe de **pré-release SemVer**:
o texto depois de `-` é pré-release, não metadado `+build`. Não representa uma
release estável `0.1.0`, nem deve ser usada para ordenar releases funcionais.
Tags Docker não aceitam `+`. A CI não publica nem sobrescreve a tag simples
`X.Y.Z`, não cria Git tags e não faz commits automáticos.

As tags de build são imutáveis **por convenção deste workflow**: uma nova
execução/tentativa nunca reutiliza a anterior. Isso não configura imutabilidade
no Docker Hub; registre os digests para identificar o conteúdo de forma estrita.
O resumo da execução em **Actions → CI → Summary** mostra a tag compartilhada
e o digest de cada imagem após a publicação do par.

`latest` é apenas um alias mutável de conveniência. Não é uma versão estável nem
um identificador adequado para rollback.

## Quando aumentar a versão

Para versões a partir de `1.0.0`, seguimos SemVer:

| Alteração | Bump | Exemplo no bet-tracker |
|---|---|---|
| Correção compatível | PATCH: `1.2.3 → 1.2.4` | Corrigir arredondamento do ROI ou filtro de apostas sem mudar contratos |
| Funcionalidade compatível | MINOR: `1.2.3 → 1.3.0` | Adicionar exportação CSV ou um filtro opcional ao histórico |
| Quebra de compatibilidade | MAJOR: `1.2.3 → 2.0.0` | Remover/renomear campo público da API, mudar contrato de liquidação ou exigir migração incompatível |

**Política explícita para `0.x`:** PATCH para correções compatíveis; MINOR para
novas funcionalidades **e também para quebras de compatibilidade**, documentando
essas quebras e suas migrações no PR. Exemplo: `0.1.0 → 0.1.1` para corrigir ROI;
`0.1.1 → 0.2.0` para exportação CSV ou para renomear um campo da API. A transição
para `1.0.0` será uma decisão explícita de estabilizar o contrato da aplicação,
não consequência automática de qualquer funcionalidade. Em `0.x`, não presumir
compatibilidade entre versões minor.

Documentação, testes, refatoração sem alteração observável e manutenção de CI
normalmente não aumentam a versão funcional; ainda geram novas imagens em `main`.
Se um PR reúne alterações diferentes, aplicar a maior categoria necessária.

### Processo de bump

1. Identificar no PR se há correção, funcionalidade ou quebra, incluindo efeito
   sobre API, dados persistidos e compatibilidade entre backend/frontend.
2. Editar **somente `VERSION` como fonte de versão**, no mesmo PR da alteração;
   não sincronizar `package.json`, lockfiles ou criar tags Git para disparar CI.
3. Registrar no PR o motivo, mudanças incompatíveis e migrações necessárias.
4. Após merge/push em `main`, aguardar os testes e a publicação; copiar a tag
   completa do resumo da CI. O bump sozinho não indica que imagens já existem.

## Fluxo da CI

1. Backend: geração de tipos, typecheck e testes com cobertura. Frontend:
   typecheck, testes com cobertura e build.
2. O job `images` depende do sucesso **dos dois jobs**. Valida `VERSION`, testa
   o helper e prepara a tag única.
3. Em pull requests, inclusive forks, constrói ambas as imagens sem login e sem
   push. Não precisa dos secrets para esse caminho.
4. Em cada push para `main`, sem filtro de caminhos, usa os secrets
   `DOCKERHUB_USERNAME` e `DOCKERHUB_TOKEN` para publicar backend e frontend com
   a tag única. O token precisa permitir escrita nesses dois repositórios.
   As imagens são construídas para `linux/amd64`.
5. Só depois do sucesso de ambos os builds/pushes promove os aliases `latest`,
   apontando para os digests já publicados. Imediatamente antes, compara o SHA
   da execução com o HEAD remoto de `main`; um rerun de SHA antigo não promove
   `latest`. Se `main` avançou, a tag única continua publicada e a promoção é
   pulada. Erro ao consultar o HEAD faz o passo falhar sem promover.

O job de imagens de `main` usa um grupo de concorrência único,
`cancel-in-progress: false` e `queue: max`: publicação serializada, com até 100
jobs pendentes preservados. A fila cheia cancela novos excedentes; falhas nos
testes/builds, cancelamento manual e instruções de skip da própria plataforma
também impedem publicação. Não usar mensagens `[skip ci]` quando for necessário
publicar aquele push. PRs usam grupos separados. O `GITHUB_TOKEN` tem apenas
`contents: read`.

O registry não oferece transação entre dois repositórios: se o segundo push
falhar, a primeira tag única pode existir isoladamente, mas `latest` não é
promovido. Da mesma forma, falha durante a segunda promoção pode deixar os
aliases temporariamente diferentes. Escolha sempre a tag de um **par publicado
com sucesso**, em vez de combinar imagens obtidas por `latest`. Reexecutar o
job cria uma nova tentativa/tag para o par.

## Baixar e identificar um par publicado

No PowerShell, substitua o usuário e a tag pelos valores da execução aprovada:

```powershell
$env:DOCKERHUB_USERNAME = 'seu-usuario'
$env:IMAGE_TAG = '0.1.0-build.42.1-sha.0123456789abcdef0123456789abcdef01234567'
docker pull "${env:DOCKERHUB_USERNAME}/bet-tracker-backend:${env:IMAGE_TAG}"
docker pull "${env:DOCKERHUB_USERNAME}/bet-tracker-frontend:${env:IMAGE_TAG}"
docker image inspect --format '{{json .RepoDigests}}' "${env:DOCKERHUB_USERNAME}/bet-tracker-backend:${env:IMAGE_TAG}"
docker image inspect --format '{{json .RepoDigests}}' "${env:DOCKERHUB_USERNAME}/bet-tracker-frontend:${env:IMAGE_TAG}"
```

Para repositórios privados, executar antes `docker login --username seu-usuario`
e fornecer um token no prompt. Essas variáveis identificam as imagens para os
comandos acima; não modificam o `docker-compose.yml` atual.

### Estado do deploy e rollback

Publicar/baixar imagens não faz deploy automático. O Compose atual constrói as
imagens localmente. Além disso, `docker-entrypoint.sh` atualmente ignora o comando
recebido, executa deploy e depois inicia o servidor; portanto o comando do
serviço `db-deploy` não é respeitado como um job one-shot. A correção desse
entrypoint e a validação do fluxo PostgreSQL são etapas pendentes antes de
fornecer um stack pull-based executável. O perfil `pg` continua sendo de uso
local com autenticação mockada, conforme o README.

Para preparar um rollback, selecione no histórico da CI uma tag de par conhecida
e substitua `IMAGE_TAG` nos comandos de pull acima. Backend e frontend devem
voltar **juntos à mesma tag**, e um futuro `db-deploy` deve usar a mesma imagem
do backend. Guarde os dois digests originais para pinagem exata, pois tags Docker
podem ser alteradas fora da CI.

**Reverter imagens não reverte o banco.** Antes de executar versões antigas,
verifique compatibilidade com o schema/dados atuais; migrações incompatíveis
podem exigir uma migração reversa testada ou restauração de backup. O entrypoint
atual também executa deploy no startup: não tratar a simples troca de imagens
como um procedimento de rollback validado.

## Plano e acompanhamento

Implementado no código desta alteração:

- [x] `VERSION=0.1.0`, fonte única de versão funcional.
- [x] Validação estrita e testes do helper de tags, incluindo reruns.
- [x] Builds condicionados aos testes de backend/frontend; PR sem publicação.
- [x] Publicação do par no Docker Hub em pushes de `main` com tags únicas.
- [x] Promoção de `latest` após sucesso do par, fila serializada e proteção
      contra SHA antigo.
- [x] Política de bump, identificação de imagens e limites do rollback.

Validação operacional ainda pendente:

- [ ] Executar a CI deste código em um PR e confirmar ausência de login/push.
- [ ] Fazer merge/push em `main`; confirmar permissões do token, os dois
      repositórios no Docker Hub, tags, digests e resumo da execução.
- [ ] Confirmar em outro push sem bump e em um rerun que as tags são distintas;
      confirmar que rerun de SHA antigo pula a promoção de `latest`.
- [ ] Baixar ambas as imagens publicadas usando a mesma tag.
- [ ] Corrigir separadamente o entrypoint para respeitar comandos; validar
      deploy one-shot, inicialização PostgreSQL e compatibilidade de migrações.
- [ ] Depois dessa correção, adicionar e validar Compose pull-based e ensaio de
      rollback do par com banco persistido.

Secrets existentes não comprovam publicação: o primeiro resultado real deste
workflow modificado depende da execução após merge em `main`.
