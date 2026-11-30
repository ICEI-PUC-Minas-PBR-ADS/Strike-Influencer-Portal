# Banco de dados

O banco é PostgreSQL. O esquema completo está em
[`../strike-influencer-portal/prisma/schema.prisma`](../strike-influencer-portal/prisma/schema.prisma)
e o histórico de criação das tabelas, em SQL, em
[`../strike-influencer-portal/prisma/migrations`](../strike-influencer-portal/prisma/migrations).
Para criar o banco: `npx prisma migrate deploy` dentro da pasta do sistema.
