// Testes locais das melhorias do Finanças Vanny & Tami.
// Roda com: node testes-melhorias.js
// Firebase, DOM, localStorage, confirm/prompt/alert são stubados:
// nenhum dado real é acessado e nenhuma rede é usada.
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const html = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];

let passed = 0, failed = 0;
function ok(cond, nome, extra) {
  if (cond) { passed++; console.log('  PASSOU  ' + nome + (extra ? ' — ' + extra : '')); }
  else { failed++; console.log('  FALHOU  ' + nome + (extra ? ' — ' + extra : '')); }
}
function eq(a, b, nome) { ok(a === b, nome, `esperado=${b} obtido=${a}`); }

function criarAmbiente() {
  const elementos = {};
  class El {
    constructor(id) {
      this.id = id || ''; this.value = ''; this.innerHTML = ''; this.textContent = '';
      this.style = {}; this.options = []; this.files = []; this.checked = false;
      this.dataset = {}; this.className = '';
      this.classList = { add() {}, remove() {}, contains: () => false, toggle() {} };
    }
    addEventListener() {} focus() {} click() {} remove() {} setAttribute() {} querySelectorAll() { return []; }
    getContext() {
      const textos = sandbox.__textosCanvas;
      return new Proxy({}, {
        get: (alvo, prop) => {
          if (prop === 'measureText') return txt => ({ width: String(txt).length * 11 });
          if (prop === 'fillText') return txt => { textos.push(String(txt)); };
          if (prop === 'createLinearGradient') return () => ({ addColorStop() {} });
          return () => {};
        },
        set: () => true
      });
    }
    toBlob(cb) { cb(new Blob(['png'], { type: 'image/png' })); }
  }
  const storage = {};
  const sandbox = {
    console, setTimeout, clearTimeout, Date, JSON, Math, Promise, Blob: class Blob { constructor(parts) { this.parts = parts; } },
    File: class File { constructor(parts, name, opts) { this.parts = parts; this.name = name; this.type = opts && opts.type; } },
    __textosCanvas: [],
    URL: { createObjectURL: () => 'blob:teste', revokeObjectURL: () => {} },
    navigator: { clipboard: { writeText: () => Promise.resolve() } },
    localStorage: {
      getItem: k => (k in storage ? storage[k] : null),
      setItem: (k, v) => { storage[k] = String(v); },
      removeItem: k => { delete storage[k]; }
    },
    firebase: {
      initializeApp: () => {},
      auth: () => ({ onAuthStateChanged: cb => cb(null), signInWithEmailAndPassword: () => Promise.resolve(), createUserWithEmailAndPassword: () => Promise.resolve(), signOut: () => {} }),
      database: () => ({ ref: () => ({ set: () => Promise.resolve(), on: () => {} }) })
    },
    document: {
      getElementById: id => (elementos[id] = elementos[id] || new El(id)),
      querySelector: sel => (sel.includes('faturaMotivo') && sandbox.__motivoDivergencia) ? { value: sandbox.__motivoDivergencia } : null,
      querySelectorAll: sel => sel === '.tab'
        ? ['dash','lancamentos','fixas','relatorio','checklist','cartoes','economia','terceiros','receitas','metas','config'].map(t => { const e = new El('tab-' + t); e.dataset.tab = t; return e; })
        : [],
      createElement: () => new El('criado'),
      body: { appendChild: () => {} },
      documentElement: { getAttribute: () => 'light', setAttribute: () => {} }
    },
    alert: () => {}, confirm: () => true, prompt: () => null,
    __elementos: elementos, __storage: storage
  };
  sandbox.window = sandbox;
  sandbox.window.print = () => {};
  sandbox.window.location = { reload: () => {} };
  vm.createContext(sandbox);
  const hooks = `
    ;globalThis.__t = {
      get state(){ return state; }, set state(v){ state = v; },
      fixaAtivaNoMes, fixasDoMes, verificarRecorrencia, getMes, excluirFixa, delFixa,
      relatorioPagos, relatorioCasal, emprestimoAberto, addEmprestimo, devolverEmprestimo,
      gerarParcelasTerceiro, resumoTerceiros, statusParcelaTerceiro, addMesesData,
      parseFaturaTexto, parseValorBR, categorizarGasto, analiseCartoes,
      provisaoAnual, valorComputavel, somaComputavel, totalPagoFixa,
      restanteFixa, abrirModalPgto, confirmarPagamento, desfazerPgto, addFixa,
      editFixaFrequencia, exportarBackup, importarBackupJSON, gerarRelatorio,
      copiarResumo, render, fmt, receitasDoMes, extrasDoMes, toggleExtraRecebido, addExtra, addLancamento,
      lancamentosDoMes, filtrarLancamentos, dashboardResumo, renderLancamentos, renderReceitas, renderDashboard,
      lerPdfFatura, tentarSenhaFatura, cancelarSenhaFatura, renderRelatorio, setRelatorioModo, setRelatorioFiltro, modoRelatorio,
      get relatorioModoEscolhido(){ return relatorioModoEscolhido; }, set relatorioModoEscolhido(v){ relatorioModoEscolhido = v; },
      get relatorioFiltroPagador(){ return relatorioFiltroPagador; }, set relatorioFiltroPagador(v){ relatorioFiltroPagador = v; },
      get faturaPreview(){ return faturaPreview; },
      get faturaPendenteSenha(){ return faturaPendenteSenha; },
      abrirModal, confirmarModalAtual, fecharModalSistema, modalCampo, modalEscolher, toast,
      get modalAtual(){ return modalAtual; }, get toastsAtivos(){ return toastsAtivos; },
      parseValorInput, formatarValorInput, abrirModalEditarFixa, abrirModalNovaFixa, abrirModalLancamento,
      delFixa, filtrarFixas, statusFixa, get filtroFixas(){ return filtroFixas; }, set filtroFixas(v){ filtroFixas = v; },
      fluxoUltimosMeses, svgFluxoMensal, duplicarLancamento, editLancamento, excluirLancamento,
      abrirModalMeta, registrarMovimentoMeta, arquivarMeta, ritmoMeta, resumoMetas, delMeta, aportarMeta,
      cfgAtual, aplicarConfiguracoes, setTema, setCorPrincipal, salvarPerfil,
      adicionarCategoriaPersonalizada, removerCategoriaPersonalizada, categoriasGasto, categoriasReceita,
      setAlertaVencimentoDias, setProvisaoAnual, editarCartaoConfig, renderConfig, renderMetas, renderFixas,
      avatarHTML, definirAvatar, removerAvatar, fotoAvatar, validarAvatarDataURL, avataresAtual,
      devolverEmprestimo, abrirModalEmprestimo, pagarParcelaTerceiro, getValorFixa,
      nomeCartaoExibicao, direcaoEmprestimoPadrao, abrirModalReceita, abrirModalTerceiro, analiseCartoes,
      coletarAlertas, abrirCentralAlertas, marcarAlertaVisto, atualizarSino, verificarNotificacoes, setNotificacaoTipo, appJaInstalado,
      dadosChecklist, renderChecklist, alternarChecklist, setFiltroChecklist, textoChecklist, linkChecklist,
      copiarLinkChecklist, compartilharChecklistWhatsApp, textoRelatorioWhatsApp, enviarRelatorioTexto,
      planoImagemRelatorio, selecionarContasImagem, desenharImagemRelatorio, enviarRelatorioImagem,
      aplicarRotaHash, irParaAba, compartilharTexto,
      planoImagemChecklist, desenharImagemChecklist, compartilharChecklistImagem, compartilharImagemCanvas,
      categoriasDetalhadas, analiseEconomia, renderEconomia, textoEconomia, desenharImagemEconomia,
      compartilharEconomiaImagem, compartilharEconomiaTexto, copiarEconomiaTexto,
      identidadeCartao, miniCartaoHTML, detectarBancoCartao, rotuloCartaoSelect, resumoIdentidadeCartao,
      renderCartoes, atualizarVisualFaturaCartao, desenharMiniCartaoCanvas,
      limparDescricaoFatura, ehAssinaturaConhecida, agruparRecorrentesCartao, metaCategoriaGasto,
      textoClassificacao, naturezaItemFatura, valorAnaliseItem, categoriaEfetivaItem, chaveEstabelecimento,
      aprenderCategoriaEstabelecimento, corrigirCategoriaEstabelecimento, corrigirCategoriaItemFatura,
      apagarRegraCategoriaEstabelecimento, desfazerConfirmacaoCategoriaItemFatura, listaRegrasCategoriaAprendidas, regrasCategoriaAprendidasHTML, seletorCategoriaGastoHTML,
      classificacaoItem, confiancaCategoriaItem, categoriaProvavelGasto, ehMercadoPagoSemVendedor, relatorioCartoesExato,
      relatorioCartoesExatoHTML, atualizarCategoriaPreviaFatura, gerarRelatorioEconomiaPDF,
      setFiltroComprasCartao, confirmarFatura, renderFaturaPreview, atualizarItemPreviaFatura, save,
      divergenciaFatura, contaFaturaPreviaHTML, normalizarCategoriaExibicao, criarMetaDoPlano,
      extrairLimiteFatura, apagarFaturaImportada, apagarTodasFaturasImportadas,
      faturasImportadasDoMes, detectarFaturaDuplicada, usoLimiteCartao, coletarAlertas,
      adicionarCompraCartao, editarCompraCartao, excluirCompraCartao, comprasCartaoDoMes,
      resumoFaturaEmFormacao, conciliarComprasCartaoComFatura, decidirCompraSemCorrespondente,
      abrirModalCompraCartao, renderFaturaFormacao, categoriaSugeridaCompraCartao, getValorFixaBase,
      renderPagina, mostrarMaisComprasCartao, mostrarSeletorCategoria, mostrarMaisLancamentos,
      mesFaturaCompraCartao, mesInicialCompraCartao, diaFechamentoCartao, textoDestinoFatura,
      grupoCartao, cartaoCanonico, ehCartaoCanonico, cartoesConsolidados, cartaoTemPresencaNoMes,
      parcelasConhecidasImportadas, parsePrintFaturaTexto, mesclarPrintsFatura,
      processarTextosPrintFatura, lerImagensFatura, dadosChecklist, normalizarDados,
      totalPagoGrupoCartao, pagamentosGrupoCartao, pagamentosGrupoCartaoDetalhado,
      pagamentosIgnoradosGrupoCartao, historicoPagamentosHTML, contarPagamentoMesmoAssim, listaEmprestimos, emprestimoNormalizado,
      validarDivisaoCompra, normalizarSubitensCompra, subitensValidosCompra,
      escalarSubitensCompra, expandirItemAnaliseSubitens, resumoDivisaoCompraHTML,
      subcategoriasCompra, registrarSubcategoriaCompra, abrirModalDivisaoCompra,
      fecharModalDivisaoCompra, atualizarSubitemDivisao, adicionarSubitemDivisao,
      removerSubitemDivisao, preencherRestanteDivisao, confirmarDivisaoCompra,
      removerDivisaoCompraEditor, abrirDivisaoCampoModal, abrirDivisaoPreviaFatura,
      divisaoPreviaInvalida, abrirDivisaoItemFaturaImportada, botaoDivisaoGastoHTML,
      get divisaoCompraEditor(){ return divisaoCompraEditor; },
      get filtroComprasCartao(){ return filtroComprasCartao; },
      get salvandoFatura(){ return salvandoFatura; },
      estimativaDiaFechamentoCartao, estimativaDiaVencimentoCartao,
      cartaoPrecisaFechamento, avisoFechamentoCartaoHTML,
      abrirModalFechamentoCartao, informarFechamentoCartao,
      valorCartaoFalsaProjecao, vencimentoFixa,
      atualizarFechamentoPreviaFatura, atualizarVencimentoPreviaFatura, trocarMes, tratarTeclaMes, abaVisivelAtual,
      get abaAtivaAtual(){ return abaAtivaAtual; },
      set faturaPreview(v){ faturaPreview = v; }
    };`;
  vm.runInContext(script + hooks, sandbox, { filename: 'index-script.js' });
  return sandbox;
}

function estadoBase() {
  return {
    cfg: { limiteIfood: 600, comprasCartaoNaFatura: false },
    fixas: [
      { id: 'energia', nome: 'Energia', tipo: 'Conta', valor: 100, dia: 10, startMonth: '2026-11' },
      { id: 'conserto', nome: 'Conserto único', tipo: 'Conta', valor: 300, dia: 15, startMonth: '2026-12', frequencia: 'unica' },
      { id: 'jota', nome: 'Parcela anual JOTA NUNES', tipo: 'Conta', valor: 1200, dia: 30, startMonth: '2026-12', frequencia: 'anual' },
      { id: 'geladeira', nome: 'Geladeira', tipo: 'Conta', valor: 200, dia: 5, startMonth: '2026-12', frequencia: 'parcelada', parcelasMeses: 3, endMonth: '2027-02' },
      { id: 'fatura', nome: 'Fatura NEON', tipo: 'Cartão', valor: 500, dia: 8, startMonth: '2026-11' }
    ],
    dividas: [], metas: [],
    meses: {
      '2026-12': {
        salarios: { eu: 3000, esp: 3000 }, extras: [], ifood: [], outros: [], pessoais: [],
        fixasPago: { fatura: { valor: 500, data: '2026-12-08', quem: 'Vanny', previsto: 500, parcial: false, restante: 0 } },
        adiadas: {}, puladas: {}, vencimentos: {},
        valoresFixos: { energia: 110, conserto: 999, jota: 1200, fatura: 500 }, ocultas: {}
      }
    }
  };
}

const sb = criarAmbiente();
const t = sb.__t;
const el = id => sb.__elementos[id] || sb.document.getElementById(id);
const fixa = id => t.state.fixas.find(f => f.id === id);

console.log('\n[1] Frequência: única/anual/parcelada/mensal');
t.state = estadoBase(); el('mes').value = '2026-12'; t.render();
eq(t.fixaAtivaNoMes(fixa('conserto'), '2026-12'), true, 'única aparece no mês dela');
eq(t.fixaAtivaNoMes(fixa('conserto'), '2027-01'), false, 'única NÃO aparece no mês seguinte');
eq(t.fixaAtivaNoMes(fixa('jota'), '2026-12'), true, 'anual aparece em dez/2026');
eq(t.fixaAtivaNoMes(fixa('jota'), '2027-01'), false, 'anual NÃO aparece em jan/2027');
eq(t.fixaAtivaNoMes(fixa('jota'), '2027-12'), true, 'anual aparece de novo em dez/2027');
eq(t.fixaAtivaNoMes(fixa('geladeira'), '2027-02'), true, 'parcelada aparece na última parcela (fev/2027)');
eq(t.fixaAtivaNoMes(fixa('geladeira'), '2027-03'), false, 'parcelada termina depois de 3 meses');
eq(t.fixaAtivaNoMes(fixa('energia'), '2027-01'), true, 'conta antiga sem frequência continua mensal');
ok(el('fixasBody').innerHTML.includes('Única') && el('fixasBody').innerHTML.includes('Anual') && el('fixasBody').innerHTML.includes('Parcelada 1/3'),
   'selos de frequência aparecem na lista');

console.log('\n[2] verificarRecorrencia não perpetua única/anual');
t.verificarRecorrencia('2027-01');
const jan = t.getMes('2027-01');
eq(jan.valoresFixos.energia, 110, 'mensal copia valor do mês anterior');
eq(jan.valoresFixos.conserto, undefined, 'única não copia valor para o mês seguinte');
eq(jan.valoresFixos.jota, undefined, 'anual não copia valor para o mês seguinte');

console.log('\n[3] Excluir com escopo');
t.state = estadoBase(); el('mes').value = '2026-12'; t.render();
t.excluirFixa('energia', 'mes', '2026-12');
ok(!t.fixasDoMes('2026-12').some(f => f.id === 'energia'), 'excluir só este mês: some de dez/2026');
ok(t.fixasDoMes('2027-01').some(f => f.id === 'energia'), 'excluir só este mês: continua em jan/2027');
ok(t.fixasDoMes('2026-11').some(f => f.id === 'energia'), 'excluir só este mês: histórico de nov/2026 intacto');

t.state = estadoBase(); el('mes').value = '2026-12'; t.render();
t.excluirFixa('energia', 'encerrar', '2027-01');
ok(t.fixasDoMes('2026-12').some(f => f.id === 'energia'), 'encerrar a partir de jan/2027: dez/2026 continua');
ok(!t.fixasDoMes('2027-01').some(f => f.id === 'energia'), 'encerrar a partir de jan/2027: jan/2027 não aparece');
ok(!t.fixasDoMes('2027-06').some(f => f.id === 'energia'), 'encerrar: meses futuros também não aparecem');

t.state = estadoBase(); el('mes').value = '2026-12'; t.render();
t.excluirFixa('fatura', 'cadastro', '2026-12');
ok(!t.fixasDoMes('2026-12').some(f => f.id === 'fatura'), 'excluir cadastro: some da lista');
const relArq = t.relatorioPagos('2026-12');
ok(relArq.detalhes.some(d => d.nome === 'Fatura NEON' && d.valor === 500 && d.quem === 'Vanny'),
   'excluir cadastro: pagamento antigo continua no relatório com nome/valor', JSON.stringify(relArq.detalhes));
eq(relArq.vanny, 500, 'excluir cadastro: total pago pela Vanny preservado');

console.log('\n[4] Relatório por pessoa + formato antigo + parciais');
t.state = estadoBase();
t.state.meses['2026-12'].fixasPago = {
  energia: { pagamentos: [
    { valor: 40, data: '2026-12-10', quem: 'Vanny' },
    { valor: 30, data: '2026-12-11', quem: 'Tami' },
    { valor: 20, data: '2026-12-12', quem: 'Casal (Dividir)' }
  ], valor: 90, data: '2026-12-12', quem: 'Casal (Dividir)', previsto: 110, parcial: true, restante: 20 },
  fatura: { valor: 500, data: '2026-12-08', quem: 'Vanny', previsto: 500, parcial: false, restante: 0 }
};
el('mes').value = '2026-12'; t.render();
const rel = t.relatorioPagos('2026-12');
eq(rel.vanny, 540, 'pago pela Vanny = 40 (parcial) + 500 (formato antigo)');
eq(rel.tami, 30, 'pago pela Tami = 30');
eq(rel.casal, 20, 'pago pelo Casal = 20');
eq(rel.total, 590, 'total pago = 590');
eq(rel.falta, 110 - 90 + 999 + 1200 + 200, 'falta pagar soma restantes de todas as ativas (única com valor customizado 999)', 'falta=' + rel.falta);
eq(rel.acertoValor, 255, 'calculo interno 50/50: efetivo Vanny 550 x Tami 40 (sem exibir transferencia)');
ok(rel.acertoTxt.includes('Sem transferência entre vocês') && !rel.acertoTxt.includes('transfere'), 'sem faixa de transferencia: so falta de cada uma', rel.acertoTxt);
eq(el('pagoVanny').textContent, t.fmt(540), 'card Pago pela Vanny na aba Contas');
eq(el('pagoCasal').textContent, t.fmt(20), 'card Pago pelo Casal na aba Contas');

console.log('\n[5] Pagamento parcial + restante + desfazer só o último');
t.state = estadoBase(); t.state.meses['2026-12'].fixasPago = {};
el('mes').value = '2026-12'; t.render(); t.irParaAba('fixas', true);
t.abrirModalPgto('energia');
eq(t.modalAtual.valores.valor, 110, 'modal de pagar abre com o restante/previsao (110 customizado)');
ok(el('modal-root').innerHTML.includes('Quem pagou?') && el('modal-root').innerHTML.includes('avatar-chip'),
   'pagar usa chips de avatar, sem caixa do navegador');
t.modalEscolher('quem', 'Vanny');
t.modalCampo('valor', '40,00', true); t.modalCampo('data', '2026-12-10');
t.confirmarPagamento();
eq(t.totalPagoFixa(t.getMes('2026-12'), 'energia'), 40, 'primeiro parcial registrado (40)');
ok(el('fixasBody').innerHTML.includes('Pagar restante'), 'botão vira "Pagar restante" no parcial');
t.abrirModalPgto('energia');
eq(t.modalAtual.valores.valor, 70, 'modal reabre com o restante (70)');
t.modalEscolher('quem', 'Tami');
t.modalCampo('valor', '70,00', true); t.modalCampo('data', '2026-12-11');
t.confirmarPagamento();
eq(t.totalPagoFixa(t.getMes('2026-12'), 'energia'), 110, 'parcial + restante quita (110)');
eq(t.restanteFixa(fixa('energia'), '2026-12'), 0, 'restante zerado');
t.desfazerPgto('energia');
ok(!!t.modalAtual, 'desfazer pede confirmacao em modal proprio');
t.confirmarModalAtual();
eq(t.totalPagoFixa(t.getMes('2026-12'), 'energia'), 40, 'desfazer remove só o último pagamento (volta a 40)');

console.log('\n[6] Vencido + ordenação');
t.state = estadoBase();
const hoje = new Date(); const ontem = new Date(hoje); ontem.setDate(hoje.getDate() - 1);
const amanha = new Date(hoje); amanha.setDate(hoje.getDate() + 1);
const iso = d => d.toISOString().slice(0, 10);
const mesAtual = iso(hoje).slice(0, 7);
t.state.fixas = [
  { id: 'amanha', nome: 'Conta Amanhã', tipo: 'Conta', valor: 50, dia: amanha.getDate(), startMonth: mesAtual },
  { id: 'ontem', nome: 'Conta Ontem', tipo: 'Conta', valor: 60, dia: ontem.getDate(), startMonth: mesAtual }
];
t.state.meses = { [mesAtual]: { salarios: { eu: 0, esp: 0 }, extras: [], ifood: [], outros: [], pessoais: [], fixasPago: {}, adiadas: {}, puladas: {}, vencimentos: { ontem: iso(ontem), amanha: iso(amanha) }, valoresFixos: {}, ocultas: {} } };
el('mes').value = mesAtual; t.render();
const corpo = el('fixasBody').innerHTML;
ok(corpo.includes('Vencido há 1 dia(s)'), 'badge vermelho de vencido aparece');
ok(corpo.indexOf('Conta Ontem') < corpo.indexOf('Conta Amanhã'), 'vencida vem primeiro na lista');

console.log('\n[7] Adicionar/editar frequência pela interface');
t.state = estadoBase(); el('mes').value = '2026-12'; t.render();
el('fxNome').value = 'IPTU parcela única'; el('fxTipo').value = 'Conta';
el('fxValor').value = '250'; el('fxDia').value = '20';
el('fxFrequencia').value = 'unica'; el('fxParcelas').value = '';
t.addFixa();
const novaUnica = t.state.fixas.find(f => f.nome === 'IPTU parcela única');
ok(novaUnica && novaUnica.frequencia === 'unica' && !t.fixaAtivaNoMes(novaUnica, '2027-01'), 'addFixa única não vaza para jan/2027');
el('fxNome').value = 'TV parcelada'; el('fxValor').value = '150'; el('fxDia').value = '5';
el('fxFrequencia').value = 'parcelada'; el('fxParcelas').value = '3';
t.addFixa();
const novaParc = t.state.fixas.find(f => f.nome === 'TV parcelada');
eq(novaParc && novaParc.endMonth, '2027-02', 'addFixa parcelada calcula mês final (2027-02)');
t.editFixaFrequencia('energia');
ok(!!t.modalAtual && el('modal-root').innerHTML.includes('Frequência'), 'editar frequencia abre o modal completo da conta');
t.modalEscolher('frequencia', 'anual');
t.modalCampo('mesReferencia', '2026-12');
t.confirmarModalAtual();
eq(fixa('energia').frequencia, 'anual', 'editar frequência reclassifica para anual');
eq(t.fixaAtivaNoMes(fixa('energia'), '2027-01'), false, 'reclassificada anual não aparece em jan/2027');
eq(t.fixaAtivaNoMes(fixa('energia'), '2027-12'), true, 'reclassificada anual aparece em dez/2027');

console.log('\n[8] Provisão anual + dupla contagem de cartão');
t.state = estadoBase(); el('mes').value = '2026-12'; t.render();
const prov = t.provisaoAnual();
eq(prov.totalAno, 1200, 'provisão: total anual = 1200');
eq(prov.porMes, 100, 'provisão: guardar 100/mês');
ok(el('provisaoAnualBox').innerHTML.includes('Provisão para contas anuais'), 'caixa de provisão visível na aba Contas');
eq(t.valorComputavel({ valor: 100, cartaoId: 'fatura' }), 100, 'dupla contagem DESLIGADA (padrão): compra no cartão soma');
t.state.cfg.comprasCartaoNaFatura = true;
eq(t.valorComputavel({ valor: 100, cartaoId: 'fatura' }), 0, 'dupla contagem LIGADA: compra no cartão não soma de novo');
eq(t.valorComputavel({ valor: 100, cartaoId: '' }), 100, 'dupla contagem LIGADA: gasto sem cartão continua somando');
eq(t.somaComputavel([{ valor: 100, cartaoId: 'fatura' }, { valor: 50, cartaoId: '' }]), 50, 'soma computável coerente com a opção ligada');

console.log('\n[9] Backup exportar/importar');
t.state = estadoBase(); el('mes').value = '2026-12'; t.render();
const backup = t.exportarBackup();
ok(typeof backup === 'string' && JSON.parse(backup).fixas.length === 5, 'exportar gera JSON com as 5 contas');
t.state.fixas[0].nome = 'ALTERADO';
eq(t.importarBackupJSON(backup), true, 'importar backup válido abre confirmacao em modal');
eq(t.state.fixas[0].nome, 'ALTERADO', 'nada aplicado antes de confirmar no modal');
t.confirmarModalAtual();
eq(t.state.fixas[0].nome, 'Energia', 'round-trip restaura os dados apos confirmar');
eq(t.importarBackupJSON('{quebrado'), false, 'importar JSON inválido é recusado');
eq(t.importarBackupJSON('{"foo":1}'), false, 'importar JSON sem contas/meses é recusado');
t.state.fixas[0].nome = 'ALTERADO2';
eq(t.importarBackupJSON(backup), true, 'importar de novo abre o modal');
t.fecharModalSistema();
eq(t.state.fixas[0].nome, 'ALTERADO2', 'cancelar o modal nao substitui nada');

console.log('\n[10] PDF e WhatsApp com pago por pessoa');
t.state = estadoBase(); el('mes').value = '2026-12'; t.render();
const pdf = t.gerarRelatorio();
ok(pdf.includes('Pagamentos do mês, um a um') && pdf.includes('Relatório do casal'), 'PDF tem cabeçalho e seção de pagamentos');
ok(pdf.includes('Pago pela Vanny') && pdf.includes(t.fmt(500)), 'PDF mostra pago pela Vanny (500 formato antigo)');
ok(pdf.includes('Parcela anual JOTA NUNES (Anual)'), 'PDF marca frequência anual');
const whats = t.copiarResumo();
ok(whats.includes('Pago pela Vanny') && whats.includes('Pago pelo Casal') && whats.includes('Falta pagar'), 'WhatsApp inclui pago por pessoa e falta pagar');

console.log('\n[11] Relatório com os valores dos prints (dez/2026)');
function estadoPrint() {
  return {
    cfg: { comprasCartaoNaFatura: false },
    fixas: [{ id: 'contas', nome: 'Contas e faturas', tipo: 'Conta', valor: 9629.93, dia: 10, startMonth: '2026-12' }],
    dividas: [], metas: [], emprestimos: [], terceiros: [],
    meses: { '2026-12': {
      salarios: { eu: 3231.36, esp: 4511.00 }, extras: [], ifood: [], outros: [], pessoais: [],
      fixasPago: { contas: { pagamentos: [
        { valor: 2013.49, data: '2026-12-05', quem: 'Vanny' },
        { valor: 827.40, data: '2026-12-06', quem: 'Tami' },
        { valor: 1749.31, data: '2026-12-07', quem: 'Casal (Dividir)' }
      ], valor: 4590.20 } },
      adiadas: {}, puladas: {}, vencimentos: {}, valoresFixos: {}, ocultas: {}, faturas: {}
    } }
  };
}
const perto = (a, b, nome) => ok(Math.abs(a - b) < 0.011, nome, `esperado~${b} obtido=${a}`);
t.state = estadoPrint(); el('mes').value = '2026-12'; t.render();
let rc = t.relatorioCasal('2026-12');
perto(rc.previsto, 9629.93, 'total previsto = 9.629,93');
perto(rc.metade, 4814.97, 'metade de cada uma = 4.814,97');
perto(rc.vanny, 2013.49, 'pago pela Vanny = 2.013,49');
perto(rc.tami, 827.40, 'pago pela Tami = 827,40');
perto(rc.casal, 1749.31, 'pago pelo Casal = 1.749,31');
perto(rc.falta, 5039.73, 'falta pagar total = 5.039,73');
perto(rc.efetivoVanny, 2013.49 + 1749.31/2, 'efetivo Vanny inclui metade do casal');
perto(rc.faltaVanny, 4814.965 - (2013.49 + 1749.31/2), 'falta Vanny = metade - efetivo');
perto(rc.faltaTami, 4814.965 - (827.40 + 1749.31/2), 'falta Tami = metade - efetivo');
perto(rc.faltaVanny + rc.faltaTami, 5039.73, 'falta das duas soma o total que falta');
perto(rc.acertoContas, 593.05, 'acerto das contas = 593,05 (Tami -> Vanny)');
ok(rc.acertoLiquidoTxt.includes('Sem transferência entre vocês') && !rc.acertoLiquidoTxt.includes('transfere'), 'texto sem transferencia entre elas', rc.acertoLiquidoTxt);
ok(el('relCardVanny').innerHTML.includes('Falta ela pagar nas contas'), 'card da Vanny no Relatório mostra quanto falta');
ok(el('relDetalhesBody').innerHTML.includes('Casal (Dividir)'), 'detalhe lista pagamento do casal junto');
ok(el('acertoContasBox').innerHTML.includes('Sem transferência entre vocês'), 'Dash mostra falta de cada uma sem transferencia');

console.log('\n[12] Empréstimo entre elas abatendo no acerto');
t.state = estadoPrint();
t.state.emprestimos = [{ id: 1, de: 'Tami', para: 'Vanny', valor: 500, devolvido: 0, data: '2026-12-10', desc: 'adiantou' }];
el('mes').value = '2026-12'; t.render();
rc = t.relatorioCasal('2026-12');
perto(rc.liquidoEmprestimo, -500, 'Tami emprestou p/ Vanny: líquido = -500 (Vanny deve)');
perto(rc.acertoLiquido, 93.05, 'acerto final abate o empréstimo: 593,05 - 500 = 93,05');
perto(rc.faltaLiquidaVanny, 2426.82, 'Tami emprestou 500: falta líquida da Vanny = 1.926,82 + 500 (devolver)');
perto(rc.faltaLiquidaTami, 2612.91, 'Tami emprestou 500: falta líquida da Tami = 3.112,91 - 500 (já adiantou)');
perto(rc.faltaLiquidaVanny + rc.faltaLiquidaTami, rc.falta, 'soma das faltas líquidas não muda (sem dupla contagem)');
ok(el('relCardVanny').innerHTML.includes('Falta líquida (incluindo devolver o empréstimo)'), 'card de quem pegou mostra falta líquida com devolução');
ok(el('relCardTami').innerHTML.includes('Falta líquida (já abatendo o empréstimo)'), 'card de quem emprestou mostra falta líquida abatida');
ok(el('emprestimosBody').innerHTML.includes('Tami → Vanny'), 'empréstimo aparece na lista do Relatório');
// devolução parcial e quitação
t.devolverEmprestimo(1);
t.modalCampo('valor', '200,00', true);
t.confirmarModalAtual();
perto(t.emprestimoAberto(t.state.emprestimos[0]), 300, 'devolução parcial de 200 deixa 300 em aberto');
perto(t.relatorioCasal('2026-12').acertoLiquido, 293.05, 'acerto final recalcula com 300 em aberto');
t.devolverEmprestimo(1);
t.modalCampo('valor', '300,00', true);
t.confirmarModalAtual();
eq(t.emprestimoAberto(t.state.emprestimos[0]), 0, 'devolução total quita o empréstimo');
perto(t.relatorioCasal('2026-12').acertoLiquido, 593.05, 'empréstimo quitado NÃO abate mais');
perto(t.relatorioCasal('2026-12').faltaLiquidaVanny, t.relatorioCasal('2026-12').faltaVanny, 'quitado: falta líquida da Vanny volta a ser a falta das contas');
perto(t.relatorioCasal('2026-12').faltaLiquidaTami, t.relatorioCasal('2026-12').faltaTami, 'quitado: falta líquida da Tami volta a ser a falta das contas');
t.irParaAba('relatorio', true);
ok(el('emprestimosBody').innerHTML.includes('Quitado'), 'status Quitado na lista');
// empréstimo futuro não entra no mês anterior
t.state.emprestimos = [{ id: 2, de: 'Vanny', para: 'Tami', valor: 100, devolvido: 0, data: '2027-01-05', desc: '' }];
perto(t.relatorioCasal('2026-12').liquidoEmprestimo, 0, 'empréstimo de janeiro não entra no relatório de dezembro');
perto(t.relatorioCasal('2027-01').liquidoEmprestimo, 100, 'empréstimo entra no mês dele');

console.log('\n[13] iFood removido sem apagar dado antigo nem mudar total');
ok(!html.includes('panel-ifood') && !html.includes('data-tab="ifood"'), 'aba/página iFood não existe mais no HTML');
ok(!html.includes('panel-split') && !html.includes('Divisão 50/50'), 'aba Divisão 50/50 não existe mais');
ok(html.includes('panel-relatorio') && html.includes('panel-cartoes') && html.includes('panel-terceiros'), 'abas Relatório, Cartões e Terceiros existem');
t.state = estadoBase();
t.state.meses['2026-12'].ifood = [
  { id: 11, data: '2026-12-03', tipo: 'Almoço', desc: 'Pedido antigo Vanny', pessoa: 'Vanny', valor: 60, cartaoId: '' },
  { id: 12, data: '2026-12-04', tipo: 'Jantar', desc: 'Pedido antigo casal', pessoa: 'Casal', valor: 90, cartaoId: '' }
];
el('mes').value = '2026-12'; t.render();
ok(el('lancBody').innerHTML.includes('Pedido antigo Vanny') && el('lancBody').innerHTML.includes('Alimentação (antigo)'),
   'iFood antigo da Vanny aparece em Lançamentos como Alimentação');
ok(el('lancBody').innerHTML.includes('Pedido antigo casal'), 'iFood antigo do casal aparece em Lançamentos');
eq(t.state.meses['2026-12'].ifood.length, 2, 'dado antigo de iFood continua no estado/backup');
const backupIfood = JSON.parse(t.exportarBackup());
eq(backupIfood.meses['2026-12'].ifood.length, 2, 'backup preserva iFood antigo');

console.log('\n[14] Parser de fatura (texto de exemplo brasileiro)');
const faturaTexto = [
  'BANCO EXEMPLO - FATURA DO CARTAO',
  'Vencimento: 10/01/2027',
  'Limite total: R$ 5.000,00',
  '05/12 SUPERMERCADO BOM PRECO 450,00',
  '06/12 IFOOD *RESTAURANTE 89,90',
  '07/12 NETFLIX.COM 39,90',
  '08/12 LOJA DE MOVEIS PARC 02/10 199,90',
  '09/12 POSTO SHELL 200,00',
  '10/12 JUROS DE MORA 12,30',
  'Pagamento recebido -500,00',
  'Total a pagar: R$ 992,00'
].join('\n');
const fat = t.parseFaturaTexto(faturaTexto, '2026-12');
eq(fat.erro, undefined, 'fatura de exemplo é reconhecida');
perto(fat.total, 992.00, 'total a pagar lido = 992,00');
eq(fat.vencimento, '2027-01-10', 'vencimento lido = 10/01/2027');
eq(fat.itens.length, 6, '6 gastos detalhados (pagamento/limite ignorados)');
const movel = fat.itens.find(i => i.desc.includes('MOVEIS'));
ok(movel && movel.parcelaAtual === 2 && movel.parcelaTotal === 10, 'parcela 02/10 detectada');
eq(fat.itens[0].data, '2026-12-05', 'data do gasto com ano do mês de referência');
const fatInvalida = t.parseFaturaTexto('documento qualquer sem nada de fatura aqui dentro mesmo', '2026-12');
ok(!!fatInvalida.erro, 'texto inválido é recusado com erro claro');
const fatVazia = t.parseFaturaTexto('   ', '2026-12');
ok(!!fatVazia.erro && fatVazia.erro.includes('escaneado'), 'PDF sem texto orienta lançamento manual');
eq(t.parseValorBR('R$ 1.234,56'), 1234.56, 'parseValorBR lê milhar brasileiro');

// Estrutura anonimizada de fatura real em colunas: total isolado após o
// cabeçalho, total do mês anterior no resumo e pagamentos anteriores.
const faturaColunas = [
  'FATURA DE DEZEMBRO/2026',
  'Total a pagar   Vence em   Limite total   Saque total',
  '07/12/2026   R$ 1.100,00   R$ 50,00',
  'R$ 863,86',
  'Resumo da fatura',
  'Consumos de 03/11 a 02/12  R$ 869,86',
  'Pagamentos e créditos devolvidos R$ 620,36',
  'Total da fatura de novembro R$ 614,36',
  'Total  R$ 863,86',
  'Movimentações',
  '03/11 Pagamento da fatura de novembro/2026 R$ 614,36',
  '14/11 Pagamento da fatura de novembro/2026 R$ 6,00',
  'Cartão final 0000',
  '05/11 MERCADO EXEMPLO R$ 400,00',
  '10/11 LOJA EXEMPLO Parcela 1 de 2 R$ 200,00',
  '15/11 SERVICO EXEMPLO Parcela 2 de 2 R$ 200,00',
  '20/11 FARMACIA EXEMPLO R$ 69,86'
].join('\n');
const fatCol = t.parseFaturaTexto(faturaColunas, '2026-12');
eq(fatCol.erro, undefined, 'fatura em colunas é reconhecida');
perto(fatCol.total, 863.86, 'total a pagar isolado = 863,86 (não o total de novembro)');
eq(fatCol.vencimento, '2026-12-07', 'vencimento do cabeçalho em colunas = 07/12/2026');
eq(fatCol.itens.length, 4, 'só os 4 consumos entram (pagamentos anteriores fora)');
perto(fatCol.somaItens, 869.86, 'soma dos consumos = 869,86');
ok(!fatCol.itens.some(i => /pagamento/i.test(i.desc)), 'pagamento da fatura anterior não vira gasto');
ok(!fatCol.itens.some(i => i.desc.includes('1.100')), 'linha de limite/saque não vira item falso');
ok(fatCol.itens.every(i => !i.desc.includes('R$')), 'descrição sem R$ solto');
const parc1 = fatCol.itens.find(i => i.desc.includes('LOJA'));
const parc2 = fatCol.itens.find(i => i.desc.includes('SERVICO'));
ok(parc1 && parc1.parcelaAtual === 1 && parc1.parcelaTotal === 2, '"Parcela 1 de 2" detectada');
ok(parc2 && parc2.parcelaAtual === 2 && parc2.parcelaTotal === 2, '"Parcela 2 de 2" detectada');
ok(fatCol.avisos.some(a => a.includes('A conta não fecha')), 'diferença de R$ 6,00 gera aviso na prévia');

console.log('\n[15] Análise de gastos nos cartões');
eq(t.categorizarGasto('IFOOD *RESTAURANTE'), 'Delivery', 'categoria delivery separado da feira');
eq(t.categorizarGasto('NETFLIX.COM'), 'Assinaturas e streaming', 'categoria assinatura');
eq(t.categorizarGasto('SUPERMERCADO BOM PRECO'), 'Alimentação (feira do mês)', 'categoria supermercado e feira do mes');
eq(t.categorizarGasto('JUROS DE MORA'), 'Juros e multas', 'categoria juros');
t.state = estadoBase();
t.state.meses['2026-12'].faturas = { fatura: { total: 992, vencimento: '2027-01-10', itens: fat.itens } };
t.state.meses['2026-12'].pessoais = [
  { id: 21, data: '2026-12-06', desc: 'IFOOD *RESTAURANTE', pessoa: 'Vanny', valor: 89.90, tipo: 'Alimentação', cartaoId: 'fatura' }
];
el('mes').value = '2026-12'; t.render();
const an = t.analiseCartoes('2026-12');
perto(an.total, 992.00, 'total detalhado = soma dos itens da fatura');
eq(an.manuaisIgnorados.length, 1, 'lançamento manual do mesmo cartão/fatura não soma duas vezes');
perto(an.porCategoria['Alimentação (feira do mês)'], 450, 'categoria feira do mes = 450');
perto(an.parcelasFuturasTotal, 199.90 * 8, 'parcelas futuras comprometidas = 8x 199,90');
ok(an.sugestoes.some(sg => sg.ttl.includes('Maior gasto')), 'sugestão aponta a maior categoria');
ok(an.sugestoes.some(sg => sg.ttl.includes('Juros')), 'sugestão alerta juros');
ok(an.sugestoes.some(sg => sg.ttl.includes('Parcelas')), 'sugestão alerta parcelas futuras');
ok(el('cartoesItensBody').innerHTML.includes('Supermercado') && el('cartoesItensBody').innerHTML.includes('gasto-linha'),
   'página Cartões lista cada gasto com nome limpo');
ok(el('cartoesCategorias').innerHTML.includes('Alimentação (feira do mês)'), 'página Cartões mostra gasto por categoria');

console.log('\n[16] Cartão de terceiros: parcelas, datas, status e totais');
eq(t.addMesesData('2026-12-31', 1), '2027-01-31', 'parcela mensal avança o mês');
eq(t.addMesesData('2027-01-31', 1), '2027-02-28', 'dia 31 cai para 28 em fevereiro');
const parcelas = t.gerarParcelasTerceiro(1000, 3, '2026-12-15');
eq(parcelas.length, 3, 'gera 3 parcelas');
perto(parcelas.reduce((s,x) => s + x.valor, 0), 1000, 'parcelas somam o total (centavos na última)');
eq(parcelas[1].data, '2027-01-15', '2ª parcela um mês depois');
t.state = estadoBase();
t.state.terceiros = [{ id: 31, dono: 'Mãe', desc: 'Geladeira', quem: 'Casal', valorTotal: 1000, qtd: 3,
  primeiraData: '2026-12-15', parcelas: t.gerarParcelasTerceiro(1000, 3, '2026-12-15') }];
let resTer = t.resumoTerceiros('2026-12', '2026-12-20');
perto(resTer.doMes, 333.33, 'parcela do mês a pagar ao dono = 333,33');
perto(resTer.totalAberto, 1000, 'total em aberto = 1.000');
perto(resTer.vencido, 333.33, 'parcela de 15/12 vencida em 20/12 sem pagar');
perto(resTer.porDono['Mãe'], 1000, 'total por dono do cartão');
t.state.terceiros[0].parcelas[0].pago = true;
t.state.terceiros[0].parcelas[0].valorPago = 333.33;
resTer = t.resumoTerceiros('2026-12', '2026-12-20');
perto(resTer.doMes, 0, 'parcela paga sai do a pagar do mês');
perto(resTer.doMesPago, 333.33, 'parcela paga aparece como já paga no mês');
perto(resTer.totalAberto, 666.67, 'em aberto cai após pagar a 1ª parcela');
el('mes').value = '2026-12'; t.render();
ok(el('terceirosBody').innerHTML.includes('Geladeira') && el('terceirosBody').innerHTML.includes('Paga ao dono'), 'página de terceiros lista compra e status');
ok(el('relTerceirosLinha').innerHTML.includes('Cartão de terceiros'), 'Relatório mostra terceiros como linha separada');

console.log('\n[17] Backup round-trip com campos novos');
t.state = estadoPrint();
t.state.emprestimos = [{ id: 1, de: 'Tami', para: 'Vanny', valor: 500, devolvido: 200, data: '2026-12-10', desc: 'x' }];
t.state.terceiros = [{ id: 31, dono: 'Mãe', desc: 'Geladeira', quem: 'Casal', valorTotal: 1000, qtd: 3, primeiraData: '2026-12-15', parcelas: t.gerarParcelasTerceiro(1000, 3, '2026-12-15') }];
t.state.meses['2026-12'].faturas = { fatura: { total: 992, vencimento: '2027-01-10', itens: fat.itens } };
el('mes').value = '2026-12'; t.render();
const backupNovo = t.exportarBackup();
const parsedNovo = JSON.parse(backupNovo);
eq(parsedNovo.emprestimos.length, 1, 'backup inclui empréstimos');
eq(parsedNovo.terceiros.length, 1, 'backup inclui cartão de terceiros');
eq(parsedNovo.meses['2026-12'].faturas.fatura.itens.length, 6, 'backup inclui itens da fatura importada');
t.state.emprestimos = []; t.state.terceiros = [];
eq(t.importarBackupJSON(backupNovo), true, 'importar backup novo abre confirmacao');
t.confirmarModalAtual();
eq(t.state.emprestimos.length, 1, 'round-trip restaura empréstimos');
eq(t.state.terceiros[0].parcelas.length, 3, 'round-trip restaura parcelas de terceiros');
// backup antigo sem campos novos continua abrindo
const backupAntigo = JSON.stringify(estadoBase());
eq(t.importarBackupJSON(backupAntigo), true, 'backup antigo (sem campos novos) abre confirmacao');
t.confirmarModalAtual();
ok(Array.isArray(t.state.emprestimos) && Array.isArray(t.state.terceiros), 'campos novos são criados vazios no backup antigo');

console.log('\n[18] PDF e WhatsApp novos');
t.state = estadoPrint();
t.state.emprestimos = [{ id: 1, de: 'Tami', para: 'Vanny', valor: 500, devolvido: 0, data: '2026-12-10', desc: '' }];
el('mes').value = '2026-12'; t.render();
const pdfNovo = t.gerarRelatorio();
ok(pdfNovo.includes('Falta ela pagar nas contas') && pdfNovo.includes(t.fmt(1926.82)) && pdfNovo.includes(t.fmt(3112.91)), 'PDF mostra quanto falta para cada uma');
ok(pdfNovo.includes('empréstimo em aberto de') && pdfNovo.includes('Contas + empréstimo'), 'PDF mostra empréstimo abatido');
ok(!pdfNovo.includes('transfere') && pdfNovo.includes('Sem transferência entre vocês'), 'PDF sem transferencia, so falta liquida');
ok(pdfNovo.includes('Falta líquida') && pdfNovo.includes('incluindo devolver o empréstimo') && pdfNovo.includes(t.fmt(2426.82)), 'PDF mostra falta líquida da Vanny com devolução');
ok(pdfNovo.includes('já abatendo o empréstimo') && pdfNovo.includes(t.fmt(2612.91)), 'PDF mostra falta líquida da Tami abatida');
ok(!/\bbolso\b/.test(pdfNovo.toLowerCase()), 'PDF sem a linha antiga do bolso');
const whatsNovo = t.copiarResumo();
ok(whatsNovo.includes('Falta pagar') && whatsNovo.includes('SEM TRANSFERÊNCIA ENTRE VOCÊS'), 'WhatsApp mostra falta sem transferencia');
ok(!whatsNovo.includes('transfere'), 'WhatsApp sem faixa de transferencia');
ok(whatsNovo.includes('Falta líquida já contando o empréstimo') && whatsNovo.includes(t.fmt(2426.82)) && whatsNovo.includes(t.fmt(2612.91)), 'WhatsApp mostra faltas líquidas dos dois lados');
ok(!/\bbolso\b/.test(whatsNovo.toLowerCase()), 'WhatsApp sem a linha antiga do bolso');

console.log('\n[19] Fatura com senha: campo local, erro e cancelamento');
(async () => {
  const SENHA_TESTE = 'senha-certa-teste';
  const pdfStub = {
    numPages: 1,
    getPage: async () => ({
      getTextContent: async () => ({
        items: faturaTexto.split('\n').map((linha, i) => ({ str: linha, transform: [1, 0, 0, 1, 0, 1000 - i * 10] }))
      })
    })
  };
  sb.pdfjsLib = {
    GlobalWorkerOptions: {},
    getDocument: (opts) => {
      if (!opts.password) {
        const e = new Error('No password given'); e.name = 'PasswordException'; e.code = 1;
        return { promise: Promise.reject(e), destroy() {} };
      }
      if (opts.password !== SENHA_TESTE) {
        const e = new Error('Incorrect password'); e.name = 'PasswordException'; e.code = 2;
        return { promise: Promise.reject(e), destroy() {} };
      }
      return { promise: Promise.resolve(pdfStub), destroy() {} };
    }
  };
  t.state = estadoBase();
  el('mes').value = '2026-12';
  el('faturaCartao').value = 'cartao-teste';
  const arquivoStub = { arrayBuffer: async () => new ArrayBuffer(8) };

  await t.lerPdfFatura({ files: [arquivoStub], value: 'x' });
  ok(!!t.faturaPendenteSenha, 'PDF com senha fica pendente aguardando a senha');
  ok(el('faturaPreview').innerHTML.includes('type="password"'), 'tela mostra campo de senha');
  ok(el('faturaPreview').innerHTML.includes('não é salva'), 'tela avisa que a senha não é salva nem enviada');
  eq(t.faturaPreview, null, 'nada aplicado antes de abrir o PDF');

  el('faturaSenhaInput').value = 'senha-errada-teste';
  await t.tentarSenhaFatura();
  ok(!!t.faturaPendenteSenha, 'senha errada mantém a fatura pendente para tentar de novo');
  ok(el('faturaPreview').innerHTML.includes('Senha incorreta'), 'senha errada mostra erro claro');
  eq(t.faturaPreview, null, 'senha errada não aplica nada');
  ok(!JSON.stringify(t.state).includes('senha-errada-teste'), 'senha errada não entra no state');

  el('faturaSenhaInput').value = SENHA_TESTE;
  await t.tentarSenhaFatura();
  eq(t.faturaPendenteSenha, null, 'senha certa limpa a pendência');
  ok(!!t.faturaPreview && Math.abs(t.faturaPreview.total - 992) < 0.001, 'senha certa abre e gera a prévia (total 992)');
  ok(el('faturaPreview').innerHTML.includes('Prévia da fatura'), 'prévia/confirmação atual é exibida após abrir');
  ok(!el('faturaPreview').innerHTML.includes(SENHA_TESTE), 'senha não fica na tela após abrir');
  ok(!JSON.stringify(t.state).includes(SENHA_TESTE), 'senha certa não entra no state');
  ok(!t.exportarBackup().includes(SENHA_TESTE), 'senha não entra no backup serializado');
  ok(!Object.values(sb.__storage).join('').includes(SENHA_TESTE), 'senha não entra no localStorage');

  // Cancelar limpa pendência e o campo da tela
  await t.lerPdfFatura({ files: [arquivoStub], value: 'x' });
  ok(!!t.faturaPendenteSenha, 'nova tentativa com senha volta a pedir');
  el('faturaSenhaInput').value = SENHA_TESTE;
  t.cancelarSenhaFatura();
  eq(t.faturaPendenteSenha, null, 'cancelar limpa arquivo pendente');
  eq(el('faturaPreview').innerHTML, '', 'cancelar limpa a senha da tela');

  console.log('\n[20] Redesign: navegação enxuta sem perder dados');
  ['individual','outros','dividas'].forEach(aba => {
    ok(!html.includes(`data-tab="${aba}"`) && !html.includes(`id="panel-${aba}"`), `página ${aba} removida da navegação`);
  });
  ['dash','lancamentos','fixas','relatorio','cartoes','terceiros','receitas','metas','config'].forEach(aba => {
    ok(html.includes(`data-tab="${aba}"`) && html.includes(`id="panel-${aba}"`), `página ${aba} existe na nova navegação`);
  });
  ok(html.includes('class="sidebar"'), 'layout com barra lateral de sistema');
  t.state = estadoBase();
  t.state.meses['2026-12'].pessoais = [
    { id: 21, data: '2026-12-02', desc: 'Tênis Vanny', pessoa: 'Vanny', valor: 200, tipo: 'Compras', cartaoId: 'fatura' },
    { id: 22, data: '2026-12-03', desc: 'Livro Tami', pessoa: 'Tami', valor: 80, tipo: 'Lazer', cartaoId: '' }
  ];
  t.state.meses['2026-12'].outros = [
    { id: 23, data: '2026-12-04', desc: 'Mercado do mês', cat: 'Mercado', pessoa: 'Casal', valor: 600, cartaoId: '' }
  ];
  t.state.meses['2026-12'].ifood = [
    { id: 24, data: '2026-12-05', desc: 'Pedido antigo', pessoa: 'Casal', valor: 90, cartaoId: '' }
  ];
  t.state.dividas = [{ id: 31, nome: 'Empréstimo banco', total: 3000, parcela: 300, qtd: 10, pagas: 4 }];
  el('mes').value = '2026-12';
  ['flBusca','flTipo','flResp','flStatus','flCat'].forEach(id => el(id).value = '');
  el('flOrdem').value = 'data-desc';
  t.render();
  const lanc = t.lancamentosDoMes('2026-12');
  ok(lanc.some(i => i.desc === 'Tênis Vanny' && i.tipo === 'individual' && i.responsavel === 'Vanny'), 'gasto individual antigo aparece em Lançamentos');
  ok(lanc.some(i => i.desc === 'Mercado do mês' && i.tipo === 'casa'), 'gasto da casa antigo aparece em Lançamentos');
  ok(lanc.some(i => i.desc === 'Pedido antigo' && i.categoria.includes('antigo')), 'alimentação antiga aparece em Lançamentos');
  const div = lanc.find(i => i.tipo === 'divida');
  ok(div && div.valor === 300 && div.detalhe.includes('4/10'), 'dívida antiga aparece em Lançamentos com parcelas', div && div.detalhe);
  ok(el('lancBody').innerHTML.includes('Tênis Vanny') && el('lancBody').innerHTML.includes('Empréstimo banco'), 'tabela unificada mostra individual e dívida');
  eq(t.filtrarLancamentos(lanc, { responsavel: 'Tami' }).every(i => i.responsavel === 'Tami'), true, 'filtro por responsável funciona');
  eq(t.filtrarLancamentos(lanc, { tipo: 'divida' }).length, 1, 'filtro por tipo dívida funciona');
  ok(t.filtrarLancamentos(lanc, { busca: 'mercado' }).some(i => i.desc === 'Mercado do mês'), 'busca encontra lançamento');
  eq(t.filtrarLancamentos(lanc, { ordem: 'valor-desc' })[0].valor >= t.filtrarLancamentos(lanc, { ordem: 'valor-desc' })[1].valor, true, 'ordenação por valor funciona');
  const backupRedesign = JSON.parse(t.exportarBackup());
  eq(backupRedesign.meses['2026-12'].pessoais.length, 2, 'backup preserva individuais');
  eq(backupRedesign.dividas.length, 1, 'backup preserva dívidas');

  console.log('\n[21] Lançamentos: selects geram o registro certo');
  t.state = estadoBase(); el('mes').value = '2026-12'; t.render();
  const setLc = (tipo, desc, resp, cat, valor) => {
    el('lcTipo').value = tipo; el('lcDesc').value = desc; el('lcResp').value = resp;
    el('lcCat').value = cat; el('lcForma').value = 'Pix'; el('lcCartao').value = '';
    el('lcData').value = '2026-12-15'; el('lcValor').value = String(valor);
    el('lcParcelas').value = '1'; el('lcFrequencia').value = 'mensal'; el('lcStatus').value = 'pago';
  };
  setLc('individual', 'Farmácia', 'Tami', 'Saúde', 120); t.addLancamento();
  ok(t.state.meses['2026-12'].pessoais.some(p => p.desc === 'Farmácia' && p.pessoa === 'Tami' && p.tipo === 'Saúde' && p.formaPagamento === 'Pix'), 'select individual grava em pessoais com categoria/forma');
  setLc('casa', 'Feira', 'Casal', 'Mercado', 250); t.addLancamento();
  ok(t.state.meses['2026-12'].outros.some(p => p.desc === 'Feira' && p.cat === 'Mercado'), 'select casa grava em outros');
  setLc('conta', 'Internet', 'Casal', 'Casa', 99); el('lcFrequencia').value = 'mensal'; t.addLancamento();
  ok(t.state.fixas.some(f => f.nome === 'Internet' && f.tipo === 'Conta' && f.dia === 15), 'select conta cria conta fixa com vencimento da data');
  setLc('divida', 'Cartão loja', 'Casal', 'Compras', 900); el('lcParcelas').value = '3'; t.addLancamento();
  ok(t.state.dividas.some(dv => dv.nome === 'Cartão loja' && dv.qtd === 3 && dv.parcela === 300), 'select dívida cria dívida parcelada');

  console.log('\n[22] Receitas novas + compatibilidade com formato antigo');
  t.state = estadoBase();
  t.state.meses['2026-12'].salarios = { eu: 2165.74, esp: 4021 };
  t.state.meses['2026-12'].extras = [
    { id: 41, desc: '2ª parcela do décimo', pessoa: 'Vanny', valor: 941.33 },
    { id: 42, desc: 'Campanha', pessoa: 'Casal', valor: 350 },
    { id: 43, desc: 'Campanhas', pessoa: 'Tami', valor: 340 },
    { id: 44, desc: 'HUB', pessoa: 'Tami', valor: 150 }
  ];
  el('mes').value = '2026-12'; t.render();
  let rec = t.receitasDoMes('2026-12');
  perto(rec.total, 7968.07, 'receitas dos prints somam 7.968,07');
  perto(rec.porPessoa.Vanny, 3107.07, 'receitas da Vanny = salário + décimo');
  perto(rec.porPessoa.Tami, 4511, 'receitas da Tami = salário + campanhas + HUB');
  perto(rec.recebido, 7968.07, 'formato antigo conta como já recebido');
  // nova receita pendente + recorrente
  t.addExtra({ desc: 'Freelance fixo', pessoa: 'Vanny', categoria: 'Freelance', valor: '500',
    data: '2026-12-20', status: 'pendente', recorrencia: 'mensal' });
  rec = t.receitasDoMes('2026-12');
  perto(rec.total, 8468.07, 'receita pendente entra no previsto');
  perto(rec.pendente, 500, 'pendente separado do recebido');
  perto(t.receitasDoMes('2027-01').total, 500, 'recorrente entra no mês seguinte sozinha');
  const extraNovo = t.state.meses['2026-12'].extras.find(e => e.desc === 'Freelance fixo');
  t.toggleExtraRecebido(extraNovo.id);
  perto(t.receitasDoMes('2026-12').pendente, 0, 'marcar recebido zera o pendente do mês');
  t.irParaAba('receitas', true);
  ok(el('extrasBody').innerHTML.includes('Freelance'), 'tabela de receitas mostra categoria');
  ok(el('recResumo').innerHTML.includes('Já entrou'), 'resumo de receitas mostra já entrou');

  console.log('\n[23] Dashboard com os valores dos prints + empréstimo de 545');
  t.state = estadoPrint();
  t.state.meses['2026-12'].salarios = { eu: 2165.74, esp: 4021 };
  t.state.meses['2026-12'].extras = [
    { id: 41, desc: '2ª parcela do décimo', pessoa: 'Vanny', valor: 941.33 },
    { id: 42, desc: 'Campanha', pessoa: 'Casal', valor: 350 },
    { id: 43, desc: 'Campanhas', pessoa: 'Tami', valor: 340 },
    { id: 44, desc: 'HUB', pessoa: 'Tami', valor: 150 }
  ];
  t.state.emprestimos = [{ id: 51, de: 'Vanny', para: 'Tami', valor: 545, devolvido: 0, data: '2026-12-10', desc: '' }];
  el('mes').value = '2026-12'; t.render();
  const dash = t.dashboardResumo('2026-12', '2026-12-17');
  perto(dash.receitas.total, 7968.07, 'KPI receitas = 7.968,07');
  perto(dash.previstoContas, 9629.93, 'KPI contas previstas = 9.629,93');
  perto(dash.pago, 4590.20, 'KPI já pago = 4.590,20');
  perto(dash.falta, 5039.73, 'KPI falta = 5.039,73');
  perto(dash.saldoPrevisto, 7968.07 - 9629.93, 'saldo previsto = receitas - contas');
  perto(dash.acertoLiquido, 1138.05, 'acerto final com empréstimo de 545 = 1.138,05');
  ok(Math.abs(dash.pctPago - 47.67) < 0.1, 'progresso de pagamento ~48%', 'pct=' + dash.pctPago);
  ok(el('dashHero').innerHTML.includes('Saldo do mês (com o que já entrou)') && el('dashKpis').innerHTML.includes('Falta pagar'), 'hero + KPIs renderizados no dashboard');
  const rc545 = t.relatorioCasal('2026-12');
  perto(rc545.faltaLiquidaVanny, 1381.82, 'Vanny emprestou 545: falta líquida dela = 1.926,82 - 545 = 1.381,82');
  perto(rc545.faltaLiquidaTami, 3657.91, 'Vanny emprestou 545: falta líquida da Tami = 3.112,91 + 545 = 3.657,91');
  perto(rc545.faltaLiquidaVanny + rc545.faltaLiquidaTami, 5039.73, 'faltas líquidas somam o total que falta');
  ok(el('relCardVanny').innerHTML.includes('Falta líquida (já abatendo o empréstimo)'), 'card da Vanny: empréstimo abate da falta dela');
  ok(el('relCardVanny').innerHTML.includes(t.fmt(1381.82)), 'card da Vanny mostra 1.381,82');
  ok(el('relCardVanny').innerHTML.includes('(-) Empréstimo a receber'), 'linha intermediária de empréstimo a receber');
  ok(el('relCardTami').innerHTML.includes('Falta líquida (incluindo devolver o empréstimo)'), 'card da Tami: devolução soma na falta dela');
  ok(el('relCardTami').innerHTML.includes(t.fmt(3657.91)), 'card da Tami mostra 3.657,91');
  ok(el('relCardTami').innerHTML.includes('(+) Empréstimo a devolver'), 'linha intermediária de empréstimo a devolver');
  ok(!/\bbolso\b/.test(html.toLowerCase()), 'nenhuma superfície mantém a linha antiga do bolso');

  console.log('\n[24] Relatório: botões Só contas / Contas + empréstimo e filtro da lista');
  t.state = estadoPrint();
  t.state.emprestimos = [{ id: 51, de: 'Vanny', para: 'Tami', valor: 545, devolvido: 0, data: '2026-12-10', desc: '' }];
  t.relatorioModoEscolhido = null; t.relatorioFiltroPagador = 'Todas';
  el('mes').value = '2026-12'; t.render();
  eq(t.modoRelatorio(t.relatorioCasal('2026-12')), 'com', 'com empréstimo em aberto, padrão é Contas + empréstimo');
  ok(el('relModoCom').className.includes('active'), 'botão Contas + empréstimo marcado como ativo');
  ok(el('relAcertoTxt').innerHTML.includes('Sem transferência entre vocês') && el('relAcertoTxt').innerHTML.includes(t.fmt(1381.82)) && el('relAcertoTxt').innerHTML.includes(t.fmt(3657.91)), 'visao com emprestimo mostra falta liquida de cada uma');
  ok(el('relBtnDevolucao').style.display !== 'none', 'botão Registrar devolução visível com empréstimo em aberto');
  ok(html.includes("setRelatorioModo('contas')") && html.includes("setRelatorioModo('com')"), 'botões de alternância existem no Relatório');
  ok(html.includes('focarNovoEmprestimo()') && html.includes('registrarDevolucaoRelatorio()'), 'botões Registrar empréstimo/devolução existem no Relatório');
  t.setRelatorioModo('contas');
  ok(el('relModoContas').className.includes('active'), 'botão Só contas marcado como ativo ao alternar');
  ok(el('relCardVanny').innerHTML.includes(t.fmt(1926.82)) && !el('relCardVanny').innerHTML.includes('Falta líquida'), 'Só contas: falta da Vanny sem empréstimo (1.926,82)');
  ok(el('relCardTami').innerHTML.includes(t.fmt(3112.91)) && !el('relCardTami').innerHTML.includes('Falta líquida'), 'Só contas: falta da Tami sem empréstimo (3.112,91)');
  ok(el('relAcertoTxt').innerHTML.includes(t.fmt(1926.82)) && el('relAcertoTxt').innerHTML.includes(t.fmt(3112.91)) && !el('relAcertoTxt').innerHTML.includes('transfere'), 'So contas: falta nas contas de cada uma, sem transferencia');
  t.setRelatorioModo('com');
  ok(el('relCardVanny').innerHTML.includes(t.fmt(1381.82)), 'Contas + empréstimo: volta a falta líquida da Vanny');
  ok(el('relAcertoTxt').innerHTML.includes(t.fmt(1381.82)), 'Contas + emprestimo: volta a falta liquida');
  t.setRelatorioFiltro('Vanny');
  ok(el('relFiltroVanny').className.includes('active'), 'filtro Vanny ativo');
  ok(el('relDetalhesBody').innerHTML.includes(t.fmt(2013.49)) && !el('relDetalhesBody').innerHTML.includes(t.fmt(827.40)), 'filtro Vanny lista só pagamentos dela');
  t.setRelatorioFiltro('Tami');
  ok(el('relDetalhesBody').innerHTML.includes(t.fmt(827.40)) && !el('relDetalhesBody').innerHTML.includes(t.fmt(2013.49)), 'filtro Tami lista só pagamentos dela');
  t.setRelatorioFiltro('Casal');
  ok(el('relDetalhesBody').innerHTML.includes('Casal (Dividir)') && el('relDetalhesBody').innerHTML.includes(t.fmt(1749.31)), 'filtro Casal lista o pagamento junto');
  t.setRelatorioFiltro('Todas');
  ok(el('relDetalhesBody').innerHTML.includes(t.fmt(2013.49)) && el('relDetalhesBody').innerHTML.includes(t.fmt(827.40)), 'filtro Todas volta a lista completa');
  t.state.emprestimos = [];
  t.relatorioModoEscolhido = null; t.render();
  eq(t.modoRelatorio(t.relatorioCasal('2026-12')), 'contas', 'sem empréstimo em aberto, padrão é Só contas');
  eq(el('relBtnDevolucao').style.display, 'none', 'sem empréstimo em aberto, botão de devolução some');
  ok(html.includes('tabular-nums') && html.includes('segmented'), 'design refinado: números tabulares e controle segmentado');


  console.log('\n[25] Zero caixas nativas + sistema de modais/toasts');
  ok(!/(?<![\w.])(prompt|confirm|alert)\s*\(/.test(html), 'grep: nenhum prompt/confirm/alert nativo no index.html (evento.prompt do instalar nao conta)');
  ok(html.includes('id="modal-root"') && html.includes('id="toast-root"'), 'modal proprio e toasts existem no HTML');
  eq(t.parseValorInput('1.234,56'), 1234.56, 'mascara pt-BR: 1.234,56');
  eq(t.parseValorInput('1234.56'), 1234.56, 'valor simples 1234.56');
  eq(t.formatarValorInput(1234.5), '1.234,50', 'formatar valor pt-BR');
  // cancelar nao aplica
  t.state = estadoBase(); el('mes').value = '2026-12'; t.render();
  t.abrirModalEditarFixa('energia');
  t.modalCampo('nome', 'NAO APLICAR', true);
  t.modalCampo('valor', '999,00', true);
  t.fecharModalSistema();
  eq(fixa('energia').nome, 'Energia', 'cancelar modal de editar nao muda o nome');
  eq(t.getValorFixa(fixa('energia'), t.getMes('2026-12'), '2026-12'), 110, 'cancelar modal nao muda o valor');
  // validacao inline
  t.abrirModalPgto('energia');
  t.modalCampo('valor', '', true);
  eq(t.confirmarModalAtual(), false, 'pagar sem valor nao confirma');
  ok(!!t.modalAtual && !!t.modalAtual.erros.valor, 'erro inline no campo valor, sem caixa do navegador');
  ok(el('modal-root').innerHTML.includes('campo-erro'), 'erro inline renderizado no modal');
  t.fecharModalSistema();
  eq(t.totalPagoFixa(t.getMes('2026-12'), 'energia'), 0, 'validacao barrou o pagamento invalido');

  console.log('\n[26] Editar conta completa: valor+data+frequencia+escopo');
  t.state = estadoBase(); el('mes').value = '2026-12'; t.render();
  t.abrirModalEditarFixa('energia');
  ok(el('modal-root').innerHTML.includes('valor-grande'), 'editar conta tem valor em destaque');
  ok(el('modal-root').innerHTML.includes('Só neste mês') && el('modal-root').innerHTML.includes('Daqui pra frente')
     && el('modal-root').innerHTML.includes('Cadastro todo'), 'escopo de aplicacao em radio claro');
  t.modalCampo('valor', '130,00', true);
  t.modalEscolher('aplicarValor', 'mes');
  t.modalEscolher('vencimento', '2026-12-15');
  t.confirmarModalAtual();
  eq(t.getValorFixa(fixa('energia'), t.getMes('2026-12'), '2026-12'), 130, 'escopo so neste mes: dez = 130');
  eq(fixa('energia').valor, 100, 'escopo so neste mes: padrao continua 100');
  eq(t.getMes('2026-12').vencimentos.energia, '2026-12-15', 'vencimento editado no calendario');
  // daqui pra frente
  t.abrirModalEditarFixa('energia');
  t.modalCampo('valor', '140,00', true);
  t.modalEscolher('aplicarValor', 'frente');
  t.confirmarModalAtual();
  eq(t.getValorFixa(fixa('energia'), t.getMes('2026-12'), '2026-12'), 140, 'daqui pra frente: dez = 140');
  eq(t.getValorFixa(fixa('energia'), t.getMes('2027-03'), '2027-03'), 140, 'daqui pra frente: mar/2027 = 140');
  eq(t.getValorFixa(fixa('energia'), t.getMes('2026-11'), '2026-11'), 100, 'daqui pra frente: nov/2026 continua 100');
  // cadastro todo
  t.abrirModalEditarFixa('energia');
  t.modalCampo('valor', '150,00', true);
  t.modalEscolher('aplicarValor', 'cadastro');
  t.confirmarModalAtual();
  eq(fixa('energia').valor, 150, 'cadastro todo: padrao = 150');
  eq(t.getValorFixa(fixa('energia'), t.getMes('2026-11'), '2026-11'), 150, 'cadastro todo: mes passado tambem = 150');
  // excluir com escopo em modal radio
  t.delFixa('energia');
  ok(el('modal-root').innerHTML.includes('radio-card'), 'excluir usa radio de escopo no modal');
  t.modalEscolher('escopo', 'mes');
  t.confirmarModalAtual();
  ok(!t.fixasDoMes('2026-12').some(f => f.id === 'energia'), 'excluir so este mes pelo modal funciona');
  ok(t.fixasDoMes('2027-01').some(f => f.id === 'energia'), 'excluir so este mes nao apaga os outros');

  console.log('\n[27] Pagar premium: atalhos total/metade e previa');
  t.state = estadoBase(); t.state.meses['2026-12'].fixasPago = {};
  el('mes').value = '2026-12'; t.render();
  t.abrirModalPgto('energia');
  ok(el('modal-root').innerHTML.includes('Metade'), 'pagar tem atalho Metade');
  ok(el('modal-root').innerHTML.includes('modal-previa'), 'pagar tem previa do impacto');
  t.modalEscolher('atalho', 'metade');
  eq(t.modalAtual.valores.valor, 55, 'atalho metade preenche 55 (de 110)');
  t.modalEscolher('quem', 'Tami');
  t.confirmarModalAtual();
  eq(t.totalPagoFixa(t.getMes('2026-12'), 'energia'), 55, 'pagamento da metade registrado');
  ok(t.toastsAtivos.some(x => x.mensagem.includes('parcial')), 'toast de sucesso do pagamento parcial');

  console.log('\n[28] Novo lancamento premium');
  t.state = estadoBase(); el('mes').value = '2026-12'; t.render();
  t.abrirModalLancamento();
  const htmlModal = el('modal-root').innerHTML;
  ok(htmlModal.includes('valor-grande') && htmlModal.includes('chips-grade') && htmlModal.includes('avatar-chip'),
     'novo lancamento: valor grande + chips de categoria + avatar');
  ok(htmlModal.includes('Hoje') && htmlModal.includes('Pix'), 'atalhos de data e forma de pagamento em chips');
  t.modalCampo('valor', '200,00', true);
  t.modalCampo('desc', 'Mercado da semana', true);
  t.modalEscolher('responsavel', 'Casal');
  t.modalEscolher('categoria', 'Mercado');
  ok(el('modal-previa').innerHTML.includes('100'), 'previa mostra meio a meio (100 para cada uma)');
  t.confirmarModalAtual();
  ok(t.state.meses['2026-12'].outros.some(i => i.desc === 'Mercado da semana' && i.valor === 200 && i.cat === 'Mercado'),
     'gasto do casal lancado pelo modal premium');
  // parcelado visual
  t.abrirModalLancamento();
  t.modalCampo('valor', '300,00', true);
  t.modalCampo('desc', 'Tenis', true);
  t.modalEscolher('responsavel', 'Vanny');
  t.modalEscolher('parcelas', '3');
  t.confirmarModalAtual();
  eq(t.state.meses['2026-12'].pessoais.filter(i => i.desc.startsWith('Tenis')).length, 1, 'parcelado: 1a parcela neste mes');
  eq(t.state.meses['2027-01'].pessoais.filter(i => i.desc.startsWith('Tenis')).length, 1, 'parcelado: 2a parcela no mes seguinte');
  perto(t.state.meses['2027-02'].pessoais.find(i => i.desc.startsWith('Tenis')).valor, 100, 'parcelado: 100 por mes');

  console.log('\n[29] Contas e Cartoes: busca, filtros e agrupamento');
  t.state = estadoBase(); el('mes').value = '2026-12'; t.render();
  const mDez = t.getMes('2026-12');
  eq(t.filtrarFixas(t.fixasDoMes('2026-12'), '2026-12', mDez, { busca: 'energia', status: 'todas', tipo: 'todas', ordem: 'vencimento' }).length, 1,
     'busca encontra so a Energia');
  eq(t.filtrarFixas(t.fixasDoMes('2026-12'), '2026-12', mDez, { busca: '', status: 'pagas', tipo: 'todas', ordem: 'vencimento' }).length, 1,
     'filtro Pagas: so a fatura paga');
  eq(t.filtrarFixas(t.fixasDoMes('2026-12'), '2026-12', mDez, { busca: '', status: 'todas', tipo: 'Cartão', ordem: 'vencimento' }).length, 1,
     'filtro Cartoes: so a fatura');
  ok(el('fixasBody').innerHTML.includes('conta-row') && el('fixasBody').innerHTML.includes('icon-btn'),
     'lista moderna com botoes de icone');
  ok(!el('fixasBody').innerHTML.includes('>Desfazer</button>'), 'sem botaozao Desfazer vermelho');
  ok(el('resFixProgresso').textContent.includes('%'), 'resumo com progresso no topo');

  console.log('\n[30] Dashboard moderno: hero, fluxo SVG, timeline');
  t.state = estadoPrint();
  t.state.emprestimos = [{ id: 51, de: 'Vanny', para: 'Tami', valor: 545, devolvido: 0, data: '2026-12-10', desc: '' }];
  el('mes').value = '2026-12'; t.render();
  ok(el('dashHero').innerHTML.includes('Saldo do mês (com o que já entrou)'), 'hero com saldo previsto');
  ok(el('dashHero').innerHTML.includes(t.fmt(1381.82)) && el('dashHero').innerHTML.includes(t.fmt(3657.91)),
     'hero mostra falta liquida de cada uma (1.381,82 / 3.657,91)');
  ok(el('historyChart').innerHTML.includes('<svg'), 'fluxo de 6 meses em SVG');
  ok(el('dashVencimentos').innerHTML.includes('abrirModalPgto'), 'proximos vencimentos com acao Pagar');
  const fluxo = t.fluxoUltimosMeses('2026-12', 6);
  ok(fluxo.length >= 1 && fluxo.length <= 6, 'fluxo recorta meses iniciais zerados', 'meses=' + fluxo.map(x => x.mes).join(','));
  perto(fluxo[fluxo.length - 1].des, 9629.93, 'fluxo: despesas de dez batem com o previsto');

  console.log('\n[31] Metas: CRUD, aporte/historico, ritmo, compatibilidade');
  t.state = estadoBase();
  t.state.metas = [{ id: 7, nome: 'Reserva antiga', atual: 400, alvo: 1000 }];
  el('mes').value = '2026-12'; t.render();
  ok(el('metasBody').innerHTML.includes('Reserva antiga') && el('metasBody').innerHTML.includes('40%'),
     'meta antiga {nome,atual,alvo} aparece com progresso sem perder valor');
  let ritmo = t.ritmoMeta({ nome: 'Viagem', atual: 1000, alvo: 4000, prazo: '2027-06-17', aporteMensal: 520 }, '2026-12-17');
  perto(ritmo.falta, 3000, 'ritmo: falta 3.000');
  ok(ritmo.ritmoNecessario > 490 && ritmo.ritmoNecessario < 510, 'ritmo necessario ~500/mes em 6 meses', 'ritmo=' + ritmo.ritmoNecessario);
  eq(ritmo.status, 'no-ritmo', 'aporte planejado cobre o ritmo: no ritmo');
  ritmo = t.ritmoMeta({ nome: 'Viagem', atual: 1000, alvo: 4000, prazo: '2027-06-17', aporteMensal: 200 }, '2026-12-17');
  eq(ritmo.status, 'abaixo-do-ritmo', 'aporte baixo: abaixo do ritmo');
  eq(t.ritmoMeta({ atual: 1000, alvo: 1000 }, '2026-12-17').status, 'concluida', 'meta cheia: concluida');
  eq(t.ritmoMeta({ atual: 10, alvo: 1000, prazo: '2026-01-01' }, '2026-12-17').status, 'atrasada', 'prazo passado: atrasada');
  // criar + aportar + retirar pelo modal
  t.abrirModalMeta();
  t.modalCampo('nome', 'Viagem', true);
  t.modalCampo('alvo', '4.000,00', true);
  t.modalCampo('atual', '1.000,00', true);
  t.modalCampo('prazo', '2027-06-17');
  t.modalCampo('aporteMensal', '500,00', true);
  t.confirmarModalAtual();
  const metaViagem = t.state.metas.find(mt => mt.nome === 'Viagem');
  ok(!!metaViagem && metaViagem.alvo === 4000, 'meta criada pelo modal com prazo e aporte');
  t.aportarMeta(metaViagem.id);
  t.modalCampo('valor', '500,00', true);
  t.modalEscolher('quem', 'Vanny');
  t.confirmarModalAtual();
  eq(metaViagem.atual, 1500, 'aporte soma no guardado');
  eq(metaViagem.historico.length, 1, 'historico registra o aporte');
  eq(metaViagem.historico[0].quem, 'Vanny', 'historico guarda quem guardou');
  ok(t.state.meses['2026-12'].outros.some(i => i.desc === 'Aporte: Viagem' && i.valor === 500),
     'aporte sai do saldo do mes (comportamento antigo mantido)');
  t.registrarMovimentoMeta(metaViagem.id, 'retirada');
  t.modalCampo('valor', '200,00', true);
  t.confirmarModalAtual();
  eq(metaViagem.atual, 1300, 'retirada sai do guardado');
  eq(metaViagem.historico.length, 2, 'historico registra a retirada');
  const resumoM = t.resumoMetas('2026-12');
  perto(resumoM.totalGuardado, 400 + 1300, 'resumo: total guardado soma as metas ativas');
  perto(resumoM.aporteMes, 300, 'resumo: aporte do mes = 500 - 200');
  t.arquivarMeta(metaViagem.id);
  eq(t.resumoMetas('2026-12').arquivadas, 1, 'arquivar tira da lista ativa sem apagar');
  t.irParaAba('metas', true);
  ok(el('metasBody').innerHTML.includes('Arquivadas'), 'secao de arquivadas aparece');

  console.log('\n[32] Configuracoes: persiste e afeta o sistema');
  t.state = estadoBase(); el('mes').value = '2026-12'; t.render();
  t.setTema('escuro');
  eq(t.cfgAtual().tema, 'escuro', 'tema escuro salvo no estado');
  eq(t.aplicarConfiguracoes().temaEfetivo, 'dark', 'tema escuro aplicado');
  t.setTema('auto');
  eq(t.cfgAtual().tema, 'auto', 'tema automatico salvo');
  t.setCorPrincipal('teal');
  eq(t.aplicarConfiguracoes().corPrincipal, 'teal', 'cor principal aplicada');
  el('cfgNomeVanny').value = 'Vanny Vale'; el('cfgNomeTami').value = 'Tami Dias';
  t.salvarPerfil();
  eq(t.cfgAtual().nomes.vanny, 'Vanny Vale', 'nome exibido salvo');
  t.irParaAba('dash', true);
  ok(el('dashHero').innerHTML.includes('Vanny Vale'), 'nome exibido aparece no Dashboard');
  // categoria personalizada entra nos selects
  el('cfgNovaCatGasto').value = 'Igreja';
  eq(t.adicionarCategoriaPersonalizada('gasto'), true, 'categoria personalizada adicionada');
  ok(t.categoriasGasto().includes('Igreja'), 'categoria nova na lista de gasto');
  ok(el('lcCat').innerHTML.includes('Igreja'), 'categoria nova aparece no formulario de lancamento');
  el('cfgNovaCatGasto').value = 'Mercado';
  eq(t.adicionarCategoriaPersonalizada('gasto'), false, 'categoria padrao duplicada e recusada');
  t.removerCategoriaPersonalizada('gasto', 'Igreja');
  ok(!t.categoriasGasto().includes('Igreja'), 'categoria personalizada removida');
  ok(t.categoriasGasto().includes('Mercado'), 'categorias padrao intactas');
  // alerta de vencimento configuravel
  t.setAlertaVencimentoDias(0);
  eq(t.cfgAtual().alertaVencimentoDias, 0, 'antecedencia de alerta salva');
  t.irParaAba('fixas', true);
  t.setProvisaoAnual(false);
  eq(el('provisaoAnualBox').style.display, 'none', 'provisao desligada some da tela de Contas');
  t.setProvisaoAnual(true);
  eq(el('provisaoAnualBox').style.display, 'block', 'provisao ligada volta');
  // limite de cartao pela config
  t.editarCartaoConfig('fatura');
  t.modalCampo('limite', '2.000,00', true);
  t.modalCampo('diaFechamento', '1', true);
  t.confirmarModalAtual();
  eq(fixa('fatura').limite, 2000, 'limite do cartao salvo');
  t.irParaAba('cartoes', true);
  ok(el('cartoesLimites').innerHTML.includes('do limite'), 'barra de uso do limite na pagina Cartoes');
  // backup com campos novos de config/metas
  const backupCfg = JSON.parse(t.exportarBackup());
  eq(backupCfg.cfg.tema, 'auto', 'backup inclui tema');
  ok(!!backupCfg.cfg.ultimaExportacao, 'ultima exportacao registrada');
  ok(el('cfgSobre').innerHTML.includes('Versão'), 'sobre o sistema com versao');

  console.log('\n[33] Avatar com foto: salvar, fallback, backup, limite');
  t.state = estadoBase(); el('mes').value = '2026-12'; t.render();
  ok(t.avatarHTML('Vanny', 30).includes('avatar-inicial'), 'sem foto: fallback com inicial colorida');
  ok(t.avatarHTML('Casal', 30).includes('avatar-duplo'), 'casal: duas iniciais sobrepostas');
  const fotoPequena = 'data:' + 'image/jpeg;base64,' + 'A'.repeat(4000);
  eq(t.definirAvatar('Vanny', fotoPequena), true, 'foto pequena salva');
  eq(t.fotoAvatar('Vanny'), fotoPequena, 'foto guardada em state.perfil.avatares');
  ok(t.avatarHTML('Vanny', 30).includes('<img'), 'com foto: avatar usa a imagem');
  ok(el('sidebarAvatares').innerHTML.includes('<img'), 'foto aparece na sidebar');
  const backupAvatar = JSON.parse(t.exportarBackup());
  eq(backupAvatar.perfil.avatares.vanny, fotoPequena, 'backup inclui a foto');
  eq(t.definirAvatar('Tami', 'data:' + 'image/jpeg;base64,' + 'A'.repeat(300000)), false,
     'foto acima do limite e recusada (protege Firebase/backup)');
  eq(t.definirAvatar('Tami', 'arquivo-qualquer'), false, 'arquivo que nao e imagem e recusado');
  t.removerAvatar('Vanny');
  eq(t.fotoAvatar('Vanny'), '', 'remover foto limpa o avatar');
  ok(t.avatarHTML('Vanny', 30).includes('avatar-inicial'), 'apos remover, volta a inicial');
  // backup antigo sem avatar continua abrindo
  eq(t.importarBackupJSON(JSON.stringify(estadoBase())), true, 'backup antigo sem avatar abre confirmacao');
  t.confirmarModalAtual();
  ok(!!t.state.perfil && !!t.state.perfil.avatares, 'perfil/avatares criados vazios no backup antigo');
  ok(!/data:image\/[a-z]+;base64,[A-Za-z0-9+/=]{200,}/.test(html), 'nenhuma foto embutida no codigo (repo publico)');

  console.log('\n[34] Lancamentos: duplicar, total do filtro, editar em modal');
  t.state = estadoBase();
  t.state.meses['2026-12'].pessoais = [
    { id: 91, data: '2026-12-05', desc: 'Farmacia', pessoa: 'Vanny', valor: 80, tipo: 'Saúde', status: 'pago' }
  ];
  el('mes').value = '2026-12';
  ['flBusca','flTipo','flResp','flStatus','flCat'].forEach(id => el(id).value = '');
  el('flOrdem').value = 'data-desc';
  t.render();
  ok(el('lancFiltroTotal').innerHTML.includes('Saldo do filtro'), 'total do filtro exibido');
  ok(el('lancBody').innerHTML.includes('duplicarLancamento'), 'botao duplicar na lista');
  eq(t.duplicarLancamento('pessoal', 91), true, 'duplicar lancamento funciona');
  eq(t.state.meses['2026-12'].pessoais.filter(i => i.desc === 'Farmacia').length, 2, 'copia criada');
  t.editLancamento('pessoal', 91);
  ok(!!t.modalAtual, 'editar lancamento abre modal');
  t.modalCampo('valor', '95,00', true);
  t.confirmarModalAtual();
  eq(t.state.meses['2026-12'].pessoais.find(i => i.id === 91).valor, 95, 'valor editado pelo modal');
  t.excluirLancamento('pessoal', 91);
  t.fecharModalSistema();
  ok(t.state.meses['2026-12'].pessoais.some(i => i.id === 91), 'cancelar exclusao mantem o lancamento');

  console.log('\n[35] Acabamento: FAB, alerta unico, sem inline duplicado, textos, grafico e donut');
  // Sem formularios inline duplicados com modal
  ['empDe','empValor','terDono','terValor','exDesc','exValor'].forEach(id =>
    ok(!html.includes(`id="${id}"`), `formulario inline removido: ${id}`));
  ok(html.includes("abrirModalEmprestimo()") && html.includes("abrirModalReceita()") && html.includes("abrirModalTerceiro()"),
     'botoes abrem os modais de emprestimo, receita e terceiros');
  // FAB menor/recolhivel + respiro inferior
  ok(!html.includes('id="fabLancar"') && html.includes('btn-lancar-topo'),
     'sem botao flutuante tampando conteudo: Lancar fica na barra superior');
  ok(html.includes('main.wrap{padding-bottom:56px}'), 'respiro inferior no fim das paginas');
  // Alerta unico
  ok(!html.includes('semaforo-container'), 'banner duplicado de despesas>receitas removido (fica a faixa do hero)');
  // Emprestimo neutro e lembrando a ultima direcao
  delete sb.__storage['financas_ultimo_emprestimo'];
  eq(t.direcaoEmprestimoPadrao().de, '', 'emprestimo sem historico abre neutro, sem induzir direcao');
  t.state = estadoBase(); el('mes').value = '2026-12'; t.render();
  t.abrirModalEmprestimo();
  eq(t.modalAtual.valores.de, '', 'modal de emprestimo nao pre-preenche quem emprestou');
  eq(t.confirmarModalAtual(), false, 'sem escolher a direcao, nao registra');
  t.modalEscolher('de', 'Vanny');
  eq(t.modalAtual.valores.para, 'Tami', 'escolher quem emprestou completa o outro lado');
  t.modalCampo('valor', '100,00', true);
  t.confirmarModalAtual();
  eq(t.direcaoEmprestimoPadrao().de, 'Vanny', 'ultima direcao usada fica lembrada');
  t.abrirModalEmprestimo();
  eq(t.modalAtual.valores.de, 'Vanny', 'proximo emprestimo lembra Vanny -> Tami');
  t.fecharModalSistema();
  // Switches de configuracao
  ok(!html.includes('id="cfgCartaoNaFatura" onchange'), 'config sem checkbox nativo grande (cartao na fatura)');
  ok(html.includes('id="cfgCartaoNaFatura" role="switch"') && html.includes('id="cfgProvisaoAnual" role="switch"'),
     'regras usam interruptores do sistema');
  // Textos em linguagem de usuaria
  ok(!html.includes('Valor em destaque, frequência em cartões'), 'subtitulo de design removido do editar conta');
  ok(!html.includes('os outros meses seguem o padrão de'), 'escopo sem texto estranho de padrao zerado');
  ok(el('dashVencimentos').innerHTML.includes('title='), 'proximos vencimentos com nome completo no titulo');
  // Nome de fatura consistente
  eq(t.nomeCartaoExibicao('FATURA ANUAL JOTA NUNES'), 'Fatura Anual Jota Nunes', 'nome de fatura em caixa alta normalizado');
  eq(t.nomeCartaoExibicao('Fatura NEON'), 'Fatura NEON', 'nome ja consistente nao muda');
  // Cartoes vazio explicado
  t.state = estadoBase(); el('mes').value = '2026-12'; t.render();
  ok(el('cartoesResumo').innerHTML.includes('não quer dizer que a fatura esteja zerada'),
     'maiores gastos vazio explica que a fatura prevista existe sem detalhe');
  ok(el('cartoesResumo').innerHTML.includes('importe o PDF da fatura'), 'maiores gastos vazio diz como preencher');
  ok(el('cartoesCategorias').innerHTML.includes('Sem as compras item a item'),
     'categorias vazias explicam o motivo');
  // Parcelas futuras como previsao
  t.state = estadoBase();
  t.state.meses['2026-12'].faturas = { fatura: { total: 500, itens: [
    { data: '2026-12-01', desc: 'Geladeira', valor: 100, parcelaAtual: 2, parcelaTotal: 5 } ] } };
  el('mes').value = '2026-12'; t.render();
  ok(el('cartoesResumo').innerHTML.includes('Parcelas futuras (previsão)'), 'parcelas futuras marcadas como previsao');
  ok(el('cartoesResumo').innerHTML.includes('a fatura real pode variar'), 'previsao avisa que pode variar');
  // Grafico sem meses zerados na frente
  t.state = estadoBase(); el('mes').value = '2026-12'; t.render();
  const fluxoCurto = t.fluxoUltimosMeses('2026-12', 6);
  ok(fluxoCurto.length < 6 && fluxoCurto[0].mes >= '2026-11', 'grafico comeca no primeiro mes com dado', JSON.stringify(fluxoCurto.map(x => x.mes)));
  ok(el('historyChart').innerHTML.includes('primeiro mês com lançamento'), 'grafico anota o recorte dos meses zerados');
  // Donut 100/0/0 sem fatia residual
  ok(el('donutChart').style.background.includes('100%') && !el('donutChart').style.background.includes('vanny-color'),
     'donut de uma cor so nao deixa pontinho residual', el('donutChart').style.background);
  // Filtros compactos
  ok(html.includes('.filter-bar{grid-template-columns:minmax(190px,1.6fr) repeat(5,minmax(118px,1fr))'),
     'filtros de lancamentos em grade compacta');
  // Totais intactos
  t.state = estadoPrint();
  t.state.emprestimos = [{ id: 51, de: 'Vanny', para: 'Tami', valor: 545, devolvido: 0, data: '2026-12-10', desc: '' }];
  const rcFinal = t.relatorioCasal('2026-12');
  perto(rcFinal.faltaLiquidaVanny, 1381.82, 'acabamento nao muda falta liquida da Vanny');
  perto(rcFinal.faltaLiquidaTami, 3657.91, 'acabamento nao muda falta liquida da Tami');
  perto(rcFinal.acertoLiquido, 1138.05, 'acabamento nao muda o acerto final');


  // [36] PWA instalavel + alertas + notificacoes
  console.log('\n[36] PWA, central de alertas e notificacoes');
  const fs36 = require('fs'); const path36 = require('path');
  const raiz36 = __dirname;
  const manifest36 = JSON.parse(fs36.readFileSync(path36.join(raiz36, 'manifest.webmanifest'), 'utf8'));
  eq(manifest36.name, 'Finanças Vanny & Tami', 'manifest com nome completo');
  eq(manifest36.short_name, 'Finanças V&T', 'manifest com nome curto');
  eq(manifest36.display, 'standalone', 'manifest abre como app (standalone)');
  eq(manifest36.start_url, './', 'manifest start_url relativo ao /meu-financas/');
  eq(manifest36.scope, './', 'manifest scope relativo');
  eq(manifest36.theme_color, '#0b1226', 'manifest tema azul-marinho');
  ok(manifest36.icons.some(i => i.sizes === '192x192') && manifest36.icons.some(i => i.sizes === '512x512')
     && manifest36.icons.some(i => i.purpose === 'maskable'), 'manifest tem 192, 512 e maskable');
  const dimensaoPng = arq => { const b = fs36.readFileSync(path36.join(raiz36, arq)); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };
  eq(JSON.stringify(dimensaoPng('icon-192.png')), '[192,192]', 'icon-192.png tem 192x192 de verdade');
  eq(JSON.stringify(dimensaoPng('icon-512.png')), '[512,512]', 'icon-512.png tem 512x512 de verdade');
  eq(JSON.stringify(dimensaoPng('icon-maskable-512.png')), '[512,512]', 'icon-maskable-512.png tem 512x512');
  eq(JSON.stringify(dimensaoPng('apple-touch-icon.png')), '[180,180]', 'apple-touch-icon.png tem 180x180');
  const sw36 = fs36.readFileSync(path36.join(raiz36, 'sw.js'), 'utf8');
  ok(sw36.includes("url.origin !== self.location.origin"), 'SW nao intercepta Firebase/API de outra origem');
  ok(sw36.includes("pedido.mode === 'navigate'") && sw36.includes('Network-first'), 'SW pagina network-first (nao prende versao antiga)');
  ok(sw36.includes("addEventListener('push'") && sw36.includes("addEventListener('notificationclick'"), 'SW preparado para push quando houver servidor');
  ok(html.includes('<link rel="manifest" href="manifest.webmanifest">'), 'index liga o manifest por caminho relativo');
  ok(html.includes('apple-touch-icon.png') && html.includes('apple-mobile-web-app-title" content="Finanças V&T"'), 'metas do iPhone presentes');
  ok(html.includes('viewport-fit=cover') && html.includes('theme-color" content="#0b1226"'), 'viewport-fit e theme-color azul-marinho');
  ok(html.includes("navigator.serviceWorker.register('./sw.js')"), 'SW registrado com caminho relativo');
  ok(html.includes('id="btnInstalarApp"') && html.includes('Adicionar à Tela de Início'), 'area instalar com passo a passo do iPhone');
  ok(html.includes('beforeinstallprompt'), 'botao instalar usa beforeinstallprompt quando disponivel');
  // App mobile
  ok(html.includes('class="bottom-nav"') && html.includes('data-bnav="dash"') && html.includes('bnav-lancar'), 'barra inferior de app com Lancar central');
  ok(html.includes('id="folhaMais"') && html.includes('irParaAbaFolha'), 'folha Mais com as demais paginas');
  ok(html.includes('env(safe-area-inset-bottom)'), 'safe-area do iPhone respeitada');
  ok(html.includes('thead{display:none}') && html.includes('tbody tr{border:1px solid'), 'tabelas viram cards no celular');
  ok(html.includes('id="btnAlertas"') && html.includes('id="alertasBadge"'), 'sino com contador no topo');
  ok(html.includes('id="config-notificacoes"') && html.includes('id="btnPedirNotificacoes"'), 'configuracoes > notificacoes com pedido de permissao');
  ok(html.includes('id="notifVencidas" role="switch"') && html.includes('id="notifProximas" role="switch"') && html.includes('id="notifTerceiros" role="switch"'),
     'interruptores por tipo de notificacao');
  // Alertas de verdade com datas relativas a hoje
  const hoje36 = new Date(); const ontem36 = new Date(hoje36.getTime() - 86400000);
  const iso36 = d => d.toISOString().slice(0, 10); const mes36 = iso36(hoje36).slice(0, 7);
  t.state = estadoBase();
  t.state.fixas = [{ id: 'alerta1', nome: 'Conta do alerta', tipo: 'Conta', valor: 80, dia: ontem36.getDate(), startMonth: mes36 }];
  t.state.meses = {}; t.getMes(mes36).extras.push({ id: 99, desc: 'Campanha teste', pessoa: 'Tami', valor: 200, status: 'pendente', data: '' });
  t.state.terceiros = [{ id: 7, dono: 'Mae', desc: 'Geladeira', quem: 'Vanny', valor: 100, qtd: 2,
    parcelas: [{ n: 1, data: iso36(ontem36), valor: 50, pago: false }, { n: 2, data: '2099-01-01', valor: 50, pago: false }] }];
  t.state.emprestimos = [{ id: 8, de: 'Vanny', para: 'Tami', valor: 545, devolvido: 0, data: iso36(hoje36), desc: '' }];
  el('mes').value = mes36;
  const alertas36 = t.coletarAlertas();
  ok(alertas36.some(a => a.tipo === 'vencida'), 'alerta de conta vencida coletado', JSON.stringify(alertas36.map(a => a.tipo)));
  ok(alertas36.some(a => a.tipo === 'terceiros'), 'alerta de parcela de terceiros coletado');
  ok(alertas36.some(a => a.tipo === 'emprestimo'), 'alerta de emprestimo em aberto coletado');
  ok(alertas36.some(a => a.tipo === 'receita'), 'alerta de receita a cair coletado');
  t.atualizarSino();
  ok(el('alertasBadge').style.display === 'flex', 'sino mostra contador de alertas novos');
  alertas36.forEach(a => t.marcarAlertaVisto(a.id));
  eq(el('alertasBadge').style.display, 'none', 'marcar como visto zera o contador sem apagar nada');
  eq(t.coletarAlertas().length, alertas36.length, 'alertas vistos continuam existindo (conta nao apagada)');
  t.abrirCentralAlertas();
  ok(t.modalAtual && t.modalAtual.titulo === 'Alertas', 'central de alertas abre em janela propria');
  t.fecharModalSistema();
  // Notificacoes: sem suporte/permissao nao quebra; interruptor persiste
  let quebrou36 = false; try { t.verificarNotificacoes(true); } catch(e) { quebrou36 = true; }
  ok(!quebrou36, 'verificar notificacoes sem permissao nao quebra');
  t.setNotificacaoTipo('proximas', false);
  eq(t.cfgAtual().notificacoes.proximas, false, 'interruptor de proximas desliga e persiste');
  t.setNotificacaoTipo('proximas', true);
  eq(t.cfgAtual().notificacoes.vencidas, true, 'padrao de notificacoes ligado por tipo');


  console.log('\n[37] PDF e WhatsApp redesenhados (documento + texto bonito)');
  t.state = estadoPrint();
  t.state.emprestimos = [{ id: 545, de: 'Vanny', para: 'Tami', valor: 545, devolvido: 0, data: '2026-12-09', desc: '' }];
  t.relatorioModoEscolhido = null;
  el('mes').value = '2026-12'; t.render();
  const pdf37 = t.gerarRelatorio();
  ok(pdf37.includes('pdf-logo') && pdf37.includes('Relatório do casal') && pdf37.includes('dezembro de 2026'), 'PDF: cabecalho com monograma, titulo e mes por extenso');
  ok(pdf37.includes('Emitido em') && pdf37.includes('Contas + empréstimo'), 'PDF: data de emissao e modo escolhido');
  ok(pdf37.includes('pdf-resumo') && pdf37.includes(t.fmt(9629.93)) && pdf37.includes(t.fmt(5039.73)), 'PDF: resumo com total previsto e falta');
  ok(pdf37.includes('pdf-pessoa vanny') && pdf37.includes('pdf-pessoa tami'), 'PDF: cards por pessoa nas cores delas');
  ok(pdf37.includes('avatar-inicial vanny') && pdf37.includes('avatar-inicial tami'), 'PDF: avatar inicial colorido sem foto');
  ok(pdf37.includes(t.fmt(1381.82)) && pdf37.includes(t.fmt(3657.91)), 'PDF: faltas liquidas exatas 1.381,82 / 3.657,91');
  ok(pdf37.includes('pdf-acerto') && pdf37.includes('Sem transferência entre vocês') && !pdf37.includes('transfere'), 'PDF: faixa sem transferencia com falta liquida');
  ok(pdf37.includes('<thead>') && pdf37.includes('Pagamentos do mês, um a um') && pdf37.includes('pdf-badge'), 'PDF: tabelas com cabecalho repetido e selos de status');
  ok(html.includes('@page') && html.includes('size: A4 portrait') && html.includes('counter(page)'), 'PDF: A4 retrato com rodape e numero de pagina');
  ok(html.includes('break-inside: avoid') && html.includes('display: table-header-group'), 'PDF: quebras sem cortar card e cabecalho repetido');
  const whats37 = t.copiarResumo();
  ok(whats37.includes('*Relatório do casal — dezembro de 2026*') && whats37.includes('_(contas + empréstimo)_'), 'WhatsApp: titulo com mes e modo');
  ok(whats37.includes('*RESUMO DO MÊS*') && whats37.includes('*SEM TRANSFERÊNCIA ENTRE VOCÊS*'), 'WhatsApp: secoes em negrito');
  ok(whats37.includes(t.fmt(1381.82)) && whats37.includes(t.fmt(3657.91)) && !whats37.includes('transfere'), 'WhatsApp: faltas liquidas exatas sem transferencia');
  ok(whats37.includes('PRÓXIMAS CONTAS A VENCER') && whats37.includes('Contas e faturas'), 'WhatsApp: proximas contas a vencer');
  ok(whats37.length < 2200, 'WhatsApp: comprimento razoavel para colar e ler', whats37.length + ' caracteres');
  ok(!/prompt\(|confirm\(|alert\(/.test(html.replace(/evento\.prompt\(\)/g, '')), 'zero caixa nativa do navegador');
  // Modo So contas respeitado nos dois relatorios
  t.setRelatorioModo('contas');
  const pdfContas37 = t.gerarRelatorio();
  const whatsContas37 = t.copiarResumo();
  ok(pdfContas37.includes('>Só contas<') && pdfContas37.includes(t.fmt(1926.82)) && pdfContas37.includes(t.fmt(3112.91)), 'PDF so contas: faltas das contas sem emprestimo');
  ok(!pdfContas37.includes('Falta líquida<br>'), 'PDF so contas: sem destaque de falta liquida');
  ok(whatsContas37.includes('_(só contas)_') && whatsContas37.includes('*SEM TRANSFERÊNCIA ENTRE VOCÊS*') && whatsContas37.includes(t.fmt(1926.82)), 'WhatsApp so contas: falta nas contas sem transferencia');
  ok(!whatsContas37.includes('Falta líquida já contando'), 'WhatsApp so contas: sem falta liquida');
  t.relatorioModoEscolhido = null;



  console.log('\n[38] Checklist ao vivo + WhatsApp imagem/texto');
  ok(html.includes('data-tab="checklist"') && html.includes('id="panel-checklist"'), 'checklist na navegacao desktop e painel proprio');
  ok(html.includes("irParaAbaFolha('checklist')"), 'checklist na folha Mais do celular');
  ok(html.includes('Copiar link ao vivo') && html.includes('Compartilhar imagem') && html.includes('Compartilhar texto') && html.includes('Copiar texto'), 'checklist com imagem padrao e texto/link secundarios');
  ok(html.includes('Enviar imagem') && html.includes('Enviar texto'), 'relatorio com escolha clara imagem x texto');
  ok(html.includes("location.hash") && html.includes("'#checklist'"), 'link direto #checklist tratado na rota');
  // Estado com paga, parcial, vencida e pendente
  const estadoChecklist = () => ({
    cfg: { comprasCartaoNaFatura: false },
    fixas: [
      { id: 'cond', nome: 'Condomínio', tipo: 'Conta', valor: 620, dia: 10, startMonth: '2026-12' },
      { id: 'energia', nome: 'Energia', tipo: 'Conta', valor: 200, dia: 20, startMonth: '2026-12' },
      { id: 'agua', nome: 'Água', tipo: 'Conta', valor: 98.26, dia: 8, startMonth: '2026-12' },
      { id: 'caixa', nome: 'Caixa', tipo: 'Conta', valor: 2180, dia: 28, startMonth: '2026-12' }
    ],
    dividas: [], metas: [], emprestimos: [], terceiros: [],
    meses: { '2026-12': {
      salarios: { eu: 3000, esp: 3000 }, extras: [], ifood: [], outros: [], pessoais: [],
      fixasPago: {
        cond: { pagamentos: [{ valor: 620, data: '2026-12-10', quem: 'Tami' }], valor: 620 },
        energia: { pagamentos: [{ valor: 80, data: '2026-12-15', quem: 'Vanny' }], valor: 80 }
      },
      adiadas: {}, puladas: {}, vencimentos: {}, valoresFixos: {}, ocultas: {}, faturas: {}
    } }
  });
  t.state = estadoChecklist(); el('mes').value = '2026-12'; t.render();
  const dadosChk = t.dadosChecklist('2026-12', '2026-12-17');
  eq(dadosChk.total, 4, 'checklist lista as 4 contas do mes');
  eq(dadosChk.pagas, 1, 'checklist conta 1 paga de 4');
  eq(dadosChk.pctContas, 25, 'checklist progresso 25% das contas');
  perto(dadosChk.falta, 120 + 98.26 + 2180, 'checklist falta = restante parcial + vencida + pendente');
  eq(dadosChk.itens[0].nome, 'Água', 'vencida vem primeiro no checklist');
  eq(dadosChk.itens[0].status, 'vencida', 'agua vencida em 17/12');
  eq(dadosChk.itens[dadosChk.itens.length - 1].nome, 'Condomínio', 'paga vai para o fim do checklist');
  ok(el('checklistResumo').innerHTML.includes('1 de 4 contas pagas'), 'resumo do checklist com X de Y pagas');
  ok(el('checklistResumo').innerHTML.includes(t.fmt(dadosChk.falta)), 'resumo do checklist com falta pagar');
  ok(el('checklistLista').innerHTML.includes('role="checkbox"') && el('checklistLista').innerHTML.includes('aria-checked="true"'), 'caixa marcada acessivel na conta paga');
  ok(el('checklistLista').innerHTML.includes('aria-checked="mixed"'), 'parcial com caixa mista');
  ok(/Vencida há \d+ dia\(s\)/.test(el('checklistLista').innerHTML), 'vencida destacada com dias de atraso');
  ok(el('checklistLista').innerHTML.includes('Tami') && el('checklistLista').innerHTML.includes('10/12/2026'), 'quem pagou com data no checklist');
  t.setFiltroChecklist('pendentes');
  ok(!el('checklistLista').innerHTML.includes('Condomínio'), 'filtro pendentes esconde a paga');
  t.setFiltroChecklist('pagas');
  ok(el('checklistLista').innerHTML.includes('Condomínio') && !el('checklistLista').innerHTML.includes('Caixa'), 'filtro pagas mostra so a paga');
  t.setFiltroChecklist('todas');
  // Marcar pendente reaproveita modal de pagamento
  t.alternarChecklist('caixa');
  ok(!!t.modalAtual && t.modalAtual.titulo.includes('Pagar Caixa'), 'marcar pendente abre o modal de pagamento existente');
  t.modalEscolher('quem', 'Vanny');
  t.confirmarModalAtual();
  eq(t.dadosChecklist('2026-12', '2026-12-17').itens.find(i => i.id === 'caixa').status, 'paga', 'confirmar pagamento marca a conta no checklist');
  // Desmarcar pede confirmacao; cancelar mantem
  t.alternarChecklist('caixa');
  ok(!!t.modalAtual && t.modalAtual.titulo.includes('Desmarcar'), 'desmarcar pede confirmacao em modal proprio');
  t.fecharModalSistema();
  eq(t.dadosChecklist('2026-12', '2026-12-17').itens.find(i => i.id === 'caixa').status, 'paga', 'cancelar desmarcar mantem o pagamento');
  t.alternarChecklist('caixa'); t.confirmarModalAtual();
  eq(t.dadosChecklist('2026-12', '2026-12-17').itens.find(i => i.id === 'caixa').status, 'pendente', 'confirmar desmarcar volta a pendente');
  // Parcial: marcar de novo paga so o restante
  t.alternarChecklist('energia');
  ok(!!t.modalAtual && t.modalAtual.titulo.includes('Pagar Energia'), 'parcial abre pagamento do restante');
  t.confirmarModalAtual();
  const energiaChk = t.dadosChecklist('2026-12', '2026-12-17').itens.find(i => i.id === 'energia');
  eq(energiaChk.status, 'paga', 'pagar restante quita a parcial');
  perto(energiaChk.pago, 200, 'parcial + restante = valor da conta, sem duplicar');
  eq(energiaChk.pagamentos.length, 2, 'historico parcial preservado (2 pagamentos)');
  // Texto do checklist + link ao vivo
  sb.window.location.href = 'https://vallyvanne-sketch.github.io/meu-financas/#relatorio';
  eq(t.linkChecklist(), 'https://vallyvanne-sketch.github.io/meu-financas/#checklist', 'link ao vivo estavel com #checklist');
  const textoChk = t.textoChecklist('2026-12');
  ok(textoChk.includes('✅ Condomínio') && textoChk.includes('🔴 Água') && textoChk.includes('⏳ Caixa'), 'texto do checklist com paga/vencida/pendente');
  ok(textoChk.includes('#checklist') && textoChk.includes('pede login'), 'texto do checklist leva o link ao vivo com aviso de login');
  // Limite de lista longa no texto
  t.state = estadoChecklist();
  t.state.fixas = Array.from({ length: 35 }, (_, i) => ({ id: 'c' + i, nome: 'Conta ' + i, tipo: 'Conta', valor: 10, dia: 5, startMonth: '2026-12' }));
  t.state.meses['2026-12'].fixasPago = {};
  ok(t.textoChecklist('2026-12').includes('mais 5 conta(s)'), 'texto do checklist limita lista longa com +N');
  // Rota #checklist abre no mes atual; hash invalido nao mexe
  sb.window.location.hash = '#checklist'; el('mes').value = '2020-01';
  eq(t.aplicarRotaHash(), true, 'hash #checklist reconhecido');
  eq(el('mes').value, new Date().toISOString().slice(0, 7), '#checklist abre no mes atual (link fixado serve todo mes)');
  sb.window.location.hash = '#nada-a-ver';
  eq(t.aplicarRotaHash(), false, 'hash desconhecido nao troca de pagina');
  // Texto do relatorio com secao checklist e valores conhecidos
  t.state = estadoPrint();
  t.state.emprestimos = [{ id: 545, de: 'Vanny', para: 'Tami', valor: 545, devolvido: 0, data: '2026-12-09', desc: '' }];
  t.relatorioModoEscolhido = null; el('mes').value = '2026-12'; t.render();
  const whatsChk = t.textoRelatorioWhatsApp('2026-12');
  ok(whatsChk.includes('*CHECKLIST — 0 de 1 pagas*'), 'texto do relatorio tem secao checklist');
  ok(whatsChk.includes('🟡 Contas e faturas — parcial · pago ' + t.fmt(4590.20) + ' de ' + t.fmt(9629.93) + ' · falta ' + t.fmt(5039.73)), 'checklist do texto com parcial, pago de total e restante exato');
  ok(whatsChk.includes(t.fmt(1381.82)) && whatsChk.includes(t.fmt(3657.91)) && !whatsChk.includes('transfere'), 'texto com checklist mantem faltas liquidas sem transferencia');
  ok(whatsChk.length < 2600, 'texto com checklist continua colavel', whatsChk.length + ' caracteres');
  // Plano da imagem com valores conhecidos e modos
  const planoImg = t.planoImagemRelatorio('2026-12');
  perto(planoImg.vanny.destaque, 1381.82, 'imagem: destaque Vanny = falta liquida 1.381,82');
  perto(planoImg.tami.destaque, 3657.91, 'imagem: destaque Tami = falta liquida 3.657,91');
  perto(planoImg.acerto, 1138.05, 'imagem: acerto final 1.138,05');
  eq(planoImg.contasMostrar.length, 1, 'imagem: contas detalhadas entram no plano');
  t.setRelatorioModo('contas');
  const planoContasImg = t.planoImagemRelatorio('2026-12');
  perto(planoContasImg.vanny.destaque, 1926.82, 'imagem so contas: destaque sem emprestimo');
  perto(planoContasImg.acerto, 593.05, 'imagem so contas: acerto das contas');
  t.relatorioModoEscolhido = null;
  // Selecao de contas da imagem: pendentes primeiro, +N honesto
  const muitas = [
    ...Array.from({ length: 14 }, (_, i) => ({ nome: 'Paga ' + i, status: 'paga' })),
    ...Array.from({ length: 12 }, (_, i) => ({ nome: 'Pendente ' + i, status: 'pendente' }))
  ];
  const selecaoImg = t.selecionarContasImagem(muitas, 16);
  eq(selecaoImg.mostrar.length, 16, 'imagem limita a 16 contas sem cortar texto');
  eq(selecaoImg.restantes, 10, 'imagem conta as restantes para o +N');
  eq(selecaoImg.restantesPendentes, 2, 'imagem prioriza pendentes e declara as que faltam');
  // Canvas de verdade (stub gravando textos desenhados)
  t.state = estadoChecklist(); el('mes').value = '2026-12'; t.render();
  sb.__textosCanvas.length = 0;
  const canvasImg = await t.desenharImagemRelatorio('2026-12');
  eq(canvasImg.width, 1080, 'imagem em retrato 1080 de largura');
  ok(canvasImg.height >= 1200 && canvasImg.height <= 2200, 'imagem altura proporcional as contas', canvasImg.height + 'px');
  const desenhado = sb.__textosCanvas.join(' | ');
  ok(desenhado.includes('Relatório do casal') && desenhado.includes('Condomínio') && desenhado.includes('Água'), 'imagem desenha cabecalho e contas detalhadas');
  ok(desenhado.includes('SEM TRANSFERÊNCIA ENTRE VOCÊS') && !desenhado.includes('transfere') && desenhado.includes('1 de 4 pagas'), 'imagem sem transferencia, com falta e progresso');
  // Enviar imagem: sem Web Share baixa PNG; com Web Share compartilha arquivo
  delete sb.navigator.share; delete sb.navigator.canShare;
  eq(await t.enviarRelatorioImagem(), 'baixado', 'sem Web Share, imagem baixa em PNG para anexar');
  let arquivoCompartilhado = null;
  sb.navigator.canShare = dados => !!(dados && dados.files && dados.files.length);
  sb.navigator.share = async dados => { arquivoCompartilhado = dados.files[0]; };
  eq(await t.enviarRelatorioImagem(), 'compartilhado', 'com Web Share, imagem vai pelo menu do aparelho');
  ok(arquivoCompartilhado && arquivoCompartilhado.type === 'image/png' && arquivoCompartilhado.name === 'relatorio-2026-12.png', 'arquivo compartilhado e PNG do mes');
  sb.navigator.share = async () => { const e = new Error('cancelou'); e.name = 'AbortError'; throw e; };
  eq(await t.enviarRelatorioImagem(), 'cancelado', 'cancelar o compartilhamento nao baixa nada por tras');
  delete sb.navigator.share; delete sb.navigator.canShare;
  ok(!html.includes('transfere'), 'nenhuma tela/relatorio menciona transferencia entre elas');
  // Totais intactos depois de tudo
  t.state = estadoPrint();
  t.state.emprestimos = [{ id: 545, de: 'Vanny', para: 'Tami', valor: 545, devolvido: 0, data: '2026-12-09', desc: '' }];
  const rcChk = t.relatorioCasal('2026-12');
  perto(rcChk.faltaLiquidaVanny, 1381.82, 'checklist/imagem nao mudam falta liquida da Vanny');
  perto(rcChk.faltaLiquidaTami, 3657.91, 'checklist/imagem nao mudam falta liquida da Tami');
  perto(rcChk.acertoLiquido, 1138.05, 'checklist/imagem nao mudam o acerto final');



  console.log('\n[39] Checklist em imagem + Onde economizar');
  ok(html.includes('btn-principal-imagem') && html.includes('compartilharChecklistImagem()'), 'checklist: compartilhar imagem e a acao principal');
  ok(html.includes('Imagem é o retrato do momento') && html.includes('link ao vivo'), 'checklist: honestidade imagem x link ao vivo na tela');
  ok(html.includes('data-tab="economia"') && html.includes('id="panel-economia"'), 'onde economizar na navegacao e painel proprio');
  ok(html.includes("irParaAbaFolha('economia')"), 'onde economizar na folha Mais do celular');
  ok((html.match(/irParaAba\('economia'\)/g) || []).length >= 2, 'onde economizar acessivel de Cartoes e Relatorio');
  // Imagem do checklist com paga/parcial/vencida/pendente
  t.state = estadoChecklist(); el('mes').value = '2026-12'; t.render();
  sb.window.location.href = 'https://vallyvanne-sketch.github.io/meu-financas/#checklist';
  const planoChkImg = t.planoImagemChecklist('2026-12', '2026-12-17');
  eq(planoChkImg.contasMostrar.length, 4, 'imagem do checklist: todas as contas entram');
  eq(planoChkImg.contasRestantes, 0, 'imagem do checklist: nada cortado com 4 contas');
  ok(planoChkImg.link.endsWith('#checklist'), 'imagem do checklist leva o link ao vivo');
  sb.__textosCanvas.length = 0;
  const canvasChk = await t.desenharImagemChecklist('2026-12');
  eq(canvasChk.width, 1080, 'imagem do checklist em retrato 1080');
  ok(canvasChk.height > 900, 'imagem do checklist altura adaptativa as contas', canvasChk.height + 'px');
  const desenhadoChk = sb.__textosCanvas.join(' | ');
  ok(desenhadoChk.includes('Checklist do mês') && desenhadoChk.includes('1 de 4 pagas (25%)'), 'imagem do checklist: titulo e progresso X de Y');
  ok(desenhadoChk.includes('Condomínio') && desenhadoChk.includes('paga por Tami'), 'imagem do checklist: paga com quem pagou');
  ok(desenhadoChk.includes('Água') && desenhadoChk.includes('Vencida') && desenhadoChk.includes('Caixa') && desenhadoChk.includes('Pendente'), 'imagem do checklist: vencida e pendente marcadas');
  ok(desenhadoChk.includes('FALTA PAGAR') && desenhadoChk.includes('#checklist'), 'imagem do checklist: falta pagar e link ao vivo no rodape');
  ok(desenhadoChk.includes('Imagem do momento'), 'imagem do checklist: aviso honesto de retrato do momento');
  // Lista longa: altura cresce e +N declarado, sem cortar texto
  t.state = estadoChecklist();
  t.state.fixas = Array.from({ length: 45 }, (_, i) => ({ id: 'c' + i, nome: 'Conta ' + i, tipo: 'Conta', valor: 10, dia: 5, startMonth: '2026-12' }));
  t.state.meses['2026-12'].fixasPago = {};
  const planoLongo = t.planoImagemChecklist('2026-12', '2026-12-17');
  eq(planoLongo.contasMostrar.length, 40, 'imagem do checklist limita a 40 contas');
  eq(planoLongo.contasRestantes, 5, 'imagem do checklist declara as restantes');
  sb.__textosCanvas.length = 0;
  const canvasLongo = await t.desenharImagemChecklist('2026-12');
  ok(canvasLongo.height > canvasChk.height, 'imagem do checklist cresce com mais contas');
  ok(sb.__textosCanvas.join(' | ').includes('+ 5 conta(s) no checklist ao vivo'), 'imagem do checklist com +N honesto');
  // Compartilhar imagem do checklist: fallback, Web Share e cancelamento
  t.state = estadoChecklist(); el('mes').value = '2026-12'; t.render();
  delete sb.navigator.share; delete sb.navigator.canShare;
  eq(await t.compartilharChecklistImagem(), 'baixado', 'checklist imagem: sem Web Share baixa PNG');
  let arqChk = null;
  sb.navigator.canShare = dados => !!(dados && dados.files && dados.files.length);
  sb.navigator.share = async dados => { arqChk = dados.files[0]; };
  eq(await t.compartilharChecklistImagem(), 'compartilhado', 'checklist imagem: Web Share com arquivo');
  ok(arqChk && arqChk.name === 'checklist-2026-12.png' && arqChk.type === 'image/png', 'checklist imagem: PNG do mes');
  sb.navigator.share = async () => { const e = new Error('cancelou'); e.name = 'AbortError'; throw e; };
  eq(await t.compartilharChecklistImagem(), 'cancelado', 'checklist imagem: cancelar nao baixa nada');
  delete sb.navigator.share; delete sb.navigator.canShare;

  // --- Onde economizar com dados ricos e conferiveis ---
  const estadoEconomia = () => ({
    cfg: { comprasCartaoNaFatura: false },
    fixas: [
      { id: 'energia', nome: 'Energia', tipo: 'Conta', valor: 472.14, dia: 20, startMonth: '2026-11' },
      { id: 'cond', nome: 'Condomínio', tipo: 'Conta', valor: 620, dia: 10, startMonth: '2026-11' },
      { id: 'neon', nome: 'Fatura NEON', tipo: 'Cartão', valor: 1085.61, dia: 8, startMonth: '2026-11', limite: 3000 },
      { id: 'santander', nome: 'Fatura Santander', tipo: 'Cartão', valor: 812.55, dia: 10, startMonth: '2026-11' },
      { id: 'geladeira', nome: 'Geladeira', tipo: 'Conta', valor: 200, dia: 5, startMonth: '2026-12', frequencia: 'parcelada', parcelasMeses: 3, endMonth: '2027-02' }
    ],
    dividas: [],
    metas: [{ id: 1, nome: 'Reserva', alvo: 5000, atual: 1200, responsavel: 'Casal', categoria: 'Reserva',
      historico: [{ tipo: 'aporte', valor: 200, data: '2026-12-05', quem: 'Vanny' }] }],
    emprestimos: [],
    terceiros: [{ id: 9, dono: 'Mãe', desc: 'Celular', quem: 'Vanny', valorTotal: 200, qtd: 2,
      parcelas: [{ n: 1, data: '2026-12-05', valor: 100, pago: false }, { n: 2, data: '2027-01-05', valor: 100, pago: false }] }],
    meses: {
      '2026-11': { salarios: { eu: 3000, esp: 4000 }, extras: [], ifood: [], outros: [], pessoais: [],
        fixasPago: {}, adiadas: {}, puladas: {}, vencimentos: {}, ocultas: {},
        valoresFixos: { energia: 400, cond: 620, neon: 900, santander: 700 },
        faturas: { neon: { total: 900, itens: [{ data: '2026-11-02', desc: 'Mercado Central', valor: 500 }] } } },
      '2026-12': { salarios: { eu: 3000, esp: 4000 }, extras: [], ifood: [],
        outros: [{ id: 21, data: '2026-12-03', desc: 'Mercado da esquina', categoria: 'Mercado', valor: 100, cartaoId: '' }],
        pessoais: [{ id: 22, data: '2026-12-04', desc: 'Farmácia', categoria: 'Saúde', pessoa: 'Vanny', valor: 100, cartaoId: '' }],
        fixasPago: {
          cond: { pagamentos: [{ valor: 620, data: '2026-12-10', quem: 'Tami' }], valor: 620 },
          energia: { pagamentos: [{ valor: 80, data: '2026-12-15', quem: 'Vanny' }], valor: 80 }
        },
        adiadas: {}, puladas: {}, vencimentos: {}, ocultas: {},
        valoresFixos: { energia: 472.14, cond: 620, neon: 1085.61, santander: 812.55, geladeira: 200 },
        faturas: { neon: { total: 1085.61, itens: [
          { data: '2026-12-02', desc: 'Mercado Central', valor: 500 },
          { data: '2026-12-03', desc: 'iFood pedido', valor: 50 },
          { data: '2026-12-06', desc: 'iFood pedido', valor: 50 },
          { data: '2026-12-09', desc: 'iFood pedido', valor: 50 },
          { data: '2026-12-12', desc: 'iFood pedido', valor: 50 },
          { data: '2026-12-05', desc: 'Netflix', valor: 40 },
          { data: '2026-12-05', desc: 'Spotify', valor: 30 },
          { data: '2026-12-08', desc: 'Juros do rotativo', valor: 30 },
          { data: '2026-12-01', desc: 'TV parcelada', valor: 150, parcelaAtual: 2, parcelaTotal: 5 }
        ] } } }
    }
  });
  t.state = estadoEconomia(); el('mes').value = '2026-12'; t.render();
  const anEco = t.analiseEconomia('2026-12');
  perto(anEco.cats.total, 1150, 'economia: base detalhada = cartao 950 + manual 200');
  eq(anEco.cats.ordenadas[0].nome, 'Alimentação (feira do mês)', 'economia: maior categoria e feira do mes');
  perto(anEco.cats.ordenadas[0].valor, 600, 'economia: feira soma fatura + lancamento manual Mercado');
  perto(anEco.cats.totalSemDetalhe, 812.55, 'economia: Santander sem detalhe identificado pelo valor real');
  eq(anEco.cartoesPrevistos[0].nome, 'Fatura NEON', 'economia: maior cartao e o NEON');
  perto(anEco.totalSubida, 72.14 + 185.61 + 112.55, 'economia: total que subiu vs novembro');
  eq(anEco.subiram[0].nome, 'Fatura NEON', 'economia: maior subida e a fatura NEON');
  perto(anEco.parcelas.futuroCartao, 450, 'economia: parcelas futuras do cartao = 150 x 3 (previsao)');
  perto(anEco.parcelas.futuroFixas, 400, 'economia: geladeira futura = 200 x 2');
  perto(anEco.parcelas.terceirosAberto, 200, 'economia: terceiros em aberto');
  perto(anEco.projecao.receitas, 7000, 'economia: receitas do mes');
  perto(anEco.projecao.despesas, 3190.30 + 200, 'economia: despesas previstas sem dupla contagem');
  ok(anEco.dicas.length >= 6, 'economia: varias dicas geradas dos dados', anEco.dicas.length + ' dicas');
  ok(anEco.dicas.every(d => d.porque.includes('Porque') && /R\$/.test(d.porque)), 'economia: cada dica cita o numero que a gerou');
  ok(anEco.dicas.every((d, i, arr) => i === 0 || arr[i - 1].prioridade >= d.prioridade), 'economia: dicas em ordem de impacto x facilidade');
  ok(anEco.dicas.some(d => d.titulo.includes('juros') && Math.abs(d.impactoMes - 30) < 0.01), 'economia: dica de juros com impacto real de 30');
  ok(anEco.dicas.some(d => d.titulo.includes('assinaturas') && Math.abs(d.impactoMes - 35) < 0.01), 'economia: assinaturas 70, metade = 35');
  ok(anEco.dicas.some(d => d.titulo.includes('delivery') && Math.abs(d.impactoMes - 60) < 0.01), 'economia: delivery 200, 30% = 60');
  ok(anEco.simulacoes.every(s => s.rotulo.startsWith('Simulação:')), 'economia: simulacao sempre rotulada');
  const simMercado = anEco.simulacoes.find(s => s.rotulo.includes('20% de Alimentação (feira do mês)'));
  ok(simMercado && Math.abs(simMercado.mes - 120) < 0.01 && Math.abs(simMercado.ano - 1440) < 0.01, 'economia: cortar 20% da feira = 120/mes, 1440/ano');
  perto(anEco.metaEconomia.aporteMes, 200, 'economia: aporte em metas no mes');
  perto(anEco.metaEconomia.alvoSugerido, 350, 'economia: meta sugerida 5% das receitas (simulacao)');
  const ecoHTML = el('economiaConteudo').innerHTML;
  ok(ecoHTML.includes('Raio-x de dezembro de 2026') && ecoHTML.includes('Dicas para vocês'), 'economia: pagina renderiza raio-x e dicas');
  ok(ecoHTML.includes('Falta detalhe de') && ecoHTML.includes('importe o PDF da fatura'), 'economia: sem detalhe orienta importar fatura');
  ok(ecoHTML.includes('Simulação: cortar 20% de Alimentação (feira do mês)') && ecoHTML.includes('Meta de economia do mês'), 'economia: simulacoes e meta na tela');
  ok(ecoHTML.includes('Compartilhar imagem') && ecoHTML.includes('Compartilhar texto'), 'economia: compartilhar imagem e texto');
  const textoEco = t.textoEconomia('2026-12');
  ok(textoEco.includes('*Onde economizar — dezembro de 2026*') && textoEco.includes('*RELATÓRIO EXATO — TODOS OS CARTÕES*'), 'economia texto: titulo e categorias');
  ok(textoEco.includes(t.fmt(600)) && textoEco.includes(t.fmt(812.55)), 'economia texto: valores reais de categoria e sem detalhe');
  ok(textoEco.includes('*DICAS EM ORDEM DE IMPACTO*') && textoEco.includes('Porque'), 'economia texto: dicas com porque');
  ok(textoEco.includes('Simulação:') && !textoEco.includes('transfere'), 'economia texto: simulacao rotulada, sem transferencia');
  sb.__textosCanvas.length = 0;
  const canvasEco = await t.desenharImagemEconomia('2026-12');
  eq(canvasEco.width, 1080, 'economia imagem em retrato 1080');
  const desenhadoEco = sb.__textosCanvas.join(' | ');
  ok(desenhadoEco.includes('Onde economizar') && desenhadoEco.includes('Categorias em todos os cartões') && desenhadoEco.includes('Alimentação'), 'economia imagem: cabecalho e categorias');
  ok(desenhadoEco.includes('Dicas em ordem de impacto') && desenhadoEco.includes('/mês'), 'economia imagem: dicas com impacto mensal');
  delete sb.navigator.share; delete sb.navigator.canShare;
  eq(await t.compartilharEconomiaImagem(), 'baixado', 'economia imagem: sem Web Share baixa PNG');
  let arqEco = null;
  sb.navigator.canShare = dados => !!(dados && dados.files && dados.files.length);
  sb.navigator.share = async dados => { arqEco = dados.files[0]; };
  eq(await t.compartilharEconomiaImagem(), 'compartilhado', 'economia imagem: Web Share com arquivo');
  ok(arqEco && arqEco.name === 'onde-economizar-2026-12.png', 'economia imagem: PNG nomeado do mes');
  delete sb.navigator.share; delete sb.navigator.canShare;
  // Mes no vermelho e sem detalhe: falta cobrir exata, sem categoria inventada
  t.state = estadoPrint(); el('mes').value = '2026-12'; t.render();
  const anVermelho = t.analiseEconomia('2026-12');
  perto(anVermelho.projecao.faltaCobrir, 9629.93 - 7742.36, 'economia: falta cobrir exata com valores dos prints');
  eq(anVermelho.cats.total, 0, 'economia: sem detalhe, base de categorias zerada (nada inventado)');
  ok(anVermelho.dicas.some(d => d.titulo.includes('buraco')), 'economia: dica de fechar o buraco com o valor real');
  ok(t.textoEconomia('2026-12').includes(t.fmt(1887.57)), 'economia texto: falta cobrir exata');
  ok(el('economiaConteudo').innerHTML.includes('passam as receitas'), 'economia: hero avisa despesas acima das receitas');

  console.log('\n[40] Pagamento parcial visível: botões, modal, restante e histórico');
  t.state = estadoBase(); t.state.meses['2026-12'].fixasPago = {};
  el('mes').value = '2026-12'; t.render(); t.irParaAba('fixas', true);
  const contasHTML0 = el('fixasBody').innerHTML;
  ok(contasHTML0.includes("abrirModalPgto('energia','total')") && contasHTML0.includes('Pagar total'), 'parcial: Contas tem botao Pagar total explicito');
  ok(contasHTML0.includes("abrirModalPgto('energia','parcial')") && contasHTML0.includes('Pagar parcial'), 'parcial: Contas tem botao Pagar parcial explicito, sem cacar em menu');
  t.renderChecklist('2026-12');
  const chkHTML0 = el('checklistLista').innerHTML;
  ok(chkHTML0.includes('Pagar total') && chkHTML0.includes('Pagar parcial'), 'parcial: Checklist tem Pagar total e Pagar parcial visiveis');
  // Modal parcial abre para digitar quanto foi pago agora
  t.abrirModalPgto('energia', 'parcial');
  eq(t.modalAtual.titulo, 'Pagar parcial — Energia', 'parcial: modal abre com titulo Pagar parcial');
  eq(t.modalAtual.valores.atalho, 'outro', 'parcial: modal abre em Outro valor (parcial)');
  eq(t.modalAtual.valores.valor, '', 'parcial: valor comeca vazio para informar quanto foi pago agora');
  const modalHTML0 = el('modal-root').innerHTML;
  ok(modalHTML0.includes('Total restante') && modalHTML0.includes('Metade do restante') && modalHTML0.includes('Outro valor (parcial)'), 'parcial: atalhos Total restante / Metade do restante / Outro valor');
  ok(modalHTML0.includes('Quem pagou?') && modalHTML0.includes('avatar-chip'), 'parcial: quem pagou com avatar Vanny/Tami/Casal');
  // Valor maior que o restante: avisa e nao aplica
  t.modalEscolher('quem', 'Vanny');
  t.modalCampo('valor', '200,00', true); t.modalCampo('data', '2026-12-10');
  ok(el('modal-root').innerHTML.includes('passa do restante'), 'parcial: previa avisa valor maior que o restante');
  eq(t.confirmarPagamento(), false, 'parcial: confirmar maior que o restante nao aplica');
  eq(t.totalPagoFixa(t.getMes('2026-12'), 'energia'), 0, 'parcial: nada gravado apos valor excedente');
  ok(!!t.modalAtual, 'parcial: modal continua aberto para corrigir o valor');
  // Zero nao aplica
  t.modalCampo('valor', '0,00', true);
  eq(t.confirmarPagamento(), false, 'parcial: valor zero nao aplica');
  eq(t.totalPagoFixa(t.getMes('2026-12'), 'energia'), 0, 'parcial: nada gravado com zero');
  // Primeiro parcial: Vanny paga 40 de 110
  t.modalCampo('valor', '40,00', true);
  const previa1 = el('modal-previa').innerHTML;
  ok(previa1.includes('Já pago acumulado') && previa1.includes(t.fmt(40)) && previa1.includes('Ainda vai faltar') && previa1.includes(t.fmt(70)), 'parcial: previa ao vivo mostra acumulado e restante depois');
  eq(t.confirmarPagamento(), true, 'parcial: primeiro parcial confirma');
  eq(t.totalPagoFixa(t.getMes('2026-12'), 'energia'), 40, 'parcial: acumulado 40 apos Vanny');
  eq(t.restanteFixa(fixa('energia'), '2026-12'), 70, 'parcial: restante 70 apos primeiro parcial');
  eq(t.statusFixa(fixa('energia'), '2026-12', t.getMes('2026-12'), '2026-12-09'), 'parcial', 'parcial: status parcial, nao conta como paga');
  const contasHTML1 = el('fixasBody').innerHTML;
  ok(contasHTML1.includes('Pago <b>' + t.fmt(40) + '</b> de <b>' + t.fmt(110) + '</b>') && contasHTML1.includes('falta ' + t.fmt(70)), 'parcial: lista mostra Pago X de Y, falta Z');
  ok(contasHTML1.includes('conta-progresso'), 'parcial: barra de progresso na conta parcial');
  ok(contasHTML1.includes('Histórico de pagamentos (1)') && contasHTML1.includes('Vanny') && contasHTML1.includes('10/12/2026'), 'parcial: historico expansivel com quem, quanto e quando');
  ok(contasHTML1.includes('Pagar restante') && contasHTML1.includes('Pagar parcial'), 'parcial: conta parcial mantem Pagar restante e Pagar parcial');
  t.renderChecklist('2026-12');
  const chkHTML1 = el('checklistLista').innerHTML;
  ok(chkHTML1.includes('chk-box parcial') && chkHTML1.includes('aria-checked="mixed"'), 'parcial: checklist com caixa mista');
  ok(chkHTML1.includes('Pago <b>' + t.fmt(40) + '</b> de <b>' + t.fmt(110) + '</b>') && chkHTML1.includes('falta ' + t.fmt(70)), 'parcial: checklist mostra pago de total e falta em destaque');
  ok(chkHTML1.includes('Pagar restante') && chkHTML1.includes('Pagar parcial'), 'parcial: checklist parcial com os dois botoes');
  const dadosChkParcial = t.dadosChecklist('2026-12');
  eq(dadosChkParcial.pagas, 0, 'parcial: checklist nao conta parcial como paga');
  ok(t.textoChecklist('2026-12').includes('🟡 Energia — parcial · pago ' + t.fmt(40) + ' de ' + t.fmt(110) + ' · falta ' + t.fmt(70)), 'parcial: texto do checklist diz parcial com pago e falta');
  ok(t.textoRelatorioWhatsApp('2026-12').includes('🟡 Energia — parcial · pago ' + t.fmt(40)), 'parcial: texto do relatorio diz parcial com pago e falta');
  const pdfParcial = t.gerarRelatorio();
  ok(pdfParcial.includes('>Parcial<') || pdfParcial.includes('Vencido · parcial'), 'parcial: PDF marca parcial sem contar como pago');
  ok(pdfParcial.includes(t.fmt(40)) && pdfParcial.includes(t.fmt(70)), 'parcial: PDF mostra pago e falta da conta parcial');
  sb.__textosCanvas.length = 0;
  await t.desenharImagemChecklist('2026-12');
  ok(sb.__textosCanvas.join(' | ').includes('parcial · pago ' + t.fmt(40) + ' de ' + t.fmt(110) + ' · falta ' + t.fmt(70)), 'parcial: imagem do checklist diz parcial com pago e falta');
  // Segundo parcial: Tami paga mais 30 (pessoa diferente), sobra 40
  t.abrirModalPgto('energia', 'parcial');
  ok(el('modal-root').innerHTML.includes('Já pago') && el('modal-root').innerHTML.includes(t.fmt(40)), 'parcial: modal reabre mostrando ja pago acumulado');
  t.modalEscolher('quem', 'Tami');
  t.modalCampo('valor', '30,00', true); t.modalCampo('data', '2026-12-12');
  ok(el('modal-previa').innerHTML.includes(t.fmt(70)) && el('modal-previa').innerHTML.includes('Ainda vai faltar') && el('modal-root').innerHTML.includes(t.fmt(40)), 'parcial: previa do segundo parcial soma 40+30 e falta 40');
  eq(t.confirmarPagamento(), true, 'parcial: segundo parcial confirma');
  eq(t.totalPagoFixa(t.getMes('2026-12'), 'energia'), 70, 'parcial: acumulado 70 apos Vanny 40 + Tami 30');
  const relParcial60 = t.relatorioPagos('2026-12');
  eq(relParcial60.vanny, 40, 'parcial: relatorio credita 40 para a Vanny');
  eq(relParcial60.tami, 30, 'parcial: relatorio credita 30 para a Tami');
  ok(el('fixasBody').innerHTML.includes('Histórico de pagamentos (2)'), 'parcial: historico com os dois pagamentos');
  // Desfazer so o ultimo mantem o primeiro
  t.desfazerPgto('energia'); t.confirmarModalAtual();
  eq(t.totalPagoFixa(t.getMes('2026-12'), 'energia'), 40, 'parcial: desfazer remove so o ultimo (volta a 40)');
  // Quitar pelo parcial: Casal paga os 70 restantes
  t.abrirModalPgto('energia', 'parcial');
  t.modalEscolher('quem', 'Casal (Dividir)');
  t.modalCampo('valor', '70,00', true); t.modalCampo('data', '2026-12-15');
  ok(el('modal-previa').innerHTML.includes('quitada'), 'parcial: previa avisa que quita a conta');
  eq(t.confirmarPagamento(), true, 'parcial: quitar pelo parcial confirma');
  eq(t.restanteFixa(fixa('energia'), '2026-12'), 0, 'parcial: restante zerado ao quitar pelo parcial');
  eq(t.statusFixa(fixa('energia'), '2026-12', t.getMes('2026-12'), '2026-12-16'), 'paga', 'parcial: conta quitada pelo parcial vira paga');
  ok(!el('fixasBody').innerHTML.includes("abrirModalPgto('energia','parcial')"), 'parcial: conta paga nao mostra Pagar parcial');
  ok(el('fixasBody').innerHTML.includes('Histórico de pagamentos (2)'), 'parcial: historico continua visivel apos quitar');
  // Atalho metade do restante
  t.state = estadoBase(); t.state.meses['2026-12'].fixasPago = {};
  el('mes').value = '2026-12'; t.render();
  t.abrirModalPgto('energia', 'parcial');
  t.modalEscolher('atalho', 'metade');
  eq(t.modalAtual.valores.valor, 55, 'parcial: atalho metade do restante = 55 de 110');
  t.modalEscolher('atalho', 'total');
  eq(t.modalAtual.valores.valor, 110, 'parcial: atalho total restante = 110');
  t.fecharModalSistema();
  ok(!html.includes('transfere'), 'parcial: nenhuma tela menciona transferencia entre elas (40)');


  console.log('\n[41] Identidade visual do cartão: mini cartão desenhado por banco/bandeira');
  const estadoCartoes = () => ({
    cfg: { comprasCartaoNaFatura: false },
    fixas: [
      { id: 'neon', nome: 'Fatura NEON', tipo: 'Cartão', valor: 1085.61, dia: 8, startMonth: '2026-11', limite: 3000,
        cartaoVisual: { banco: 'neon', bandeira: 'mastercard', cor: 'automatica', ultimos4: '1234', titular: 'Vanny' } },
      { id: 'santander', nome: 'Fatura Santander', tipo: 'Cartão', valor: 812.55, dia: 10, startMonth: '2026-11' },
      { id: 'afinz', nome: 'Fatura Afinz', tipo: 'Cartão', valor: 772.40, dia: 11, startMonth: '2026-11' },
      { id: 'digio', nome: 'Fatura Digio', tipo: 'Cartão', valor: 204.33, dia: 11, startMonth: '2026-11' },
      { id: 'mpv', nome: 'Fatura Mercado Pago (Vanny)', tipo: 'Cartão', valor: 863.86, dia: 7, startMonth: '2026-11' },
      { id: 'mpt', nome: 'Fatura Mercado Pago (Tami)', tipo: 'Cartão', valor: 639.73, dia: 15, startMonth: '2026-11' },
      { id: 'energia', nome: 'Energia', tipo: 'Conta', valor: 472.14, dia: 20, startMonth: '2026-11' }
    ],
    dividas: [], metas: [], emprestimos: [], terceiros: [],
    meses: { '2026-12': { salarios: { eu: 3000, esp: 4000 }, extras: [], ifood: [], outros: [], pessoais: [],
      fixasPago: { neon: { pagamentos: [{ valor: 1085.61, data: '2026-12-08', quem: 'Vanny' }], valor: 1085.61 } },
      adiadas: {}, puladas: {}, vencimentos: {}, ocultas: {}, valoresFixos: {},
      faturas: { neon: { total: 1085.61, itens: [{ data: '2026-12-02', desc: 'Mercado Central', valor: 500 }] } } } }
  });
  // Detecção automática pelo nome, sem inventar bandeira/final
  eq(t.detectarBancoCartao('Fatura NEON'), 'neon', 'cartao visual: NEON detectado pelo nome');
  eq(t.detectarBancoCartao('Fatura Santander'), 'santander', 'cartao visual: Santander detectado pelo nome');
  eq(t.detectarBancoCartao('Fatura Afinz'), 'afinz', 'cartao visual: Afinz detectado pelo nome');
  eq(t.detectarBancoCartao('Fatura Digio'), 'digio', 'cartao visual: Digio detectado pelo nome');
  eq(t.detectarBancoCartao('Fatura Mercado Pago (Tami)'), 'mercado-pago', 'cartao visual: Mercado Pago detectado pelo nome');
  eq(t.detectarBancoCartao('Fatura Nubank'), 'nubank', 'cartao visual: Nubank detectado pelo nome');
  eq(t.detectarBancoCartao('Fatura Shopee'), 'shopee', 'cartao visual: Shopee detectado pelo nome');
  t.state = estadoCartoes(); el('mes').value = '2026-12'; t.render();
  const idSantander = t.identidadeCartao(fixa('santander'));
  eq(idSantander.bancoNome, 'Santander', 'cartao visual: banco exibido sem editar');
  eq(idSantander.bandeira, '', 'cartao visual: bandeira nao inventada antes de escolher');
  eq(idSantander.ultimos4, '', 'cartao visual: final nao inventado antes de informar');
  eq(t.identidadeCartao(fixa('mpv')).titular, 'Vanny', 'cartao visual: titular Vanny pelo nome');
  eq(t.identidadeCartao(fixa('mpt')).titular, 'Tami', 'cartao visual: titular Tami pelo nome');
  const miniNeon = t.miniCartaoHTML(fixa('neon'), 'lg');
  ok(miniNeon.includes('mini-cartao lg') && miniNeon.includes('>neon<') && miniCartaoTemMastercard(miniNeon), 'cartao visual: mini grande neon minusculo e circulos Mastercard salvos');
  function miniCartaoTemMastercard(htmlMini){ return htmlMini.includes('mc-mastercard') && (htmlMini.match(/<i><\/i>/g) || []).length === 2; }
  ok(miniNeon.includes('•••• 1234') && miniNeon.includes('mc-chip'), 'cartao visual: chip e final 1234 no desenho');
  ok(t.miniCartaoHTML({ nome: 'Fatura X', cartaoVisual: { banco: 'itau', bandeira: 'visa', cor: 'preto', ultimos4: '9876', titular: 'Tami' } }, 'md').includes('VISA'),
     'cartao visual: bandeira Visa legivel');
  ok(!miniNeon.includes('<img'), 'cartao visual: desenho sem foto/logo oficial copiado');
  ok(t.rotuloCartaoSelect(fixa('neon')).includes('Mastercard') && t.rotuloCartaoSelect(fixa('neon')).includes('final 1234'),
     'cartao visual: seletor mostra bandeira e final');
  // Onde aparece
  ok(el('fixasBody').innerHTML.includes('mini-cartao sm') && el('fixasBody').innerHTML.includes('Fatura NEON'),
     'cartao visual: Contas e Cartoes com mini cartao (zerado sem fatura nao vira conta)');
  t.renderChecklist('2026-12');
  ok(el('checklistLista').innerHTML.includes('mini-cartao sm') && el('checklistLista').innerHTML.includes('Fatura NEON'),
     'cartao visual: Checklist com mini cartao (zerado fora do checklist)');
  t.renderCartoes('2026-12');
  ok(el('cartoesLimites').innerHTML.includes('mini-cartao lg') && el('cartoesLimites').innerHTML.includes('Afinz') && el('cartoesLimites').innerHTML.includes('Digio'),
     'cartao visual: pagina Cartoes com mini cartoes grandes dos bancos dela');
  ok(el('cartoesResumo').innerHTML.includes('mini-cartao lg') && el('cartoesResumo').innerHTML.includes('cartao-detalhe-hero'), 'cartao visual: cabecalho do detalhe com mini grande');
  ok(el('cartoesItensBody').innerHTML.includes('gasto-linha') && el('cartoesItensBody').innerHTML.includes('Mercado Central'), 'cartao visual: lista de gastos limpa sem tabela crua');
  t.renderConfig(true);
  ok(el('cfgCartoesLista').innerHTML.includes('mini-cartao md') && el('cfgCartoesLista').innerHTML.includes('Editar cartão'),
     'cartao visual: Configuracoes com mini e editar');
  t.abrirModalPgto('santander', 'total');
  ok(el('modal-root').innerHTML.includes('mini-cartao md') && el('modal-root').innerHTML.includes('Santander'),
     'cartao visual: modal pagar com mini cartao');
  t.fecharModalSistema();
  ok(el('faturaCartao').innerHTML.includes('Mastercard') || el('lcCartao').innerHTML.includes('Mastercard'),
     'cartao visual: seletores de cartao/fatura com identidade no rotulo');
  // Editar em Configurações: campos, prévia e persistência
  t.editarCartaoConfig('santander');
  const camposCfg = t.modalAtual.campos.map(c => c.id);
  ok(['bancoCartao','bandeiraCartao','corCartao','ultimos4Cartao','titularCartao'].every(id => camposCfg.includes(id)),
     'cartao visual: editar tem banco, bandeira, cor, ultimos 4 e titular');
  const opcoesBanco = t.modalAtual.campos.find(c => c.id === 'bancoCartao').opcoes.map(o => o.label).join('|');
  ok(['Mercado Pago','Santander','Neon','Afinz','Digio','Nubank','Itaú','Bradesco','Banco do Brasil','Caixa','Inter','C6 Bank','PicPay','Shopee'].every(b => opcoesBanco.includes(b)),
     'cartao visual: select com bancos dela e comuns no Brasil');
  const opcoesBandeira = t.modalAtual.campos.find(c => c.id === 'bandeiraCartao').opcoes.map(o => o.label).join('|');
  ok(['Mastercard','Visa','Elo','American Express','Hipercard'].every(b => opcoesBandeira.includes(b)),
     'cartao visual: select de bandeiras');
  t.modalCampo('bandeiraCartao', 'visa');
  t.modalCampo('corCartao', 'preto');
  t.modalCampo('ultimos4Cartao', '4321', true);
  t.modalEscolher('titularCartao', 'Tami');
  ok(el('modal-root').innerHTML.includes('Prévia do mini cartão') && el('modal-root').innerHTML.includes('VISA') && el('modal-root').innerHTML.includes('•••• 4321'),
     'cartao visual: previa ao vivo na edicao');
  eq(t.confirmarModalAtual(), true, 'cartao visual: salvar edicao em Configuracoes');
  eq(fixa('santander').cartaoVisual.bandeira, 'visa', 'cartao visual: bandeira persistida na fixa');
  eq(fixa('santander').cartaoVisual.ultimos4, '4321', 'cartao visual: ultimos 4 persistidos');
  eq(fixa('santander').cartaoVisual.titular, 'Tami', 'cartao visual: titular persistido');
  ok(JSON.parse(sb.__storage.financas_local).fixas.find(f => f.id === 'santander').cartaoVisual.cor === 'preto',
     'cartao visual: cor salva no estado local/sincronizavel');
  // Segurança: número completo recusado
  t.editarCartaoConfig('digio');
  t.modalCampo('ultimos4Cartao', '1234567812345678', true);
  eq(t.confirmarModalAtual(), false, 'cartao visual: numero completo recusado');
  ok(el('modal-root').innerHTML.includes('nunca o número completo'), 'cartao visual: aviso para nunca digitar numero completo/CVV');
  eq(fixa('digio').cartaoVisual, undefined, 'cartao visual: nada gravado com numero completo');
  t.fecharModalSistema();
  // Editar fatura/cartão pelo modal de conta também grava identidade
  t.abrirModalEditarFixa('afinz');
  ok(t.modalAtual.campos.some(c => c.id === 'bancoCartao'), 'cartao visual: editar conta/cartao tem identidade');
  t.modalCampo('bandeiraCartao', 'elo');
  t.modalCampo('ultimos4Cartao', '7777', true);
  eq(t.confirmarModalAtual(), true, 'cartao visual: salvar pelo editar conta');
  eq(fixa('afinz').cartaoVisual.bandeira, 'elo', 'cartao visual: Elo persistida pelo editar conta');
  // Backup novo inclui; backup antigo sem identidade abre e detecta pelo nome
  const backupNovo = t.exportarBackup();
  ok(backupNovo.includes('cartaoVisual') && backupNovo.includes('4321'), 'cartao visual: backup inclui identidade');
  t.state = estadoBase(); el('mes').value = '2026-12';
  eq(t.importarBackupJSON(JSON.stringify(estadoBase())), true, 'cartao visual: backup antigo abre confirmacao');
  eq(t.confirmarModalAtual(), true, 'cartao visual: backup antigo importa normal');
  t.render();
  ok(el('fixasBody').innerHTML.includes('mini-cartao sm') && el('fixasBody').innerHTML.includes('>neon<'),
     'cartao visual: backup antigo ganha mini pelo nome sem editar');
  // Imagens compartilháveis desenham o mini cartão
  t.state = estadoCartoes(); el('mes').value = '2026-12'; t.render();
  sb.__textosCanvas.length = 0;
  await t.desenharImagemChecklist('2026-12');
  const canvasChkCartao = sb.__textosCanvas.join(' | ');
  ok(canvasChkCartao.includes('neon') && canvasChkCartao.includes('Mastercard') && canvasChkCartao.includes('•••• 1234'),
     'cartao visual: imagem do checklist desenha mini cartao');
  sb.__textosCanvas.length = 0;
  await t.desenharImagemRelatorio('2026-12');
  const canvasRelCartao = sb.__textosCanvas.join(' | ');
  ok(canvasRelCartao.includes('neon') && canvasRelCartao.includes('Mastercard'),
     'cartao visual: imagem do relatorio desenha mini cartao');
  const pdfCartao = t.gerarRelatorio();
  ok(pdfCartao.includes('mini-cartao sm') && pdfCartao.includes('>neon<'), 'cartao visual: PDF com mini cartao sem poluir');
  ok(!html.includes('transfere'), 'cartao visual: nenhuma tela menciona transferencia entre elas (41)');


  console.log('\n[42] Cartões bonito: nome limpo, ranking, categorias, bancos fiéis, modal e confirmar rápido');
  // Limpeza das descrições reais do print dela
  const limpaML = t.limparDescricaoFatura('MERCADO * MERCADOLIVRE OSASCO BR - Virtual - 5697 -');
  eq(limpaML.nome, 'Mercado Livre', 'limpeza: Mercado Livre sem cidade/BR');
  eq(limpaML.canal, 'Virtual', 'limpeza: virtual vira selo');
  eq(limpaML.finalCartao, '5697', 'limpeza: final do cartao vira selo, fora do nome');
  const limpaAssai = t.limparDescricaoFatura('ASSAI ATACADISTA PETROLINA BR 2/2 02/02 Físico - 9623 -');
  eq(limpaAssai.nome, 'Assaí Atacadista', 'limpeza: Assai Atacadista legivel');
  eq(limpaAssai.parcelaAtual, 2, 'limpeza: parcela atual 2');
  eq(limpaAssai.parcelaTotal, 2, 'limpeza: parcela total 2 sem duplicar 02/02');
  eq(limpaAssai.canal, 'Físico', 'limpeza: fisico vira selo');
  eq(t.limparDescricaoFatura('WVMONTAGEM LAGOA GRANDE BR 1/2 01/02 Virtual - 5697 -').nome, 'WV Montagem', 'limpeza: WV Montagem');
  eq(t.limparDescricaoFatura('MEGA TOP 20 1 PETROLINA BR 2/2 02/02 Virtual - 5697 -').nome, 'Mega Top', 'limpeza: Mega Top sem cidade');
  eq(t.limparDescricaoFatura('PAGUE MENOS @ 7 PE BR 2/2 02/02 Virtual - 5697 -').nome, 'Pague Menos', 'limpeza: Pague Menos');
  eq(t.limparDescricaoFatura('MP * CALCADAOHORTI PETROLINA BR - Virtual - 5697 -').nome, 'Calçadão Horti', 'limpeza: Calcadao Horti');
  eq(t.limparDescricaoFatura('2496 PETROLINA II PETROLINA BR - Virtual - 5697 -').nome, '2496 Petrolina II', 'limpeza: 2496 Petrolina II sem repetir cidade');
  eq(t.limparDescricaoFatura('ImarketMini PETROLINA BR - Virtual - 5697 -').nome, 'iMarket Mini', 'limpeza: iMarket Mini');
  eq(limpaAssai.original, 'ASSAI ATACADISTA PETROLINA BR 2/2 02/02 Físico - 9623 -', 'limpeza: descricao original preservada');

  // Classificação: online antes de mercado, dicionário brasileiro
  eq(t.categorizarGasto('MERCADO * MERCADOLIVRE OSASCO BR'), 'Compras online', 'categoria: Mercado Livre e compras online, nao mercado');
  eq(t.categorizarGasto('ASSAI ATACADISTA PETROLINA BR'), 'Alimentação (feira do mês)', 'categoria: Assai e feira do mes');
  eq(t.categorizarGasto('MP * CALCADAOHORTI PETROLINA BR'), 'Alimentação (feira do mês)', 'categoria: horti e feira do mes');
  eq(t.categorizarGasto('ImarketMini PETROLINA BR'), 'Alimentação (feira do mês)', 'categoria: iMarket e feira do mes');
  eq(t.categorizarGasto('PAGUE MENOS @ 7 PE BR'), 'Saúde e farmácia', 'categoria: Pague Menos e saude');
  eq(t.categorizarGasto('WVMONTAGEM LAGOA GRANDE BR'), 'Contas e serviços', 'categoria: montagem e servico');
  eq(t.categorizarGasto('NETFLIX.COM'), 'Assinaturas e streaming', 'categoria: Netflix assinatura');
  eq(t.categorizarGasto('POSTO SHELL PETROLINA BR'), 'Transporte e combustível', 'categoria: posto e transporte');
  eq(t.ehAssinaturaConhecida('NETFLIX.COM'), true, 'assinatura conhecida: Netflix');
  eq(t.ehAssinaturaConhecida('ASSAI ATACADISTA'), false, 'compra repetida nao e assinatura');

  // Estado no padrão do print: total intacto, Outros cai, manual vale
  const estadoPrintCartao = () => ({
    cfg: { comprasCartaoNaFatura: false },
    fixas: [
      { id: 'neon', nome: 'Fatura NEON', tipo: 'Cartão', valor: 1085.61, dia: 8, startMonth: '2026-11', limite: 3000 },
      { id: 'santander', nome: 'Fatura Santander', tipo: 'Cartão', valor: 812.55, dia: 10, startMonth: '2026-11' },
      { id: 'afinz', nome: 'Fatura Afinz', tipo: 'Cartão', valor: 772.40, dia: 11, startMonth: '2026-11' },
      { id: 'digio', nome: 'Fatura Digio', tipo: 'Cartão', valor: 204.33, dia: 11, startMonth: '2026-11' },
      { id: 'mpv', nome: 'Fatura Mercado Pago (Vanny)', tipo: 'Cartão', valor: 863.86, dia: 7, startMonth: '2026-11' }
    ],
    dividas: [], metas: [], emprestimos: [], terceiros: [],
    meses: { '2026-12': { salarios: { eu: 3000, esp: 4000 }, extras: [], ifood: [], outros: [],
      pessoais: [{ id: 99, data: '2026-12-05', desc: 'Loja da esquina', pessoa: 'Vanny', valor: 40, categoria: 'Lazer', cartaoId: 'santander' }],
      fixasPago: {}, adiadas: {}, puladas: {}, vencimentos: {},
      valoresFixos: { neon: 1085.61, santander: 812.55, afinz: 772.40, digio: 204.33, mpv: 863.86 },
      faturas: { neon: { total: 1085.61, itens: [
        { data: '2026-12-02', desc: 'MERCADO * MERCADOLIVRE OSASCO BR - Virtual - 5697 -', valor: 226.90 },
        { data: '2026-12-03', desc: 'ASSAI ATACADISTA PETROLINA BR 2/2 02/02 Físico - 9623 -', valor: 143.50, parcelaAtual: 2, parcelaTotal: 2 },
        { data: '2026-12-04', desc: 'ASSAI ATACADISTA PETROLINA BR - Virtual - 5697 -', valor: 65.89 },
        { data: '2026-12-05', desc: 'WVMONTAGEM LAGOA GRANDE BR 1/2 01/02 Virtual - 5697 -', valor: 100, parcelaAtual: 1, parcelaTotal: 2 },
        { data: '2026-12-06', desc: 'MEGA TOP 20 1 PETROLINA BR 2/2 02/02 Virtual - 5697 -', valor: 88, parcelaAtual: 2, parcelaTotal: 2 },
        { data: '2026-12-07', desc: 'PAGUE MENOS @ 7 PE BR 2/2 02/02 Virtual - 5697 -', valor: 64.42, parcelaAtual: 2, parcelaTotal: 2 },
        { data: '2026-12-08', desc: 'MP * CALCADAOHORTI PETROLINA BR - Virtual - 5697 -', valor: 57 },
        { data: '2026-12-09', desc: 'MP * CALCADAOHORTI PETROLINA BR - Virtual - 5697 -', valor: 57 },
        { data: '2026-12-10', desc: '2496 PETROLINA II PETROLINA BR - Virtual - 5697 -', valor: 55.96 },
        { data: '2026-12-11', desc: 'ImarketMini PETROLINA BR - Virtual - 5697 -', valor: 51.58 },
        { data: '2026-12-12', desc: 'NETFLIX.COM', valor: 39.90 }
      ] } } } }
  });
  t.state = estadoPrintCartao(); el('mes').value = '2026-12';
  t.setFiltroComprasCartao('cartaoId', ''); t.setFiltroComprasCartao('busca', '');
  t.setFiltroComprasCartao('categoria', ''); t.setFiltroComprasCartao('ordem', 'valor');
  t.render();
  const anPrint = t.analiseCartoes('2026-12');
  perto(anPrint.total, 990.15, 'cartoes bonito: total detalhado intacto (fatura + manual de outro cartao)');
  eq(anPrint.maiores[0].nomeLimpo, 'Mercado Livre', 'cartoes bonito: maior gasto com nome limpo');
  perto(anPrint.porCategoria['Alimentação (feira do mês)'], 374.97, 'cartoes bonito: feira soma Assai + horti + iMarket');
  perto(anPrint.porCategoria['Compras online'], 226.90, 'cartoes bonito: Mercado Livre em compras online');
  perto(anPrint.porCategoria['Lazer'], 40, 'cartoes bonito: categoria manual escolhida vale');
  ok((anPrint.porCategoria['Outros'] || 0) < anPrint.total * 0.2, 'cartoes bonito: Outros cai abaixo de 20%');
  const recAssai = anPrint.recorrentes.find(r => r.nome === 'Assaí Atacadista');
  ok(recAssai && recAssai.qtd === 2 && recAssai.tipo === 'Comprado mais de uma vez',
     'cartoes bonito: Assai repetido agrupado sem chamar de assinatura');
  const recNetflix = anPrint.recorrentes.find(r => r.nome === 'Netflix');
  ok(recNetflix && recNetflix.assinatura && recNetflix.tipo === 'Assinatura conhecida',
     'cartoes bonito: Netflix e assinatura conhecida');
  const resumoCartao = el('cartoesResumo').innerHTML;
  ok(resumoCartao.includes('gasto-ranking') && resumoCartao.includes('Mercado Livre') &&
     resumoCartao.includes('parcela 2/2') && resumoCartao.includes('Virtual'),
     'cartoes bonito: ranking com selos de parcela e canal');
  ok(resumoCartao.includes('ver descrição original da fatura') && resumoCartao.includes('ASSAI ATACADISTA PETROLINA'),
     'cartoes bonito: descricao original acessivel ao expandir');
  ok(!resumoCartao.includes('<strong>Maiores gastos:</strong>'), 'cartoes bonito: parede de texto removida');
  ok(resumoCartao.includes('Ticket médio') && resumoCartao.includes('Maior gasto') && resumoCartao.includes('cartao-seletor'),
     'cartoes bonito: cabecalho com estatisticas e seletor de cartao');
  ok(el('cartoesCategorias').innerHTML.includes('categoria-donut') && el('cartoesCategorias').innerHTML.includes('conic-gradient'),
     'cartoes bonito: categorias com donut');
  // Busca/filtro/ordenação da lista completa
  t.setFiltroComprasCartao('busca', 'assai');
  ok(el('cartoesItensBody').innerHTML.includes('Assaí Atacadista') && !el('cartoesItensBody').innerHTML.includes('Mercado Livre'),
     'cartoes bonito: busca filtra a lista');
  t.setFiltroComprasCartao('busca', '');
  t.setFiltroComprasCartao('categoria', 'Alimentação (feira do mês)');
  ok(el('cartoesItensBody').innerHTML.includes('Calçadão Horti') && !el('cartoesItensBody').innerHTML.includes('Netflix'),
     'cartoes bonito: filtro por categoria');
  t.setFiltroComprasCartao('categoria', '');
  t.setFiltroComprasCartao('ordem', 'categoria');
  ok(el('cartoesItensBody').innerHTML.includes('compras-grupo-titulo'), 'cartoes bonito: agrupar por categoria');
  t.setFiltroComprasCartao('ordem', 'valor');
  t.setFiltroComprasCartao('cartaoId', 'neon');
  ok(el('cartoesResumo').innerHTML.includes('Fatura NEON') && !el('cartoesItensBody').innerHTML.includes('Loja da esquina'),
     'cartoes bonito: seletor mostra so o cartao escolhido');
  t.setFiltroComprasCartao('cartaoId', '');

  // Bancos fiéis ao cartão real (desenhado, bandeira sugerida editável)
  const idNeon = t.identidadeCartao({ nome: 'Fatura NEON' });
  eq(idNeon.bancoNome, 'neon', 'banco fiel: neon minusculo');
  eq(idNeon.bandeira, 'visa', 'banco fiel: Neon sugere Visa');
  eq(idNeon.bandeiraSugerida, true, 'banco fiel: bandeira marcada como sugerida');
  ok(idNeon.cores[0] === '#00c6fb' && idNeon.cores[1] === '#00a98f', 'banco fiel: Neon azul claro para teal');
  const idAfinz = t.identidadeCartao({ nome: 'Fatura Afinz' });
  ok(idAfinz.cores[0] !== '#7c3aed' && idAfinz.textoEscuro === true, 'banco fiel: Afinz turquesa, nao roxo, texto escuro');
  eq(idAfinz.bandeira, 'visa', 'banco fiel: Afinz sugere Visa');
  ok(t.miniCartaoHTML({ nome: 'Fatura Afinz' }, 'lg').includes('banco-afinz'), 'banco fiel: Afinz com faixas amarelas via classe');
  eq(t.identidadeCartao({ nome: 'Fatura Digio' }).bandeira, 'visa', 'banco fiel: Digio sugere Visa');
  const idMP = t.identidadeCartao({ nome: 'Fatura Mercado Pago (Vanny)' });
  ok(idMP.cores[1] === '#05070a' && idMP.bandeira === 'visa', 'banco fiel: Mercado Pago credito preto/grafite com Visa');
  const idNu = t.identidadeCartao({ nome: 'Fatura Nubank' });
  ok(idNu.cores[0] === '#8a05be' && idNu.bandeira === 'mastercard', 'banco fiel: Nubank roxinho Mastercard');
  const idSant = t.identidadeCartao({ nome: 'Fatura Santander' });
  ok(idSant.cores[0] === '#f00000' && idSant.bandeira === '', 'banco fiel: Santander vermelho vivo, bandeira varia e nao sugere');
  eq(t.identidadeCartao({ nome: 'Fatura NEON', cartaoVisual: { banco: 'neon', bandeira: '' } }).bandeira, '',
     'banco fiel: bandeira vazia salva e respeitada');
  eq(idNeon.ultimos4, '', 'banco fiel: final nunca inventado');

  // Modal acima da barra inferior, rodapé fixo, dvh e respiro global
  ok(html.includes('.modal-overlay{z-index:5000}'), 'modal mobile: acima da barra inferior (5000 > 3000)');
  ok(html.includes('.folha-mais{z-index:4500}'), 'modal mobile: folha Mais abaixo do modal');
  ok(html.includes('.modal-foot{flex:none;position:sticky;bottom:0'), 'modal mobile: rodape de acoes fixo na folha');
  ok(html.includes('max-height:94dvh'), 'modal mobile: altura em dvh');
  ok(html.includes('env(safe-area-inset-bottom)'), 'modal mobile: safe-area do iPhone');
  ok(html.includes('padding-bottom:calc(118px + env(safe-area-inset-bottom))'), 'modal mobile: respiro inferior global das paginas');

  // Prévia de importar fatura compacta + confirmar rápido com feedback
  t.state = estadoPrintCartao(); el('mes').value = '2026-12'; t.render();
  t.faturaPreview = { cartaoId: 'neon', mes: '2026-12', total: 1085.61, vencimento: '2026-12-08',
    avisos: [], itens: [
      { data: '2026-12-02', desc: 'MERCADO * MERCADOLIVRE OSASCO BR - Virtual - 5697 -', valor: 226.90 },
      { data: '2026-12-03', desc: 'ASSAI ATACADISTA PETROLINA BR 2/2 02/02 Físico - 9623 -', valor: 143.50, parcelaAtual: 2, parcelaTotal: 2 }
    ] };
  t.renderFaturaPreview();
  const previaHTML = el('faturaPreview').innerHTML;
  ok(previaHTML.includes('fatura-previa-item') && previaHTML.includes('Mercado Livre') && previaHTML.includes('parcela 2/2'),
     'previa fatura: linhas compactas com nome limpo e selos');
  ok(previaHTML.includes('fatura-previa-acoes') && previaHTML.includes('faturaConfirmarBtn'),
     'previa fatura: botoes fixos visiveis');
  ok(previaHTML.includes('faturaItemValor0'), 'previa fatura: valor do item editavel compacto');
  t.atualizarItemPreviaFatura(0, '230,00');
  perto(t.faturaPreview.itens[0].valor, 230, 'previa fatura: editar valor do item atualiza a previa');
  el('faturaTotalInput').value = '1085.61';
  el('faturaVencInput').value = '2026-12-08';
  sb.__motivoDivergencia = 'conferir-depois';
  const promessaConfirmar = t.confirmarFatura();
  ok(el('faturaConfirmarBtn').disabled === true && el('faturaConfirmarBtn').innerHTML.includes('Salvando'),
     'confirmar fatura: feedback imediato Salvando e botao desabilitado');
  eq(await promessaConfirmar, true, 'confirmar fatura: confirma com sucesso');
  eq(t.faturaPreview, null, 'confirmar fatura: previa fecha no sucesso');
  perto(t.state.meses['2026-12'].valoresFixos.neon, 1085.61, 'confirmar fatura: total gravado');
  ok(html.includes('save({ renderizar: false, debounceFirebase: true })'),
     'confirmar fatura: caminho otimizado sem renderizar as 11 paginas');
  // Erro ao salvar: prévia continua, botão reabilita
  t.faturaPreview = { cartaoId: 'neon', mes: '2026-12', total: 500, vencimento: '2026-12-08', avisos: [],
    itens: [{ data: '2026-12-02', desc: 'NETFLIX.COM', valor: 39.90 }] };
  t.renderFaturaPreview();
  el('faturaTotalInput').value = '500';
  el('faturaVencInput').value = '2026-12-08';
  sb.__motivoDivergencia = 'conferir-depois';
  const setItemOriginal = sb.localStorage.setItem;
  sb.localStorage.setItem = () => { throw new Error('falha simulada'); };
  eq(await t.confirmarFatura(), false, 'confirmar fatura: erro retorna falso');
  sb.localStorage.setItem = setItemOriginal;
  ok(t.faturaPreview !== null, 'confirmar fatura: erro mantem a previa na tela');
  ok(el('faturaConfirmarBtn').disabled === false, 'confirmar fatura: erro reabilita o botao');
  t.faturaPreview = null; t.renderFaturaPreview();


  console.log('\n[43] Vencimentos sem esmagar, divergência perguntada, feira e economia inteligente');
  // 1) Próximos vencimentos: nome com largura mínima, ações embaixo
  t.state = estadoPrintCartao(); el('mes').value = '2026-12'; t.render();
  const vencHTML = el('dashVencimentos').innerHTML;
  ok(vencHTML.includes('Fatura Mercado Pago (Vanny)') && vencHTML.includes('timeline-acoes') &&
     vencHTML.includes('Pagar total') && vencHTML.includes('Pagar parcial') &&
     !vencHTML.includes('Fatura Afinz'),
     'vencimentos: so os 3 primeiros, nome inteiro e botoes Pagar total/parcial');
  ok(html.includes('.dash-card-venc .timeline-item{display:grid;grid-template-columns:42px minmax(0,1fr) auto'),
     'vencimentos: grade compacta data/nome/valor sem vazar do card');
  ok(html.includes('minmax(120px,1fr)') && html.includes('.timeline-acoes button{flex:1'),
     'vencimentos: mobile com nome minimo e botoes inteiros');
  ok(!/\.timeline-info b\{[^}]*overflow-wrap:anywhere/.test(html),
     'vencimentos: nome nao quebra letra a letra (sem overflow-wrap anywhere)');
  ok(html.includes('.conta-main,.chk-main{min-width:160px}') &&
     html.includes('.cartao-tabela-identidade{min-width:190px}'),
     'varredura mini cartao: Contas/Checklist/tabela com largura minima do nome');

  // 2) Categoria feira retroativa sem apagar manual escolhida
  eq(t.normalizarCategoriaExibicao('Mercado'), 'Alimentação (feira do mês)',
     'feira: categoria antiga Mercado aparece como feira do mes');
  eq(t.normalizarCategoriaExibicao('Lazer'), 'Lazer', 'feira: categoria manual diferente preservada');
  t.state = estadoPrintCartao();
  t.state.meses['2026-12'].faturas.neon.itens.push(
    { data: '2026-12-13', desc: 'ASSAI ATACADISTA PETROLINA BR', valor: 10, categoria: 'Lazer', categoriaManual: true });
  const anManual = t.analiseCartoes('2026-12');
  perto(anManual.porCategoria['Lazer'], 50, 'feira: Assai com categoria manual Lazer continua Lazer (40+10)');
  perto(anManual.porCategoria['Alimentação (feira do mês)'], 374.97,
     'feira: Assai/horti/iMarket sem manual somam na feira');

  // 3) Divergência: pergunta, bloqueia sem motivo, reconcilia sem duplicar
  t.state = estadoPrintCartao(); el('mes').value = '2026-12'; t.render();
  sb.__motivoDivergencia = '';
  t.faturaPreview = { cartaoId: 'afinz', mes: '2026-12', total: 800, vencimento: '2026-12-11',
    avisos: [], itens: [
      { data: '2026-12-02', desc: 'ASSAI ATACADISTA PETROLINA BR', valor: 600 },
      { data: '2026-12-03', desc: 'NETFLIX.COM', valor: 400 } ] };
  t.renderFaturaPreview();
  const divHTML = el('faturaPreview').innerHTML;
  ok(divHTML.includes('Por que o valor não está batendo?') &&
     divHTML.includes('Já foi pago algum valor antes') &&
     divHTML.includes('crédito ou estorno') && divHTML.includes('Juros ou encargos') &&
     divHTML.includes('Outro motivo'),
     'divergencia: previa pergunta o motivo com opcoes');
  const divF = t.divergenciaFatura(t.faturaPreview, 800);
  ok(divF.tem && Math.abs(divF.diferencaItens + 200) < 0.01,
     'divergencia: detecta total 800 vs soma 1000');
  el('faturaTotalInput').value = '800'; el('faturaVencInput').value = '2026-12-11';
  eq(await t.confirmarFatura(), false, 'divergencia: sem motivo escolhido nao confirma no chute');
  ok(t.faturaPreview !== null && !t.state.meses['2026-12'].faturas.afinz,
     'divergencia: cancelar/sem motivo nao altera nada');
  sb.__motivoDivergencia = 'ja-pago';
  el('faturaPagoValor').value = '200'; el('faturaPagoQuem').value = 'Vanny';
  el('faturaPagoData').value = '2026-12-05';
  eq(await t.confirmarFatura(), true, 'divergencia: ja-pago confirma');
  perto(t.totalPagoFixa(t.getMes('2026-12'), 'afinz'), 200,
     'divergencia: pagamento anterior registrado (parcial)');
  perto(t.state.meses['2026-12'].valoresFixos.afinz, 800,
     'divergencia: previsto vira total da fatura');
  eq(t.state.meses['2026-12'].faturas.afinz.divergencia.motivo, 'ja-pago',
     'divergencia: motivo fica anotado na fatura');
  // Reimportar igual informando o mesmo pagamento: não duplica
  t.faturaPreview = { cartaoId: 'afinz', mes: '2026-12', total: 800, vencimento: '2026-12-11',
    avisos: [], itens: [
      { data: '2026-12-02', desc: 'ASSAI ATACADISTA PETROLINA BR', valor: 600 },
      { data: '2026-12-03', desc: 'NETFLIX.COM', valor: 400 } ] };
  t.renderFaturaPreview();
  el('faturaTotalInput').value = '800'; el('faturaVencInput').value = '2026-12-11';
  el('faturaPagoValor').value = '200'; el('faturaPagoQuem').value = 'Vanny';
  el('faturaPagoData').value = '2026-12-05';
  eq(await t.confirmarFatura(), true, 'divergencia: reimportar confirma');
  perto(t.totalPagoFixa(t.getMes('2026-12'), 'afinz'), 200,
     'divergencia: pagamento identico nao duplica');
  // Crédito/estorno: ajuste fecha a soma com o total
  sb.__motivoDivergencia = 'credito-estorno';
  el('faturaDivergenciaObs').value = 'estorno da compra devolvida';
  t.faturaPreview = { cartaoId: 'digio', mes: '2026-12', total: 800, vencimento: '2026-12-11',
    avisos: [], itens: [{ data: '2026-12-02', desc: 'LOJA X', valor: 1000 }] };
  t.renderFaturaPreview();
  el('faturaTotalInput').value = '800'; el('faturaVencInput').value = '2026-12-11';
  eq(await t.confirmarFatura(), true, 'divergencia: credito/estorno confirma');
  const itensDigio = t.state.meses['2026-12'].faturas.digio.itens;
  perto(itensDigio.reduce((s, i) => s + i.valor, 0), 800,
     'divergencia: ajuste de credito fecha soma = total');
  ok(itensDigio.some(i => i.categoria === 'Crédito e estorno' && i.valor === -200),
     'divergencia: item de ajuste de credito registrado');
  // Juros: diferença a mais vira item de juros
  sb.__motivoDivergencia = 'juros-encargos';
  el('faturaDivergenciaObs').value = '';
  t.faturaPreview = { cartaoId: 'mpv', mes: '2026-12', total: 1100, vencimento: '2026-12-07',
    avisos: [], itens: [{ data: '2026-12-02', desc: 'LOJA Y', valor: 1000 }] };
  t.renderFaturaPreview();
  el('faturaTotalInput').value = '1100'; el('faturaVencInput').value = '2026-12-07';
  eq(await t.confirmarFatura(), true, 'divergencia: juros confirma');
  ok(t.state.meses['2026-12'].faturas.mpv.itens.some(i => i.categoria === 'Juros e multas' && i.valor === 100),
     'divergencia: diferenca a mais vira juros na analise');
  sb.__motivoDivergencia = '';

  // 4) Onde economizar inteligente: diagnóstico, plano somando o buraco, feira
  t.state = estadoPrintCartao();
  t.state.meses['2026-12'].salarios = { eu: 1000, esp: 1000 };
  el('mes').value = '2026-12'; t.render();
  const anInt = t.analiseEconomia('2026-12');
  ok(anInt.diagnostico.faltaCobrir > 0 && anInt.diagnostico.texto.includes('maior déficit'),
     'economia inteligente: diagnostico aponta maior deficit com valor');
  ok(anInt.diagnostico.texto.includes('Fatura NEON') || anInt.diagnostico.texto.includes('NEON'),
     'economia inteligente: diagnostico nomeia cartao/conta que mais pesa');
  perto(anInt.feiraInfo.total, 374.97, 'economia inteligente: feira em destaque com total real');
  ok(anInt.feiraInfo.tetoSemanal > 0 && anInt.feiraInfo.tetoSemanalSugerido < anInt.feiraInfo.tetoSemanal,
     'economia inteligente: teto semanal da feira a partir do gasto real');
  ok(anInt.planoFecharMes.length >= 2, 'economia inteligente: plano em passos ordenados');
  perto(anInt.planoFecharMes.reduce((s, p) => s + p.valor, 0), anInt.diagnostico.faltaCobrir,
     'economia inteligente: soma dos passos fecha o buraco exato');
  ok(anInt.planoFecharMes.every(p => typeof p.simulacao === 'boolean'),
     'economia inteligente: passo simulado rotulado como simulacao');
  ok(anInt.dicas.some(d => d.titulo.includes('Feira do mês com teto semanal')),
     'economia inteligente: dica de feira com lista e teto');
  const ecoIntHTML = el('economiaConteudo').innerHTML;
  ok(ecoIntHTML.includes('Diagnóstico: maior déficit') &&
     ecoIntHTML.includes('Plano para fechar o mês') &&
     ecoIntHTML.includes('Alimentação (feira do mês) em destaque') &&
     ecoIntHTML.includes('Teto semanal sugerido'),
     'economia inteligente: pagina mostra diagnostico, plano e feira');
  const textoInt = t.textoEconomia('2026-12');
  ok(textoInt.includes('*PLANO PARA FECHAR O MÊS*') && textoInt.includes('Feira do mês'),
     'economia inteligente: texto compartilhado leva plano e feira');
  eq(t.criarMetaDoPlano('Fechar o mês no zero', 500, 0), true,
     'economia inteligente: cria meta acompanhavel do plano');
  eq(t.criarMetaDoPlano('Fechar o mês no zero', 500, 0), false,
     'economia inteligente: meta do plano nao duplica');


  console.log('\n[44] Apagar/zerar faturas, duplicada e limite com alerta');
  // Parser de limite: total e disponível, sem confundir com total a pagar
  const textoLimite = [
    'Fatura do cartão', 'Total a pagar R$ 1.085,61', 'Vencimento 08/12/2026',
    'Limite total R$ 5.000,00', 'Limite disponível R$ 3.914,39',
    'Limite de saque R$ 500,00',
    '02/12 ASSAI ATACADISTA PETROLINA BR 600,00',
    '03/12 NETFLIX.COM 485,61'
  ].join('\n');
  const parseLim = t.parseFaturaTexto(textoLimite, '2026-12');
  perto(parseLim.total, 1085.61, 'limite: total a pagar nao confunde com limite');
  perto(parseLim.limiteTotal, 5000, 'limite: limite total lido da fatura');
  perto(parseLim.limiteDisponivel, 3914.39, 'limite: limite disponivel lido da fatura');
  const parseSemLim = t.parseFaturaTexto('Total a pagar R$ 100,00\nVencimento 08/12/2026\n02/12 LOJA X 100,00', '2026-12');
  eq(parseSemLim.limiteTotal, null, 'limite: fatura sem limite nao inventa');
  const parseSoDisp = t.parseFaturaTexto('Total a pagar R$ 100,00\nLimite disponível R$ 900,00\n02/12 LOJA X 100,00', '2026-12');
  perto(parseSoDisp.limiteDisponivel, 900, 'limite: so disponivel lido');
  eq(parseSoDisp.limiteTotal, null, 'limite: disponivel nao vira total no parser');

  // Prévia mostra limite e confirmar grava no cartão
  t.state = estadoPrintCartao(); el('mes').value = '2026-12'; t.render();
  sb.__motivoDivergencia = 'conferir-depois';
  t.faturaPreview = { cartaoId: 'neon', mes: '2026-12', total: 1085.61, vencimento: '2026-12-08',
    avisos: [], limiteTotal: 5000, limiteDisponivel: 3914.39,
    itens: [{ data: '2026-12-02', desc: 'ASSAI ATACADISTA', valor: 1085.61 }] };
  t.renderFaturaPreview();
  ok(el('faturaPreview').innerHTML.includes('faturaLimiteInput') &&
     el('faturaPreview').innerHTML.includes('limite lido na fatura'),
     'limite: previa mostra limite lido para conferir/editar');
  el('faturaTotalInput').value = '1085.61'; el('faturaVencInput').value = '2026-12-08';
  el('faturaLimiteInput').value = '5000';
  eq(await t.confirmarFatura(), true, 'limite: confirmar com limite');
  perto(t.state.fixas.find(f => f.id === 'neon').limite, 5000, 'limite: gravado no cartao');
  sb.__motivoDivergencia = '';

  // Faixas de uso + alerta no sino
  const cartaoLim = { id: 'x', nome: 'Fatura X', tipo: 'Cartão', valor: 900, limite: 1000, dia: 10, startMonth: '2026-11' };
  t.state = estadoPrintCartao();
  t.state.fixas.push(cartaoLim);
  t.state.meses['2026-12'].valoresFixos = { x: 900 };
  eq(t.usoLimiteCartao(cartaoLim, '2026-12').faixa, 'perto', 'limite: 90% e perto de estourar');
  t.state.meses['2026-12'].valoresFixos.x = 750;
  eq(t.usoLimiteCartao(cartaoLim, '2026-12').faixa, 'atencao', 'limite: 75% e atencao');
  t.state.meses['2026-12'].valoresFixos.x = 1100;
  eq(t.usoLimiteCartao(cartaoLim, '2026-12').faixa, 'estourado', 'limite: 110% estourado');
  t.state.meses['2026-12'].valoresFixos.x = 500;
  eq(t.usoLimiteCartao(cartaoLim, '2026-12').faixa, 'ok', 'limite: 50% ok');
  t.state.meses['2026-12'].valoresFixos.x = 900;
  el('mes').value = '2026-12'; t.render();
  ok(t.coletarAlertas().some(a => a.tipo === 'limite' && a.texto.includes('90%')),
     'limite: alerta no sino quando perto de estourar');
  ok(el('cartoesLimites').innerHTML.includes('limite-selo perto') &&
     el('cartoesLimites').innerHTML.includes('perto de estourar'),
     'limite: pagina Cartoes mostra faixa perto de estourar');
  ok(el('alertasVencimento').innerHTML.includes('Perto de estourar o limite'),
     'limite: dashboard avisa perto de estourar');

  // Apagar detalhe: mantém pagamento por padrão, volta valor se escolher
  t.state = estadoPrintCartao();
  t.state.meses['2026-12'].valoresFixos = { neon: 1085.61, afinz: 772.40 };
  t.state.meses['2026-12'].faturas.afinz = { total: 772.40, itens: [{ data: '2026-12-03', desc: 'LOJA', valor: 772.40 }] };
  t.state.meses['2026-12'].fixasPago = { neon: { pagamentos: [{ valor: 500, data: '2026-12-08', quem: 'Vanny' }], valor: 500 } };
  el('mes').value = '2026-12'; t.render();
  ok(el('faturasImportadasAcoes').innerHTML.includes('Apagar detalhe') &&
     el('faturasImportadasAcoes').innerHTML.includes('Apagar todas as faturas importadas do mês'),
     'apagar fatura: opcoes por cartao e zerar o mes visiveis');
  eq(t.faturasImportadasDoMes('2026-12').length, 2, 'apagar fatura: lista importadas do mes');
  eq(t.apagarFaturaImportada('neon', '2026-12', { valorPrevisto: 'manter' }), true,
     'apagar fatura: apaga detalhe de um cartao');
  ok(!t.state.meses['2026-12'].faturas.neon, 'apagar fatura: detalhe removido sem residuo');
  perto(t.totalPagoFixa(t.getMes('2026-12'), 'neon'), 500,
     'apagar fatura: pagamento mantido por padrao');
  perto(t.state.meses['2026-12'].valoresFixos.neon, 1085.61,
     'apagar fatura: valor previsto mantido quando escolhido');
  eq(t.apagarTodasFaturasImportadas('2026-12', { valorPrevisto: 'voltar', apagarPagamentos: true }), 1,
     'apagar fatura: zerar todas do mes');
  eq(Object.keys(t.state.meses['2026-12'].faturas).length, 0,
     'apagar fatura: mes zerado de detalhe importado');
  ok(!('afinz' in t.state.meses['2026-12'].valoresFixos),
     'apagar fatura: voltar remove valor importado, volta ao anterior');
  const anZerado = t.analiseCartoes('2026-12');
  ok(anZerado.total < 100, 'apagar fatura: categorias/totais recalculam sem residuo do importado');

  // Duplicada: mesmo total/itens e repetido interno 3x
  t.state = estadoPrintCartao(); el('mes').value = '2026-12'; t.render();
  const previaDup = { cartaoId: 'neon', mes: '2026-12', total: 1085.61,
    itens: t.state.meses['2026-12'].faturas.neon.itens.slice() };
  const dup = t.detectarFaturaDuplicada(previaDup);
  ok(dup && dup.igualAnterior, 'duplicada: mesma fatura de novo detectada');
  t.faturaPreview = { ...previaDup, vencimento: '2026-12-08', avisos: [] };
  t.renderFaturaPreview();
  ok(el('faturaPreview').innerHTML.includes('Parece importação duplicada') &&
     el('faturaPreview').innerHTML.includes('Substituir fatura importada'),
     'duplicada: previa avisa e oferece substituir, nao somar');
  const previaRep = { cartaoId: 'afinz', mes: '2026-12', total: 2565.30, itens: [
    { data: '2026-12-03', desc: 'COMPRA X', valor: 855.10 },
    { data: '2026-12-03', desc: 'COMPRA X', valor: 855.10 },
    { data: '2026-12-03', desc: 'COMPRA X', valor: 855.10 } ] };
  const dupRep = t.detectarFaturaDuplicada(previaRep);
  ok(dupRep && dupRep.repetidosInternos.length === 1 && dupRep.repetidosInternos[0].qtd === 3,
     'duplicada: gasto repetido 3x dentro da previa detectado');
  t.faturaPreview = null; t.renderFaturaPreview();

  // Totais conhecidos intactos depois de tudo
  t.state = estadoPrint();
  t.state.emprestimos = [{ id: 545, de: 'Vanny', para: 'Tami', valor: 545, devolvido: 0, data: '2026-12-09', desc: '' }];
  el('mes').value = '2026-12'; t.render();
  const rcEco = t.relatorioCasal('2026-12');
  perto(rcEco.faltaLiquidaVanny, 1381.82, 'economia/checklist imagem nao mudam falta liquida da Vanny');
  perto(rcEco.faltaLiquidaTami, 3657.91, 'economia/checklist imagem nao mudam falta liquida da Tami');
  ok(!html.includes('transfere'), 'nenhuma tela/relatorio menciona transferencia entre elas (39)');

  console.log('\n[45] Dashboard desktop enquadrado (colunas, sem buracos)');
  // Estrutura em colunas independentes
  ok((html.match(/class="dash-col/g) || []).length === 3,
     'dash grade: 3 colunas independentes');
  ok(html.includes('grid-template-columns:repeat(3,minmax(0,1fr))'),
     'dash grade: desktop em 3 colunas de largura igual');
  const painelDash = html.slice(html.indexOf('id="panel-dash"'));
  const idxFluxo = painelDash.indexOf('dash-card-fluxo'), idxDonut = painelDash.indexOf('dash-card-donut');
  const idxPag = painelDash.indexOf('dash-card-pagamento'), idxAvisos = painelDash.indexOf('dash-card-avisos');
  const idxVenc = painelDash.indexOf('dash-card-venc'), idxChk = painelDash.indexOf('dash-card-checklist');
  ok(idxFluxo > 0 && idxFluxo < idxDonut && idxDonut < idxPag && idxPag < idxAvisos &&
     idxAvisos < idxVenc && idxVenc < idxChk,
     'dash grade: coluna1 Fluxo+Donut, coluna2 Pagamento+Avisos, coluna3 Vencimentos+Checklist');
  ok(!html.includes('style="margin-top:16px">\n        <h2><i class="ph ph-bell-ringing"></i> Avisos'),
     'dash grade: Avisos nao ficam mais enterrados depois da grade');
  ok(html.includes('@media(max-width:1180px) and (min-width:861px)') &&
     html.includes('.dash-col-venc{grid-column:1/-1'),
     'dash grade: 1024 em 2 colunas com vencimentos ocupando a largura');
  ok(html.includes('.dash-col{display:contents}') && html.includes('.dash-card-venc{order:1}'),
     'dash grade: mobile empilha com vencimentos primeiro, sem regressao');
  // Sidebar sticky de verdade
  ok(html.includes('html,body{overflow-x:clip}'),
     'dash sidebar: overflow-x clip nao quebra o sticky');
  ok(html.includes('.sidebar{position:sticky;top:0;height:100dvh;align-self:start}'),
     'dash sidebar: fixa acompanhando a rolagem, sem faixa vazia');
  // Vencimentos: 3 itens + resto no rodape, Ver todas no cabecalho
  ok(html.includes('class="card-head dash-venc-head"') &&
     html.includes('.dash-venc-head{flex-wrap:nowrap'),
     'dash vencimentos: Ver todas no cabecalho, sem cair sozinho em outra linha');
  t.state = estadoPrintCartao(); el('mes').value = '2026-12'; t.render();
  const venc3 = el('dashVencimentos').innerHTML;
  eq((venc3.match(/timeline-item/g) || []).length, 3,
     'dash vencimentos: exatamente 3 itens mesmo com 5 pendentes');
  ok(venc3.includes('+2 depois dessas') && venc3.includes('Ver todas'),
     'dash vencimentos: rodape diz quantas faltam e leva para todas');
  ok(venc3.includes('Falta total:') && venc3.includes(t.fmt(1085.61 + 812.55 + 772.40 + 204.33 + 863.86)),
     'dash vencimentos: rodape com a falta total das pendentes');
  ok(html.includes('.dash-card-venc .timeline-acoes button{flex:1;min-width:0;white-space:nowrap'),
     'dash vencimentos: botoes inteiros dentro do card');
  ok(!/\.dash-card-venc \.timeline-info b\{[^}]*overflow-wrap:anywhere/.test(html),
     'dash vencimentos: nome nunca quebra em coluna de letras');
  // Checklist mini fecha a coluna 3
  const chkMini = el('dashChecklistMini').innerHTML;
  ok(chkMini.includes('0 de 5 pagas') && chkMini.includes('Abrir checklist') &&
     chkMini.includes('Enviar imagem'),
     'dash checklist mini: progresso e atalhos sob os vencimentos');
  // Sem repeticao da falta de cada uma fora do hero
  const kpisHTML = el('dashKpis').innerHTML;
  ok(kpisHTML.includes('do previsto ainda em aberto'),
     'dash kpi falta: percentual em aberto, sem repetir falta de cada uma');
  t.state = estadoPrint();
  t.state.emprestimos = [{ id: 545, de: 'Vanny', para: 'Tami', valor: 545, devolvido: 0, data: '2026-12-09', desc: '' }];
  el('mes').value = '2026-12'; t.render();
  const acertoHTML = el('acertoContasBox').innerHTML;
  ok(acertoHTML.includes('Sem transferência entre vocês') && acertoHTML.includes(t.fmt(5039.73)) &&
     acertoHTML.includes(t.fmt(545)),
     'dash pagamento: caixa curta com falta total e emprestimo');
  ok(!acertoHTML.includes(t.fmt(1381.82)) && !acertoHTML.includes(t.fmt(3657.91)),
     'dash pagamento: nao repete a falta liquida de cada uma (esta no hero)');
  ok(el('dashHero').innerHTML.includes(t.fmt(1381.82)) && el('dashHero').innerHTML.includes(t.fmt(3657.91)),
     'dash hero: falta liquida de cada uma continua visivel');
  // Avisos priorizados e limitados
  const avisosHTML = el('alertasVencimento').innerHTML;
  ok((avisosHTML.match(/class="insight /g) || []).length <= 3,
     'dash avisos: no maximo 3 na tela, resto no sino');
  ok(html.includes('const pesoAlerta') && html.includes('prioridade: uso.faixa'),
     'dash avisos: atrasadas e limite perto de estourar vem primeiro');
  // Donut com valor na legenda
  ok(el('donutLegCasa').textContent.includes('% · R$'),
     'dash donut: legenda com percentual e valor');
  // Totais intactos
  const rcDash = t.relatorioCasal('2026-12');
  perto(rcDash.faltaLiquidaVanny, 1381.82, 'dash grade nao muda falta liquida da Vanny');
  perto(rcDash.faltaLiquidaTami, 3657.91, 'dash grade nao muda falta liquida da Tami');
  ok(!html.includes('transfere'), 'nenhuma tela/relatorio menciona transferencia entre elas (45)');

  console.log('\n[46] Fatura com ofertas de parcelamento, cabeçalho repetido e créditos');
  // Estrutura sintética: cabeçalho em colunas repetido por página, ofertas de
  // parcelamento com vários "Total a pagar", resumo com IOF, extrato com
  // crédito (-R$) e pagamento manual da fatura anterior.
  const cabecalhoPagina = [
    'Data de vencimento Valor da fatura',
    'Nome: Cliente Exemplo',
    'Cartão: **** **** **** 0000 VISA',
    '10/01/2027 R$ 300,10',
    'Limite de crédito total: R$ 1.500,00 Mês de referência: Dezembro'
  ];
  const faturaOfertas = [
    ...cabecalhoPagina,
    'Parcelamentos para aliviar seu bolso',
    'Valor de entrada: R$ 150,00 + Valor de entrada: R$ 110,00 +',
    'Total a pagar: R$ 450,00 Total a pagar: R$ 520,00 Total a pagar: R$ 610,00',
    'IOF adicional (0,3800%), de acordo com a legislação vigente.',
    'Resumo da sua fatura',
    'Saldo da fatura anterior R$ 200,00',
    'Pagamentos efetuados -R$ 200,00',
    'Despesas e créditos do mês R$ 300,00',
    'Encargos R$ 0,00',
    'IOF Nacional R$ 0,10',
    'Valor da fatura R$ 300,10',
    'Extrato referente ao mês de dezembro de 2026',
    'Data Descrição Valor',
    '02/12/2026 MERCADO EXEMPLO R$ 180,00',
    '03/12/2026 SERVICO EXEMPLO R$ 40,00',
    '03/12/2026 REVERSAO SERVICO EXEMPLO -R$ 40,00',
    ...cabecalhoPagina,
    'Data Descrição Valor',
    '05/12/2026 PAGAMENTO MANUAL DE FATURA PIX -R$ 200,00',
    '06/12/2026 LOJA EXEMPLO (01/02) R$ 120,00',
    ...cabecalhoPagina
  ].join('\n');
  const fatOfertas = t.parseFaturaTexto(faturaOfertas, '2026-12');
  perto(fatOfertas.total, 300.10, 'ofertas: total e o valor da fatura, nao o total a pagar do parcelamento');
  eq(fatOfertas.vencimento, '2027-01-10', 'ofertas: vencimento achado sob o cabecalho em colunas');
  perto(fatOfertas.limiteTotal, 1500, 'ofertas: limite de credito total lido');
  eq(fatOfertas.itens.length, 5, 'ofertas: cabecalho repetido e pagamento anterior fora dos itens');
  perto(fatOfertas.somaItens, 300.10, 'ofertas: soma dos itens fecha com o total');
  ok(fatOfertas.itens.some(i => i.valor === -40), 'ofertas: credito -R$ entra negativo');
  ok(!fatOfertas.itens.some(i => /pagamento manual/i.test(i.desc)), 'ofertas: pagamento manual anterior nao vira gasto');
  ok(fatOfertas.itens.some(i => i.desc === 'IOF da fatura' && Math.abs(i.valor - 0.10) < 0.001),
     'ofertas: IOF do resumo entra para fechar a soma');
  eq(fatOfertas.avisos.length, 0, 'ofertas: sem aviso de divergencia quando fecha');
  // Cabeçalho juntado pela extração virando linha com data + total, repetido
  // página a página, também não vira gasto triplicado.
  const cabJunto = '10/01/2027 Nome Cartao Mes de referencia Dezembro R$ 300,10';
  const fatCabJunto = t.parseFaturaTexto(faturaOfertas + '\n' + cabJunto + '\n' + cabJunto + '\n' + cabJunto, '2026-12');
  eq(fatCabJunto.itens.length, 5, 'cabecalho junto repetido nao triplica gasto');
  perto(fatCabJunto.somaItens, 300.10, 'cabecalho junto repetido nao infla a soma');


  console.log('\n[47] Onde economizar enquadrado (colunas, sem órfão nem buraco)');
  t.state = estadoPrintCartao();
  t.state.meses['2026-12'].salarios = { eu: 1000, esp: 1000 };
  el('mes').value = '2026-12'; t.render();
  const eco47 = el('economiaConteudo').innerHTML;
  ok(eco47.includes('eco-cols') && !eco47.includes('eco-card-categorias') &&
     eco47.includes('eco-card-cartoes') && eco47.includes('eco-card-comprometido') &&
     eco47.includes('eco-card-recorrentes') && eco47.includes('eco-card-subiu'),
     'economia grade: cards de analise em colunas independentes');
  ok(!eco47.includes('eco-grid'), 'economia grade: grade auto-fit antiga (card orfao) removida');
  ok(eco47.includes('eco-dicas-grid'), 'economia grade: dicas em grade, nao coluna unica largura total');
  ok(html.includes('.eco-cols{display:grid;grid-template-columns:repeat(3,minmax(0,1fr))'),
     'economia grade: 3 colunas independentes no desktop');
  ok(html.includes('.eco-dicas-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr))'),
     'economia grade: dicas em 2 colunas no desktop');
  ok(html.includes('.eco-card-categorias .categorias-cartao{grid-template-columns:minmax(0,1fr)'),
     'economia grade: rosca empilhada sobre a legenda na coluna');
  ok(html.includes('.eco-passo .eco-tag{display:inline-flex;flex:none}'),
     'economia grade: selo simulacao na largura do texto, sem esticar');
  ok(html.includes('.eco-sim{flex:1 1 178px'),
     'economia grade: simulacoes preenchem a linha sem vazio desigual');
  ok(eco47.includes('eco-meta-barra') && !eco47.includes('Math.max(2'),
     'economia grade: meta em 0% sem preenchimento verde');
  ok(html.includes('#panel-lancamentos table{white-space:normal}'),
     'varredura: tabela de Lancamentos nao vaza do card no desktop');
  const an47 = t.analiseEconomia('2026-12');
  ok(an47.diagnostico.faltaCobrir > 0 && an47.planoFecharMes.length >= 2,
     'economia grade: diagnostico e plano intactos apos o rearranjo');
  ok(!html.includes('transfere'), 'nenhuma tela/relatorio menciona transferencia entre elas (47)');


  console.log('\n[48] Classificação exata em todos os cartões + relatório que fecha');
  // Dicionário: formas reais de fatura brasileira
  const casosCategoria = [
    ['ASSAI ATACADISTA PETROLINA', 'Alimentação (feira do mês)'],
    ['ASSAÍ ATACADISTA - LOJA 01 PETROLINA PE', 'Alimentação (feira do mês)'],
    ['EBN*ASSAI ATACADISTA PETROLINA BR', 'Alimentação (feira do mês)'],
    ['ATACADÃO PETROLINA', 'Alimentação (feira do mês)'],
    ['SUPERMERCADO BOM PRECO', 'Alimentação (feira do mês)'],
    ['PADARIA DO BAIRRO', 'Alimentação (feira do mês)'],
    ['ACOUGUE CENTRAL', 'Alimentação (feira do mês)'],
    ['HORTIFRUTI DA ESQUINA', 'Alimentação (feira do mês)'],
    ['IFD*RESTAURANTE SABOR', 'Delivery'],
    ['IFOOD *PIZZARIA BOA', 'Delivery'],
    ['99FOOD BEBELU SANDU CHES', 'Delivery'],
    ['PG *99FOOD LANCHES', 'Delivery'],
    ['RAPPI *MERCADO', 'Delivery'],
    ['Apple.com/bill', 'Assinaturas e streaming'],
    ['NETFLIX.COM', 'Assinaturas e streaming'],
    ['AMAZON PRIME BR', 'Assinaturas e streaming'],
    ['AMAZON.COM.BR', 'Compras online'],
    ['PG *SHOPEE', 'Compras online'],
    ['MERCADO * MERCADOLIVRE OSASCO BR', 'Compras online'],
    ['SHEIN *ROUPAS', 'Compras online'],
    ['PAGUE MENOS @ 7 PE BR', 'Saúde e farmácia'],
    ['DROGASIL PETROLINA', 'Saúde e farmácia'],
    ['POSTO SHELL PETROLINA', 'Transporte e combustível'],
    ['UBER *TRIP', 'Transporte e combustível'],
    ['99APP CORRIDA', 'Transporte e combustível'],
    ['PETZ PETSHOP', 'Pets'],
    ['COBASI', 'Pets'],
    ['RENNER LOJA 123', 'Vestuário'],
    ['LEROY MERLIN', 'Casa e utilidades'],
    ['BESTLASER ()', 'Beleza e cuidados'],
    ['O BOTICARIO', 'Beleza e cuidados'],
    ['UDEMY CURSO', 'Educação'],
    ['CINEMARK', 'Lazer'],
    ['NEOENERGIA CELPE', 'Contas e serviços'],
    ['IOF DA FATURA', 'Juros e multas'],
    ['CREDITO/ESTORNO NA FATURA', 'Crédito e estorno'],
    ['REVERSAO COMPRA LOJA X', 'Crédito e estorno'],
    ['MP', 'Outros'],
    ['MP *LOJA DESCONHECIDA XYZ', 'Outros']
  ];
  casosCategoria.forEach(([desc, esperado]) =>
    eq(t.categorizarGasto(desc), esperado, 'dicionario: ' + desc + ' -> ' + esperado));
  eq(t.limparDescricaoFatura('99FOOD BEBELU SANDU CHES').nome, '99Food Bebelu Sandu Ches',
     'nome limpo: 99Food mantem restaurante');
  eq(t.limparDescricaoFatura('BESTLASER ()').nome, 'BestLaser',
     'nome limpo: Bestlaser sem parenteses vazios');
  eq(t.limparDescricaoFatura('EBN*ASSAI ATACADISTA PETROLINA').nome, 'Assaí Atacadista',
     'nome limpo: prefixo EBN removido');
  eq(t.naturezaItemFatura({ desc: 'Credito/estorno Na Fatura', valor: 500, categoria: 'Crédito e estorno' }), 'credito',
     'credito positivo legado continua credito, nao gasto');
  perto(t.valorAnaliseItem({ desc: 'Credito/estorno Na Fatura', valor: 500 }), -500,
     'credito abate negativo na analise');
  eq(t.categoriaEfetivaItem({ desc: 'ASSAI ATACADISTA PETROLINA', valor: 10, categoria: 'Lazer', categoriaManual: true }), 'Lazer',
     'manual explicita prevalece sobre dicionario');
  eq(t.categoriaEfetivaItem({ desc: 'ASSAI ATACADISTA PETROLINA', valor: 10, categoria: 'Outros' }), 'Alimentação (feira do mês)',
     'retroativo: Assai gravado como Outros vira feira');

  const estadoExato = estadoPrintCartao();
  estadoExato.cfg = { comprasCartaoNaFatura: false, regrasCategoriaEstabelecimento: {} };
  estadoExato.fixas = [
    { id: 'neon', nome: 'Fatura NEON', tipo: 'Cartão', valor: 1000, dia: 8, startMonth: '2026-11', limite: 3000 },
    { id: 'afinz', nome: 'Fatura Afinz', tipo: 'Cartão', valor: 900, dia: 11, startMonth: '2026-11', limite: 1500 },
    { id: 'mpv', nome: 'Fatura Mercado Pago (Vanny)', tipo: 'Cartão', valor: 800, dia: 7, startMonth: '2026-11' }
  ];
  estadoExato.meses['2026-12'].salarios = { eu: 2000, esp: 2000 };
  estadoExato.meses['2026-12'].pessoais = [];
  estadoExato.meses['2026-12'].faturas = {
    neon: { total: 1000, itens: [
      { data: '2026-12-02', desc: 'ASSAI ATACADISTA PETROLINA', valor: 300, categoria: 'Outros' },
      { data: '2026-12-03', desc: 'EBN*ASSAI ATACADISTA - LOJA 01 PETROLINA', valor: 200 },
      { data: '2026-12-04', desc: 'IFD*RESTAURANTE SABOR', valor: 80 },
      { data: '2026-12-05', desc: '99FOOD BEBELU SANDU CHES', valor: 60 },
      { data: '2026-12-06', desc: '99FOOD BEBELU SANDU CHES', valor: 40 },
      { data: '2026-12-07', desc: 'Apple.com/bill', valor: 15 },
      { data: '2026-12-08', desc: 'Apple.com/bill', valor: 15 },
      { data: '2026-12-09', desc: 'Credito/estorno Na Fatura', valor: 500, categoria: 'Crédito e estorno' },
      { data: '2026-12-10', desc: 'Ajuste informado na importação', valor: -50, categoria: 'Ajuste da fatura', ajusteDivergencia: 'outro' },
      { data: '2026-12-11', desc: 'MP', valor: 70 },
      { data: '2026-12-12', desc: 'MP', valor: 70 },
      { data: '2026-12-13', desc: 'MP', valor: 70 },
      { data: '2026-12-14', desc: 'LOJA DESCONHECIDA XYZ', valor: 90, categoria: 'Outros' }
    ] },
    afinz: { total: 900, itens: [
      { data: '2026-12-02', desc: 'ASSAÍ ATACADISTA PETROLINA', valor: 100 },
      { data: '2026-12-03', desc: 'PG *SHOPEE', valor: 120 },
      { data: '2026-12-04', desc: 'BESTLASER ()', valor: 121.45 },
      { data: '2026-12-05', desc: 'BESTLASER ()', valor: 121.45 },
      { data: '2026-12-06', desc: 'PAGUE MENOS PETROLINA', valor: 50 },
      { data: '2026-12-07', desc: 'POSTO SHELL PETROLINA', valor: 150 },
      { data: '2026-12-08', desc: 'NETFLIX.COM', valor: 39.90 }
    ] },
    mpv: { total: 800, itens: [
      { data: '2026-12-02', desc: 'MERCADO * MERCADOLIVRE OSASCO BR', valor: 226.90 },
      { data: '2026-12-03', desc: 'SUPERMERCADO BOM PRECO', valor: 180 },
      { data: '2026-12-04', desc: 'PADARIA DO BAIRRO', valor: 30 },
      { data: '2026-12-05', desc: 'ACOUGUE CENTRAL', valor: 70 },
      { data: '2026-12-06', desc: 'PETZ PETSHOP', valor: 90 },
      { data: '2026-12-07', desc: 'RENNER LOJA 123', valor: 110 },
      { data: '2026-12-08', desc: 'LEROY MERLIN', valor: 130 }
    ] }
  };
  t.state = estadoExato; el('mes').value = '2026-12';
  t.setFiltroComprasCartao('cartaoId', ''); t.setFiltroComprasCartao('busca', '');
  t.setFiltroComprasCartao('categoria', ''); t.setFiltroComprasCartao('ordem', 'valor');
  t.render();
  const anExato = t.analiseCartoes('2026-12');
  const relExato = anExato.relatorio;
  perto(anExato.porCategoria['Alimentação (feira do mês)'], 880,
     'exato: feira soma Assai de todos os cartoes + supermercado/padaria/acougue');
  perto(anExato.porCategoria['Delivery'], 180, 'exato: iFood + 99Food em delivery, separado da feira');
  perto(anExato.porCategoria['Compras online'], 346.90, 'exato: Shopee + Mercado Livre online');
  perto(anExato.porCategoria['Beleza e cuidados'], 242.90, 'exato: Bestlaser em beleza');
  ok(!('Crédito e estorno' in anExato.porCategoria) && !('Ajuste da fatura' in anExato.porCategoria),
     'exato: credito/ajuste fora das categorias de gasto');
  perto(anExato.totalCreditos, 500, 'exato: credito separado abatendo');
  perto(anExato.totalAjustes, -50, 'exato: ajuste separado');
  ok(relExato.conferencia.fecha, 'exato: soma das categorias fecha com total de gastos');
  perto(relExato.conferencia.somaCategorias, relExato.totalGastos, 'exato: conferencia numerica exata');
  perto(relExato.totalLiquido, relExato.totalGastos - 550, 'exato: liquido = gastos - credito + ajuste');
  const catFeira = relExato.categorias.find(c => c.nome === 'Alimentação (feira do mês)');
  ok(catFeira && catFeira.porCartao.length === 3, 'exato: feira quebrada por cartao');
  perto(catFeira.porCartao.find(p => p.cartaoId === 'neon').total, 500, 'exato: feira no Neon');
  perto(catFeira.porCartao.find(p => p.cartaoId === 'afinz').total, 100, 'exato: feira na Afinz');
  perto(catFeira.porCartao.find(p => p.cartaoId === 'mpv').total, 280, 'exato: feira no Mercado Pago');
  const estabAssai = relExato.maioresEstabelecimentos[0];
  ok(estabAssai.nome === 'Assaí Atacadista' && estabAssai.qtd === 3 && Math.abs(estabAssai.total - 600) < 0.01,
     'exato: maior estabelecimento Assai nomeado com valor e vezes');
  ok(estabAssai.cartoes.length === 2, 'exato: Assai somando cartoes diferentes');
  ok(!anExato.recorrentes.some(r => /credito|estorno/i.test(r.nome)), 'recorrentes: sem credito/estorno');
  ok(!anExato.recorrentes.some(r => r.nome === 'MP'), 'recorrentes: MP generico nao vira recorrente');
  const recBest = anExato.recorrentes.find(r => r.nome === 'BestLaser');
  ok(recBest && recBest.qtd === 2 && recBest.categoria === 'Beleza e cuidados',
     'recorrentes: Bestlaser limpo e agrupado');
  const recApple = anExato.recorrentes.find(r => r.nome === 'Apple');
  ok(recApple && recApple.assinatura && recApple.qtd === 2, 'recorrentes: Apple assinatura conhecida');
  perto(relExato.semClassificacao.total, 0, 'provavel: MP + loja desconhecida saem de Outros');
  perto(relExato.provaveis.total, 300, 'provavel: MP generico + loja desconhecida somados a parte');
  ok(relExato.provaveis.estabelecimentos.some(e => e.nome.includes('Desconhecida')) &&
     relExato.provaveis.estabelecimentos.some(e => e.nome === 'Mercado Pago sem vendedor identificado'),
     'provavel: nomes listados para confirmar, nao escondidos');
  perto(relExato.totalExato + relExato.totalProvavel + relExato.totalSemPista, relExato.totalGastos,
     'provavel: exato + provavel + sem pista fecha o total');
  const ecoExato = t.analiseEconomia('2026-12');
  ok(ecoExato.dicas.some(d => d.titulo.includes('Alimentação (feira do mês)') && d.porque.includes('Assaí Atacadista')),
     'dicas: maior categoria cita Assai e valor real');
  ok(!ecoExato.dicas.some(d => /Atacar a maior categoria: Outros|Cortar .*Outros/.test(d.titulo + d.acao)),
     'dicas: nenhuma dica de corte baseada em Outros');
  ok(ecoExato.dicas.some(d => d.titulo.includes('Confirmar') && d.porque.includes('Desconhecida')),
     'dicas: provavel vira pedido de confirmacao nomeado');
  ok(!ecoExato.simulacoes.some(s => s.rotulo.includes('Outros')),
     'simulacoes: nenhuma baseada em Outros');
  const ecoHTMLExato = el('economiaConteudo').innerHTML;
  ok(ecoHTMLExato.includes('Em que gastaram — todos os cartões') &&
     ecoHTMLExato.includes('Assaí Atacadista') && ecoHTMLExato.includes('fecha exato') &&
     ecoHTMLExato.includes('Provável — confirma?') && ecoHTMLExato.includes('corrigirCategoriaEstabelecimento'),
     'economia tela: relatorio exato com conferencia e correcao');
  ok(ecoHTMLExato.includes('gerarRelatorioEconomiaPDF'), 'economia tela: botao PDF do relatorio');
  const cartoesHTMLExato = el('cartoesCategorias').innerHTML;
  ok(cartoesHTMLExato.includes('Relatório exato de todos os cartões') &&
     cartoesHTMLExato.includes('Crédito/estorno abatendo'),
     'cartoes tela: mesmo relatorio exato');
  ok(el('cartoesItensBody').innerHTML.includes('mostrarSeletorCategoria'),
     'cartoes lista: categoria corrigivel por estabelecimento (seletor lazy ao clicar)');
  const textoExato = t.textoEconomia('2026-12');
  ok(textoExato.includes('*RELATÓRIO EXATO — TODOS OS CARTÕES*') &&
     textoExato.includes('Assaí Atacadista') && textoExato.includes('Conferência:') &&
     textoExato.includes('Crédito/estorno abatendo') && textoExato.includes('Provável — confirma?'),
     'texto compartilhado: mesmo relatorio exato');
  sb.__textosCanvas.length = 0;
  await t.desenharImagemEconomia('2026-12');
  const imgExato = sb.__textosCanvas.join(' | ');
  ok(imgExato.includes('Categorias em todos os cartões') && imgExato.includes('Maiores estabelecimentos') &&
     imgExato.includes('Assaí Atacadista') && imgExato.includes('soma confere'),
     'imagem compartilhada: mesmo relatorio exato');
  const pdfExato = t.gerarRelatorioEconomiaPDF();
  ok(pdfExato.includes('Relatório exato de gastos em') && pdfExato.includes('Categorias somando todos os cartões') &&
     pdfExato.includes('Maiores estabelecimentos') && pdfExato.includes('Provável — confirma?') &&
     pdfExato.includes('Dicas a partir da classificação corrigida'),
     'PDF economia: mesmo relatorio exato');
  // Aprender categoria: corrige uma vez, vale retroativo e na proxima fatura
  const chaveDesconhecida = t.chaveEstabelecimento('LOJA DESCONHECIDA XYZ');
  eq(t.corrigirCategoriaEstabelecimento(encodeURIComponent(chaveDesconhecida), 'Casa e utilidades'), true,
     'aprender: correcao salva regra por estabelecimento');
  const anAprendido = t.analiseCartoes('2026-12');
  perto(anAprendido.porCategoria['Casa e utilidades'], 220,
     'aprender: retroativo soma Leroy + loja corrigida em todos os cartoes');
  perto(anAprendido.relatorio.provaveis.total, 210,
     'aprender: provavel cai apos correcao, sobra MP sem vendedor');
  perto(anAprendido.relatorio.semClassificacao.total, 0,
     'aprender: Outros continua zerado');
  eq(t.categoriaEfetivaItem({ desc: 'LOJA DESCONHECIDA XYZ PETROLINA', valor: 10 }), 'Casa e utilidades',
     'aprender: proxima importacao do mesmo estabelecimento ja entra certa');
  ok(t.state.cfg.regrasCategoriaEstabelecimento[chaveDesconhecida] &&
     t.state.cfg.regrasCategoriaEstabelecimento[chaveDesconhecida].categoria === 'Casa e utilidades' &&
     !!t.state.cfg.regrasCategoriaEstabelecimento[chaveDesconhecida].nomeOriginal,
     'aprender: regra salva nos dados dela com nome original (backup/nuvem)');
  // Previa: corrigir categoria antes de confirmar tambem aprende
  t.faturaPreview = { cartaoId: 'neon', mes: '2026-12', total: 45, vencimento: '2026-12-08', avisos: [],
    itens: [{ data: '2026-12-02', desc: 'LOJA NOVA ABC', valor: 45 }] };
  t.renderFaturaPreview();
  ok(el('faturaPreview').innerHTML.includes('faturaItemCategoria0') &&
     el('faturaPreview').innerHTML.includes('Provável — confirma?'),
     'previa: item sem classificacao pede correcao nomeada');
  eq(t.atualizarCategoriaPreviaFatura(0, 'Pets'), true, 'previa: corrigir categoria');
  ok(t.faturaPreview.itens[0].categoriaManual === true &&
     t.categoriaEfetivaItem({ desc: 'LOJA NOVA ABC', valor: 10 }) === 'Pets',
     'previa: categoria manual aprendida para o estabelecimento');
  t.faturaPreview = null; t.renderFaturaPreview();
  ok(!html.includes('transfere'), 'nenhuma tela/relatorio menciona transferencia entre elas (48)');

  console.log('\n[49] Outros real reduzido + tudo exato ou provável nomeado');
  const casosExatos49 = [
    ['Jim.com Animal Home Lt', 'Pets'], ['Pet e Aves', 'Pets'],
    ['Alanmotosofic', 'Transporte e combustível'],
    ['Alpargatas S.a.', 'Vestuário'], ['Big At Mg Thorra 11', 'Vestuário'],
    ['Elitecursos', 'Educação'], ['Dl 99 Ride', 'Transporte e combustível'],
    ['Dl Uberrides', 'Transporte e combustível'], ['99', 'Transporte e combustível'],
    ['Vital Farma Ltda', 'Saúde e farmácia'], ['Destak Embalagens Nutr', 'Casa e utilidades'],
    ['Dlapastapnz Santo Andre', 'Delivery'],
    ['Parcela Reorganizacao', 'Parcelamento de dívida'],
    ['MP *SHOPEE', 'Compras online'], ['MP *ASSAI ATACADISTA PETROLINA', 'Alimentação (feira do mês)']
  ];
  casosExatos49.forEach(([desc, esperado]) => {
    eq(t.categorizarGasto(desc), esperado, 'outros real exato: ' + desc);
    eq(t.confiancaCategoriaItem({ desc, valor: 10 }), 'exata', 'confianca exata: ' + desc);
  });
  // Falsos positivos das palavras novas
  eq(t.categorizarGasto('POSTO PETROBRAS'), 'Transporte e combustível', 'falso positivo: petrobras nao e pets');
  eq(t.categorizarGasto('CHAVES E FECHADURAS'), 'Outros', 'falso positivo: chaves nao e aves');
  ok(t.categorizarGasto('MOTOROLA STORE') !== 'Transporte e combustível', 'falso positivo: motorola nao e moto');
  eq(t.categorizarGasto('TORRADA DA ESQUINA'), 'Delivery', 'falso positivo: torrada e comida, nao Torra');
  eq(t.categorizarGasto('PASTAGEM VERDE'), 'Outros', 'falso positivo: pastagem nao e pasta');
  // Prováveis nomeados, sem inventar certeza
  const casosProvaveis49 = [
    ['Llpacprogram', 'Educação'], ['Vanderson Hugo', 'Pagamento a pessoa/serviço'],
    ['Jorgebatistac', 'Pagamento a pessoa/serviço'], ['Camila Naiane', 'Pagamento a pessoa/serviço'],
    ['Zp Carina Venancio', 'Pagamento a pessoa/serviço'], ['Campineira do Val', 'Pagamento a pessoa/serviço'],
    ['Stb Multidez', 'Contas e serviços'],
    ['MP', 'Compra via Mercado Pago sem vendedor na fatura']
  ];
  casosProvaveis49.forEach(([desc, esperado]) => {
    eq(t.categoriaEfetivaItem({ desc, valor: 10 }), esperado, 'provavel nomeado: ' + desc);
    eq(t.confiancaCategoriaItem({ desc, valor: 10 }), 'provavel', 'confianca provavel: ' + desc);
  });
  eq(t.limparDescricaoFatura('MP').nome, 'Mercado Pago sem vendedor identificado',
     'MP sem vendedor nomeado sem inventar loja');
  eq(t.limparDescricaoFatura('MP *SHOPEE').nome, 'Shopee',
     'MP com vendedor apos prefixo extrai vendedor');
  eq(t.naturezaItemFatura({ desc: 'Parcela Reorganizacao', valor: 252.98 }), 'parcelamento',
     'reorganizacao fora do consumo');
  // Queda do Outros real conferido: R$ 2.103,38
  const removidoExato49 = 195.46 + 140 + 116.25 + 69.98 + 34.99 + 56.49 + 34.40 + 32.91 + 17.10
    + 23.95 + 27.50 + 36.99 + 252.98;
  perto(removidoExato49, 1039.00, 'outros real: lista exata remove 1039,00');
  perto(2103.38 - removidoExato49, 1064.38, 'outros real: restaria 1064,38 antes do provavel');
  perto(2103.38 - removidoExato49 - 734.99 - 55.29, 274.10,
     'outros real: MP provavel + Llpacprogram provavel deixam no maximo 274,10 (pessoas e nao listados)');

  const estado49 = estadoPrintCartao();
  estado49.cfg = { comprasCartaoNaFatura: false, regrasCategoriaEstabelecimento: {} };
  estado49.fixas = [
    { id: 'neon', nome: 'Fatura NEON', tipo: 'Cartão', valor: 1000, dia: 8, startMonth: '2026-11' },
    { id: 'santander', nome: 'Fatura Santander', tipo: 'Cartão', valor: 252.98, dia: 10, startMonth: '2026-11' },
    { id: 'mpv', nome: 'Fatura Mercado Pago (Vanny)', tipo: 'Cartão', valor: 734.99, dia: 7, startMonth: '2026-11' }
  ];
  estado49.meses['2026-12'].pessoais = [];
  estado49.meses['2026-12'].faturas = {
    neon: { total: 1000, itens: [
      { data: '2026-12-02', desc: 'Jim.com Animal Home Lt', valor: 195.46 },
      { data: '2026-12-03', desc: 'Pet e Aves', valor: 140 },
      { data: '2026-12-04', desc: 'Alanmotosofic', valor: 116.25 },
      { data: '2026-12-05', desc: 'Vanderson Hugo', valor: 50 },
      { data: '2026-12-06', desc: 'Camila Naiane', valor: 40 },
      { data: '2026-12-07', desc: 'Llpacprogram', valor: 55.29 },
      { data: '2026-12-08', desc: 'ASSAI ATACADISTA PETROLINA', valor: 300 }
    ] },
    santander: { total: 252.98, itens: [
      { data: '2026-12-10', desc: 'Parcela Reorganizacao', valor: 252.98 }
    ] },
    mpv: { total: 734.99, itens: Array.from({ length: 12 }, (_, i) => ({
      data: '2026-12-' + String(i + 1).padStart(2, '0'), desc: 'MP',
      valor: i === 11 ? 61.24 : 61.25 })) }
  };
  t.state = estado49; el('mes').value = '2026-12'; t.render();
  const an49 = t.analiseCartoes('2026-12');
  const rel49 = an49.relatorio;
  perto(an49.porCategoria['Pets'], 335.46, '49: pets exato soma Jim + Pet e Aves');
  perto(an49.porCategoria['Pagamento a pessoa/serviço'], 90, '49: pessoas provaveis nomeadas');
  perto(an49.porCategoria['Compra via Mercado Pago sem vendedor na fatura'], 734.99,
     '49: MP provavel sem inventar loja');
  perto(rel49.totalParcelamentos, 252.98, '49: parcelamento separado');
  ok(!('Parcelamento de dívida' in an49.porCategoria), '49: parcelamento fora das categorias de consumo');
  perto(rel49.totalLiquido, rel49.totalGastos + 252.98, '49: liquido inclui parcelamento');
  perto(rel49.semClassificacao.total, 0, '49: Outros zerado com provavel nomeado');
  perto(rel49.totalExato + rel49.totalProvavel, rel49.totalGastos, '49: exato + provavel fecha');
  ok(rel49.provaveis.estabelecimentos.some(e => e.nome === 'Mercado Pago sem vendedor identificado' && e.qtd === 12),
     '49: MP agrupado nomeado 12x no provavel');
  ok(!an49.recorrentes.some(r => r.chave === 'mp-sem-vendedor' || r.nome.includes('sem vendedor')), '49: MP nao vira recorrente');
  const html49 = t.relatorioCartoesExatoHTML(rel49);
  ok(html49.includes('Provável — confirma?') && html49.includes('na fatura: MP') &&
     html49.includes('Confirmar') && html49.includes('Parcelamento/reorganização de dívida') &&
     html49.includes('Exato:') && html49.includes('Vanderson Hugo'),
     '49: tela mostra provavel, original, confirmar e split');
  // Confirmar pessoa aprende; confirmar MP vale só naquela compra
  const chavePessoa49 = t.chaveEstabelecimento('Vanderson Hugo');
  eq(t.corrigirCategoriaEstabelecimento(encodeURIComponent(chavePessoa49), 'Pagamento a pessoa/serviço'), true,
     '49: confirmar pessoa aprende regra');
  eq(t.confiancaCategoriaItem({ desc: 'Vanderson Hugo', valor: 10 }), 'exata',
     '49: pessoa confirmada vira exata');
  eq(t.corrigirCategoriaItemFatura('2026-12', 'mpv', 0, 'Compras online'), true,
     '49: confirmar MP so nesta compra');
  const an49b = t.analiseCartoes('2026-12');
  perto(an49b.porCategoria['Compras online'], 61.25, '49: uma compra MP confirmada');
  perto(an49b.relatorio.provaveis.total, rel49.provaveis.total - 50 - 61.25,
     '49: provavel cai pessoa + uma MP, resto continua provavel');
  ok(!html.includes('transfere'), 'nenhuma tela/relatorio menciona transferencia entre elas (49)');

  console.log('\n[50] Onde economizar direto e sem poluição');
  const eco50 = el('economiaConteudo').innerHTML;
  ok(eco50.includes('rel-cat-barra') && eco50.includes('rel-detalhe'),
     'redesign: categorias com barra e detalhe expansivel');
  ok(!eco50.includes('Maiores categorias'),
     'redesign: sem duplicar categorias em dois cards');
  ok(eco50.includes('eco-cols-2'), 'redesign: analise em duas colunas sem buraco');
  ok(html.includes('.rel-cat-barra{') && html.includes('details.sem-classificacao.rel-confirmar'),
     'redesign: css da barra e do confirmar expansivel');
  ok(!html.includes('transfere'), 'nenhuma tela/relatorio menciona transferencia entre elas (50)');

  console.log('\n[51] Onde economizar: onde errou, plano mês que vem, meses seguintes');
  const estado51 = estadoPrintCartao();
  estado51.cfg = { comprasCartaoNaFatura: false, regrasCategoriaEstabelecimento: {} };
  estado51.fixas = [
    { id: 'neon', nome: 'Fatura NEON', tipo: 'Cartão', valor: 1500, dia: 8, startMonth: '2026-11', limite: 3000 },
    { id: 'energia', nome: 'Energia', tipo: 'Conta', valor: 400, dia: 20, startMonth: '2026-11' },
    { id: 'geladeira', nome: 'Geladeira', tipo: 'Conta', valor: 200, dia: 15, startMonth: '2026-10', frequencia: 'parcelada', parcelasMeses: 5, endMonth: '2027-02' },
    { id: 'jota', nome: 'Jota Nunes', tipo: 'Conta', valor: 1200, dia: 10, startMonth: '2026-12', frequencia: 'anual' }
  ];
  estado51.meses['2026-12'].salarios = { eu: 3000, esp: 4000 };
  estado51.meses['2026-12'].pessoais = [];
  estado51.meses['2026-12'].faturas = { neon: { total: 1500, itens: [
    { data: '2026-12-02', desc: 'ASSAI ATACADISTA PETROLINA', valor: 600 },
    { data: '2026-12-03', desc: 'IFD*RESTAURANTE SABOR', valor: 200 },
    { data: '2026-12-04', desc: 'NETFLIX.COM', valor: 40 },
    { data: '2026-12-05', desc: 'SPOTIFY', valor: 22 },
    { data: '2026-12-06', desc: 'PG *SHOPEE', valor: 300 },
    { data: '2026-12-07', desc: 'JUROS DA FATURA', valor: 50 },
    { data: '2026-12-08', desc: 'LOJA DE ROUPAS XYZ', valor: 100, parcelaAtual: 3, parcelaTotal: 5 }
  ] } };
  t.state = estado51; el('mes').value = '2026-12'; t.render();
  const an51 = t.analiseEconomia('2026-12');
  const foco51 = an51.foco;
  ok(foco51.ondeErrou.length >= 5, 'foco: onde errou lista os maiores gastos');
  ok(foco51.ondeErrou[0].valor >= foco51.ondeErrou[1].valor, 'foco: onde errou ordenado por valor');
  ok(foco51.ondeErrou.some(e => e.chave === 'feira' && Math.abs(e.valor - 600) < 0.01 && e.detalhe.includes('Assaí')),
     'foco: feira nomeada com Assai e valor');
  ok(foco51.ondeErrou.some(e => e.chave === 'juros' && e.como.includes('vencimento')),
     'foco: juros com como baixar');
  ok(foco51.ondeErrou.some(e => e.chave === 'delivery' && e.como.includes('Teto')),
     'foco: delivery com teto');
  const plano51 = foco51.planoProximoMes;
  eq(plano51.mes, '2027-01', 'plano: mes que vem e janeiro/2027');
  ok(plano51.tetos.some(x => x.titulo.includes('Feira: teto de') && x.titulo.includes('/semana')),
     'plano: teto semanal da feira concreto');
  ok(plano51.tetos.some(x => x.titulo.includes('Delivery: teto de')), 'plano: teto mensal delivery');
  ok(plano51.tetos.some(x => x.titulo.includes('Assinaturas') && x.detalhe.includes('Netflix')),
     'plano: assinaturas nomeadas para cancelar');
  ok(plano51.tetos.some(x => x.titulo.includes('Compras online')), 'plano: pausa compras online');
  perto(plano51.economiaPrevista, plano51.tetos.reduce((s, x) => s + x.economia, 0),
     'plano: economia prevista soma os tetos');
  perto(plano51.economiaPrevista, 600 * 0.15 + 200 * 0.3 + 62 * 0.5 + 300 * 0.2 + 50,
     'plano: economia prevista numerica (feira+delivery+assinaturas+online+juros)');
  perto(plano51.totalContas, 400 + 200 + 62 + 100,
     'plano: janeiro so conhecido (energia+geladeira+assinaturas+parcela), sem repetir fatura de dezembro');
  perto(plano51.comPlano, plano51.totalContas - plano51.economiaPrevista,
     'plano: com plano viria economia mais baixo');
  const seg51 = foco51.mesesSeguintes;
  ok(seg51.liberacoes.some(l => Math.abs(l.valor - 100) < 0.01 && l.liberaEm === '2027-03'),
     'seguintes: parcela cartao 3/5 libera em marco/2027');
  ok(seg51.liberacoes.some(l => l.nome === 'Geladeira' && l.liberaEm === '2027-03'),
     'seguintes: conta parcelada libera apos ultima parcela');
  ok(seg51.anuais.some(a => a.nome === 'Jota Nunes' && a.caiEm === '2027-12' && Math.abs(a.provisionarPorMes - 100) < 0.01),
     'seguintes: anual provisionar por mes');
  eq(seg51.trajetoria.length, 6, 'seguintes: trajetoria de 6 meses');
  perto(seg51.trajetoria[0].parcelasSaindo, 300, 'seguintes: janeiro ainda sai cartao+geladeira');
  perto(seg51.trajetoria[2].liberadoAcumulado, 300, 'seguintes: marco libera os dois');
  perto(seg51.trajetoria[2].alivioTotal, 300 + plano51.economiaPrevista,
     'seguintes: alivio = liberado + tetos mantidos');
  const html51 = el('economiaConteudo').innerHTML;
  const i1 = html51.indexOf('Onde deu errado este mês');
  const i2 = html51.indexOf('Plano pro mês que vem');
  const i3 = html51.indexOf('Meses seguintes');
  const i4 = html51.indexOf('Dicas para vocês');
  const i5 = html51.indexOf('Em que gastaram — todos os cartões');
  ok(i1 > 0 && i1 < i2 && i2 < i3 && i3 < i4 && i4 < i5,
     'tela: ordem 1 onde errou, 2 plano, 3 seguintes, 4 dicas, relatorio depois');
  ok(html51.includes('Economia prevista (simulação)') && html51.includes('mais baixo') &&
     html51.includes('Trajetória dos próximos 6 meses') && html51.includes('Detalhe completo'),
     'tela: economia prevista, trajetoria e detalhe expansivel');
  const texto51 = t.textoEconomia('2026-12');
  ok(texto51.includes('*1. ONDE DEU ERRADO ESTE MÊS*') &&
     texto51.includes('*2. PLANO PRO MÊS QUE VEM') &&
     texto51.includes('*3. MESES SEGUINTES*') &&
     texto51.includes('Economia prevista'),
     'texto: mesmo foco 1-2-3 compartilhado');
  ok(!html.includes('transfere'), 'nenhuma tela/relatorio menciona transferencia entre elas (51)');

  console.log('\n[52] Editar classificação aprovada errada e desfazer');
  const estado52 = estadoPrintCartao();
  estado52.cfg = { comprasCartaoNaFatura: false, regrasCategoriaEstabelecimento: {} };
  estado52.fixas = [
    { id: 'neon', nome: 'Fatura NEON', tipo: 'Cartão', valor: 300, dia: 8, startMonth: '2026-11', limite: 3000 },
    { id: 'afinz', nome: 'Fatura Afinz', tipo: 'Cartão', valor: 200, dia: 11, startMonth: '2026-11', limite: 1500 }
  ];
  estado52.meses['2026-12'].faturas = {
    neon: { total: 300, itens: [
      { data: '2026-12-02', desc: 'VANDERSON HUGO FO', valor: 120 },
      { data: '2026-12-03', desc: 'MP', valor: 50 }
    ] },
    afinz: { total: 200, itens: [
      { data: '2026-12-04', desc: 'VANDERSON HUGO FO', valor: 80 },
      { data: '2026-12-05', desc: 'ASSAI ATACADISTA PETROLINA', valor: 100 }
    ] }
  };
  estado52.meses['2026-12'].pagamentos = { neon: [{ valor: 100, quem: 'Vanny', data: '2026-12-10' }] };
  t.state = estado52; el('mes').value = '2026-12'; t.render();
  const chave52 = t.chaveEstabelecimento('VANDERSON HUGO FO');
  // Aprovou errado (provável pessoa -> confirmou como Vestuário)
  eq(t.corrigirCategoriaEstabelecimento(encodeURIComponent(chave52), 'Vestuário', encodeURIComponent('VANDERSON HUGO FO')), true,
     'editar: aprovar errado grava regra');
  let an52 = t.analiseCartoes('2026-12');
  perto(an52.porCategoria['Vestuário'], 200, 'editar: errado vale retroativo nos dois cartoes');
  // Editar depois para a certa
  eq(t.corrigirCategoriaEstabelecimento(encodeURIComponent(chave52), 'Pagamento a pessoa/serviço', encodeURIComponent('VANDERSON HUGO FO')), true,
     'editar: trocar categoria depois de aprovado');
  an52 = t.analiseCartoes('2026-12');
  perto(an52.porCategoria['Pagamento a pessoa/serviço'], 200, 'editar: nova categoria retroativa todos cartoes');
  ok(!an52.porCategoria['Vestuário'], 'editar: categoria errada some do relatorio');
  eq(t.categoriaEfetivaItem({ desc: 'VANDERSON HUGO FO', valor: 10 }), 'Pagamento a pessoa/serviço',
     'editar: proxima fatura ja entra na categoria editada');
  // Lista de regras visível/editável
  const lista52 = t.listaRegrasCategoriaAprendidas();
  ok(lista52.length === 1 && lista52[0].nomeOriginal === 'VANDERSON HUGO FO' &&
     lista52[0].categoria === 'Pagamento a pessoa/serviço', 'regras: lista com nome original e categoria atual');
  const regrasHTML52 = t.regrasCategoriaAprendidasHTML();
  ok(regrasHTML52.includes('VANDERSON HUGO FO') && regrasHTML52.includes('Editar categoria:') &&
     regrasHTML52.includes('Apagar regra / desfazer') && regrasHTML52.includes('corrigirCategoriaEstabelecimento'),
     'regras: tela permite editar e apagar');
  ok(html.includes('Classificações confirmadas por vocês') && html.includes('cfgRegrasCategoria'),
     'regras: secao em Configuracoes');
  t.renderConfig(true);
  ok(el('cfgRegrasCategoria').innerHTML.includes('VANDERSON HUGO FO'),
     'regras: renderConfig preenche a lista');
  // Seletor no relatório (maiores estabelecimentos) e desfazer visível
  const relHTML52 = t.relatorioCartoesExatoHTML(an52.relatorio);
  ok(relHTML52.includes('Editar categoria:') && relHTML52.includes('Desfazer confirmação'),
     'relatorio: editar e desfazer direto nos maiores estabelecimentos');
  const sel52 = t.seletorCategoriaGastoHTML({ desc: 'ASSAI ATACADISTA PETROLINA', valor: 100, categoria: 'Alimentação (feira do mês)' });
  ok(sel52.includes('Editar categoria:') && sel52.includes('corrigirCategoriaEstabelecimento'),
     'editar: item exato do dicionario tambem editavel');
  // Desfazer: volta ao provável, compra e pagamento intactos
  eq(t.apagarRegraCategoriaEstabelecimento(encodeURIComponent(chave52)), true, 'desfazer: apaga regra');
  eq(t.listaRegrasCategoriaAprendidas().length, 0, 'desfazer: lista de regras vazia');
  eq(t.confiancaCategoriaItem({ desc: 'VANDERSON HUGO FO', valor: 10 }), 'provavel',
     'desfazer: volta ao provavel automatico');
  an52 = t.analiseCartoes('2026-12');
  perto(an52.relatorio.provaveis.total, 250, 'desfazer: provavel volta (200 pessoa + 50 MP)');
  eq(estado52.meses['2026-12'].faturas.neon.itens.length, 2, 'desfazer: compra intacta');
  perto(estado52.meses['2026-12'].pagamentos.neon[0].valor, 100, 'desfazer: pagamento intacto');
  // MP: confirmar errado, editar, desfazer só aquela compra
  eq(t.corrigirCategoriaItemFatura('2026-12', 'neon', 1, 'Vestuário'), true, 'mp: confirmar errado');
  eq(t.corrigirCategoriaItemFatura('2026-12', 'neon', 1, 'Compras online'), true, 'mp: editar depois');
  perto(t.analiseCartoes('2026-12').porCategoria['Compras online'], 50, 'mp: edicao vale na compra');
  eq(t.desfazerConfirmacaoCategoriaItemFatura('2026-12', 'neon', 1), true, 'mp: desfazer confirmacao');
  eq(estado52.meses['2026-12'].faturas.neon.itens[1].categoriaManual, false, 'mp: manual limpo');
  eq(t.confiancaCategoriaItem(estado52.meses['2026-12'].faturas.neon.itens[1]), 'provavel',
     'mp: volta ao provavel sem vendedor');
  eq(estado52.meses['2026-12'].faturas.neon.itens[1].valor, 50, 'mp: compra intacta apos desfazer');
  ok(!html.includes('transfere'), 'nenhuma tela/relatorio menciona transferencia entre elas (52)');



  console.log('\n[53] Sendas = Assaí Atacadista (alias da razão social)');
  const formasSendas = [
    'SENDAS DISTRIBUIDORA',
    'SENDAS',
    'SENDAS DISTRIBUIDORA PETROLINA BR',
    'SENDAS DISTRIBUIDORA S.A. - LOJA 01 PETROLINA PE',
    'EBN*SENDAS DISTRIBUIDORA',
    'MP *SENDAS DISTRIBUIDORA PETROLINA',
    'PG *SENDAS LOJA 2496 PETROLINA BR Físico - 9623 -',
    'Sendas Distribuidora - Virtual - 5697 -'
  ];
  formasSendas.forEach(desc => {
    eq(t.categorizarGasto(desc), 'Alimentação (feira do mês)',
       'sendas: feira do mes em "' + desc + '"');
    eq(t.limparDescricaoFatura(desc).nome, 'Assaí Atacadista (Sendas)',
       'sendas: exibido como Assai (Sendas) em "' + desc + '"');
    eq(t.limparDescricaoFatura(desc).original, desc,
       'sendas: descricao original preservada em "' + desc + '"');
    eq(t.chaveEstabelecimento(desc), 'assai atacadista',
       'sendas: mesma chave do Assai em "' + desc + '"');
    eq(t.confiancaCategoriaItem({ desc, valor: 10 }), 'exata',
       'sendas: classificacao exata em "' + desc + '"');
  });
  eq(t.chaveEstabelecimento('SENDAS DISTRIBUIDORA'), t.chaveEstabelecimento('ASSAI ATACADISTA PETROLINA'),
     'sendas: chave identica a do Assai');
  // Categoria manual dela prevalece sobre o alias automático.
  eq(t.categoriaEfetivaItem({ desc: 'SENDAS DISTRIBUIDORA PETROLINA', valor: 10, categoria: 'Lazer', categoriaManual: true }),
     'Lazer', 'sendas: categoria manual nao e apagada pelo alias');
  eq(t.categoriaEfetivaItem({ desc: 'SENDAS DISTRIBUIDORA PETROLINA', valor: 10, categoria: 'Outros' }),
     'Alimentação (feira do mês)', 'sendas: Outros antigo reclassifica retroativo');
  // Retroativo em todos os cartões, somando com o Assaí no mesmo estabelecimento.
  const estado53 = estadoPrintCartao();
  estado53.cfg = { comprasCartaoNaFatura: false, regrasCategoriaEstabelecimento: {} };
  estado53.fixas = [
    { id: 'neon', nome: 'Fatura NEON', tipo: 'Cartão', valor: 300, dia: 8, startMonth: '2026-11', limite: 3000 },
    { id: 'afinz', nome: 'Fatura Afinz', tipo: 'Cartão', valor: 300, dia: 11, startMonth: '2026-11', limite: 1500 }
  ];
  estado53.meses['2026-12'].pessoais = [];
  estado53.meses['2026-12'].faturas = {
    neon: { total: 300, itens: [
      { data: '2026-12-02', desc: 'SENDAS DISTRIBUIDORA PETROLINA BR', valor: 300, categoria: 'Outros' }
    ] },
    afinz: { total: 300, itens: [
      { data: '2026-12-03', desc: 'ASSAI ATACADISTA PETROLINA', valor: 200 },
      { data: '2026-12-04', desc: 'EBN*SENDAS DISTRIBUIDORA - LOJA 01', valor: 100 }
    ] }
  };
  t.state = estado53; el('mes').value = '2026-12'; t.render();
  const an53 = t.analiseCartoes('2026-12');
  perto(an53.porCategoria['Alimentação (feira do mês)'], 600,
     'sendas: feira soma Sendas + Assai de todos os cartoes');
  ok(!an53.porCategoria['Outros'], 'sendas: nada sobra em Outros');
  const estab53 = an53.relatorio.maioresEstabelecimentos[0];
  ok(estab53 && estab53.nome.includes('Assaí Atacadista') && estab53.qtd === 3 &&
     Math.abs(estab53.total - 600) < 0.01 && estab53.cartoes.length === 2,
     'sendas: um so estabelecimento Assai, 3 compras, 2 cartoes');
  ok(an53.recorrentes.some(r => r.nome.includes('Assaí Atacadista') && r.qtd === 3),
     'sendas: recorrentes agrupam Sendas com Assai');
  ok(!html.includes('transfere'), 'nenhuma tela/relatorio menciona transferencia entre elas (53)');


  console.log('\n[54] Compras em tempo real: fatura em formação e conciliação');
  const estado54 = () => ({
    cfg: { comprasCartaoNaFatura: false, regrasCategoriaEstabelecimento: {} },
    fixas: [
      { id: 'digio', nome: 'Fatura Digio', tipo: 'Cartão', valor: 999, dia: 11, startMonth: '2026-11', limite: 2000 },
      { id: 'mpv', nome: 'Fatura Mercado Pago (Vanny)', tipo: 'Cartão', valor: 888, dia: 7, startMonth: '2026-11', limite: 2000 },
      { id: 'energia', nome: 'Energia', tipo: 'Conta', valor: 400, dia: 20, startMonth: '2026-11' }
    ],
    dividas: [], metas: [], emprestimos: [], terceiros: [], comprasCartao: [],
    meses: { '2026-12': { salarios: { eu: 3000, esp: 4000 }, extras: [], ifood: [], outros: [], pessoais: [],
      fixasPago: {}, adiadas: {}, puladas: {}, vencimentos: {}, valoresFixos: {}, ocultas: {}, faturas: {} } }
  });
  t.state = estado54(); el('mes').value = '2026-12'; t.render();
  // Virada de mês sem falsa projeção: cartão começa do zero
  perto(t.getValorFixa(fixa('digio'), t.getMes('2026-12'), '2026-12'), 0,
     'tempo real: fatura anterior nao vira previsao (comeca do zero)');
  perto(t.getValorFixa(fixa('energia'), t.getMes('2026-12'), '2026-12'), 400,
     'tempo real: conta recorrente continua com valor dela');
  // Lançar feira no Digio conforme compra
  const compraFeira = t.adicionarCompraCartao({ cartaoId: 'digio', desc: 'Assaí Atacadista',
    valorTotal: 312.40, data: '2026-12-10', quem: 'Casal' }).compra;
  ok(compraFeira && compraFeira.categoria === 'Alimentação (feira do mês)',
     'tempo real: categoria sugerida feira pelo nome');
  perto(t.resumoFaturaEmFormacao('digio', '2026-12').total, 312.40,
     'tempo real: acumulado da fatura em formacao');
  perto(t.getValorFixa(fixa('digio'), t.getMes('2026-12'), '2026-12'), 312.40,
     'tempo real: acumulado alimenta a previsao do cartao');
  perto(t.analiseCartoes('2026-12').porCategoria['Alimentação (feira do mês)'], 312.40,
     'tempo real: entra classificado na analise/Onde economizar');
  t.renderCartoes('2026-12');
  ok(el('faturaFormacao').innerHTML.includes('acumulado lançado') &&
     el('faturaFormacao').innerHTML.includes('Assaí Atacadista') &&
     el('faturaFormacao').innerHTML.includes('Lançar compra neste cartão'),
     'tempo real: tela da fatura em formacao com compra e botao');
  ok(html.includes('Fatura em formação — compras em tempo real') &&
     html.includes('abrirModalCompraCartao()') && html.includes('Cada mês começa do zero'),
     'tempo real: card e botao rapido na pagina Cartoes');
  // Editar e excluir
  t.editarCompraCartao(compraFeira.id, { valorTotal: 300 });
  perto(t.resumoFaturaEmFormacao('digio', '2026-12').total, 300,
     'tempo real: editar recalcula acumulado');
  t.editarCompraCartao(compraFeira.id, { valorTotal: 312.40 });
  const compraTemp = t.adicionarCompraCartao({ cartaoId: 'digio', desc: 'Loja X',
    valorTotal: 50, data: '2026-12-11' }).compra;
  eq(t.excluirCompraCartao(compraTemp.id), true, 'tempo real: excluir compra');
  perto(t.resumoFaturaEmFormacao('digio', '2026-12').total, 312.40,
     'tempo real: exclusao sai do acumulado');
  // Parcelada projeta meses seguintes, cada mês do zero + parcela conhecida
  const compraParc = t.adicionarCompraCartao({ cartaoId: 'digio', desc: 'Geladeira loja',
    valorTotal: 900, data: '2026-12-12', parcelas: 3, categoria: 'Casa e utilidades', categoriaManual: true }).compra;
  perto(t.resumoFaturaEmFormacao('digio', '2026-12').total, 612.40,
     'tempo real: dezembro soma feira + 1a parcela');
  perto(t.resumoFaturaEmFormacao('digio', '2027-01').total, 300,
     'tempo real: janeiro so a parcela conhecida, sem repetir dezembro');
  perto(t.getValorFixa(fixa('digio'), t.getMes('2027-01'), '2027-01'), 300,
     'tempo real: previsao de janeiro = parcela conhecida');
  perto(t.getValorFixa(fixa('digio'), t.getMes('2027-03'), '2027-03'), 0,
     'tempo real: marco volta a zero apos ultima parcela');
  perto(t.analiseCartoes('2027-01').totalGastos, 300,
     'tempo real: parcela futura entra na analise do mes dela');
  // verificarRecorrencia não copia valor de cartão
  t.state.meses['2026-12'].valoresFixos.digio = 612.40;
  t.verificarRecorrencia('2027-01');
  eq(t.getMes('2027-01').valoresFixos.digio, undefined,
     'virada de mes: recorrencia nao copia valor da fatura anterior');
  delete t.state.meses['2026-12'].valoresFixos.digio;
  // Conciliação: casa feira + parcela, MP ganha nome, sem correspondente avisa
  const compraMP = t.adicionarCompraCartao({ cartaoId: 'mpv', desc: 'Papelaria Central',
    valorTotal: 80, data: '2026-12-09', categoria: 'Educação', categoriaManual: true }).compra;
  const compraOrfa = t.adicionarCompraCartao({ cartaoId: 'digio', desc: 'Compra que nao veio',
    valorTotal: 45, data: '2026-12-13' }).compra;
  const itensFaturaDigio = [
    { data: '2026-12-10', desc: 'ASSAI ATACADISTA PETROLINA BR', valor: 312.40 },
    { data: '2026-12-12', desc: 'GELADEIRA LOJA PARC 01/03', valor: 300, parcelaAtual: 1, parcelaTotal: 3 },
    { data: '2026-12-14', desc: 'NETFLIX.COM', valor: 39.90 }
  ];
  const concSim = t.conciliarComprasCartaoComFatura('digio', '2026-12', itensFaturaDigio, { simular: true });
  eq(concSim.confirmadas.length, 2, 'conciliacao: feira e parcela casam na simulacao');
  eq(concSim.semCorrespondente.length, 1, 'conciliacao: orfa sem correspondente na simulacao');
  eq(concSim.itensNovos, 1, 'conciliacao: item da fatura sem lancamento entra (Netflix)');
  eq(compraFeira.ocorrencias['2026-12'], undefined, 'conciliacao: simulacao nao altera nada');
  const conc = t.conciliarComprasCartaoComFatura('digio', '2026-12', itensFaturaDigio);
  eq(conc.confirmadas.length, 2, 'conciliacao: duas confirmadas sem duplicar');
  eq(compraFeira.ocorrencias['2026-12'].status, 'confirmada', 'conciliacao: feira confirmada');
  eq(compraOrfa.ocorrencias['2026-12'].status, 'sem-correspondente',
     'conciliacao: orfa avisada para decidir');
  t.state.meses['2026-12'].faturas.digio = { total: 652.30, itens: itensFaturaDigio };
  t.state.meses['2026-12'].valoresFixos.digio = 652.30;
  const anConc = t.analiseCartoes('2026-12');
  perto(anConc.totalGastos, 652.30 + 45 + 80,
     'conciliacao: analise sem duplicar confirmadas (fatura + orfa + MP lancada)');
  perto(t.getValorFixa(fixa('digio'), t.getMes('2026-12'), '2026-12'), 652.30,
     'conciliacao: com fatura oficial vale o total dela, nao soma acumulado');
  // Decidir manter/remover a órfã
  eq(t.decidirCompraSemCorrespondente(compraOrfa.id, '2026-12', false), true,
     'conciliacao: remover orfa');
  perto(t.analiseCartoes('2026-12').totalGastos, 652.30 + 80,
     'conciliacao: removida sai da analise, fatura intacta');
  // MP sem vendedor casa pelo valor/data e ganha o nome dado
  const itensMP = [{ data: '2026-12-09', desc: 'MP', valor: 80 }];
  const concMP = t.conciliarComprasCartaoComFatura('mpv', '2026-12', itensMP);
  eq(concMP.confirmadas.length, 1, 'mp: casa pelo valor e data');
  eq(itensMP[0].nomeManual, 'Papelaria Central', 'mp: ganha o nome que elas deram');
  eq(itensMP[0].categoria, 'Educação', 'mp: ganha a categoria lancada');
  t.state.meses['2026-12'].faturas.mpv = { total: 80, itens: itensMP };
  perto(t.analiseCartoes('2026-12').porCategoria['Educação'], 80,
     'mp: analise usa nome/categoria lancados, sem duplicar');
  // Parcelada conciliada não duplica nos meses seguintes
  perto(t.resumoFaturaEmFormacao('digio', '2027-01').total, 300,
     'parcelada: janeiro continua so a parcela conhecida');
  const itensJan = [{ data: '2027-01-12', desc: 'GELADEIRA LOJA PARC 02/03', valor: 300, parcelaAtual: 2, parcelaTotal: 3 }];
  eq(t.conciliarComprasCartaoComFatura('digio', '2027-01', itensJan).confirmadas.length, 1,
     'parcelada: parcela de janeiro concilia com a fatura dela');
  t.getMes('2027-01').faturas.digio = { total: 300, itens: itensJan };
  perto(t.analiseCartoes('2027-01').totalGastos, 300,
     'parcelada: janeiro sem duplicar parcela lancada + fatura');
  // Plano mês que vem: conhecido x ainda não lançado, sem falsa projeção
  t.state = estado54();
  t.adicionarCompraCartao({ cartaoId: 'digio', desc: 'Assaí Atacadista', valorTotal: 600, data: '2026-12-05' });
  t.adicionarCompraCartao({ cartaoId: 'digio', desc: 'Geladeira loja', valorTotal: 900, data: '2026-12-06', parcelas: 3 });
  t.state.meses['2026-12'].faturas.digio = { total: 900, itens: [
    { data: '2026-12-05', desc: 'ASSAI ATACADISTA', valor: 600 },
    { data: '2026-12-06', desc: 'GELADEIRA LOJA PARC 01/03', valor: 300, parcelaAtual: 1, parcelaTotal: 3 } ] };
  t.state.meses['2026-12'].valoresFixos.digio = 900;
  el('mes').value = '2026-12'; t.render();
  const plano54 = t.analiseEconomia('2026-12').foco.planoProximoMes;
  const digioJan = plano54.contas.find(c => c.nome.includes('Digio'));
  ok(digioJan && Math.abs(digioJan.valor - 300) < 0.01,
     'plano: janeiro do Digio so parcela conhecida, nao repete fatura de dezembro');
  ok(plano54.cartoesAindaNaoLancados === true, 'plano: separa conhecido de ainda nao lancado');
  ok(el('economiaConteudo').innerHTML.includes('não</strong> é copiada do mês anterior'),
     'plano: tela explica sem falsa projecao');
  // Modal rápido com atalhos, sem prompt nativo (fechamento conhecido
  // aqui: o teste é do modal, não do roteamento pós-fechamento)
  fixa('digio').diaFechamento = 28;
  t.abrirModalCompraCartao('digio');
  ok(t.modalAtual && t.modalAtual.titulo.includes('Lançar compra no cartão'),
     'modal: lancar compra rapido abre');
  const modal54 = el('modal-root').innerHTML;
  ok(modal54.includes('Assaí (feira)') && modal54.includes('iFood') && modal54.includes('Posto'),
     'modal: atalhos frequentes Assai/iFood/posto');
  t.modalEscolher('atalho', 'Assaí Atacadista');
  eq(t.modalAtual.valores.desc, 'Assaí Atacadista', 'modal: atalho preenche onde foi');
  eq(t.modalAtual.valores.categoria, 'Alimentação (feira do mês)',
     'modal: atalho sugere categoria feira');
  t.modalCampo('valor', '100,00', true);
  eq(t.confirmarModalAtual(), true, 'modal: confirma lancamento');
  perto(t.resumoFaturaEmFormacao('digio', '2026-12').total, 900 + 100,
     'modal: compra entra no acumulado na hora');
  ok(!/prompt\(|confirm\(|alert\(/.test(html.replace(/evento\.prompt\(\)/g, '')),
     'tempo real: zero caixa nativa');
  ok(!html.includes('transfere'), 'nenhuma tela/relatorio menciona transferencia entre elas (54)');


  console.log('\n[55] Fatura com estorno: líquido lançado e item do PDF automático');
  // Estilo Digio: compras mil e pouco, estorno nomeado no extrato sem
  // sinal, resumo com bruto/estornos e líquido novecentos e pouco.
  const faturaDigioEstorno = [
    'digio - Fatura do cartão',
    'Vencimento 11/01/2027',
    'Resumo da fatura',
    'Saldo anterior R$ 500,00',
    'Pagamentos efetuados -R$ 500,00',
    'Total das compras R$ 1.150,00',
    'Estornos e créditos -R$ 200,00',
    'Valor total da fatura R$ 950,00',
    'Total a pagar R$ 950,00',
    'Limite total R$ 2.000,00',
    'Extrato',
    '02/12/2026 ASSAI ATACADISTA PETROLINA R$ 600,00',
    '03/12/2026 LOJA EXEMPLO R$ 350,00',
    '04/12/2026 NETFLIX.COM R$ 200,00',
    '05/12/2026 ESTORNO LOJA EXEMPLO R$ 200,00'
  ].join('\n');
  const fatDigioEst = t.parseFaturaTexto(faturaDigioEstorno, '2026-12');
  perto(fatDigioEst.total, 950, 'digio estorno: lanca o liquido 950, nao o bruto 1150');
  perto(fatDigioEst.somaItens, 950, 'digio estorno: soma liquida fecha');
  perto(fatDigioEst.resumoConta.totalCompras, 1150, 'digio estorno: bruto identificado');
  perto(fatDigioEst.resumoConta.totalEstornos, 200, 'digio estorno: estorno total sem duplicar agregado');
  eq(fatDigioEst.resumoConta.estornos.length, 1, 'digio estorno: um estorno nomeado');
  ok(fatDigioEst.resumoConta.estornos[0].desc.includes('LOJA EXEMPLO'),
     'digio estorno: origem do estorno identificada');
  eq(fatDigioEst.resumoConta.fecha, true, 'digio estorno: conta fecha');
  perto(fatDigioEst.resumoConta.pagamentosAnteriores, 500,
     'digio estorno: pagamento anterior separado, nao e estorno');
  eq(fatDigioEst.avisos.length, 0, 'digio estorno: sem aviso de divergencia');
  ok(fatDigioEst.itens.some(i => i.valor === -200 && /ESTORNO LOJA/.test(i.desc)),
     'digio estorno: item de estorno negativo mesmo sem sinal no PDF');
  // Só o bruto rotulado + estorno no resumo sem data: líquido derivado
  const fatSoBruto = t.parseFaturaTexto([
    'Fatura Digio', 'Vencimento 11/01/2027',
    'Valor total das compras R$ 1.150,00',
    'Estorno - LOJA EXEMPLO R$ 200,00',
    '02/12/2026 ASSAI ATACADISTA R$ 600,00',
    '03/12/2026 LOJA EXEMPLO R$ 350,00',
    '04/12/2026 NETFLIX.COM R$ 200,00'
  ].join('\n'), '2026-12');
  perto(fatSoBruto.total, 950, 'so bruto: liquido derivado compras - estorno nomeado');
  ok(fatSoBruto.itens.some(i => i.valor === -200 && i.desc.includes('LOJA EXEMPLO')),
     'so bruto: estorno sem data entra automatico nomeado');
  // Formatos de crédito: parênteses, sufixo C, devolução e reembolso
  const fatFormatosCredito = t.parseFaturaTexto([
    'Total a pagar R$ 800,00', 'Vencimento 11/01/2027',
    '02/12/2026 LOJA A R$ 500,00',
    '03/12/2026 LOJA B R$ 500,00',
    '04/12/2026 DEVOLUCAO LOJA A (R$ 100,00)',
    '05/12/2026 REEMBOLSO LOJA B R$ 100,00 C'
  ].join('\n'), '2026-12');
  perto(fatFormatosCredito.total, 800, 'formatos credito: total liquido');
  perto(fatFormatosCredito.somaItens, 800, 'formatos credito: parenteses e C abatendo');
  eq(fatFormatosCredito.resumoConta.estornos.length, 2,
     'formatos credito: devolucao e reembolso nomeados');
  // Oferta de parcelamento continua fora; pagamento anterior não vira estorno
  const fatOfertaEstorno = t.parseFaturaTexto([
    'Parcelamentos para aliviar seu bolso',
    'Total a pagar: R$ 1.400,00 Total a pagar: R$ 1.500,00',
    'Resumo da fatura',
    'Saldo anterior R$ 500,00',
    'Pagamentos efetuados -R$ 500,00',
    'Total das compras R$ 1.150,00',
    'Total de estornos R$ 200,00',
    'Total a pagar R$ 950,00',
    'Vencimento 11/01/2027',
    '02/12/2026 ASSAI ATACADISTA R$ 1.150,00'
  ].join('\n'), '2026-12');
  perto(fatOfertaEstorno.total, 950, 'oferta+estorno: liquido, nao oferta nem bruto');
  perto(fatOfertaEstorno.somaItens, 950, 'oferta+estorno: agregado do resumo entra automatico');
  ok(!fatOfertaEstorno.itens.some(i => /pagamento/i.test(i.desc)),
     'oferta+estorno: pagamento anterior fora dos itens');
  // Prévia: conta aberta + automático, confirma sem motivo e sem lançar na mão
  t.state = estado54(); el('mes').value = '2026-12'; t.render();
  t.adicionarCompraCartao({ cartaoId: 'digio', desc: 'Assaí Atacadista',
    valorTotal: 600, data: '2026-12-02' });
  sb.__motivoDivergencia = '';
  t.faturaPreview = { cartaoId: 'digio', mes: '2026-12', ...fatDigioEst };
  t.renderFaturaPreview();
  const previa55 = el('faturaPreview').innerHTML;
  ok(previa55.includes('Conta da fatura') && previa55.includes(t.fmt(1150)) &&
     previa55.includes(t.fmt(200)) && previa55.includes(t.fmt(950)) &&
     previa55.includes('ESTORNO LOJA EXEMPLO'),
     'previa estorno: conta aberta compras - estorno nomeado = liquido');
  ok(previa55.includes('entram automaticamente') && previa55.includes('sem lançar na mão'),
     'previa estorno: item faltante do PDF entra automatico');
  ok(!previa55.includes('Por que o valor não está batendo?'),
     'previa estorno: conta fechando nao pergunta divergencia');
  eq(t.divergenciaFatura(t.faturaPreview, 950).tem, false,
     'previa estorno: sem divergencia quando fecha');
  el('faturaTotalInput').value = '950'; el('faturaVencInput').value = '2027-01-11';
  el('faturaLimiteInput').value = '2000';
  eq(await t.confirmarFatura(), true, 'previa estorno: confirma direto');
  perto(t.state.meses['2026-12'].valoresFixos.digio, 950,
     'previa estorno: valor lancado e o liquido 950');
  const itens55 = t.state.meses['2026-12'].faturas.digio.itens;
  eq(itens55.length, 4, 'previa estorno: todos os itens do PDF entraram');
  perto(itens55.reduce((acc, i) => acc + i.valor, 0), 950,
     'previa estorno: itens somam o liquido');
  eq(t.state.meses['2026-12'].faturas.digio.conciliacaoTempoReal.confirmadas, 1,
     'previa estorno: lancamento casado confirmado');
  eq(t.state.meses['2026-12'].faturas.digio.conciliacaoTempoReal.itensNovos, 2,
     'previa estorno: gastos faltantes entraram automaticos');
  eq(t.state.meses['2026-12'].faturas.digio.conciliacaoTempoReal.creditosNovos, 1,
     'previa estorno: estorno faltante entrou automatico');
  perto(t.analiseCartoes('2026-12').totalLiquido, 950,
     'previa estorno: analise liquida sem duplicar lancamento casado');
  // Não fechou: divergência com a conta explicada, sem lançar bruto
  const fatNaoFecha = t.parseFaturaTexto(faturaDigioEstorno.replace(
    'Total a pagar R$ 950,00', 'Total a pagar R$ 900,00').replace(
    'Valor total da fatura R$ 950,00', 'Valor total da fatura R$ 900,00'), '2026-12');
  perto(fatNaoFecha.total, 900, 'nao fecha: mantem liquido lido, nao volta pro bruto');
  eq(fatNaoFecha.resumoConta.fecha, false, 'nao fecha: diferenca detectada');
  ok(fatNaoFecha.avisos.some(a => a.includes('A conta não fecha') && a.includes(t.fmt(1150))),
     'nao fecha: aviso explica a conta');
  t.faturaPreview = { cartaoId: 'digio', mes: '2026-12', ...fatNaoFecha };
  t.renderFaturaPreview();
  ok(el('faturaPreview').innerHTML.includes('Por que o valor não está batendo?') &&
     el('faturaPreview').innerHTML.includes('Conta aberta'),
     'nao fecha: divergencia perguntada com conta aberta');
  ok(!html.includes('transfere'), 'nenhuma tela/relatorio menciona transferencia entre elas (55)');


  console.log('\n[56] Performance: lista paginada, seletor lazy, cache e troca de página');
  const estado56 = estadoBase();
  estado56.fixas.push({ id: 'digio56', nome: 'Fatura Digio', tipo: 'Cartão', valor: 0, dia: 11, limite: 3000, startMonth: '2026-11' });
  const lojas56 = ['ASSAI ATACADISTA PETROLINA','IFD*RESTAURANTE SABOR','SHOPEE','NETFLIX.COM','POSTO SHELL','PAGUE MENOS','MERCADO LIVRE','MP'];
  const itens56 = [];
  for(let i = 0; i < 90; i++) itens56.push({ data: '2026-12-' + String(1 + i % 27).padStart(2, '0'),
    desc: lojas56[i % lojas56.length] + ' ' + i, valor: 20 + i, categoria: 'Outros' });
  estado56.meses['2026-12'].faturas = { digio56: { total: itens56.reduce((a, i) => a + i.valor, 0), itens: itens56 } };
  estado56.meses['2026-12'].pessoais = Array.from({ length: 80 }, (_, i) =>
    ({ id: 'p56-' + i, data: '2026-12-10', desc: 'Gasto ' + i, valor: 10 + i, pessoa: 'Vanny', tipo: 'Outros' }));
  t.state = estado56; el('mes').value = '2026-12';
  t.setFiltroComprasCartao('cartaoId', '');
  t.renderCartoes('2026-12');
  const lista56 = el('cartoesItensBody').innerHTML;
  eq((lista56.match(/gasto-linha/g) || []).length, 30, 'perf: lista de compras renderiza só 30 de 90');
  eq((lista56.match(/<select/g) || []).length, 0, 'perf: nenhum select de categoria montado na lista');
  ok(lista56.includes('Mostrar mais compras (30 de 90)'), 'perf: botão mostrar mais com contagem');
  t.mostrarMaisComprasCartao();
  eq((el('cartoesItensBody').innerHTML.match(/gasto-linha/g) || []).length, 60,
     'perf: mostrar mais amplia para 60');
  const idSel56 = (el('cartoesItensBody').innerHTML.match(/mostrarSeletorCategoria\('(selcat-\d+)'\)/) || [])[1];
  ok(!!idSel56 && t.mostrarSeletorCategoria(idSel56) &&
     el(idSel56).innerHTML.includes('<select') &&
     el(idSel56).innerHTML.includes('corrigirCategoriaEstabelecimento'),
     'perf: seletor de categoria só monta ao clicar em editar');
  // Cache de análise: mesma referência sem mudança, invalida no save/mutação
  const an56a = t.analiseCartoes('2026-12');
  ok(t.analiseCartoes('2026-12') === an56a, 'perf: analiseCartoes memoizada sem mudança de dado');
  const eco56a = t.analiseEconomia('2026-12');
  ok(t.analiseEconomia('2026-12') === eco56a, 'perf: analiseEconomia memoizada sem mudança de dado');
  t.state.meses['2026-12'].faturas.digio56.itens.push(
    { data: '2026-12-20', desc: 'ASSAI ATACADISTA', valor: 100, categoria: 'Outros' });
  const an56b = t.analiseCartoes('2026-12');
  ok(an56b !== an56a && Math.abs(an56b.totalGastos - an56a.totalGastos - 100) < 0.01,
     'perf: cache invalida quando o dado muda');
  // Troca de página renderiza só o destino
  el('economiaConteudo').innerHTML = 'SENTINELA-ECO';
  el('cartoesItensBody').innerHTML = 'SENTINELA-CARTOES';
  t.renderPagina('cartoes');
  eq(el('economiaConteudo').innerHTML, 'SENTINELA-ECO', 'perf: renderPagina(cartoes) não toca Economia');
  ok(el('cartoesItensBody').innerHTML !== 'SENTINELA-CARTOES', 'perf: renderPagina(cartoes) renderiza Cartões');
  el('cartoesItensBody').innerHTML = 'SENTINELA-CARTOES';
  t.renderPagina('economia');
  eq(el('cartoesItensBody').innerHTML, 'SENTINELA-CARTOES', 'perf: renderPagina(economia) não toca Cartões');
  ok(el('economiaConteudo').innerHTML !== 'SENTINELA-ECO', 'perf: renderPagina(economia) renderiza Economia');
  t.irParaAba('cartoes', true);
  ok(el('cartoesItensBody').innerHTML.includes('gasto-linha'), 'perf: irParaAba renderiza a página destino');
  // Lançamentos paginado
  t.renderLancamentos('2026-12');
  const lanc56 = el('lancBody').innerHTML;
  ok((lanc56.match(/<tr>/g) || []).length <= 51 && lanc56.includes('Mostrar mais lançamentos'),
     'perf: lançamentos renderiza no máximo 50 + mostrar mais');
  t.mostrarMaisLancamentos();
  ok((el('lancBody').innerHTML.match(/<tr>/g) || []).length > 51,
     'perf: mostrar mais lançamentos amplia a lista');
  // Abertura sem flash de login + indicador discreto
  ok(html.includes('id="tela-carregando"') && html.includes('Carregando suas finanças'),
     'abertura: tela de carregando enquanto restaura a sessão');
  ok(/#login-screen\{[^}]*display:none/.test(html),
     'abertura: login escondido por padrão, sem flash para quem está logado');
  ok(html.includes('id="carregando-pagina"'), 'troca de página: indicador discreto existe');
  ok(!html.includes('transfere'), 'nenhuma tela/relatorio menciona transferencia entre elas (56)');


  console.log('\n[57] Fechamento, parcela em todos os meses, mês futuro limpo e print OCR');
  const estado57 = () => ({
    cfg: { comprasCartaoNaFatura: false, regrasCategoriaEstabelecimento: {} },
    fixas: [
      { id: 'digio2', nome: 'Fatura digio', tipo: 'Cartão', valor: 0, dia: 6, startMonth: '2026-11', limite: 1211 },
      { id: 'digio', nome: 'Fatura Digio', tipo: 'Cartão', valor: 0, dia: 8, startMonth: '2026-11', limite: 1211, diaFechamento: 10 },
      { id: 'neon', nome: 'Fatura NEON', tipo: 'Cartão', valor: 0, dia: 5, startMonth: '2026-11', limite: 431.68 },
      { id: 'neon2', nome: 'Fatura NEON', tipo: 'Cartão', valor: 0, dia: 5, startMonth: '2026-11',
        cartaoVisual: { banco: 'neon', bandeira: 'visa', titular: 'Tami' } },
      { id: 'afinz', nome: 'Fatura Afinz', tipo: 'Cartão', valor: 0, dia: 3, startMonth: '2026-11', limite: 1500 },
      { id: 'mpv', nome: 'Fatura MP Vanessa', tipo: 'Cartão', valor: 0, dia: 7, startMonth: '2026-11', limite: 1095.76 },
      { id: 'caixa', nome: 'FATURA DA CAIXA ATRASADA', tipo: 'Conta', valor: 731.25, dia: 4, startMonth: '2026-11' },
      { id: 'energia57', nome: 'Energia', tipo: 'Conta', valor: 400, dia: 20, startMonth: '2026-11' }
    ],
    dividas: [], metas: [], emprestimos: [], terceiros: [], comprasCartao: [],
    meses: { '2026-12': { salarios: { eu: 3000, esp: 4000 }, extras: [], ifood: [], outros: [], pessoais: [],
      fixasPago: {}, adiadas: {}, puladas: {}, vencimentos: {}, valoresFixos: {}, ocultas: {}, faturas: {} } }
  });
  t.state = estado57(); el('mes').value = '2026-12'; t.render();
  // Fechamento dia 10: compra 17/12 cai em janeiro; 05/12 cai em dezembro
  eq(t.mesFaturaCompraCartao(fixa('digio'), '2026-12-17'), '2027-01',
     'fechamento: compra 17/12 depois do fechamento dia 10 cai em janeiro');
  eq(t.mesFaturaCompraCartao(fixa('digio'), '2026-12-05'), '2026-12',
     'fechamento: compra antes do fechamento cai no mes da compra');
  eq(t.mesFaturaCompraCartao(fixa('digio'), '2026-12-10'), '2026-12',
     'fechamento: compra no dia do fechamento cai na fatura atual');
  // Parcelada lançada 17/12 (caso dela): jan, fev e mar visíveis
  const compra57 = t.adicionarCompraCartao({ cartaoId: 'digio2', desc: 'Loja parcelada',
    valorTotal: 300, data: '2026-12-17', parcelas: 3 }).compra;
  eq(compra57.cartaoId, 'digio', 'duplicado: lancamento no digio duplicado vai para o canonico');
  eq(t.mesInicialCompraCartao(compra57), '2027-01', 'fechamento: 1a parcela em janeiro');
  perto(t.resumoFaturaEmFormacao('digio', '2026-12').total, 0,
     'fechamento: dezembro sem a compra pos-fechamento');
  perto(t.resumoFaturaEmFormacao('digio', '2027-01').total, 100, 'parcela: janeiro 1/3');
  perto(t.resumoFaturaEmFormacao('digio', '2027-02').total, 100, 'parcela: fevereiro 2/3 nao some');
  perto(t.resumoFaturaEmFormacao('digio', '2027-03').total, 100, 'parcela: marco 3/3');
  perto(t.getValorFixa(fixa('digio'), t.getMes('2027-02'), '2027-02'), 100,
     'parcela: fevereiro nas contas conhecidas');
  ok(t.fixasDoMes('2027-02').some(f => f.id === 'digio'),
     'parcela: linha do Digio existe em fevereiro');
  // Março/2027 limpo: sem cartões zerados, sem duplicados (print dela)
  const marco57 = t.fixasDoMes('2027-03');
  eq(marco57.filter(f => f.tipo === 'Cartão').length, 1,
     'marco limpo: so o cartao com parcela conhecida, nenhum zerado');
  eq(marco57.filter(f => /digio/i.test(f.nome)).length, 1, 'marco limpo: Digio uma linha so');
  eq(marco57.filter(f => /neon/i.test(f.nome)).length, 0, 'marco limpo: NEON zerado fora');
  ok(marco57.some(f => f.id === 'caixa'), 'marco limpo: conta real continua');
  t.renderFixas('2027-03');
  const htmlMarco = el('fixasBody').innerHTML;
  ok(!htmlMarco.includes('Fatura Afinz') && !htmlMarco.includes('Fatura NEON') &&
     !htmlMarco.includes('Fatura MP Vanessa') && (htmlMarco.match(/conta-row/g) || []).length === 3 && htmlMarco.includes('Fatura Digio'),
     'marco limpo: tela sem cartoes zerados nem duplicados');
  ok(!t.dadosChecklist('2027-03').itens.some(i => /neon|afinz/i.test(i.nome)),
     'marco limpo: checklist sem cartao zerado');
  eq(t.cartoesConsolidados().filter(f => /digio/i.test(f.nome)).length, 1,
     'duplicado: seletores com um Digio so');
  eq(t.cartoesConsolidados().filter(f => /neon/i.test(f.nome)).length, 1,
     'duplicado: NEON casal+Tami consolidado');
  // Histórico/pagamento do duplicado preservado e somado no canônico
  t.getMes('2026-12').valoresFixos.digio2 = 200;
  t.getMes('2026-12').fixasPago.digio2 = { pagamentos: [{ valor: 200, data: '2026-12-08', quem: 'Vanny' }], valor: 200 };
  perto(t.getValorFixa(fixa('digio'), t.getMes('2026-12'), '2026-12'), 200,
     'duplicado: valor do registro duplicado soma no canonico');
  eq(t.relatorioPagos('2026-12').vanny, 200, 'duplicado: pagamento antigo preservado no relatorio');
  perto(t.relatorioPagos('2026-12').previsto, 731.25 + 400 + 200,
     'duplicado: previsto conta o grupo uma vez so');
  // Modal mostra fatura destino antes de confirmar
  t.abrirModalCompraCartao('digio');
  t.modalCampo('valor', '300,00', true);
  t.modalCampo('data', '2026-12-17', true);
  ok(el('modal-previa').innerHTML.includes('fatura de janeiro de 2027'),
     'modal: mostra que cai na fatura de janeiro pelo fechamento');
  t.fecharModalSistema();
  // Parcela conhecida de fatura importada projeta sem lançamento manual
  t.state = estado57();
  t.getMes('2027-01').faturas.digio = { total: 150, itens: [
    { data: '2026-12-14', desc: 'BRITO E NEVES SER', valor: 75, parcelaAtual: 1, parcelaTotal: 2 },
    { data: '2026-12-16', desc: 'PET E AVES', valor: 35.75, parcelaAtual: 1, parcelaTotal: 2 },
    { data: '2026-12-15', desc: 'GRANPET', valor: 23 } ] };
  t.getMes('2027-01').valoresFixos.digio = 133.75;
  perto(t.parcelasConhecidasImportadas('digio', '2027-02').total, 110.75,
     'importada: parcelas 2/2 conhecidas em fevereiro');
  perto(t.getValorFixa(fixa('digio'), t.getMes('2027-02'), '2027-02'), 110.75,
     'importada: fevereiro com parcela conhecida nas contas');
  ok(t.fixasDoMes('2027-02').some(f => f.id === 'digio'),
     'importada: linha do cartao existe em fevereiro so pela parcela');
  perto(t.getValorFixa(fixa('digio'), t.getMes('2027-03'), '2027-03'), 0,
     'importada: marco volta a zero apos ultima parcela, sem falsa projecao');

  // Print real dela (texto OCR simulado)
  const printReal = [
    'Fatura atual', '14/12/2026',
    'MRREAL R$ 64,00', 'MERCADINHO SERVE R$ 107,65', 'TENEGAS R$ 20,76',
    '15/12/2026',
    'JOSEANYCARLADA R$ 9,90', 'MP*58782282EDIVA R$ 10,00', 'GRANPET R$ 23,00',
    'IMARKETMINI R$ 9,54', 'BRITO E NEVES SER R$ 75,00', 'Parcela 1 de 2',
    '16/12/2026',
    'DONA DELIA PANIFICADOR R$ 17,77', 'SEST SENAT*SESTSENATPAG R$ 50,00',
    'POSTO MANDACARU R$ 20,61', 'PET E AVES R$ 35,75', 'Parcela 1 de 2'
  ].join('\n');
  const parsedPrint = t.parsePrintFaturaTexto(printReal, '2026-12');
  eq(parsedPrint.itens.length, 12, 'print: 12 compras lidas do print real');
  perto(parsedPrint.somaItens, 443.98, 'print: soma conferida 443,98');
  eq(parsedPrint.itens.find(i => i.desc.includes('BRITO')).parcelaTotal, 2,
     'print: parcela 1 de 2 gruda na compra anterior');
  eq(parsedPrint.itens.find(i => i.desc.includes('PET E AVES')).data, '2026-12-16',
     'print: data do cabecalho aplicada');
  eq(parsedPrint.conferir.length, 0, 'print: nenhuma linha para conferir no print limpo');
  // OCR falhando: marca conferir, não inventa
  const printFalha = t.parsePrintFaturaTexto(
    '14/12/2026\nLOJA BOA R$ 50,00\nLOJA RUIM R$ 6?,00\nOUTRA LOJA R$', '2026-12');
  eq(printFalha.itens.length, 1, 'print falha: so a linha legivel entra');
  eq(printFalha.conferir.length, 2, 'print falha: linhas ilegiveis marcadas para conferir');
  perto(printFalha.somaItens, 50, 'print falha: soma sem valor inventado');
  // Vários prints: emenda deduplicada
  const printA = '14/12/2026\nMRREAL R$ 64,00\nGRANPET R$ 23,00';
  const printB = '14/12/2026\nGRANPET R$ 23,00\n15/12/2026\nIMARKETMINI R$ 9,54';
  const mesclado57 = t.mesclarPrintsFatura([
    t.parsePrintFaturaTexto(printA, '2026-12'), t.parsePrintFaturaTexto(printB, '2026-12')]);
  eq(mesclado57.itens.length, 3, 'prints: emenda deduplicada');
  eq(mesclado57.duplicadasRemovidas, 1, 'prints: uma repetida removida');
  // Prévia do print: mês pelo fechamento, concilia sem duplicar, confirma
  t.state = estado57(); el('mes').value = '2026-12'; t.render();
  t.adicionarCompraCartao({ cartaoId: 'digio', desc: 'Granpet', valorTotal: 23, data: '2026-12-15' });
  const previaPrint = t.processarTextosPrintFatura([printReal], 'digio2', '2026-12');
  eq(previaPrint.mes, '2027-01', 'print: fatura de janeiro pelo fechamento dia 10');
  eq(previaPrint.cartaoId, 'digio', 'print: cartao duplicado canonizado');
  perto(previaPrint.total, 443.98, 'print: total da previa = soma conferida');
  const htmlPreviaPrint = el('faturaPreview').innerHTML;
  ok(htmlPreviaPrint.includes('print da fatura atual') && /brito e neves/i.test(htmlPreviaPrint),
     'print: previa editavel igual a do PDF, nome original visivel');
  ok(htmlPreviaPrint.includes('Conciliação automática') && htmlPreviaPrint.includes('sem duplicar'),
     'print: conciliacao com lancamento em tempo real na previa');
  el('faturaTotalInput').value = '443.98'; el('faturaVencInput').value = '2027-01-08';
  el('faturaLimiteInput').value = '';
  eq(await t.confirmarFatura(), true, 'print: confirma a fatura do print');
  perto(t.state.meses['2027-01'].valoresFixos.digio, 443.98, 'print: valor lancado em janeiro');
  eq(t.state.meses['2027-01'].faturas.digio.origem, 'print', 'print: origem registrada');
  perto(t.analiseCartoes('2027-01').totalGastos, 443.98,
     'print: analise sem duplicar a compra lancada em tempo real');
  perto(t.getValorFixa(fixa('digio'), t.getMes('2027-02'), '2027-02'), 110.75,
     'print: parcelas 2/2 projetadas em fevereiro respeitando fechamento');
  ok(html.includes('lerImagensFatura') && html.includes('multiple') && html.includes('OCR local'),
     'print: UI aceita varios prints com OCR no aparelho');
  ok(!html.includes('transfere'), 'nenhuma tela/relatorio menciona transferencia entre elas (57)');

  // ============================================================
  console.log('\n[58] Regressao dezembro: prints de 17/12 voltam exatos');
  // Cenario fiel aos prints: MP Tami/NEON/digio legados (valor so no
  // cadastro f.valor, sem valoresFixos nem fatura importada), digio
  // duplicado com pagamento no registro irmao, Afinz/MP Vanessa/
  // Santander com valor do mes, emprestimo de 545 em aberto.
  const estado58 = () => {
    const conta = (id, nome, valor, dia) => ({ id, nome, tipo: 'Conta', valor, dia, startMonth: '2026-11' });
    const cartao = (id, nome, valor, dia, extra) => ({ id, nome, tipo: 'Cartão', valor, dia, startMonth: '2026-11', ...(extra || {}) });
    const pg = (valor, quem) => ({ pagamentos: [{ valor, data: '2026-12-10', quem }], valor });
    return {
      cfg: { comprasCartaoNaFatura: false, regrasCategoriaEstabelecimento: {} },
      fixas: [
        conta('construtora', 'Construtora', 457.10, 20),
        cartao('mptami', 'Fatura MP Tami', 1809.06, 7, { limite: 2000,
          cartaoVisual: { banco: 'mercado-pago', bandeira: 'visa', titular: 'Tami' } }),
        conta('jota58', 'Jota Nunes', 2773.57, 30),
        conta('shoppe', 'SHOPPE', 55, 15),
        conta('energia58', 'Energia', 472.14, 20),
        cartao('afinz58', 'Fatura Afinz', 0, 3, { limite: 1500 }),
        conta('caixa58', 'FATURA DA CAIXA ATRASADA', 731.25, 4),
        cartao('neon58', 'Fatura NEON', 1085.61, 5, { limite: 431.68 }),
        cartao('digio2-58', 'Fatura digio', 994.99, 6),
        cartao('digio58', 'Fatura Digio', 0, 8, { limite: 1211 }),
        conta('empmp', 'Emprestimo MP Vanny', 68.54, 7),
        cartao('mpv58', 'Fatura MP Vanessa', 0, 7, { limite: 1095.76,
          cartaoVisual: { banco: 'mercado-pago', bandeira: 'visa', titular: 'Vanny' } }),
        conta('cond58', 'Condomínio', 184, 10),
        cartao('sant58', 'Fatura Santander', 0, 11),
        conta('space58', 'Spacelink', 79.90, 12),
        conta('agua58', 'Água', 92.07, 13)
      ],
      dividas: [], metas: [], terceiros: [], comprasCartao: [],
      emprestimos: [],
      meses: { '2026-12': {
        salarios: { eu: 4396.18, esp: 4396.18 }, extras: [], ifood: [], outros: [], pessoais: [],
        fixasPago: {
          mptami: pg(719.56, 'Tami'),
          shoppe: pg(55, 'Vanny'), energia58: pg(472.14, 'Vanny'),
          afinz58: pg(855.10, 'Vanny'), caixa58: pg(731.25, 'Tami'),
          neon58: pg(1085.61, 'Vanny'),
          'digio2-58': { pagamentos: [
            { valor: 295, data: '2026-12-08', quem: 'Vanny' },
            { valor: 699.99, data: '2026-12-08', quem: 'Casal (Dividir)' }], valor: 994.99 },
          empmp: pg(68.54, 'Vanny'),
          mpv58: { pagamentos: [
            { valor: 142.40, data: '2026-12-07', quem: 'Vanny' },
            { valor: 721.46, data: '2026-12-07', quem: 'Tami' }], valor: 863.86 },
          cond58: pg(184, 'Tami'), sant58: pg(252.98, 'Vanny'),
          space58: pg(79.90, 'Tami'), agua58: pg(92.07, 'Vanny')
        },
        adiadas: {}, puladas: {}, vencimentos: {}, ocultas: {},
        valoresFixos: { afinz58: 855.10, mpv58: 863.86, sant58: 252.98 },
        faturas: {
          afinz58: { total: 855.10, itens: [{ data: '2026-12-01', desc: 'ASSAI ATACADISTA', valor: 855.10 }] },
          mpv58: { total: 863.86, itens: [{ data: '2026-12-02', desc: 'IFOOD', valor: 863.86 }] }
        }
      } }
    };
  };
  t.state = estado58(); el('mes').value = '2026-12';
  const rel58 = t.relatorioCasal('2026-12');
  perto(rel58.previsto, 10775.17, 'dezembro prints: total previsto 10.775,17');
  perto(rel58.total, 6455.00, 'dezembro prints: ja pago 6.455,00');
  perto(rel58.falta, 4320.17, 'dezembro prints: falta pagar 4.320,17');
  perto(rel58.total + rel58.falta, rel58.previsto, 'dezembro prints: total = pago + falta');
  perto(rel58.vanny, 3318.84, 'dezembro prints: pago Vanny 3.318,84');
  perto(rel58.tami, 2436.17, 'dezembro prints: pago Tami 2.436,17');
  perto(rel58.casal, 699.99, 'dezembro prints: pago casal 699,99');
  perto(rel58.metade, 5387.59, 'dezembro prints: metade 5.387,59');
  perto(rel58.faltaVanny, 1718.75, 'dezembro prints: falta nas contas Vanny 1.718,75');
  perto(rel58.faltaTami, 2601.42, 'dezembro prints: falta nas contas Tami 2.601,42');
  perto(rel58.liquidoEmprestimo, 0, 'dezembro prints: sem emprestimo (retirado, virou parcial nos cartoes)');
  perto(rel58.faltaLiquidaVanny, 1718.75, 'dezembro prints: falta Vanny sem emprestimo');
  perto(rel58.faltaLiquidaTami, 2601.42, 'dezembro prints: falta Tami sem emprestimo');
  const lista58 = t.fixasDoMes('2026-12');
  eq(lista58.length, 15, 'dezembro prints: 15 contas na lista, nenhuma fatura paga sumiu');
  ok(lista58.some(f => f.id === 'mptami') && lista58.some(f => f.id === 'neon58') &&
     lista58.filter(f => /digio/i.test(f.nome)).length === 1,
     'dezembro prints: MP Tami, NEON e um Digio so na lista');
  perto(t.restanteFixa(fixa('mptami'), '2026-12'), 1089.50,
     'dezembro prints: MP Tami parcial falta 1.089,50');
  perto(t.getValorFixa(fixa('digio58'), t.getMes('2026-12'), '2026-12'), 994.99,
     'duplicado legado: valor do irmao no canonico, uma vez so');
  perto(t.totalPagoGrupoCartao(fixa('digio58'), t.getMes('2026-12')), 994.99,
     'duplicado legado: pagamentos do irmao somam no grupo');
  const chk58 = t.dadosChecklist('2026-12');
  eq(chk58.total, 15, 'dezembro prints: checklist 15 itens');
  eq(chk58.pagas, 12, 'dezembro prints: checklist 12 de 15 pagas');
  const dash58 = t.dashboardResumo('2026-12', '2026-12-18');
  perto(dash58.receitas.total, 8792.36, 'dezembro prints: receitas 8.792,36');
  perto(dash58.despesasPrevistas, 10775.17, 'dezembro prints: despesas 10.775,17');
  perto(dash58.saldoPrevisto, -1982.81, 'dezembro prints: saldo -1.982,81');
  perto(dash58.pago, 6455.00, 'dezembro prints: dash ja pago 6.455,00');
  perto(dash58.falta, 4320.17, 'dezembro prints: dash falta 4.320,17');
  const an58 = t.analiseCartoes('2026-12');
  perto(an58.totalGastos, 1718.96, 'relatorio cartoes: faturas importadas somam, nao zero');
  perto(an58.porCartaoId.afinz58, 855.10, 'relatorio cartoes: Afinz no relatorio');
  perto(an58.porCartaoId.mpv58, 863.86, 'relatorio cartoes: MP Vanessa no relatorio');
  const cats58 = t.categoriasDetalhadas('2026-12');
  perto(cats58.totalSemDetalhe, 4142.64,
     'relatorio cartoes: faturas sem detalhe uma vez por cartao (MP Tami+NEON+Digio+Santander)');
  ok(cats58.ordenadas.length >= 2, 'categorias: nao e tudo uma categoria so');
  // Mes futuro continua limpo: legado nao vira falsa projecao
  const marco58 = t.fixasDoMes('2027-03');
  ok(!marco58.some(f => ['mptami', 'neon58', 'digio58', 'digio2-58', 'afinz58', 'mpv58', 'sant58'].includes(f.id)),
     'marco limpo: nenhum cartao legado/zerado projetado');
  perto(t.getValorFixa(fixa('neon58'), t.getMes('2027-01'), '2027-01'), 0,
     'sem falsa projecao: janeiro nao repete fatura legada de dezembro');
  // Migracao: legado materializa no mes com presenca e zera o cadastro,
  // para nao ressuscitar quando o mes virar. Idempotente.
  t.state = estado58(); t.normalizarDados();
  perto(t.state.meses['2026-12'].valoresFixos.mptami, 1809.06, 'migracao: MP Tami materializado em dezembro');
  perto(t.state.meses['2026-12'].valoresFixos.neon58, 1085.61, 'migracao: NEON materializado em dezembro');
  perto(t.state.meses['2026-12'].valoresFixos.digio58, 994.99, 'migracao: Digio materializado no canonico');
  eq(fixa('mptami').valor, 0, 'migracao: cadastro legado zerado');
  eq(fixa('digio2-58').valor, 0, 'migracao: cadastro legado do duplicado zerado');
  perto(t.relatorioCasal('2026-12').previsto, 10775.17, 'migracao: dezembro continua exato depois');
  t.normalizarDados();
  perto(t.relatorioCasal('2026-12').previsto, 10775.17, 'migracao: idempotente, sem duplicar');
  // Arquivado/duplicado com pagamento no mes nao some do previsto
  t.state = estado58();
  fixa('neon58').arquivada = true;
  perto(t.relatorioCasal('2026-12').previsto, 10775.17,
     'arquivado com pagamento: previsto nao perde a fatura paga');
  ok(!t.fixasDoMes('2026-12').some(f => f.id === 'neon58'),
     'arquivado com pagamento: some da lista (excluir cadastro), previsto preservado');
  // Emprestimo futuro registrado explicitamente continua suportado
  t.state = estado58();
  t.state.emprestimos = [{ id: 'e2', de: 'Vanessa', para: 'Tamires', valor: 545, devolvido: 0, data: '10/12/2026' }];
  perto(t.relatorioCasal('2026-12').liquidoEmprestimo, 545,
     'emprestimo futuro: registro explicito com nomes/data antigos entra');
  ok(!html.includes('transfere'), 'nenhuma tela/relatorio menciona transferencia entre elas (58)');

  // ============================================================
  console.log('\n[59] Regressao real pos-PR23: importada + legado + formacao + oculta');
  // Evidencia da tela Cartões real: MP Tami oficial 1.089,50 / prevista
  // 2.898,56 / pago na importada 795,56; Neon oficial 909,67 / prevista
  // 1.995,28; Digio oficial 994,99 / prevista 1.658,69. Canonico oculto
  // em dezembro, pagamento/fatura no irmao, formacao por cima.
  const estado59 = () => {
    const e = estado58();
    e.fixas.push(
      { id: 'mptami2', nome: 'Fatura mercado pago Tami', tipo: 'Cartão', valor: 0, dia: 7,
        startMonth: '2026-11', cartaoVisual: { banco: 'mercado-pago', bandeira: 'visa', titular: 'Tami' } },
      { id: 'neon2-59', nome: 'Fatura NEON', tipo: 'Cartão', valor: 0, dia: 5,
        startMonth: '2026-11', cartaoVisual: { banco: 'neon', bandeira: 'visa', titular: 'Tami' } },
      { id: 'mpcasal59', nome: 'Fatura MP', tipo: 'Cartão', valor: 0, dia: 7, startMonth: '2026-11' }
    );
    fixa59(e, 'digio58').diaFechamento = 10;
    const m = e.meses['2026-12'];
    m.salarios = { eu: 2165.74, esp: 4021 };
    m.extras = [
      { id: 41, desc: '2ª parcela do décimo', pessoa: 'Vanny', valor: 941.33, status: 'recebido' },
      { id: 42, desc: 'Campanha', pessoa: 'Casal', valor: 350, status: 'recebido' },
      { id: 43, desc: 'Campanhas', pessoa: 'Tami', valor: 340, status: 'recebido' },
      { id: 44, desc: 'HUB', pessoa: 'Tami', valor: 150, status: 'recebido' },
      { id: 45, desc: 'Outra receita recebida', pessoa: 'Casal', valor: 824.29, status: 'recebido' },
      { id: 46, desc: 'Salário Tami', pessoa: 'Tami', valor: 1721, status: 'pendente', data: '2026-12-20' }
    ];
    m.valoresFixos = { afinz58: 855.10, mpv58: 863.86, sant58: 252.98,
      mptami: 1809.06, mptami2: 1089.50, neon58: 1085.61, 'neon2-59': 909.67,
      digio58: 994.99 };
    m.faturas.mptami2 = { total: 1089.50, itens: [
      { data: '2026-12-02', desc: 'MERCADINHO SERVE', valor: 1089.50 }] };
    m.faturas['neon2-59'] = { total: 909.67, itens: [
      { data: '2026-12-03', desc: 'ASSAI ATACADISTA', valor: 909.67 }] };
    m.faturas.digio58 = { total: 994.99, itens: [
      { data: '2026-12-04', desc: 'PET E AVES', valor: 994.99 }] };
    // Pagamento MP evidenciado no historico real: copia divergente
    // no irmao (719,56 em 14/12 + 38 + 38) e o reconciliado 719,56
    // em 15/12. Neon quitada 1.085,61 + 160 solto no irmao.
    m.fixasPago.mptami = { pagamentos: [
      { valor: 719.56, data: '2026-12-14', quem: 'Tami' },
      { valor: 38, data: '2026-12-14', quem: 'Tami' },
      { valor: 38, data: '2026-12-17', quem: 'Tami' }], valor: 795.56 };
    m.fixasPago.mptami2 = { pagamentos: [
      { valor: 719.56, data: '2026-12-15', quem: 'Tami' }], valor: 719.56 };
    m.fixasPago['neon2-59'] = { pagamentos: [
      { valor: 160, data: '2026-12-05', quem: 'Casal (Dividir)' }], valor: 160 };
    m.ocultas = { mptami: true, neon58: true, digio58: true };
    e.comprasCartao = [{ id: 'cc59', cartaoId: 'digio58', desc: 'Compra formacao',
      valorTotal: 663.70, data: '2026-12-05', parcelas: 1, quem: 'Casal',
      categoria: 'Compras e lojas', mesFaturaInicial: '2026-12', ocorrencias: {} }];
    e.emprestimos = [];
    return e;
  };
  function fixa59(estado, id){ return estado.fixas.find(f => f.id === id); }
  t.state = estado59(); el('mes').value = '2026-12';
  const m59 = t.getMes('2026-12');
  perto(t.getValorFixa(fixa('mptami'), m59, '2026-12'), 1809.06,
    'real59: MP Tami total 1.809,06, importada 1.089,50 nao soma por cima');
  perto(t.totalPagoGrupoCartao(fixa('mptami'), m59), 719.56,
    'real59: MP Tami pago 719,56, pagamento copiado no irmao uma vez so');
  perto(t.restanteFixa(fixa('mptami'), '2026-12'), 1089.50,
    'real59: MP Tami falta 1.089,50');
  perto(t.getValorFixa(fixa('neon58'), m59, '2026-12'), 1085.61,
    'real59: Neon total 1.085,61, oficial 909,67 nao soma por cima');
  perto(t.getValorFixa(fixa('digio58'), m59, '2026-12'), 994.99,
    'real59: Digio total 994,99, formacao 663,70 nao soma na oficial');
  const lista59 = t.fixasDoMes('2026-12');
  eq(lista59.length, 15, 'real59: 15 contas, canonico oculto com pagamento nao some');
  eq(lista59.filter(f => /mercado pago tami|mp tami/i.test(f.nome)).length, 1,
    'real59: MP Tami uma linha so');
  eq(lista59.filter(f => /neon/i.test(f.nome)).length, 1, 'real59: Neon uma linha so');
  eq(lista59.filter(f => /digio/i.test(f.nome)).length, 1, 'real59: Digio uma linha so');
  ok(t.ehCartaoCanonico(fixa('mpv58')) && lista59.some(f => f.id === 'mpv58'),
    'real59: MP Vanessa separada da MP Tami, sem ciclo do cadastro casal');
  const rel59 = t.relatorioCasal('2026-12');
  perto(rel59.previsto, 10775.17, 'real59: previsto 10.775,17');
  perto(rel59.total, 6455.00, 'real59: pago 6.455,00');
  perto(rel59.falta, 4320.17, 'real59: falta 4.320,17');
  perto(rel59.vanny, 3318.84, 'real59: pago Vanny 3.318,84');
  perto(rel59.tami, 2436.17, 'real59: pago Tami 2.436,17');
  perto(rel59.casal, 699.99, 'real59: pago casal 699,99');
  perto(rel59.faltaVanny, 1718.75, 'real59: falta nas contas Vanny 1.718,75');
  perto(rel59.faltaTami, 2601.42, 'real59: falta nas contas Tami 2.601,42');
  perto(rel59.liquidoEmprestimo, 0,
    'real59: sem emprestimo, retirado virou parcial nos cartoes');
  perto(rel59.faltaLiquidaVanny, 1718.75, 'real59: falta Vanny sem emprestimo');
  perto(rel59.faltaLiquidaTami, 2601.42, 'real59: falta Tami sem emprestimo');
  const chk59 = t.dadosChecklist('2026-12');
  eq(chk59.total, 15, 'real59: checklist 15 itens');
  eq(chk59.pagas, 12, 'real59: checklist 12 de 15 pagas');
  perto(chk59.previsto, 10775.17, 'real59: checklist previsto exato');
  perto(chk59.pago, 6455.00, 'real59: checklist pago exato');
  perto(chk59.falta, 4320.17, 'real59: checklist falta exata');
  const dash59 = t.dashboardResumo('2026-12', '2026-12-18');
  perto(dash59.receitas.recebido, 8792.36, 'real59: ja entrou 8.792,36');
  perto(dash59.receitas.pendente, 1721, 'real59: receita futura pendente separada');
  perto(dash59.despesasPrevistas, 10775.17, 'real59: despesas previstas 10.775,17');
  perto(dash59.saldoPrevisto, -1982.81,
    'real59: saldo ja entrou - despesas = -1.982,81');
  perto(dash59.saldoComReceitasPrevistas, -261.81,
    'real59: saldo com receitas previstas rotulado separado');
  const eco59 = t.analiseEconomia('2026-12');
  perto(eco59.projecao.receitas, 8792.36, 'real59: economia receitas que ja entraram');
  perto(eco59.projecao.saldo, -1982.81, 'real59: economia saldo -1.982,81');
  const imp59 = t.faturasImportadasDoMes('2026-12');
  const impMp = imp59.find(x => /tami/i.test(x.nome));
  perto(impMp.total, 1089.50, 'real59: importada MP total registrado 1.089,50');
  perto(impMp.pago, 719.56, 'real59: importada MP pago reconciliado 719,56');
  t.renderFaturaFormacao('2026-12');
  ok(el('faturaFormacao').innerHTML.includes('total do mês reconciliado') &&
     el('faturaFormacao').innerHTML.includes(t.fmt(1809.06)),
    'real59: tela Cartoes explica reconciliacao MP Tami');
  // Registro explicito futuro so na descricao / valor texto entra
  t.state.emprestimos = [{ id: 'e59', valor: '545,00', data: '2026-12',
    desc: 'Vanny emprestou para a Tami' }];
  perto(t.relatorioCasal('2026-12').liquidoEmprestimo, 545,
    'real59: emprestimo futuro explicito so na descricao entra');
  ok(!html.includes('transfere'), 'nenhuma tela/relatorio menciona transferencia entre elas (59)');

  // ============================================================
  console.log('\n[60] Terceira correcao: duplicado entre irmaos, dezembro sem emprestimo');
  // Dezembro real pos-PR24: previsto +160, pago +955,56 por extras
  // nos irmaos; alvo continua os prints de 17/12 exatos.
  t.state = estado59(); el('mes').value = '2026-12';
  const m60 = t.getMes('2026-12');
  perto(t.totalPagoGrupoCartao(fixa('mptami'), m60), 719.56,
    'real60: MP pago 719,56, copia 719,56+38+38 do irmao ignorada');
  perto(t.restanteFixa(fixa('mptami'), '2026-12'), 1089.50,
    'real60: MP falta 1.089,50');
  perto(t.getValorFixa(fixa('neon58'), m60, '2026-12'), 1085.61,
    'real60: Neon total 1.085,61, 160 do irmao nao infla previsto');
  perto(t.totalPagoGrupoCartao(fixa('neon58'), m60), 1085.61,
    'real60: Neon pago 1.085,61, fatura quitada nao aceita extra do irmao');
  const ign60 = t.pagamentosIgnoradosGrupoCartao(fixa('mptami'), m60);
  eq(ign60.length, 3, 'real60: historico MP mostra 3 duplicados ignorados');
  const hist60 = t.historicoPagamentosHTML(
    t.pagamentosGrupoCartao(fixa('mptami'), m60), 'mptami', 'Fatura MP Tami', ign60);
  ok(hist60.includes('Duplicado ignorado na reconciliação') &&
     hist60.includes('mesmo pagamento copiado entre cadastros') &&
     hist60.includes('não entra no total'),
    'real60: historico explica duplicado ignorado');
  const rel60 = t.relatorioCasal('2026-12');
  perto(rel60.previsto, 10775.17, 'real60: previsto 10.775,17');
  perto(rel60.total, 6455.00, 'real60: pago 6.455,00');
  perto(rel60.falta, 4320.17, 'real60: falta 4.320,17');
  perto(rel60.faltaVanny, 1718.75, 'real60: falta Vanny 1.718,75');
  perto(rel60.faltaTami, 2601.42, 'real60: falta Tami 2.601,42');
  perto(rel60.liquidoEmprestimo, 0, 'real60: sem emprestimo (retirado por ela)');
  perto(t.dashboardResumo('2026-12', '2026-12-18').saldoPrevisto, -1982.81,
    'real60: saldo -1.982,81');
  // Repeticao legitima no mesmo cadastro conta; copia no irmao nao.
  const estadoRep = () => {
    const e = estado59();
    e.fixas = e.fixas.filter(f => ['neon58','neon2-59'].includes(f.id));
    e.meses = { '2026-12': { salarios:{eu:0,esp:0}, extras:[], ifood:[], outros:[],
      pessoais:[], fixasPago:{}, adiadas:{}, puladas:{}, vencimentos:{},
      valoresFixos:{ neon58: 200 }, ocultas:{}, faturas:{} } };
    e.emprestimos = []; e.comprasCartao = [];
    return e;
  };
  t.state = estadoRep();
  t.state.meses['2026-12'].fixasPago.neon58 = { pagamentos: [
    { valor: 100, data: '2026-12-05', quem: 'Tami' },
    { valor: 100, data: '2026-12-12', quem: 'Vanny' }], valor: 200 };
  perto(t.totalPagoGrupoCartao(fixa('neon58'), t.getMes('2026-12')), 200,
    'repetido legitimo: mesmo cadastro 100+100 conta os dois');
  t.state.meses['2026-12'].fixasPago['neon2-59'] = { pagamentos: [
    { valor: 100, data: '2026-12-06', quem: 'Casal (Dividir)' }], valor: 100 };
  perto(t.totalPagoGrupoCartao(fixa('neon58'), t.getMes('2026-12')), 200,
    'repetido legitimo: copia no irmao com data/pagador diferentes nao soma');
  // Parcial dividido entre irmaos sem copia continua somando.
  t.state = estadoRep();
  t.state.meses['2026-12'].valoresFixos.neon58 = 994.99;
  t.state.meses['2026-12'].fixasPago.neon58 = { pagamentos: [
    { valor: 295, data: '2026-12-08', quem: 'Vanny' }], valor: 295 };
  t.state.meses['2026-12'].fixasPago['neon2-59'] = { pagamentos: [
    { valor: 699.99, data: '2026-12-08', quem: 'Casal (Dividir)' }], valor: 699.99 };
  perto(t.totalPagoGrupoCartao(fixa('neon58'), t.getMes('2026-12')), 994.99,
    'parcial dividido: irmaos sem copia somam 295+699,99');
  // Emprestimo futuro: registro explicito em formatos variados entra;
  // representacao antiga em outra chave/lancamento/conta NAO
  // ressuscita o retirado de dezembro.
  const formatosEmp = [
    ['objeto Firebase', e => { e.emprestimos = { a1:{ quemEmprestou:'vanessa sousa do vale', quemPegou:'tamires dias', quantia:'545,00', data:'10-12-2026' } }; }, 545],
    ['campos from/to/amount', e => { e.emprestimos = [{ from:'Vanny', to:'Tami', amount:545, data:'2026-11-20' }]; }, 545],
    ['mes anterior em aberto', e => { e.emprestimos = [{ de:'Vanny', para:'Tami', valor:545, data:'2026-11-15', devolvido:0 }]; }, 545],
    ['saldo aberto', e => { e.emprestimos = [{ de:'Vanny', para:'Tami', valor:700, aberto:545, data:'2026-12-10' }]; }, 545],
    ['devolucoes lista', e => { e.emprestimos = [{ de:'Vanny', para:'Tami', valor:700,
      devolucoes:[{ valor:100 }, { valor:55 }], data:'10/12/2026' }]; }, 545],
    ['descricao pegou', e => { e.emprestimos = [{ valor:545, data:'2026-12-10',
      desc:'Tami pegou emprestado da Vanny' }]; }, 545],
    ['dois registros 250+295', e => { e.emprestimos = [
      { de:'Vanny', para:'Tami', valor:250, data:'2026-12-10', desc:'Santander' },
      { de:'Vanny', para:'Tami', valor:295, data:'2026-12-10', desc:'Digio' }]; }, 545],
    ['loans nao ressuscita', e => { e.emprestimos = []; e.loans = [{ from:'Vanny', to:'Tami', amount:545 }]; }, 0],
    ['acertos nao ressuscita', e => { e.emprestimos = [];
      e.acertos = { a1:{ credor:'Vanessa', devedor:'Tamires', quantia:'545,00' } }; }, 0],
    ['dentro do mes nao ressuscita', e => { e.emprestimos = [];
      e.meses['2026-12'].emprestimos = [{ de:'Vanny', para:'Tami', valor:545 }]; }, 0],
    ['dividas nao ressuscita', e => { e.emprestimos = [];
      e.dividas = [{ nome:'Emprestimo Vanny para Tami', total:545 }]; }, 0],
    ['lancamento nao ressuscita', e => { e.emprestimos = [];
      e.meses['2026-12'].pessoais.push({ id:'lp1', desc:'Emprestimo para a Tami',
        pessoa:'Vanny', valor:545, data:'2026-12-10' }); }, 0],
    ['conta fixa nao ressuscita', e => { e.emprestimos = [];
      e.fixas.push({ id:'empfixa', nome:'Emprestimo Vanny para Tami', tipo:'Conta',
        valor:545, dia:10, startMonth:'2026-12', frequencia:'unica' }); }, 0]
  ];
  formatosEmp.forEach(([nome, aplicar, esperado]) => {
    t.state = estado59(); aplicar(t.state); el('mes').value = '2026-12';
    perto(t.relatorioCasal('2026-12').liquidoEmprestimo, esperado,
      'emprestimo formato: ' + nome + ' = ' + esperado);
  });
  // Conta comum e terceiro nao viram emprestimo entre elas.
  t.state = estado59();
  t.state.emprestimos = [];
  t.state.terceiros = [{ id:'ter1', nome:'Claudia', desc:'Emprestimo', total:545, pessoa:'Vanny' }];
  perto(t.relatorioCasal('2026-12').liquidoEmprestimo, 0,
    'emprestimo: Emprestimo MP Vanny e terceiro Claudia nao entram');
  // Detalhe dela: os 545 viraram parcial legitimo dela em dois
  // cartoes (250 num, 295 noutro). Contam uma vez cada no pago
  // dela, nunca como emprestimo nem duplicado entre irmaos.
  t.state = estado59();
  t.state.emprestimos = [];
  t.state.fixas.push({ id:'sant2-60', nome:'Fatura Santander', tipo:'Cartão',
    valor:0, dia:11, startMonth:'2026-11' });
  const mParcial = t.state.meses['2026-12'];
  mParcial.valoresFixos.sant58 = 1000;
  mParcial.fixasPago.sant58 = { pagamentos: [
    { valor: 250, data: '2026-12-10', quem: 'Vanny' }], valor: 250 };
  mParcial.fixasPago['sant2-60'] = { pagamentos: [
    { valor: 250, data: '2026-12-11', quem: 'Casal (Dividir)' }], valor: 250 };
  perto(t.totalPagoGrupoCartao(fixa('sant58'), t.getMes('2026-12')), 250,
    'parcial dela: 250 num cartao conta uma vez, copia do irmao nao');
  perto(t.totalPagoGrupoCartao(fixa('digio58'), t.getMes('2026-12')), 994.99,
    'parcial dela: Digio mantem 295 dela + 699,99 casal, sem apagar o 295');
  const relParcialDez = t.relatorioCasal('2026-12');
  eq(relParcialDez.detalhes.filter(d => d.valor === 250 && d.quem === 'Vanny').length, 1,
    'parcial dela: 250 aparece uma vez no pago da Vanny');
  eq(relParcialDez.detalhes.filter(d => d.valor === 295 && d.quem === 'Vanny').length, 1,
    'parcial dela: 295 aparece uma vez no pago da Vanny');
  perto(relParcialDez.liquidoEmprestimo, 0,
    'parcial dela: 250+295 nao viram emprestimo');
  ok(!html.includes('transfere'), 'nenhuma tela/relatorio menciona transferencia entre elas (60)');


  // ============================================================
  console.log('\n[61] Quarta correcao: duplicado no MESMO registro canonico');
  // Real pos-PR25 identico: historico MP Tami todo num registro
  // (719,56 14/12 + 38 14/12 + 38 17/12 + 719,56 15/12, Tami) e
  // Neon idem (160 casal 05/12 + 1.085,61 Tami 07/12). A regra
  // entre irmaos nao disparava porque nao havia pagamento no irmao.
  const estado61 = () => {
    const e = estado59();
    const m = e.meses['2026-12'];
    m.fixasPago.mptami = { pagamentos: [
      { valor: 719.56, data: '2026-12-14', quem: 'Tami' },
      { valor: 38, data: '2026-12-14', quem: 'Tami' },
      { valor: 38, data: '2026-12-17', quem: 'Tami' },
      { valor: 719.56, data: '2026-12-15', quem: 'Tami' }], valor: 1515.12 };
    delete m.fixasPago.mptami2;
    m.fixasPago.neon58 = { pagamentos: [
      { valor: 160, data: '2026-12-05', quem: 'Casal (Dividir)' },
      { valor: 1085.61, data: '2026-12-07', quem: 'Tami' }], valor: 1245.61 };
    delete m.fixasPago['neon2-59'];
    // Pagador Neon real e Tami; compensa nas alocacoes fabricadas do
    // cenario 58 para manter pago/falta dos prints exatos.
    m.fixasPago.caixa58.pagamentos[0].quem = 'Vanny';
    m.fixasPago.cond58.pagamentos[0].quem = 'Vanny';
    m.fixasPago.space58.pagamentos[0].quem = 'Vanny';
    m.fixasPago.mpv58.pagamentos[0].valor = 232.86;
    m.fixasPago.mpv58.pagamentos[1].valor = 631.00;
    return e;
  };
  t.state = estado61(); el('mes').value = '2026-12';
  const m61 = t.getMes('2026-12');
  perto(t.totalPagoGrupoCartao(fixa('mptami'), m61), 719.56,
    'real61: MP pago 719,56, conjunto copiado no mesmo registro uma vez');
  perto(t.restanteFixa(fixa('mptami'), '2026-12'), 1089.50,
    'real61: MP falta 1.089,50');
  eq(t.pagamentosIgnoradosGrupoCartao(fixa('mptami'), m61).length, 3,
    'real61: MP historico mostra 3 ignorados do conjunto');
  perto(t.getValorFixa(fixa('neon58'), m61, '2026-12'), 1085.61,
    'real61: Neon previsto 1.085,61, excedente nao infla');
  perto(t.totalPagoGrupoCartao(fixa('neon58'), m61), 1085.61,
    'real61: Neon pago 1.085,61, 160 excedente ignorado');
  eq(t.pagamentosIgnoradosGrupoCartao(fixa('neon58'), m61).length, 1,
    'real61: Neon historico mostra o 160 ignorado');
  const rel61 = t.relatorioCasal('2026-12');
  perto(rel61.previsto, 10775.17, 'real61: previsto 10.775,17');
  perto(rel61.total, 6455.00, 'real61: pago 6.455,00');
  perto(rel61.falta, 4320.17, 'real61: falta 4.320,17');
  perto(rel61.faltaVanny, 1718.75, 'real61: falta Vanny 1.718,75');
  perto(rel61.faltaTami, 2601.42, 'real61: falta Tami 2.601,42');
  perto(rel61.liquidoEmprestimo, 0, 'real61: sem emprestimo');
  perto(t.dashboardResumo('2026-12', '2026-12-18').saldoPrevisto, -1982.81,
    'real61: saldo -1.982,81');
  eq(t.dadosChecklist('2026-12').pagas, 12, 'real61: checklist 12 de 15');
  // Botao contar mesmo assim: aparece, persiste no mes e soma.
  const ign61 = t.pagamentosIgnoradosGrupoCartao(fixa('mptami'), m61);
  const hist61 = t.historicoPagamentosHTML(
    t.pagamentosGrupoCartao(fixa('mptami'), m61), 'mptami', 'Fatura MP Tami', ign61);
  ok(hist61.includes('Contar mesmo assim') &&
     hist61.includes('conjunto de pagamentos copiado'),
    'real61: historico explica e oferece contar mesmo assim');
  const ign38 = ign61.find(pg => pg.valor === 38);
  t.contarPagamentoMesmoAssim(ign38.cartaoCanonicoId, ign38.chaveForcar);
  perto(t.totalPagoGrupoCartao(fixa('mptami'), t.getMes('2026-12')), 757.56,
    'contar mesmo assim: 38 forcado soma 719,56+38');
  ok(t.state.meses['2026-12'].pagamentosForcadosReconciliacao[ign38.cartaoCanonicoId]
       .includes(ign38.chaveForcar),
    'contar mesmo assim: escolha gravada no mes (persiste no save)');
  // Repeticao unica legitima no mesmo registro/pagador conta as duas.
  t.state = estadoRep();
  t.state.meses['2026-12'].fixasPago.neon58 = { pagamentos: [
    { valor: 100, data: '2026-12-05', quem: 'Tami' },
    { valor: 100, data: '2026-12-12', quem: 'Tami' }], valor: 200 };
  perto(t.totalPagoGrupoCartao(fixa('neon58'), t.getMes('2026-12')), 200,
    'repetido legitimo61: 100+100 mesmo pagador sem par conta os dois');
  // Parciais dela 250/295 continuam intactos.
  t.state = estado61(); el('mes').value = '2026-12';
  const rel61b = t.relatorioCasal('2026-12');
  eq(rel61b.detalhes.filter(d => d.valor === 252.98 && d.quem === 'Vanny').length, 1,
    'real61: Santander dela uma vez, sem duplicar');
  eq(rel61b.detalhes.filter(d => d.valor === 295 && d.quem === 'Vanny').length, 1,
    'real61: parcial dela 295 Digio uma vez');
  ok(!html.includes('transfere'), 'nenhuma tela menciona transferencia (61)');


  // ============================================================
  console.log('\n[62] Divisao de compra em itens');
  const divisaoServe = [
    { descricao: 'Feira da casa', categoria: 'Alimentação (feira do mês)', valor: 67.65 },
    { descricao: 'Ração', categoria: 'Pets', valor: 40.00 }
  ];
  const valida62 = t.validarDivisaoCompra(107.65, divisaoServe);
  eq(valida62.fecha, true, 'divisao62: 67,65 + 40,00 fecha 107,65');
  perto(valida62.restante, 0, 'divisao62: restante zero');
  const errada62 = t.validarDivisaoCompra(107.65, [
    divisaoServe[0], { descricao: 'Ração', categoria: 'Pets', valor: 30 }]);
  eq(errada62.fecha, false, 'divisao62: soma errada nao fecha');
  perto(errada62.restante, 10, 'divisao62: restante visivel de 10,00');
  ok(errada62.erro.includes('faltam'), 'divisao62: erro explica quanto falta');
  ok(t.subcategoriasCompra().some(x => x.descricao === 'Castração') &&
     t.subcategoriasCompra().some(x => x.descricao === 'Areia/higiene'),
    'divisao62: atalhos pets castracao/remedio/areia existem');
  t.state = estadoBase(); el('mes').value = '2026-12';
  eq(t.registrarSubcategoriaCompra('Tapete higiênico', 'Pets'), true,
    'divisao62: criar outra subcategoria salva atalho');
  ok(t.subcategoriasCompra().some(x => x.descricao === 'Tapete higiênico'),
    'divisao62: subcategoria criada aparece nos atalhos');

  // Previa PDF/print: Mercadinho Serve do print dela.
  t.state = estadoBase(); el('mes').value = '2026-12';
  fixa('fatura').diaFechamento = 20;
  t.faturaPreview = { cartaoId: 'fatura', mes: '2026-12', total: 107.65,
    vencimento: '2026-12-20', origem: 'print', avisos: [], itens: [
      { desc: 'MERCADINHO SERVE', valor: 107.65, data: '2026-12-14',
        categoria: 'Alimentação (feira do mês)' }] };
  t.renderFaturaPreview();
  ok(el('faturaPreview').innerHTML.includes('Dividir em itens'),
    'divisao62: previa tem botao Dividir em itens');
  eq(t.abrirDivisaoPreviaFatura(0), true, 'divisao62: editor abre da previa');
  ok(el('modal-root').innerHTML.includes('Castração') &&
     el('modal-root').innerHTML.includes('Veterinário') &&
     el('modal-root').innerHTML.includes('Brinquedo'),
    'divisao62: editor mostra atalhos pets');
  t.divisaoCompraEditor.subitens = [
    { descricao: 'Feira da casa', categoria: 'Alimentação (feira do mês)', valor: 67.65 },
    { descricao: 'Ração', categoria: 'Pets', valor: 30 }];
  eq(t.confirmarDivisaoCompra(), false, 'divisao62: editor trava soma errada');
  ok(el('modal-root').innerHTML.includes('Faltam'),
    'divisao62: editor mostra restante quando nao fecha');
  t.atualizarSubitemDivisao(1, 'valor', '40,00');
  eq(t.confirmarDivisaoCompra(), true, 'divisao62: editor salva soma fechando');
  eq(t.faturaPreview.itens[0].subitens.length, 2,
    'divisao62: subitens ficam no item da previa');
  ok(el('faturaPreview').innerHTML.includes('Ração') &&
     el('faturaPreview').innerHTML.includes('Editar divisão'),
    'divisao62: previa mostra resumo e editar divisao');
  el('faturaTotalInput').value = '107.65';
  el('faturaVencInput').value = '2026-12-20';
  el('faturaLimiteInput').value = '';
  eq(await t.confirmarFatura(), true, 'divisao62: confirma fatura dividida');
  const an62 = t.analiseCartoes('2026-12');
  perto(an62.totalGastos, 107.65, 'divisao62: analise total nao duplica');
  perto(an62.porCategoria['Alimentação (feira do mês)'], 67.65,
    'divisao62: analise alimentacao 67,65');
  perto(an62.porCategoria.Pets, 40, 'divisao62: analise pets 40,00');
  eq(an62.relatorio.subcategorias.length, 2,
    'divisao62: relatorio lista subcategorias');
  perto(an62.relatorio.subcategorias.find(x => x.nome === 'Ração').total, 40,
    'divisao62: relatorio racao 40,00');
  const cats62 = t.categoriasDetalhadas('2026-12');
  perto(cats62.porCategoria.Pets, 40, 'divisao62: categorias detalhadas pets');
  perto(cats62.subcategorias.find(x => x.nome === 'Ração').total, 40,
    'divisao62: onde economizar subcategoria racao');
  ok(t.relatorioCartoesExatoHTML(an62.relatorio).includes('Itens detalhados'),
    'divisao62: relatorio exato mostra itens detalhados');
  t.renderEconomia('2026-12');
  ok(el('economiaConteudo').innerHTML.includes('Ração'),
    'divisao62: Onde economizar mostra racao separada');
  ok(t.textoEconomia('2026-12').includes('Ração'),
    'divisao62: texto economia mostra subcategoria');
  // Editar/remover depois de importada desfaz a separacao.
  eq(t.abrirDivisaoItemFaturaImportada('2026-12', 'fatura', 0), true,
    'divisao62: edita divisao depois de importada');
  eq(t.removerDivisaoCompraEditor(), true, 'divisao62: remove divisao depois');
  const anSem62 = t.analiseCartoes('2026-12');
  perto(anSem62.porCategoria['Alimentação (feira do mês)'], 107.65,
    'divisao62: sem divisao volta categoria da compra');
  eq(anSem62.porCategoria.Pets || 0, 0, 'divisao62: sem divisao pets some');

  // Tempo real parcelado: subitens escalam por parcela e somam.
  t.state = estadoBase(); el('mes').value = '2026-12';
  const erroTempo62 = t.adicionarCompraCartao({ cartaoId: 'fatura',
    desc: 'Mercadinho Serve', valorTotal: 107.65, data: '2026-12-14',
    parcelas: 1, quem: 'Casal', categoria: 'Alimentação (feira do mês)',
    subitens: [divisaoServe[0]] });
  ok(!!erroTempo62.erro, 'divisao62: tempo real rejeita divisao incompleta');
  const compra62 = t.adicionarCompraCartao({ cartaoId: 'fatura',
    desc: 'Mercadinho Serve', valorTotal: 107.65, data: '2026-12-14',
    parcelas: 2, quem: 'Casal', categoria: 'Alimentação (feira do mês)',
    subitens: divisaoServe }).compra;
  ok(!!compra62 && compra62.subitens.length === 2,
    'divisao62: tempo real salva subitens');
  const oc62 = t.comprasCartaoDoMes('2027-01', 'fatura')
    .find(o => o.compraId === compra62.id);
  perto(oc62.subitens.reduce((soma, x) => soma + x.valor, 0), oc62.valor,
    'divisao62: parcela seguinte subitens fecham a parcela');
  t.abrirModalCompraCartao('fatura', compra62.id);
  ok(t.modalAtual.campos.some(c => c.id === 'subitens' && c.tipo === 'divisaoCompra'),
    'divisao62: modal tempo real tem campo divisao');
  ok(el('modal-root').innerHTML.includes('Editar divisão'),
    'divisao62: modal tempo real mostra editar divisao');
  t.fecharModalSistema();
  const editErro62 = t.editarCompraCartao(compra62.id, { valorTotal: 120 });
  ok(!!editErro62.erro, 'divisao62: mudar total sem ajustar divisao trava');
  eq(t.editarCompraCartao(compra62.id, { subitens: null }).compra.subitens, undefined,
    'divisao62: remover divisao tempo real desfaz');

  // Lancamento normal pelo modal, sem cartao.
  t.state = estadoBase(); el('mes').value = '2026-12';
  t.abrirModalLancamento();
  Object.assign(t.modalAtual.valores, { valor: '107,65', tipo: 'gasto',
    responsavel: 'Casal', categoria: 'Mercado', desc: 'Mercadinho Serve',
    forma: 'Pix', data: '2026-12-14', parcelas: 1, repetir: false, status: 'pago' });
  eq(t.abrirDivisaoCampoModal('subitens'), true,
    'divisao62: editor abre do lancamento normal');
  t.divisaoCompraEditor.subitens = divisaoServe.map(x => ({ ...x }));
  eq(t.confirmarDivisaoCompra(), true, 'divisao62: divisao volta ao modal normal');
  ok(!!t.modalAtual && t.modalAtual.valores.subitens.length === 2,
    'divisao62: modal normal preserva valores e divisao');
  eq(t.confirmarModalAtual(), true, 'divisao62: lancamento normal confirma');
  const outro62 = t.state.meses['2026-12'].outros
    .find(x => x.desc === 'Mercadinho Serve');
  ok(!!outro62 && outro62.subitens.length === 2,
    'divisao62: lancamento normal salva subitens');
  const catsNormal62 = t.categoriasDetalhadas('2026-12');
  perto(catsNormal62.porCategoria.Pets, 40,
    'divisao62: lancamento normal pets separado na analise');
  perto(catsNormal62.total, 107.65,
    'divisao62: lancamento normal total sem duplicar');
  t.renderLancamentos('2026-12');
  ok(el('lancBody').innerHTML.includes('Ração') &&
     el('lancBody').innerHTML.includes('Editar divisão'),
    'divisao62: lista lancamentos mostra divisao e editar');
  t.editLancamento('outro', outro62.id);
  ok(t.modalAtual.campos.some(c => c.id === 'subitens'),
    'divisao62: editar lancamento tem divisao');
  eq(t.abrirDivisaoCampoModal('subitens'), true,
    'divisao62: editor abre da edicao');
  eq(t.removerDivisaoCompraEditor(), true,
    'divisao62: remove divisao na edicao');
  eq(t.confirmarModalAtual(), true, 'divisao62: edicao sem divisao salva');
  eq(outro62.subitens, undefined, 'divisao62: divisao removida do lancamento');
  ok(!html.includes('transfere'), 'nenhuma tela menciona transferencia (62)');


  console.log('\n[63] Digio fechamento/vencimento, print item a item, piscar e performance');
  const estado63 = () => ({
    cfg: { comprasCartaoNaFatura: false, regrasCategoriaEstabelecimento: {} },
    fixas: [
      { id: 'digio', nome: 'Fatura Digio', tipo: 'Cartão', valor: 0, dia: 12,
        startMonth: '2026-11', limite: 1211 },
      { id: 'energia63', nome: 'Energia', tipo: 'Conta', valor: 472.14, dia: 20, startMonth: '2026-11' }
    ],
    dividas: [], metas: [], emprestimos: [], terceiros: [], comprasCartao: [],
    meses: { '2026-12': { salarios: { eu: 2165.74, esp: 4021 }, extras: [], ifood: [], outros: [],
      pessoais: [], fixasPago: {}, adiadas: {}, puladas: {}, vencimentos: {},
      valoresFixos: {}, ocultas: {}, faturas: {} } }
  });
  const printDigio63 = [
    'COMPRA ANTIGA LOJA R$ 443,98', '01/12/2026',
    'BRITO E NEVES SER R$ 75,00', '15/12/2026 - Parcela 1 de 2',
    'PET E AVES R$ 35,75', '16/12/2026 - Parcela 1 de 2',
    'OUTRA COMPRA R$ 2,10', '17/12/2026'
  ].join('\n');
  // Parser: data/parcela embaixo da compra (print real) preservadas
  const parse63 = t.parsePrintFaturaTexto(printDigio63, '2026-12');
  eq(parse63.itens.length, 4, 'digio63: print le 4 itens');
  const brito63 = parse63.itens.find(i => /BRITO/.test(i.desc));
  const pet63 = parse63.itens.find(i => /PET E AVES/.test(i.desc));
  ok(brito63 && brito63.data === '2026-12-15' && brito63.parcelaAtual === 1 && brito63.parcelaTotal === 2,
     'digio63: Brito 75,00 preserva data e parcela 1/2');
  ok(pet63 && pet63.data === '2026-12-16' && pet63.parcelaAtual === 1 && pet63.parcelaTotal === 2,
     'digio63: Pet e Aves 35,75 preserva data e parcela 1/2');
  eq(t.estimativaDiaFechamentoCartao({ dia: 12 }), 5, 'digio63: vencimento 12 sugere fechamento dia 5');
  eq(t.estimativaDiaVencimentoCartao(5), 10, 'digio63: fechamento dia 5 sugere vencimento dia 10');
  // Prévia: fechamento em branco pede ali mesmo, destino por item e totais por mês
  t.state = estado63(); el('mes').value = '2026-12'; t.render(); t.irParaAba('cartoes', true);
  t.processarTextosPrintFatura([printDigio63], 'digio', '2026-12');
  ok(t.faturaPreview && t.faturaPreview.fechamentoPendente === true,
     'digio63: fechamento em branco nao roteia calado, pede na previa');
  eq(t.faturaPreview.diaFechamentoSugerido, 5, 'digio63: previa sugere fechamento dia 5');
  eq(t.faturaPreview.diaVencimentoInformado, 10, 'digio63: previa sugere vencimento dia 10 (cadastro estava 12)');
  const grupos63 = Object.fromEntries(t.faturaPreview.grupos.map(g => [g.mes, g]));
  perto(grupos63['2026-12'].total, 443.98, 'digio63: item 01/12 fica na fatura de dezembro');
  perto(grupos63['2027-01'].total, 112.85, 'digio63: compras 15-17/12 vao para janeiro');
  eq(grupos63['2027-01'].vencimento, '2027-01-10', 'digio63: janeiro vence 10/01');
  const previa63HTML = el('faturaPreview').innerHTML;
  ok(previa63HTML.includes('faturaFechamentoInput') && previa63HTML.includes('faturaVencimentoDiaInput'),
     'digio63: previa pede fechamento e vencimento ali mesmo');
  ok(previa63HTML.includes('fatura de dezembro de 2026') && previa63HTML.includes('fatura de janeiro de 2027'),
     'digio63: previa mostra destino por item');
  ok(previa63HTML.includes(t.fmt(443.98)) && previa63HTML.includes(t.fmt(112.85)),
     'digio63: previa mostra totais por mes');
  // Confirmar salva fechamento 5 + vencimento 10 e grava cada mês
  el('faturaTotalInput').value = '556,83';
  el('faturaVencInput').value = '2027-01-10';
  el('faturaFechamentoInput').value = '5';
  el('faturaVencimentoDiaInput').value = '10';
  el('faturaLimiteInput').value = '';
  sb.__motivoDivergencia = '';
  eq(await t.confirmarFatura(), true, 'digio63: confirmar print confirma');
  eq(fixa('digio').diaFechamento, 5, 'digio63: fechamento dia 5 salvo no cartao');
  eq(fixa('digio').dia, 10, 'digio63: vencimento divergente corrigido para dia 10');
  perto(t.state.meses['2026-12'].valoresFixos.digio, 443.98, 'digio63: dezembro oficial 443,98');
  perto(t.state.meses['2027-01'].valoresFixos.digio, 112.85, 'digio63: janeiro oficial 112,85');
  eq(t.state.meses['2026-12'].faturas.digio.itens.length, 1, 'digio63: dezembro com 1 item');
  eq(t.state.meses['2027-01'].faturas.digio.itens.length, 3, 'digio63: janeiro com 3 itens');
  ok(t.state.meses['2027-01'].faturas.digio.itens.some(i => /BRITO/.test(i.desc) && i.parcelaTotal === 2),
     'digio63: Brito 1/2 gravado em janeiro');
  perto(t.parcelasConhecidasImportadas('digio', '2027-02').total, 110.75,
     'digio63: Brito + Pet e Aves geram 2/2 em fevereiro (75 + 35,75)');
  // Assaí 17/12 1/2 tempo real: janeiro, 2/2 fevereiro
  const assai63 = t.adicionarCompraCartao({ cartaoId: 'digio', desc: 'Assaí Atacadista',
    valorTotal: 246.26, data: '2026-12-17', parcelas: 2, quem: 'Casal' }).compra;
  eq(t.mesInicialCompraCartao(assai63), '2027-01', 'digio63: Assai 17/12 1/2 cai em janeiro');
  ok(t.comprasCartaoDoMes('2027-02').some(c => c.compraId === assai63.id && c.parcelaAtual === 2),
     'digio63: Assai 2/2 cai em fevereiro');
  // Reimportar mesmo print com tudo no mês errado: move sem duplicar
  t.state = estado63(); el('mes').value = '2026-12'; t.render(); t.irParaAba('cartoes', true);
  t.state.meses['2026-12'].valoresFixos.digio = 556.83;
  t.state.meses['2026-12'].faturas.digio = { total: 556.83, itens: parse63.itens.map(i => ({ ...i })) };
  t.processarTextosPrintFatura([printDigio63], 'digio', '2026-12');
  ok((t.faturaPreview.movimentos || []).length >= 3,
     'digio63: reimportar detecta itens no mes errado para mover');
  el('faturaTotalInput').value = '556,83';
  el('faturaVencInput').value = '2027-01-10';
  el('faturaFechamentoInput').value = '5';
  el('faturaVencimentoDiaInput').value = '10';
  el('faturaLimiteInput').value = '';
  eq(await t.confirmarFatura(), true, 'digio63: reimportar confirma');
  perto(t.state.meses['2026-12'].valoresFixos.digio, 443.98, 'digio63: reimportar dezembro volta a 443,98');
  perto(t.state.meses['2027-01'].valoresFixos.digio, 112.85, 'digio63: reimportar janeiro 112,85');
  eq(t.state.meses['2026-12'].faturas.digio.itens.length +
     t.state.meses['2027-01'].faturas.digio.itens.length, 4,
     'digio63: reimportar move sem duplicar (4 itens no total)');
  eq(fixa('digio').dia, 10, 'digio63: reimportar tambem corrige vencimento para dia 10');
  // Modal de compra sem fechamento pede e salva
  t.state = estado63(); el('mes').value = '2026-12'; t.render(); t.irParaAba('cartoes', true);
  t.abrirModalCompraCartao('digio');
  const campoFech63 = t.modalAtual.campos.find(c => c.id === 'diaFechamento');
  const campoVenc63 = t.modalAtual.campos.find(c => c.id === 'diaVencimento');
  ok(campoFech63 && campoFech63.valor === 5, 'digio63: modal compra pede fechamento sugerindo dia 5');
  ok(campoVenc63 && campoVenc63.valor === 10, 'digio63: modal compra pede vencimento sugerindo dia 10');
  t.modalCampo('desc', 'Assaí Atacadista', true);
  t.modalCampo('valor', '246,26', true);
  t.modalCampo('data', '2026-12-17');
  t.modalCampo('parcelas', 2);
  eq(t.confirmarModalAtual(), true, 'digio63: modal compra confirma');
  eq(fixa('digio').diaFechamento, 5, 'digio63: modal compra salva fechamento');
  eq(fixa('digio').dia, 10, 'digio63: modal compra salva vencimento');
  eq(t.mesInicialCompraCartao(t.state.comprasCartao[0]), '2027-01',
     'digio63: compra do modal 17/12 cai em janeiro');
  // Lançamento normal no crédito sem fechamento pede e salva
  t.state = estado63(); el('mes').value = '2026-12'; t.render(); t.irParaAba('lancamentos', true);
  t.abrirModalLancamento();
  t.modalCampo('forma', 'Cartão de crédito', true);
  t.modalCampo('cartaoId', 'digio', true);
  eq(t.modalAtual.valores.diaFechamento, 5, 'digio63: lancamento normal sugere fechamento dia 5');
  eq(t.modalAtual.valores.diaVencimento, 10, 'digio63: lancamento normal sugere vencimento dia 10');
  t.modalCampo('valor', '100,00', true);
  t.modalCampo('desc', 'Loja exemplo', true);
  t.modalCampo('data', '2026-12-17');
  eq(t.confirmarModalAtual(), true, 'digio63: lancamento normal confirma');
  eq(fixa('digio').diaFechamento, 5, 'digio63: lancamento normal salva fechamento');
  eq(fixa('digio').dia, 10, 'digio63: lancamento normal salva vencimento');
  eq(t.mesInicialCompraCartao(t.state.comprasCartao[0]), '2027-01',
     'digio63: lancamento normal 17/12 cai em janeiro');
  // Troca de mês aplica imediatamente (bug: campo janeiro, conteúdo dezembro)
  t.state = estado63(); el('mes').value = '2026-12'; t.render(); t.irParaAba('fixas', true);
  eq(t.trocarMes('2027-01'), true, 'mes63: trocarMes aceita janeiro');
  eq(el('mes').value, '2027-01', 'mes63: campo mostra janeiro');
  ok(el('fixasBody').innerHTML.length > 0, 'mes63: conteudo de janeiro renderizado na hora');
  eq(t.trocarMes('2026-12'), true, 'mes63: voltar para dezembro aplica na hora');
  eq(t.trocarMes('2027-13x'), false, 'mes63: mes invalido nao troca');
  ok(html.includes("addEventListener('input'") && html.includes('trocarMes(e.target.value)'),
     'mes63: campo de mes escuta input do teclado, nao so change');
  // Piscar/performance: save só página ativa, sem blur, pdf preguiçoso, Firebase sem cascata
  t.state = estado63(); el('mes').value = '2026-12'; t.render(); t.irParaAba('fixas', true);
  el('economiaConteudo').innerHTML = 'SENTINELA-ECO-63';
  el('cartoesItensBody').innerHTML = 'SENTINELA-CARTOES-63';
  t.save();
  eq(el('economiaConteudo').innerHTML, 'SENTINELA-ECO-63',
     'perf63: save nao re-renderiza Economia escondida');
  eq(el('cartoesItensBody').innerHTML, 'SENTINELA-CARTOES-63',
     'perf63: save nao re-renderiza Cartoes escondida');
  ok(!html.includes('backdrop-filter'), 'perf63: sem backdrop-filter/blur custoso');
  ok(!/<script[^>]+pdf\.min\.js/.test(html) && html.includes('function carregarPdfJs'),
     'perf63: pdf.js carrega so ao importar PDF');
  ok(html.includes('<script defer src="https://unpkg.com/@phosphor-icons/web">'),
     'perf63: icones com defer, sem bloquear abertura');
  ok(html.includes('uidOuvindoFirebase') && html.includes('data._meta.aparelho === idAparelho'),
     'perf63: Firebase ouve uma vez e ignora eco do proprio aparelho');
  ok(html.includes('agendarSalvarFirebase()') && html.includes("window.addEventListener('pagehide'"),
     'perf63: nuvem com debounce e despejo ao fechar/minimizar');
  ok(html.includes('prefers-reduced-motion'), 'perf63: movimento reduzido respeitado');
  // Dezembro dos prints continua exato depois de tudo
  t.state = estado58(); el('mes').value = '2026-12';
  const rel63 = t.relatorioCasal('2026-12');
  perto(rel63.previsto, 10775.17, 'dezembro63: previsto continua 10.775,17');
  perto(rel63.total, 6455.00, 'dezembro63: pago continua 6.455,00');
  perto(rel63.falta, 4320.17, 'dezembro63: falta continua 4.320,17');
  ok(!html.includes('transfere'), 'nenhuma tela menciona transferencia (63)');

  console.log('\n[64] Cartoes dez != jan e seta do teclado aplica na hora');
  // Cenário do resíduo real: dezembro Digio importada 556,83,
  // reconciliado 994,99, acumulado 123,13; janeiro só a parcela 2/2.
  const estado64 = () => ({
    cfg: { comprasCartaoNaFatura: false, regrasCategoriaEstabelecimento: {} },
    fixas: [{ id: 'digio', nome: 'Fatura Digio', tipo: 'Cartão', valor: 0, dia: 10,
      diaFechamento: 5, startMonth: '2026-11', limite: 1211 }],
    dividas: [], metas: [], emprestimos: [], terceiros: [],
    comprasCartao: [{ id: 'assai64', cartaoId: 'digio', desc: 'Assaí Atacadista',
      valorTotal: 246.26, data: '2026-12-03', parcelas: 2, quem: 'Casal',
      categoria: 'Alimentação (feira do mês)', mesFaturaInicial: '2026-12',
      ocorrencias: { '2026-12': { status: 'mantida' } } }],
    meses: {
      '2026-12': { salarios: { eu: 0, esp: 0 }, extras: [], ifood: [], outros: [],
        pessoais: [], fixasPago: {}, adiadas: {}, puladas: {}, vencimentos: {},
        valoresFixos: { digio: 994.99 }, ocultas: {},
        faturas: { digio: { total: 556.83, itens: [{ desc: 'MRREAL', valor: 556.83, data: '2026-12-14' }] } } },
      '2027-01': { salarios: { eu: 0, esp: 0 }, extras: [], ifood: [], outros: [],
        pessoais: [], fixasPago: {}, adiadas: {}, puladas: {}, vencimentos: {},
        valoresFixos: { digio: 123.13 }, ocultas: {}, faturas: {} }
    }
  });
  t.state = estado64(); el('mes').value = '2026-12'; t.render();
  t.irParaAba('cartoes', true);
  eq(t.abaAtivaAtual, 'cartoes', 'mes64: aba ativa ja no clique, sem esperar frame');
  const formacaoDez64 = el('faturaFormacao').innerHTML;
  ok(formacaoDez64.includes(t.fmt(556.83)) && formacaoDez64.includes(t.fmt(994.99))
     && formacaoDez64.includes(t.fmt(123.13)),
     'mes64: dezembro mostra importada 556,83, reconciliado 994,99, acumulado 123,13');
  // Seta pra cima com value nativo defasado (Chrome só entrega no
  // blur): aplica janeiro na hora, sem sair do campo.
  el('mes').value = '2026-12';
  let preveniu64 = false;
  eq(t.tratarTeclaMes({ key: 'ArrowUp', preventDefault: () => { preveniu64 = true; } }), true,
     'mes64: seta pra cima tratada');
  eq(preveniu64, true, 'mes64: seta nao deixa o nativo mudar so o segmento');
  eq(el('mes').value, '2027-01', 'mes64: campo janeiro na hora');
  const formacaoJan64 = el('faturaFormacao').innerHTML;
  ok(formacaoJan64 !== formacaoDez64, 'mes64: bloco Cartoes janeiro diferente de dezembro');
  ok(!formacaoJan64.includes(t.fmt(556.83)) && !formacaoJan64.includes(t.fmt(994.99)),
     'mes64: janeiro sem importada/reconciliado de dezembro');
  ok(formacaoJan64.includes(t.fmt(123.13)) && formacaoJan64.includes('2/2'),
     'mes64: janeiro mostra parcela 2/2 de 123,13');
  // Seta pra baixo volta; tecla comum nao mexe; Shift+seta = ano
  eq(t.tratarTeclaMes({ key: 'ArrowDown', preventDefault: () => {} }), true,
     'mes64: seta pra baixo tratada');
  eq(el('mes').value, '2026-12', 'mes64: voltou para dezembro na hora');
  ok(el('faturaFormacao').innerHTML.includes(t.fmt(556.83)),
     'mes64: dezembro de volta com a importada dele');
  eq(t.tratarTeclaMes({ key: 'a', preventDefault: () => {} }), false,
     'mes64: tecla comum nao troca o mes');
  eq(el('mes').value, '2026-12', 'mes64: mes intacto apos tecla comum');
  eq(t.tratarTeclaMes({ key: 'ArrowUp', shiftKey: true, preventDefault: () => {} }), true,
     'mes64: Shift+seta tratada');
  eq(el('mes').value, '2027-12', 'mes64: Shift+seta avanca um ano');
  ok(html.includes("addEventListener('keydown', tratarTeclaMes)"),
     'mes64: campo de mes escuta keydown das setas');
  // Dezembro dos prints intacto
  t.state = estado58(); el('mes').value = '2026-12';
  const rel64 = t.relatorioCasal('2026-12');
  perto(rel64.previsto, 10775.17, 'dezembro64: previsto continua 10.775,17');
  perto(rel64.total, 6455.00, 'dezembro64: pago continua 6.455,00');
  perto(rel64.falta, 4320.17, 'dezembro64: falta continua 4.320,17');


  console.log('\n[65] Fechamento informado re-roteia sem reimportar + Santander sem falsa projecao');
  // Cenario real pos-PR #29: Digio fecha 5/vence 10, mas cadastro
  // estava vencendo 12 e sem fechamento; print inteiro importado em
  // dezembro, janeiro so com 123,12 e Santander repetindo 252,98.
  const itensPrint65 = [
    { desc: 'MRREAL', valor: 64.00, data: '2026-12-14' },
    { desc: 'MERCADINHO SERVE', valor: 107.65, data: '2026-12-14' },
    { desc: 'TENEGAS', valor: 20.76, data: '2026-12-14' },
    { desc: 'JOSEANYCARLADA', valor: 9.90, data: '2026-12-15' },
    { desc: 'MP*58782282EDIVA', valor: 10.00, data: '2026-12-15' },
    { desc: 'GRANPET', valor: 23.00, data: '2026-12-15' },
    { desc: 'IMARKETMINI', valor: 9.54, data: '2026-12-15' },
    { desc: 'BRITO E NEVES SER', valor: 75.00, data: '2026-12-15', parcelaAtual: 1, parcelaTotal: 2 },
    { desc: 'DONA DELIA PANIFICADOR', valor: 17.77, data: '2026-12-16' },
    { desc: 'SEST SENAT*SESTSENATPAG', valor: 50.00, data: '2026-12-16' },
    { desc: 'POSTO MANDACARU', valor: 20.61, data: '2026-12-16' },
    { desc: 'PET E AVES', valor: 35.75, data: '2026-12-16', parcelaAtual: 1, parcelaTotal: 2 }
  ];
  const estado65 = () => ({
    cfg: { comprasCartaoNaFatura: false, regrasCategoriaEstabelecimento: {} },
    fixas: [
      { id: 'digio65', nome: 'Fatura Digio', tipo: 'Cartão', valor: 0, dia: 12,
        startMonth: '2026-11', limite: 1211 },
      { id: 'sant65', nome: 'Fatura Santander', tipo: 'Cartão', valor: 0, dia: 10,
        startMonth: '2026-11' },
      { id: 'energia65', nome: 'Energia', tipo: 'Conta', valor: 472.14, dia: 20,
        startMonth: '2026-11' }
    ],
    dividas: [], metas: [], emprestimos: [], terceiros: [],
    comprasCartao: [{ id: 'assai65', cartaoId: 'digio65', desc: 'Assaí Atacadista',
      valorTotal: 246.26, data: '2026-12-17', parcelas: 2, quem: 'Casal',
      categoria: 'Alimentação (feira do mês)', mesFaturaInicial: '2026-12',
      mesFaturaTravado: true,
      ocorrencias: { '2026-12': { status: 'mantida' } } }],
    meses: {
      '2026-12': { salarios: { eu: 0, esp: 0 }, extras: [], ifood: [], outros: [],
        pessoais: [], adiadas: {}, puladas: {}, ocultas: {},
        vencimentos: { digio65: '2026-12-12', sant65: '2026-12-10' },
        valoresFixos: { digio65: 994.99, sant65: 252.98 },
        fixasPago: {
          digio65: { pagamentos: [
            { valor: 295, data: '2026-12-14', quem: 'Vanny' },
            { valor: 699.99, data: '2026-12-14', quem: 'Casal (Dividir)' }], valor: 994.99 },
          sant65: { pagamentos: [
            { valor: 250, data: '2026-12-14', quem: 'Vanny' },
            { valor: 2.98, data: '2026-12-17', quem: 'Tami' }], valor: 252.98 },
          energia65: { pagamentos: [{ valor: 472.14, data: '2026-12-14', quem: 'Vanny' }], valor: 472.14 }
        },
        faturas: { digio65: { total: 556.83, origem: 'print', vencimento: '2026-12-12',
          itens: [
            { desc: 'CAMPINEIRA', valor: 54.16, data: '2026-12-01' },
            { desc: 'JORGE', valor: 29.80, data: '2026-12-01' },
            { desc: 'ASSAI ATACADISTA', valor: 28.89, data: '2026-12-01' },
            ...itensPrint65.map(i => ({ ...i }))
          ] } } },
      '2027-01': { salarios: { eu: 0, esp: 0 }, extras: [], ifood: [], outros: [],
        pessoais: [], fixasPago: {}, adiadas: {}, puladas: {}, ocultas: {},
        vencimentos: { digio65: '2027-01-08', sant65: '2027-01-10' },
        valoresFixos: { digio65: 123.12, sant65: 252.98 }, faturas: {} }
    }
  });
  t.state = estado65(); el('mes').value = '2027-01'; t.render(); t.irParaAba('fixas', true);
  eq(t.cartaoPrecisaFechamento(fixa('digio65')), true,
     'fechamento65: Digio importado/formacao sem fechamento precisa informar');
  ok(el('fixasBody').innerHTML.includes('Falta o dia de fechamento — informar agora') &&
     el('fixasBody').innerHTML.includes("abrirModalFechamentoCartao('digio65')"),
     'fechamento65: aviso acionavel em Contas');
  ok(!t.fixasDoMes('2027-01').some(f => f.id === 'sant65'),
     'santander65: janeiro repetido sem compra/parcela nao aparece em Contas');
  perto(t.valorCartaoFalsaProjecao(fixa('sant65'), '2027-01', t.getMes('2027-01')), 252.98,
     'santander65: 252,98 de janeiro identificado como falsa projecao');
  perto(t.getValorFixa(fixa('sant65'), t.getMes('2027-01'), '2027-01'), 0,
     'santander65: janeiro nao entra no previsto');
  perto(t.getValorFixa(fixa('sant65'), t.getMes('2026-12'), '2026-12'), 252.98,
     'santander65: dezembro continua 252,98');
  t.irParaAba('cartoes', true);
  ok(el('faturaFormacao').innerHTML.includes('Falta o dia de fechamento — informar agora'),
     'fechamento65: aviso acionavel na fatura em formacao');
  ok(el('cartoesLimites').innerHTML.includes('Falta o dia de fechamento — informar agora'),
     'fechamento65: aviso acionavel no card do cartao');
  t.normalizarDados();
  eq(t.state.meses['2027-01'].valoresFixos.sant65, undefined,
     'santander65: normalizacao apaga falsa projecao de janeiro');
  perto(t.state.meses['2026-12'].valoresFixos.sant65, 252.98,
     'santander65: normalizacao nao toca dezembro');
  // Modal sugere 5/10 e confirmar re-roteia sem reimportar
  el('mes').value = '2027-01'; t.render(); t.irParaAba('fixas', true);
  eq(t.abrirModalFechamentoCartao('digio65'), true, 'fechamento65: modal abre');
  eq(t.modalAtual.valores.diaFechamento, 5, 'fechamento65: modal sugere fechamento dia 5');
  eq(t.modalAtual.valores.diaVencimento, 10, 'fechamento65: modal sugere vencimento dia 10');
  eq(t.confirmarModalAtual(), true, 'fechamento65: confirmar salva e re-roteia');
  eq(fixa('digio65').diaFechamento, 5, 'fechamento65: fechamento dia 5 salvo');
  eq(fixa('digio65').dia, 10, 'fechamento65: vencimento corrigido para dia 10');
  eq(t.cartaoPrecisaFechamento(fixa('digio65')), false,
     'fechamento65: aviso some depois de informar');
  const dez65 = t.state.meses['2026-12'], jan65 = t.state.meses['2027-01'];
  eq(dez65.faturas.digio65.itens.length, 3, 'reroteia65: itens de 01/12 ficam em dezembro');
  perto(dez65.faturas.digio65.total, 112.85, 'reroteia65: importada de dezembro 112,85');
  perto(dez65.valoresFixos.digio65, 994.99, 'reroteia65: fatura paga de dezembro nao muda');
  perto(t.getValorFixa(fixa('digio65'), dez65, '2026-12'), 994.99,
     'reroteia65: dezembro Digio continua 994,99');
  perto(t.totalPagoGrupoCartao(fixa('digio65'), dez65), 994.99,
     'reroteia65: pagamento de dezembro intacto');
  eq(jan65.faturas.digio65.itens.length, 12, 'reroteia65: print 14-16/12 vai para janeiro');
  perto(jan65.faturas.digio65.total, 443.98, 'reroteia65: importada de janeiro 443,98');
  eq(dez65.faturas.digio65.itens.length + jan65.faturas.digio65.itens.length, 15,
     'reroteia65: move sem duplicar (15 itens)');
  perto(t.resumoFaturaEmFormacao('digio65', '2027-01').total, 123.13,
     'reroteia65: Assai 17/12 1/2 entra na formacao de janeiro');
  eq(t.comprasCartaoDoMes('2027-01', 'digio65')[0].status, 'mantida',
     'reroteia65: Assai fora do print continua mantido em janeiro');
  perto(jan65.valoresFixos.digio65, 567.11,
     'reroteia65: janeiro = print 443,98 + Assai 123,13');
  perto(t.getValorFixa(fixa('digio65'), jan65, '2027-01'), 567.11,
     'reroteia65: conta de janeiro aparece com 567,11');
  eq(t.vencimentoFixa(fixa('digio65'), '2027-01', jan65), '2027-01-10',
     'reroteia65: janeiro vence 10/01, nao mais 08/01');
  ok(t.fixasDoMes('2027-01').some(f => f.id === 'digio65') &&
     !t.fixasDoMes('2027-01').some(f => f.id === 'sant65'),
     'reroteia65: janeiro mostra Digio e nao mostra Santander repetido');
  perto(t.parcelasConhecidasImportadas('digio65', '2027-02').total, 110.75,
     'reroteia65: Brito + Pet e Aves projetam 2/2 em fevereiro');
  ok(t.comprasCartaoDoMes('2027-02', 'digio65')
       .some(c => c.compraId === 'assai65' && c.parcelaAtual === 2),
     'reroteia65: Assai 2/2 projeta fevereiro');
  perto(t.getValorFixa(fixa('digio65'), t.getMes('2027-02'), '2027-02'), 233.88,
     'reroteia65: fevereiro = parcelas conhecidas 110,75 + Assai 123,13');
  // Valor manual igual ao mes anterior, informado de proposito, fica
  jan65.valoresFixos.sant65 = 252.98;
  jan65.valoresFixosOrigem = { ...(jan65.valoresFixosOrigem || {}), sant65: 'manual' };
  perto(t.getValorFixa(fixa('sant65'), jan65, '2027-01'), 252.98,
     'santander65: valor manual de janeiro informado de proposito continua');
  ok(t.fixasDoMes('2027-01').some(f => f.id === 'sant65'),
     'santander65: manual aparece em Contas');
  // Dezembro dos prints intacto
  t.state = estado58(); el('mes').value = '2026-12';
  const rel65 = t.relatorioCasal('2026-12');
  perto(rel65.previsto, 10775.17, 'dezembro65: previsto continua 10.775,17');
  perto(rel65.total, 6455.00, 'dezembro65: pago continua 6.455,00');
  perto(rel65.falta, 4320.17, 'dezembro65: falta continua 4.320,17');
  ok(!html.includes('transfere'), 'nenhuma tela menciona transferencia (65)');

  console.log(`\nResultado: ${passed} passaram, ${failed} falharam.`);
  process.exit(failed ? 1 : 0);
})().catch(e => { console.error('ERRO NOS TESTES ASSÍNCRONOS', e); process.exit(1); });
