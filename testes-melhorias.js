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
      this.classList = { add() {}, remove() {}, contains: () => false };
    }
    addEventListener() {} focus() {} click() {} remove() {}
  }
  const storage = {};
  const sandbox = {
    console, setTimeout, Date, JSON, Math, Promise, Blob: class Blob { constructor(parts) { this.parts = parts; } },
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
      querySelectorAll: sel => sel === '.tab'
        ? ['dash','split','individual','fixas','receitas','ifood','outros','dividas','metas','config'].map(t => { const e = new El('tab-' + t); e.dataset.tab = t; return e; })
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
      relatorioPagos, provisaoAnual, valorComputavel, somaComputavel, totalPagoFixa,
      restanteFixa, abrirModalPgto, confirmarPagamento, desfazerPgto, addFixa,
      editFixaFrequencia, exportarBackup, importarBackupJSON, gerarRelatorio,
      copiarResumo, render, fmt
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
        valoresFixos: { energia: 110, conserto: 999, jota: 1200 }, ocultas: {}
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
eq(rel.acertoValor, 255, 'acerto 50/50: efetivo Vanny 550 x Tami 40 -> transfere 255');
ok(rel.acertoTxt.includes('Tami transfere'), 'acerto indica Tami -> Vanny', rel.acertoTxt);
eq(el('pagoVanny').textContent, t.fmt(540), 'card Pago pela Vanny na aba Contas');
eq(el('pagoCasal').textContent, t.fmt(20), 'card Pago pelo Casal na aba Contas');

console.log('\n[5] Pagamento parcial + restante + desfazer só o último');
t.state = estadoBase(); t.state.meses['2026-12'].fixasPago = {};
el('mes').value = '2026-12'; t.render();
t.abrirModalPgto('energia');
eq(Number(el('modal-valor').value), 110, 'modal abre com o valor previsto (110 customizado)');
el('modal-valor').value = '40'; el('modal-quem').value = 'Vanny'; el('modal-data').value = '2026-12-10';
t.confirmarPagamento();
eq(t.totalPagoFixa(t.getMes('2026-12'), 'energia'), 40, 'primeiro parcial registrado (40)');
ok(el('fixasBody').innerHTML.includes('Pagar restante'), 'botão vira "Pagar restante" no parcial');
t.abrirModalPgto('energia');
eq(Number(el('modal-valor').value), 70, 'modal reabre com o restante (70)');
el('modal-valor').value = '70'; el('modal-quem').value = 'Tami'; el('modal-data').value = '2026-12-11';
t.confirmarPagamento();
eq(t.totalPagoFixa(t.getMes('2026-12'), 'energia'), 110, 'parcial + restante quita (110)');
eq(t.restanteFixa(fixa('energia'), '2026-12'), 0, 'restante zerado');
sb.confirm = () => true;
t.desfazerPgto('energia');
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
const respostas = ['anual', '2026-12'];
sb.prompt = () => respostas.shift();
t.editFixaFrequencia('energia');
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
sb.confirm = () => true; sb.alert = () => {};
eq(t.importarBackupJSON(backup), true, 'importar backup válido retorna true');
eq(t.state.fixas[0].nome, 'Energia', 'round-trip restaura os dados');
eq(t.importarBackupJSON('{quebrado'), false, 'importar JSON inválido é recusado');
eq(t.importarBackupJSON('{"foo":1}'), false, 'importar JSON sem contas/meses é recusado');
sb.confirm = () => false;
eq(t.importarBackupJSON(backup), false, 'importar sem confirmar não substitui nada');

console.log('\n[10] PDF e WhatsApp com pago por pessoa');
t.state = estadoBase(); el('mes').value = '2026-12'; t.render();
const pdf = t.gerarRelatorio();
ok(pdf.includes('Quanto já foi pago, por pessoa'), 'PDF tem seção pago por pessoa');
ok(pdf.includes('Pago pela Vanny') && pdf.includes(t.fmt(500)), 'PDF mostra pago pela Vanny (500 formato antigo)');
ok(pdf.includes('Parcela anual JOTA NUNES (Anual)'), 'PDF marca frequência anual');
const whats = t.copiarResumo();
ok(whats.includes('Pago pela Vanny') && whats.includes('Pago pelo Casal') && whats.includes('Falta pagar'), 'WhatsApp inclui pago por pessoa e falta pagar');

console.log(`\nResultado: ${passed} passaram, ${failed} falharam.`);
process.exit(failed ? 1 : 0);
