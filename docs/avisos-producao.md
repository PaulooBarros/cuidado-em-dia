# Avisos em produção

A rota `POST /api/tarefas/avisos` procura doses não marcadas e envia os avisos. Alguém precisa chamá-la a cada 5 minutos. O próprio Supabase faz isso com `pg_cron` e `pg_net`.

## 1. Variáveis no servidor

- `CRON_SECRET`: texto longo e aleatório (`openssl rand -base64 32`). Use um diferente do local.
- `NEXT_PUBLIC_VAPID_PUBLIC_KEY` e `VAPID_PRIVATE_KEY`: um par próprio de produção (`pnpm exec web-push generate-vapid-keys`). A pública entra no build, então defina antes de publicar.
- `VAPID_SUBJECT`: um `mailto:` ou endereço `https:` real, para o serviço de push falar com você.

Trocar o par VAPID invalida as inscrições: cada pessoa precisa desligar e ligar os avisos.

## 2. Agendamento

No SQL Editor do Supabase, troque o segredo e o domínio. O segredo fica no Vault, fora do texto do agendamento. Não coloque este SQL preenchido em uma migração.

```sql
create extension if not exists pg_cron;
create extension if not exists pg_net;

select vault.create_secret('COLE_O_CRON_SECRET', 'cron_secret');

select cron.schedule('avisos-de-dose', '*/5 * * * *', $$
  select net.http_post(
    url := 'https://SEU-DOMINIO/api/tarefas/avisos',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'cron_secret')
    ),
    body := '{}'::jsonb,
    timeout_milliseconds := 60000
  );
$$);
```

## 3. Conferir

```sql
select status_code, content, error_msg, created from net._http_response order by created desc limit 5;
```

200 é o esperado. 401 é segredo diferente, 503 é variável faltando no servidor.

## O que esperar

- Cada dose gera no máximo um aviso por família, mesmo com chamadas simultâneas.
- Se nenhum envio der certo, a próxima chamada tenta de novo, por até 60 minutos depois do fim do prazo da dose.
- Se pelo menos um aparelho recebeu, não há nova tentativa para os que falharam.
- Se a tarefa ficar parada por mais de 60 minutos, as doses desse intervalo não geram aviso.

Para parar: `select cron.unschedule('avisos-de-dose');`
