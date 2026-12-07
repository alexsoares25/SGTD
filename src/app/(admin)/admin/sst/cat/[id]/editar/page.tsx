import { notFound } from "next/navigation";
import { exigirPapel, PAPEIS_TECNICOS } from "@/modules/auth/permissoes";
import { buscarCat, catsDoTrabalhador } from "@/modules/sst/cat/consultas";
import { FormularioCat, type ValoresDaCat } from "@/modules/sst/cat/componentes/FormularioCat";
import { ROTULO_TIPO_CAT } from "@/modules/sst/cat/dominio";
import { agenteCausador, naturezaDaLesao, parteDoCorpo, situacaoGeradora, tipoDeLogradouro } from "@/modules/sst/cat/tabelas";
import { Cabecalho, Cartao, data } from "@/modules/sst/componentes/Pecas";

export const dynamic = "force-dynamic";

const dia = (d: Date | null) => (d ? d.toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" }) : "");
const sn = (v: boolean | null) => (v === null ? "" : v ? "1" : "0");

export default async function EditarCatPage({ params }: { params: Promise<{ id: string }> }) {
    await exigirPapel(PAPEIS_TECNICOS, "editar CAT");
    const { id } = await params;
    const c = await buscarCat(id);
    if (!c) notFound();
    const origens = (await catsDoTrabalhador(c.trabalhador.id, c.id)).map((o) => ({ id: o.id, rotulo: `${ROTULO_TIPO_CAT[o.tipoCat]} — acidente de ${data(o.dataAcidente)}` }));

    const valores: ValoresDaCat = {
        id: c.id,
        tipoCat: c.tipoCat,
        catOrigemId: c.catOrigemId,
        tipoAcidente: c.tipoAcidente,
        dataAcidente: dia(c.dataAcidente),
        horaAcidente: c.horaAcidente,
        horasTrabalhadasAntes: c.horasTrabalhadasAntes,
        obito: c.obito,
        dataObito: dia(c.dataObito),
        comunicouPolicia: c.comunicouPolicia,
        situacaoGeradora: c.situacaoGeradora,
        iniciativa: c.iniciativa,
        observacao: c.observacao,
        ultimoDiaTrabalhado: dia(c.ultimoDiaTrabalhado),
        houveAfastamento: sn(c.houveAfastamento),
        tipoLocal: c.tipoLocal,
        descricaoLocal: c.descricaoLocal,
        tipoLogradouro: c.tipoLogradouro,
        logradouro: c.logradouro,
        numeroLogradouro: c.numeroLogradouro,
        complementoLocal: c.complementoLocal,
        bairro: c.bairro,
        cep: c.cep,
        codigoMunicipio: c.codigoMunicipio,
        uf: c.uf,
        pais: c.pais,
        codigoPostal: c.codigoPostal,
        localTipoInscricao: c.localTipoInscricao,
        localInscricao: c.localInscricao,
        parteAtingida: c.parteAtingida,
        lateralidade: c.lateralidade,
        agenteCausador: c.agenteCausador,
        dataAtendimento: dia(c.dataAtendimento),
        horaAtendimento: c.horaAtendimento,
        internacao: sn(c.internacao),
        duracaoTratamento: c.duracaoTratamento,
        afastamento: sn(c.afastamento),
        naturezaLesao: c.naturezaLesao,
        complementoLesao: c.complementoLesao,
        diagnosticoProvavel: c.diagnosticoProvavel,
        cid: c.cid,
        observacaoMedica: c.observacaoMedica,
        emitenteNome: c.emitenteNome,
        emitenteOrgao: c.emitenteOrgao,
        emitenteRegistro: c.emitenteRegistro,
        emitenteUf: c.emitenteUf,
    };

    return (
        <div className="space-y-6">
            <Cabecalho
                titulo="Editar CAT"
                descricao={`${c.trabalhador.nome} — acidente de ${data(c.dataAcidente)}`}
                raiz={{ href: "/admin/sst/cat", rotulo: "SST — CAT" }}
                trilha={{ href: `/admin/sst/cat/${c.id}`, rotulo: "CAT" }}
            />
            {c.eventos.length > 0 && (
                <p className="rounded-lg border border-warning/30 bg-warning/10 p-3 text-sm text-warning">
                    Esta CAT já tem evento S-2210. Alterar os dados não muda o XML já gerado: depois de salvar, gere o evento de novo (ou a retificação, se ele já foi aceito).
                </p>
            )}
            <Cartao>
                <FormularioCat
                    trabalhadorId={c.trabalhador.id}
                    nomeDoTrabalhador={c.trabalhador.nome}
                    origens={origens}
                    valores={valores}
                    rotulos={{
                        situacaoGeradora: situacaoGeradora(c.situacaoGeradora)?.descricao,
                        parteAtingida: parteDoCorpo(c.parteAtingida)?.descricao,
                        agenteCausador: agenteCausador(c.agenteCausador)?.descricao ?? situacaoGeradora(c.agenteCausador)?.descricao,
                        naturezaLesao: naturezaDaLesao(c.naturezaLesao)?.descricao,
                        tipoLogradouro: tipoDeLogradouro(c.tipoLogradouro)?.descricao,
                    }}
                />
            </Cartao>
        </div>
    );
}
