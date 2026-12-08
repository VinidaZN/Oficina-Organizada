/* Oficina Organizada — SQLite (sql.js) no navegador, salvo em localStorage */
(() => {
  'use strict';

  /* ---------- utilitários ---------- */
  const $ = (s, r = document) => r.querySelector(s);
  const e = (v) => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const brl = (n) => Number(n || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  const dataBr = (s) => { const d = new Date(String(s).replace(' ', 'T')); return isNaN(d) ? s : d.toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }); };
  const norm = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

  const ICONS = {
    painel: 'M3 12l9-9 9 9M5 10v10h14V10',
    pecas: 'M16.5 9.4 7.5 4.21M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16zM3.27 6.96 12 12.01l8.73-5.05M12 22.08V12',
    mov: 'M8 3 4 7l4 4M4 7h16M16 21l4-4-4-4M20 17H4',
    cat: 'M12 2H2v10l9.29 9.29a1 1 0 0 0 1.42 0l6.58-6.58a1 1 0 0 0 0-1.42zM7 7h.01',
    forn: 'M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2M15 18H9M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14M5 18a2 2 0 1 0 4 0a2 2 0 1 0-4 0M15 18a2 2 0 1 0 4 0a2 2 0 1 0-4 0',
    busca: 'M21 21l-4.3-4.3M3 11a8 8 0 1 0 16 0a8 8 0 1 0-16 0',
    mais: 'M5 12h14M12 5v14',
    lua: 'M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z',
    editar: 'M17 3a2.85 2.85 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z',
    lixo: 'M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2',
    alerta: 'M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0zM12 9v4M12 17h.01',
    dinheiro: 'M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6',
    menu: 'M4 6h16M4 12h16M4 18h16',
    baixar: 'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3',
    caixa: 'M21 8v13H3V8M1 3h22v5H1zM10 12h4',
  };
  const ic = (n, cls = '') => `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${ICONS[n]}"/></svg>`;

  /* ---------- banco ---------- */
  const KEY = 'autopecas.sqlite.v1';
  let SQL, db;

  const toB64 = (u8) => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); };
  const fromB64 = (b) => Uint8Array.from(atob(b), c => c.charCodeAt(0));
  const salvar = () => { try { localStorage.setItem(KEY, toB64(db.export())); } catch (_) { /* aba anônima ou cheio */ } db.run('PRAGMA foreign_keys = ON'); };

  function q(sql, params = []) {
    const st = db.prepare(sql); st.bind(params);
    const out = []; while (st.step()) out.push(st.getAsObject()); st.free(); return out;
  }
  const one = (sql, p) => q(sql, p)[0] || {};
  function run(sql, params = []) { db.run(sql, params); salvar(); }

  // Gatilhos de edição/exclusão de movimentações (mesmos de sql/schema.sql); IF NOT EXISTS atualiza bancos já salvos
  const EF = (r) => `(CASE ${r}.tipo WHEN 'entrada' THEN ${r}.quantidade ELSE -${r}.quantidade END)`;
  const GATILHOS_MOV = [
    `CREATE TRIGGER IF NOT EXISTS trg_mov_valida_upd BEFORE UPDATE OF peca_id, tipo, quantidade ON movimentacoes
     BEGIN
       SELECT RAISE(ABORT, 'Edição bloqueada, o estoque da peça ficaria negativo.')
        WHERE EXISTS (SELECT 1 FROM pecas WHERE id IN (OLD.peca_id, NEW.peca_id)
          AND estoque - CASE WHEN id = OLD.peca_id THEN ${EF('OLD')} ELSE 0 END + CASE WHEN id = NEW.peca_id THEN ${EF('NEW')} ELSE 0 END < 0);
     END`,
    `CREATE TRIGGER IF NOT EXISTS trg_mov_aplica_upd AFTER UPDATE OF peca_id, tipo, quantidade ON movimentacoes
     BEGIN
       UPDATE pecas
          SET estoque = estoque - CASE WHEN id = OLD.peca_id THEN ${EF('OLD')} ELSE 0 END + CASE WHEN id = NEW.peca_id THEN ${EF('NEW')} ELSE 0 END
        WHERE id IN (OLD.peca_id, NEW.peca_id);
     END`,
    `CREATE TRIGGER IF NOT EXISTS trg_mov_valida_del BEFORE DELETE ON movimentacoes
     WHEN EXISTS (SELECT 1 FROM pecas WHERE id = OLD.peca_id)
     BEGIN
       SELECT RAISE(ABORT, 'Exclusão bloqueada, o estoque da peça ficaria negativo.')
        WHERE (SELECT estoque FROM pecas WHERE id = OLD.peca_id) - ${EF('OLD')} < 0;
     END`,
    `CREATE TRIGGER IF NOT EXISTS trg_mov_aplica_del AFTER DELETE ON movimentacoes
     BEGIN
       UPDATE pecas SET estoque = estoque - ${EF('OLD')} WHERE id = OLD.peca_id;
     END`,
  ];
  function garantirGatilhos() { GATILHOS_MOV.forEach(g => db.run(g)); salvar(); }

  // várias escritas como uma só: ou entram todas, ou nenhuma
  function tx(fn) {
    db.run('BEGIN');
    try { fn(); db.run('COMMIT'); } catch (err) { db.run('ROLLBACK'); throw err; }
    salvar();
  }

  async function iniciar() {
    SQL = await initSqlJs({ locateFile: f => `https://cdnjs.cloudflare.com/ajax/libs/sql.js/1.10.3/${f}` });
    let bytes = null;
    try { const b = localStorage.getItem(KEY); if (b) bytes = fromB64(b); } catch (_) {}
    if (bytes) { db = new SQL.Database(bytes); db.run('PRAGMA foreign_keys = ON'); garantirGatilhos(); return; }
    await criarBanco();
  }
  async function criarBanco() {
    const [schema, seed] = await Promise.all(['sql/schema.sql', 'sql/seed.sql'].map(u => fetch(u).then(r => r.text())));
    db = new SQL.Database(); db.run(schema); db.run(seed); garantirGatilhos();
  }

  /* ---------- perfil (ADM x Balcão) e dados da loja ---------- */
  const K_PERFIL = 'autopecas.perfil', K_LOJA = 'autopecas.loja';
  const lerLS = (k) => { try { return localStorage.getItem(k); } catch (_) { return null; } };
  const gravarLS = (k, v) => { try { localStorage.setItem(k, v); } catch (_) {} };
  let perfil = lerLS(K_PERFIL) === 'balcao' ? 'balcao' : 'adm';   // ADM é o padrão
  const adm = () => perfil === 'adm';
  const elNome = $('.barra__nome'), elSub = $('.barra__sub'), elPerfil = $('.perfil');
  const LOJA0 = { nome: elNome ? elNome.textContent : '', sub: elSub ? elSub.textContent : '' };
  const loja = () => { try { return { ...LOJA0, ...JSON.parse(lerLS(K_LOJA) || '{}') }; } catch (_) { return { ...LOJA0 }; } };

  function aplicarLoja() {
    const l = loja();
    if (elNome) elNome.textContent = l.nome;
    if (elSub) elSub.textContent = l.sub;
  }
  function aplicarPerfil() {
    if (!elPerfil) return;
    const A = adm(), partes = [...elPerfil.children];
    const av = elPerfil.querySelector('[class*="avatar"]') || partes[0] || elPerfil.appendChild(document.createElement('span'));
    const tx = partes.filter(x => x !== av && !x.contains(av)).pop() || elPerfil.appendChild(document.createElement('span'));
    av.textContent = A ? 'ADM' : 'OO';
    tx.textContent = A ? 'Administrador' : 'Balcão';
    elPerfil.title = 'Perfil e configurações';
  }

  /* ---------- estado e roteamento ---------- */
  const PAGINAS = [
    ['painel', 'Painel', 'OPERAÇÃO'], ['pecas', 'Peças', 'OPERAÇÃO'], ['mov', 'Movimentações', 'OPERAÇÃO'],
    ['cat', 'Categorias', 'CADASTROS'], ['forn', 'Fornecedores', 'CADASTROS'],
  ];
  const st = { busca: '', cat: '' };
  const rota = () => { const h = location.hash.slice(1); return PAGINAS.some(p => p[0] === h) ? h : 'painel'; };

  function menu() {
    const baixos = one('SELECT COUNT(*) n FROM vw_reposicao').n;
    let html = '', grupo = '';
    for (const [id, nome, g] of PAGINAS) {
      if (g !== grupo) { html += `<div class="barra__grupo"><div class="barra__rotulo">${g}</div></div>`; grupo = g; }
      const extra = id === 'pecas' && baixos ? `<span class="conta" title="Peças abaixo do mínimo">${baixos}</span>` : '';
      html += `<a class="barra__item" href="#${id}" ${rota() === id ? 'aria-current="page"' : ''}>${ic(id)}${nome}${extra}</a>`;
    }
    $('#menu').innerHTML = html;
  }

  const vazio = (icone, titulo, apoio, acao = '') =>
    `<div class="vazio">${ic(icone, 'vazio__icone')}<div class="vazio__titulo">${titulo}</div><div class="vazio__apoio">${apoio}</div>${acao ? `<div class="vazio__acao">${acao}</div>` : ''}</div>`;

  const cabecalho = (titulo, apoio, acoes = '') =>
    `<div class="pagina__topo"><div><h1 class="pagina__titulo">${titulo}</h1><p class="pagina__apoio">${apoio}</p></div><div class="pagina__acoes">${acoes}</div></div>`;

  const situacao = (p) => p.estoque === 0 ? '<span class="selo selo--perigo">Sem estoque</span>'
    : p.estoque <= p.estoque_minimo ? '<span class="selo selo--aviso">Repor</span>' : '<span class="selo selo--ok">Em dia</span>';

  const nivel = (p) => {
    const alvo = Math.max(p.estoque_minimo * 2, 1), pct = Math.min(100, Math.round(p.estoque / alvo * 100));
    const cls = p.estoque === 0 ? 'zero' : p.estoque <= p.estoque_minimo ? 'baixo' : '';
    return `<div class="barra-estoque ${cls}"><i style="width:${pct}%"></i></div>`;
  };

  const SQL_PECAS = `SELECT p.*, c.nome categoria, f.nome fornecedor FROM pecas p
    LEFT JOIN categorias c ON c.id=p.categoria_id LEFT JOIN fornecedores f ON f.id=p.fornecedor_id`;

  /* ---------- páginas ---------- */
  const acoesMov = (m) => `<td class="acoes"><button class="botao botao--calmo mini" data-acao="editar-mov" data-id="${m.id}" aria-label="Editar movimentação de ${e(m.nome)}" title="Editar">${ic('editar')}</button>
    <button class="botao botao--perigo mini" data-acao="excluir-mov" data-id="${m.id}" aria-label="Excluir movimentação de ${e(m.nome)}" title="Excluir">${ic('lixo')}</button></td>`;

  function paginaPainel() {
    const A = adm();
    const k = one(`SELECT COUNT(*) pecas, COALESCE(SUM(estoque),0) un, COALESCE(SUM(estoque*preco_custo),0) custo,
                   COALESCE(SUM(estoque*preco_venda),0) venda FROM pecas`);
    const baixas = q('SELECT * FROM vw_reposicao ORDER BY estoque ASC, nome LIMIT 8');
    const nBaixas = one('SELECT COUNT(*) n FROM vw_reposicao').n;
    const movs = q(`SELECT m.*, p.nome, p.codigo FROM movimentacoes m JOIN pecas p ON p.id=m.peca_id ORDER BY m.id DESC LIMIT 6`);
    const porCat = q(`SELECT COALESCE(c.nome,'Sem categoria') nome, COUNT(p.id) itens, COALESCE(SUM(p.estoque),0) un
                      FROM pecas p LEFT JOIN categorias c ON c.id=p.categoria_id GROUP BY c.id ORDER BY un DESC`);
    const maxUn = Math.max(1, ...porCat.map(c => c.un));
    const mes = new Date().toLocaleDateString('pt-BR', { month: 'short', year: 'numeric' }).toUpperCase();

    const kpi = (rot, val, nota, ico, fmt = 'int') => `<div class="cartao kpi"><div class="kpi__rotulo">${rot}</div><div class="kpi__icone">${ic(ico)}</div><div class="kpi__valor" data-n="${val}" data-f="${fmt}">${fmt === 'brl' ? brl(val) : val}</div><div class="kpi__nota">${nota}</div></div>`;

    return cabecalho('Painel', 'O que tem na prateleira, o que está acabando e o que saiu hoje.',
      `<button class="botao botao--acao" data-acao="nova-peca">${ic('mais')}Nova peça</button>`) + `
    <section class="kpis">
      ${kpi('Peças cadastradas', k.pecas, 'códigos diferentes no catálogo', 'pecas')}
      ${kpi('Unidades em estoque', k.un, 'somando todas as prateleiras', 'caixa')}
      ${kpi(`Capital parado (${mes})`, k.custo, `venda potencial ${brl(k.venda)}`, 'dinheiro', 'brl')}
      ${kpi('Abaixo do mínimo', nBaixas, nBaixas ? 'peças pedindo reposição' : 'tudo dentro do mínimo', 'alerta')}
    </section>
    <section class="grade-2">
      <div class="cartao">
        <div class="cartao__cabeca"><div><h2 class="cartao__titulo">Pedem reposição</h2><p class="cartao__apoio">As que estão no mínimo ou abaixo dele.</p></div><a class="cartao__link" href="#pecas">Ver peças</a></div>
        ${baixas.length ? `<div class="tabela-rolagem"><table class="tabela"><thead><tr><th>Peça</th><th class="num">Estoque</th><th class="num">Comprar</th><th>Ações</th></tr></thead><tbody>
          ${baixas.map(p => `<tr><td>${e(p.nome)}<span class="sub">${e(p.codigo)} · ${e(p.fornecedor || 'sem fornecedor')}</span></td>
            <td class="num">${p.estoque} / ${p.estoque_minimo}</td><td class="num"><strong>${Math.max(p.sugestao_compra, 1)}</strong></td>
            <td class="acoes">
              <button class="botao botao--calmo mini" data-acao="repor" data-id="${p.id}" data-qtd="${Math.max(p.sugestao_compra, 1)}" aria-label="Repor ${e(p.nome)}" title="Reposição rápida (entrada)">${ic('mais')}</button>
              ${A ? `<button class="botao botao--calmo mini" data-acao="editar-peca" data-id="${p.id}" aria-label="Editar ${e(p.nome)}" title="Editar">${ic('editar')}</button>` : ''}
            </td></tr>`).join('')}
          </tbody></table></div>`
          : vazio('caixa', 'Nada pedindo reposição', 'Quando uma peça chegar ao estoque mínimo, ela aparece aqui com a quantidade sugerida para comprar.')}
      </div>
      <div class="cartao">
        <div class="cartao__cabeca"><div><h2 class="cartao__titulo">Últimas movimentações</h2><p class="cartao__apoio">Entradas e saídas mais recentes.</p></div><a class="cartao__link" href="#mov">Ver todas</a></div>
        ${movs.length ? `<table class="tabela"><tbody>${movs.map(m => `<tr><td>${e(m.nome)}<span class="sub">${dataBr(m.criado_em)} · ${e(m.motivo || '—')}</span></td>
            <td class="num"><span class="selo selo--${m.tipo}">${m.tipo === 'entrada' ? '+' : '−'}${m.quantidade}</span></td>${A ? acoesMov(m) : ''}</tr>`).join('')}</tbody></table>`
          : vazio('mov', 'Nenhuma movimentação ainda', 'Dê entrada ou saída em uma peça e o histórico começa aqui.')}
      </div>
    </section>
    <section class="cartao">
      <div class="cartao__cabeca"><div><h2 class="cartao__titulo">Estoque por categoria</h2><p class="cartao__apoio">Unidades guardadas em cada grupo.</p></div></div>
      ${porCat.length ? porCat.map(c => `<div style="display:flex;align-items:center;gap:14px;padding:7px 0">
          <div style="width:150px">${e(c.nome)}</div>
          <div class="barra-estoque" style="flex:1;width:auto;height:10px;margin:0"><i style="width:${Math.round(c.un / maxUn * 100)}%;background:var(--acao)"></i></div>
          <div style="width:110px;text-align:right;color:var(--texto-medio);font-size:13px">${c.un} un · ${c.itens} peças</div></div>`).join('')
        : vazio('cat', 'Sem categorias', 'Cadastre categorias para ver o estoque por grupo.')}
    </section>`;
  }

  function paginaPecas() {
    const A = adm();
    const cats = q('SELECT c.id, c.nome, COUNT(p.id) n FROM categorias c LEFT JOIN pecas p ON p.categoria_id=c.id GROUP BY c.id ORDER BY c.nome');
    const total = one('SELECT COUNT(*) n FROM pecas').n;
    let lista = q(SQL_PECAS + (st.cat ? ' WHERE p.categoria_id = ?' : '') + ' ORDER BY p.nome', st.cat ? [st.cat] : []);
    const t = norm(st.busca);
    if (t) lista = lista.filter(p => norm([p.codigo, p.nome, p.marca, p.aplicacao, p.localizacao, p.categoria, p.fornecedor].join(' ')).includes(t));

    const corpo = lista.length ? `<div class="tabela-rolagem"><table class="tabela"><thead><tr>
        <th>Peça</th><th>Aplicação</th><th>Local</th><th class="num">Custo</th><th class="num">Venda</th><th class="num">Estoque</th><th>Situação</th><th>Ações</th></tr></thead><tbody>
      ${lista.map(p => `<tr>
        <td>${e(p.nome)}<span class="sub"><span class="cod">${e(p.codigo)}</span> · ${e(p.marca || 'sem marca')} · ${e(p.categoria || 'sem categoria')}</span></td>
        <td>${e(p.aplicacao || '—')}</td><td><span class="cod">${e(p.localizacao || '—')}</span></td>
        <td class="num">${brl(p.preco_custo)}</td><td class="num">${brl(p.preco_venda)}</td>
        <td class="num"><strong>${p.estoque}</strong><span class="sub">mín. ${p.estoque_minimo}</span>${nivel(p)}</td>
        <td>${situacao(p)}</td>
        <td class="acoes">
          <button class="botao botao--calmo mini" data-acao="mov" data-id="${p.id}" aria-label="Movimentar ${e(p.nome)}" title="Entrada / saída">${ic('mov')}</button>
          ${A ? `<button class="botao botao--calmo mini" data-acao="editar-peca" data-id="${p.id}" aria-label="Editar ${e(p.nome)}" title="Editar">${ic('editar')}</button>
          <button class="botao botao--perigo mini" data-acao="excluir-peca" data-id="${p.id}" aria-label="Excluir ${e(p.nome)}" title="Excluir">${ic('lixo')}</button>` : ''}
        </td></tr>`).join('')}</tbody></table></div>`
      : total === 0
        ? vazio('pecas', 'Nenhuma peça cadastrada ainda', 'Cadastre a primeira peça com código, local na prateleira e estoque mínimo.', `<button class="botao botao--acao" data-acao="nova-peca">${ic('mais')}Nova peça</button>`)
        : vazio('busca', 'Nenhuma peça encontrada com esses filtros', 'Tente outro termo, ou limpe a categoria selecionada.', `<button class="botao botao--calmo" data-acao="limpar">Limpar filtros</button>`);

    return cabecalho('Peças', 'Tudo o que você vende, onde está guardado e quanto ainda resta.',
      `<button class="botao botao--acao" data-acao="nova-peca">${ic('mais')}Nova peça</button>`) + `
      <div class="chips" role="group" aria-label="Filtrar por categoria">
        <button class="chip" aria-pressed="${!st.cat}" data-cat="">Todas<span class="chip__conta">${total}</span></button>
        ${cats.map(c => `<button class="chip" aria-pressed="${String(st.cat) === String(c.id)}" data-cat="${c.id}">${e(c.nome)}<span class="chip__conta">${c.n}</span></button>`).join('')}
      </div>
      <div class="cartao">${corpo}</div>`;
  }

  function paginaMov() {
    const A = adm();
    const lista = q(`SELECT m.*, p.nome, p.codigo FROM movimentacoes m JOIN pecas p ON p.id=m.peca_id ORDER BY m.id DESC LIMIT 200`);
    return cabecalho('Movimentações', 'Cada entrada e saída fica registrada — o estoque da peça se acerta sozinho.') + `
      <div class="cartao">${lista.length ? `<div class="tabela-rolagem"><table class="tabela"><thead><tr><th>Quando</th><th>Peça</th><th>Tipo</th><th class="num">Qtd.</th><th>Motivo</th>${A ? '<th>Ações</th>' : ''}</tr></thead><tbody>
        ${lista.map(m => `<tr><td>${dataBr(m.criado_em)}</td><td>${e(m.nome)}<span class="sub">${e(m.codigo)}</span></td>
          <td><span class="selo selo--${m.tipo}">${m.tipo === 'entrada' ? 'Entrada' : 'Saída'}</span></td><td class="num">${m.quantidade}</td><td>${e(m.motivo || '—')}</td>${A ? acoesMov(m) : ''}</tr>`).join('')}
        </tbody></table></div>`
        : vazio('mov', 'Nenhuma movimentação registrada', 'Abra uma peça e use o botão de entrada/saída para começar o histórico.', `<a class="botao botao--acao" href="#pecas">Ir para peças</a>`)}</div>`;
  }

  function paginaCadastro(tipo) {
    const cat = tipo === 'cat', A = adm();
    const lista = cat
      ? q('SELECT c.id, c.nome, COUNT(p.id) n FROM categorias c LEFT JOIN pecas p ON p.categoria_id=c.id GROUP BY c.id ORDER BY c.nome')
      : q('SELECT f.*, COUNT(p.id) n FROM fornecedores f LEFT JOIN pecas p ON p.fornecedor_id=f.id GROUP BY f.id ORDER BY f.nome');
    const novo = cat ? 'Nova categoria' : 'Novo fornecedor';
    return cabecalho(cat ? 'Categorias' : 'Fornecedores',
      cat ? 'Os grupos que organizam o catálogo: freios, motor, suspensão.' : 'Quem abastece a loja — e o contato para pedir reposição.',
      `<button class="botao botao--acao" data-acao="novo-${tipo}">${ic('mais')}${novo}</button>`) + `
      <div class="cartao">${lista.length ? `<table class="tabela"><thead><tr><th>Nome</th>${cat ? '' : '<th>Telefone</th><th>E-mail</th>'}<th class="num">Peças</th>${A ? '<th>Ações</th>' : ''}</tr></thead><tbody>
        ${lista.map(r => `<tr><td>${e(r.nome)}</td>${cat ? '' : `<td>${e(r.telefone || '—')}</td><td>${e(r.email || '—')}</td>`}<td class="num">${r.n}</td>
          ${A ? `<td class="acoes"><button class="botao botao--calmo mini" data-acao="editar-${tipo}" data-id="${r.id}" aria-label="Editar ${e(r.nome)}">${ic('editar')}</button>
          <button class="botao botao--perigo mini" data-acao="excluir-${tipo}" data-id="${r.id}" aria-label="Excluir ${e(r.nome)}">${ic('lixo')}</button></td>` : ''}</tr>`).join('')}
        </tbody></table>`
        : vazio(cat ? 'cat' : 'forn', cat ? 'Nenhuma categoria cadastrada ainda' : 'Nenhum fornecedor cadastrado ainda',
          cat ? 'Crie categorias para agrupar as peças e filtrar rápido no balcão.' : 'Cadastre quem vende para você e vincule às peças.',
          `<button class="botao botao--acao" data-acao="novo-${tipo}">${ic('mais')}${novo}</button>`)}</div>`;
  }

  /* ---------- render ---------- */
  let ultima = null;
  const reduz = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function contar() {
    if (reduz) return;
    document.querySelectorAll('.kpi__valor[data-n]').forEach(el => {
      const alvo = +el.dataset.n, moeda = el.dataset.f === 'brl', t0 = performance.now();
      const passo = (t) => {
        const x = Math.min(1, (t - t0) / 900), v = alvo * (x === 1 ? 1 : 1 - Math.pow(2, -10 * x));
        el.textContent = moeda ? brl(v) : Math.round(v);
        if (x < 1) requestAnimationFrame(passo);
      };
      requestAnimationFrame(passo);
    });
  }
  function render() {
    const r = rota(); menu();
    const troca = r !== ultima; ultima = r;
    $('#pagina').dataset.entra = troca;
    $('#pagina').innerHTML = r === 'painel' ? paginaPainel() : r === 'pecas' ? paginaPecas() : r === 'mov' ? paginaMov() : paginaCadastro(r);
    [...$('#pagina').children].forEach((el, i) => el.style.setProperty('--i', i));
    if (troca) contar();
    $('#barra').dataset.aberta = 'false'; $('#btn-menu').setAttribute('aria-expanded', 'false');
  }

  /* ---------- modais ---------- */
  const modal = $('#modal');
  const abrir = (html) => { modal.innerHTML = html; if (!modal.open) modal.showModal(); const f = modal.querySelector('input,select'); f && f.focus(); };
  const fechar = () => modal.open && modal.close();
  const campo = (rot, nome, val = '', extra = '', cls = '') => `<label class="campo ${cls}"><span class="campo__rotulo">${rot}</span><input name="${nome}" value="${e(val)}" ${extra}></label>`;
  const opcoes = (rows, sel, vazioTxt) => `<option value="">${vazioTxt}</option>` + rows.map(r => `<option value="${r.id}" ${String(r.id) === String(sel) ? 'selected' : ''}>${e(r.nome)}</option>`).join('');
  const rodape = (ok) => `<div class="form-rodape"><button type="button" class="botao botao--calmo" data-fechar>Cancelar</button><button class="botao botao--acao">${ok}</button></div>`;

  function formPeca(id) {
    const p = id ? one('SELECT * FROM pecas WHERE id=?', [id]) : {};
    const cats = q('SELECT * FROM categorias ORDER BY nome'), fors = q('SELECT * FROM fornecedores ORDER BY nome');
    abrir(`<form data-form="peca" data-id="${id || ''}"><h2>${id ? 'Editar peça' : 'Nova peça'}</h2>
      <p class="apoio">${id ? (adm() ? 'Mudar o estoque atual registra um ajuste manual no histórico.' : 'O estoque muda só por entradas e saídas.') : 'Se já tem unidades guardadas, informe — elas entram como estoque inicial.'}</p>
      <div class="form-grade">
        ${campo('Código', 'codigo', p.codigo, 'required maxlength="30"')}
        ${campo('Marca', 'marca', p.marca)}
        ${campo('Nome da peça', 'nome', p.nome, 'required', 'cheio')}
        <label class="campo"><span class="campo__rotulo">Categoria</span><select name="categoria_id">${opcoes(cats, p.categoria_id, 'Sem categoria')}</select></label>
        <label class="campo"><span class="campo__rotulo">Fornecedor</span><select name="fornecedor_id">${opcoes(fors, p.fornecedor_id, 'Sem fornecedor')}</select></label>
        ${campo('Veículos compatíveis', 'aplicacao', p.aplicacao, '', 'cheio')}
        ${campo('Localização', 'localizacao', p.localizacao, 'placeholder="A1-03"')}
        ${campo('Estoque mínimo', 'estoque_minimo', p.estoque_minimo ?? 0, 'type="number" min="0" required')}
        ${campo('Preço de custo (R$)', 'preco_custo', p.preco_custo ?? 0, 'type="number" min="0" step="0.01" required')}
        ${campo('Preço de venda (R$)', 'preco_venda', p.preco_venda ?? 0, 'type="number" min="0" step="0.01" required')}
        ${id ? (adm() ? campo('Estoque atual', 'estoque', p.estoque ?? 0, 'type="number" min="0" step="1" required') : '') : campo('Estoque inicial', 'estoque', 0, 'type="number" min="0"')}
      </div><div class="erro" hidden></div>${rodape('Salvar peça')}</form>`);
  }

  function formMov(id, pre = {}, movId = '') {
    const p = one('SELECT * FROM pecas WHERE id=?', [id]), tp = pre.tipo === 'saida' ? 'saida' : 'entrada';
    abrir(`<form data-form="mov" data-id="${id}" data-mov="${movId}"><h2>${movId ? 'Editar movimentação' : 'Movimentar estoque'}</h2>
      <p class="apoio">${e(p.nome)} · <span class="cod">${e(p.codigo)}</span> — hoje ${p.estoque} un.${movId ? ' O saldo é recalculado ao salvar.' : ''}</p>
      <div class="form-grade">
        <label class="campo"><span class="campo__rotulo">Tipo</span><select name="tipo"><option value="entrada" ${tp === 'entrada' ? 'selected' : ''}>Entrada (compra, devolução)</option><option value="saida" ${tp === 'saida' ? 'selected' : ''}>Saída (venda, perda)</option></select></label>
        ${campo('Quantidade', 'quantidade', pre.quantidade ?? 1, 'type="number" min="1" required')}
        ${campo('Motivo', 'motivo', pre.motivo ?? '', 'placeholder="Venda balcão, compra NF 1234…"', 'cheio')}
      </div><div class="erro" hidden></div>${rodape(movId ? 'Salvar' : 'Registrar')}</form>`);
  }

  function formCad(tipo, id) {
  const cat = tipo === 'cat';
  const r = id ? one(`SELECT * FROM ${cat ? 'categorias' : 'fornecedores'} WHERE id=?`, [id]) : {};
  const titulo = id ? `Editar ${cat ? 'categoria' : 'fornecedor'}` : (cat ? 'Nova categoria' : 'Novo fornecedor');
  abrir(`<form data-form="${tipo}" data-id="${id || ''}"><h2>${titulo}</h2><p class="apoio">&nbsp;</p>
    <div class="form-grade">${campo('Nome', 'nome', r.nome, 'required', 'cheio')}
    ${cat ? '' : campo('Telefone', 'telefone', r.telefone) + campo('E-mail', 'email', r.email, 'type="email"')}</div>
    <div class="erro" hidden></div>${rodape('Salvar')}</form>`);
  }

  function formPerfil() {
    const A = adm(), l = loja();
    abrir(`<form data-form="perfil"><h2>Perfil e configurações</h2>
      <p class="apoio">${A ? 'ADM edita tudo, inclusive os dados da loja.' : 'Balcão consulta tudo e registra entradas e saídas.'}</p>
      <div class="form-grade">
        <label class="campo cheio"><span class="campo__rotulo">Perfil</span><select name="perfil">
          <option value="adm" ${A ? 'selected' : ''}>ADM · Administrador</option>
          <option value="balcao" ${A ? '' : 'selected'}>OO · Balcão</option></select></label>
        ${A ? campo('Nome da loja', 'loja_nome', l.nome, `maxlength="60" placeholder="${e(LOJA0.nome)}"`, 'cheio') + campo('Subtítulo', 'loja_sub', l.sub, `maxlength="80" placeholder="${e(LOJA0.sub)}"`, 'cheio') : ''}
      </div><div class="erro" hidden></div>${rodape('Salvar')}</form>`);
  }

   function enviar(form) {
    const d = Object.fromEntries(new FormData(form)), id = form.dataset.id, tipo = form.dataset.form;
    // Opcionais: remove espaços nas pontas e grava NULL quando sobra vazio
    const nul = (v) => {
      if (v == null) return null;
      const s = typeof v === 'string' ? v.trim() : v;
      return s === '' ? null : s;
    };
    // Obrigatórios: devolve o texto já sem espaços ou lança erro (cai no catch e aparece na caixa .erro)
    const obrig = (v, msg) => {
      const s = String(v ?? '').trim();
      if (!s) throw new Error(msg);
      return s;
    };
    try {
      if ((tipo === 'mov' ? form.dataset.mov : id) && !adm()) throw new Error('Edição disponível apenas no modo ADM.');
      if (tipo === 'perfil') {
        // valida antes de gravar qualquer coisa (nem o perfil é alterado se o nome da loja for inválido)
        const nomeLoja = adm() && 'loja_nome' in d ? obrig(d.loja_nome, 'O nome da loja não pode ficar vazio.') : null;
        if (nomeLoja !== null) {
          const l = { nome: nomeLoja }, s = nul(d.loja_sub);
          if (s) l.sub = s;            // subtítulo vazio volta ao texto original da página
          gravarLS(K_LOJA, JSON.stringify(l)); aplicarLoja();
        }
        perfil = d.perfil === 'balcao' ? 'balcao' : 'adm';
        gravarLS(K_PERFIL, perfil); aplicarPerfil();
      } else if (tipo === 'peca') {
        const codigo = obrig(d.codigo, 'O código da peça não pode ficar vazio.');
        const nome = obrig(d.nome, 'O nome da peça não pode ficar vazio.');
        const v = [codigo, nome, nul(d.marca), nul(d.categoria_id), nul(d.fornecedor_id), nul(d.aplicacao), nul(d.localizacao), +d.preco_custo, +d.preco_venda, +d.estoque_minimo];
        if (id) {
          // ADM: o saldo nunca é gravado direto — a diferença vira uma movimentação e os gatilhos aplicam a regra
          const antes = one('SELECT estoque FROM pecas WHERE id=?', [id]).estoque;
          const novo = d.estoque === undefined || d.estoque === '' ? antes : +d.estoque;
          if (!Number.isInteger(novo) || novo < 0) throw new Error('Informe um estoque atual inteiro, maior ou igual a zero.');
          const dif = novo - antes;
          tx(() => {
            db.run('UPDATE pecas SET codigo=?,nome=?,marca=?,categoria_id=?,fornecedor_id=?,aplicacao=?,localizacao=?,preco_custo=?,preco_venda=?,estoque_minimo=? WHERE id=?', [...v, id]);
            if (dif !== 0) db.run('INSERT INTO movimentacoes (peca_id,tipo,quantidade,motivo) VALUES (?,?,?,?)', [id, dif > 0 ? 'entrada' : 'saida', Math.abs(dif), 'Ajuste manual (ADM)']);
          });
        } else {
          run('INSERT INTO pecas (codigo,nome,marca,categoria_id,fornecedor_id,aplicacao,localizacao,preco_custo,preco_venda,estoque_minimo) VALUES (?,?,?,?,?,?,?,?,?,?)', v);
          const novoId = one('SELECT last_insert_rowid() id').id;
          if (+d.estoque > 0) run("INSERT INTO movimentacoes (peca_id,tipo,quantidade,motivo) VALUES (?,'entrada',?,'Estoque inicial')", [novoId, +d.estoque]);
        }
      } else if (tipo === 'mov') {
        const mv = form.dataset.mov;
        if (mv) run('UPDATE movimentacoes SET tipo=?,quantidade=?,motivo=? WHERE id=?', [d.tipo, +d.quantidade, nul(d.motivo), mv]);
        else run('INSERT INTO movimentacoes (peca_id,tipo,quantidade,motivo) VALUES (?,?,?,?)', [id, d.tipo, +d.quantidade, nul(d.motivo)]);
      } else if (tipo === 'cat') {
        const nome = obrig(d.nome, 'O nome da categoria não pode ficar vazio.');
        id ? run('UPDATE categorias SET nome=? WHERE id=?', [nome, id]) : run('INSERT INTO categorias (nome) VALUES (?)', [nome]);
      } else {
        const nome = obrig(d.nome, 'O nome do fornecedor não pode ficar vazio.');
        const v = [nome, nul(d.telefone), nul(d.email)];
        id ? run('UPDATE fornecedores SET nome=?,telefone=?,email=? WHERE id=?', [...v, id]) : run('INSERT INTO fornecedores (nome,telefone,email) VALUES (?,?,?)', v);
      }
      fechar(); render(); aviso('Salvo.');
    } catch (err) {
      const box = form.querySelector('.erro'); box.hidden = false;
      box.textContent = /UNIQUE/.test(err.message) ? 'Já existe um registro com esse código ou nome.' : err.message.replace(/^.*?:\s*/, '');
    }
  }

  let tAviso;
  function aviso(t, ms = 2200) { const a = $('#aviso'); a.textContent = t; a.dataset.ligado = 'true'; clearTimeout(tAviso); tAviso = setTimeout(() => a.dataset.ligado = 'false', ms); }

  /* ---------- eventos ---------- */
  document.addEventListener('click', (ev) => {
    const cat = ev.target.closest('[data-cat]');
    if (cat) { st.cat = cat.dataset.cat; return render(); }
    if (ev.target.closest('[data-fechar]')) return fechar();
    const b = ev.target.closest('[data-acao]'); if (!b) return;
    const id = b.dataset.id, a = b.dataset.acao;
    if (/^(editar|excluir)-/.test(a) && !adm()) return aviso('Disponível apenas no modo ADM.');
    if (a === 'nova-peca') formPeca();
    else if (a === 'editar-peca') formPeca(id);
    else if (a === 'mov') formMov(id);
    else if (a === 'repor') formMov(id, { tipo: 'entrada', quantidade: Math.max(+b.dataset.qtd || 1, 1) });
    else if (a === 'editar-mov') { const m = one('SELECT * FROM movimentacoes WHERE id=?', [id]); if (m.id) formMov(m.peca_id, m, id); }
    else if (a === 'excluir-mov') {
      const m = one('SELECT m.tipo, m.quantidade, p.nome FROM movimentacoes m JOIN pecas p ON p.id=m.peca_id WHERE m.id=?', [id]);
      if (m.nome && confirm(`Excluir a ${m.tipo === 'entrada' ? 'entrada' : 'saída'} de ${m.quantidade} un. de "${m.nome}"? O estoque da peça será recalculado.`)) {
        try { run('DELETE FROM movimentacoes WHERE id=?', [id]); render(); aviso('Movimentação excluída.'); }
        catch (err) { aviso(err.message.replace(/^.*?:\s*/, ''), 5000); }
      }
    }
    else if (a === 'limpar') { st.cat = ''; st.busca = ''; $('#busca').value = ''; render(); }
    else if (a === 'excluir-peca') {
      const p = one('SELECT nome FROM pecas WHERE id=?', [id]);
      if (confirm(`Excluir "${p.nome}" e todo o histórico dela? Não dá para desfazer.`)) { run('DELETE FROM pecas WHERE id=?', [id]); render(); aviso('Peça excluída.'); }
    }
    else if (/^(novo|editar)-(cat|forn)$/.test(a)) formCad(a.split('-')[1], id);
    else if (/^excluir-(cat|forn)$/.test(a)) {
      const t = a.split('-')[1], tab = t === 'cat' ? 'categorias' : 'fornecedores';
      const r = one(`SELECT nome FROM ${tab} WHERE id=?`, [id]);
      if (confirm(`Excluir "${r.nome}"? As peças ligadas ficam sem ${t === 'cat' ? 'categoria' : 'fornecedor'}.`)) { run(`DELETE FROM ${tab} WHERE id=?`, [id]); render(); aviso('Excluído.'); }
    }
  });
  document.addEventListener('submit', (ev) => { const f = ev.target.closest('form[data-form]'); if (f) { ev.preventDefault(); enviar(f); } });
  modal.addEventListener('click', (ev) => { if (ev.target === modal) fechar(); });
  window.addEventListener('hashchange', render);

  $('#busca').addEventListener('input', (ev) => { st.busca = ev.target.value; if (rota() !== 'pecas') location.hash = 'pecas'; else render(); });
  document.addEventListener('keydown', (ev) => { if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'k') { ev.preventDefault(); $('#busca').focus(); } });

  $('#btn-menu').addEventListener('click', () => { const b = $('#barra'), aberta = b.dataset.aberta !== 'true'; b.dataset.aberta = aberta; $('#btn-menu').setAttribute('aria-expanded', aberta); });
  $('#btn-tema').addEventListener('click', () => {
    const esc = document.documentElement.dataset.tema !== 'escuro';
    document.documentElement.dataset.tema = esc ? 'escuro' : 'claro';
    try { localStorage.setItem('autopecas.tema', esc ? 'escuro' : 'claro'); } catch (_) {}
  });
  $('#btn-exportar').addEventListener('click', () => {
    const url = URL.createObjectURL(new Blob([db.export()], { type: 'application/x-sqlite3' }));
    Object.assign(document.createElement('a'), { href: url, download: 'autopecas.sqlite' }).click(); URL.revokeObjectURL(url);
  });
  $('#btn-reset').addEventListener('click', async () => {
    if (!confirm('Apagar tudo e voltar aos dados de exemplo?')) return;
    await criarBanco(); render(); aviso('Dados de exemplo restaurados.');
  });

  /* ---------- partida ---------- */
  try { const t = localStorage.getItem('autopecas.tema'); if (t) document.documentElement.dataset.tema = t; } catch (_) {}
  aplicarLoja(); aplicarPerfil();
  if (elPerfil) {
    elPerfil.setAttribute('aria-haspopup', 'dialog'); elPerfil.style.cursor = 'pointer';
    elPerfil.addEventListener('click', formPerfil);
    if (elPerfil.tagName !== 'BUTTON') {
      elPerfil.setAttribute('role', 'button'); elPerfil.tabIndex = 0;
      elPerfil.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); formPerfil(); } });
    }
  }
  $('#ic-lupa').innerHTML = `<path d="${ICONS.busca}"/>`;
  $('#btn-tema').innerHTML = ic('lua'); $('#btn-menu').innerHTML = ic('menu');
  $('#btn-exportar').innerHTML = ic('baixar') + 'Exportar .sqlite';
  iniciar().then(render).catch(err => { $('#pagina').innerHTML = `<div class="cartao">${vazio('alerta', 'Não foi possível abrir o banco', e(err.message) + ' — abra por um servidor local (veja o LEIAME).')}</div>`; });
})();