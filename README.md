# Odonto Excellence · Ações de Rua

Sistema web interno da unidade São Francisco para substituir a operação compartilhada por planilha sem perder a familiaridade do fluxo.

## Entrega

- 10 ações de rua importadas da planilha original
- 265 leads importados
- 8 conversões / Amigo do Peito importadas
- visão principal em formato de planilha melhorada
- filtros, pesquisa e edição de status
- cadastro e edição de leads
- criação de novas ações
- módulo de conversões
- visão de performance da equipe
- histórico de alterações com nome, data e hora
- acesso online protegido por código interno da equipe
- PostgreSQL e health check em `/api/health`

## Variáveis de ambiente

- `DATABASE_URL`
- `JWT_SECRET`
- `TEAM_PIN`

## Render

O serviço recompõe `server.js` a partir de `server.part.00`, `server.part.01` e `server.part.02` durante o build. Os assets web são versionados pré-comprimidos para manter a publicação reproduzível pelo conector.
