import "server-only";
import { ESQUEMAS, podeAlterar, tabelasVisiveis, type Mudanca, type RespostaSync, type Tabela } from "@/lib/protocolo";
import type { Acesso } from "./acesso";
import { transacao } from "./banco";

const PAGINA = 40;
type Linha = { tabela: Tabela; id: string; dados: unknown; versao: string; autor_nome: string };

/**
 * Recebe o que o aparelho mudou e devolve o que ele ainda não viu.
 * - A linha da família fica travada: as versões saem em ordem e nenhum aparelho pula uma mudança.
 * - Conflito: vence a alteração mais recente. Quem perde recebe de volta o valor que vale.
 */
export async function sincronizar(a: Acesso, cursor: number, mudancas: Mudanca[]): Promise<RespostaSync> {
  return transacao(async (c) => {
    const fam = await c.query<{ versao: string }>("select versao from app.familias where id = $1 for update", [a.familiaId]);
    let versao = Number(fam.rows[0].versao);
    const inicial = versao;
    const visiveis = tabelasVisiveis(a);
    const devolver: { tabela: Tabela; id: string }[] = [];
    let recusadas = 0;

    for (const m of mudancas) {
      const lido = m.dados === null ? null : ESQUEMAS[m.tabela].safeParse(m.dados);
      const dados = lido === null ? null : lido.success ? lido.data : undefined;
      const valido = dados !== undefined && (dados === null || dados.id === m.id) && !(dados === null && m.tabela === "pessoa");
      if (!valido || !podeAlterar(a, m.tabela, dados)) { recusadas++; devolver.push(m); continue; }
      // O celular da pessoa pode desfazer a própria marcação, não a que a família fez.
      const r = await c.query(
        `insert into app.registros as r (familia_id, tabela, id, dados, alterado_em, versao, autor_nome)
         values ($1, $2, $3, $4, least($5::timestamptz, now()), $6, $7)
         on conflict (familia_id, tabela, id) do update
           set dados = excluded.dados, alterado_em = excluded.alterado_em, versao = excluded.versao, autor_nome = excluded.autor_nome
           where excluded.alterado_em > r.alterado_em and ($8 or r.dados is null or r.dados ->> 'por' = 'pessoa')`,
        [a.familiaId, m.tabela, m.id, dados === null ? null : JSON.stringify(dados), m.alteradoEm, versao + 1, a.nome, a.modo === "membro"]);
      if (r.rowCount) versao++; else devolver.push(m);
    }
    if (versao !== inicial) {
      await c.query("update app.familias set versao = $2 where id = $1", [a.familiaId, versao]);
      await c.query("select realtime.send('{}'::jsonb, 'mudou', $1, true)", [`familia:${a.familiaId}`]);
    }

    const novas = await c.query<Linha>(
      "select tabela, id, dados, versao, autor_nome from app.registros where familia_id = $1 and versao > $2 and tabela = any($3) order by versao limit $4",
      [a.familiaId, cursor, visiveis, PAGINA + 1]);
    const mais = novas.rows.length > PAGINA;
    const pagina = novas.rows.slice(0, PAGINA);
    const corretas = devolver.length
      ? (await c.query<Linha>(
          `select p.tabela, p.id, r.dados, coalesce(r.versao, 0) versao, coalesce(r.autor_nome, '') autor_nome
           from unnest($2::text[], $3::text[]) p(tabela, id)
           left join app.registros r on r.familia_id = $1 and r.tabela = p.tabela and r.id = p.id
           where p.tabela = any($4)`,
          [a.familiaId, devolver.map((d) => d.tabela), devolver.map((d) => d.id), visiveis])).rows
      : [];
    return {
      cursor: mais ? Number(pagina.at(-1)!.versao) : versao, mais, recusadas, papel: a.modo === "membro" ? a.papel : null,
      mudancas: [...pagina, ...corretas].map((l) => ({ tabela: l.tabela, id: l.id, dados: l.dados, autor: l.autor_nome })),
    };
  });
}
