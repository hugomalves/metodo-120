# Passagem para o novo chat (03/12/2026)

O estado completo do site, o jeito de trabalhar com o Hugo e a lista do que falta estão no documento:
https://claude.ai/artifact/WvKLzTzQ6WRwri8fXhJRuY  (abra com as ferramentas de docs; é um doc do Claude)

Resumo rápido:
- Hugo NÃO tem GitHub ligado ao Claude: entregue um zip com src/, supabase/ e public/ direto na raiz (só os arquivos que mudaram).
- SQL: arquivos que podem rodar mais de uma vez, com conferência "ok" no final. Último aplicado: migrations 0018 a 0025 (arquivo acumulado SQL-TUDO-DE-UMA-VEZ.sql).
- Chaves só na Vercel. Nunca no chat nem no código.
- O CLAUDE.md fala em branch/push: isso só vale se o GitHub for conectado.
