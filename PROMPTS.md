# Prompts Motor — Oficina Organizada

Registro cronológico dos prompts utilizados com IA para corrigir bugs e evoluir o sistema.

--------------------------------------------------------------------------------------------------------------------------------------------------

PROMPT 1 - "Estou melhorando o projeto "Oficina Organizada" (HTML, CSS, JS puro e SQLite via sql.js).
No arquivo js/app.js, existe um erro de concordância de gênero no título do modal de cadastro: ao criar uma categoria nova, o título exibe "Novo categoria" em vez de "Nova categoria".

Abaixo está a função atual:

function formCad(tipo, id) {
  const cat = tipo === 'cat';
  const r = id ? one(SELECT * FROM ${cat ? 'categorias' : 'fornecedores'} WHERE id=?, [id]) : {};
  abrir(<form data-form="${tipo}" data-id="${id || ''}"><h2>${id ? 'Editar' : 'Novo'} ${cat ? 'categoria' : 'fornecedor'}</h2><p class="apoio">&nbsp;</p>
    <div class="form-grade">${campo('Nome', 'nome', r.nome, 'required', 'cheio')}
    ${cat ? '' : campo('Telefone', 'telefone', r.telefone) + campo('E-mail', 'email', r.email, 'type="email"')}</div>
    <div class="erro" hidden></div>${rodape('Salvar')}</form>);
}

Corrija o título para exibir "Nova categoria" ao criar categoria, "Novo fornecedor" ao criar fornecedor, e manter "Editar categoria" / "Editar fornecedor" na edição.
Restrições:
- Retorne apenas a função formCad corrigida.
- Mantenha o mesmo padrão de código, classes CSS e atributos HTML existentes."

RESPOSTA 1 - "function formCad(tipo, id) {
  const cat = tipo === 'cat';
  const r = id ? one(`SELECT * FROM ${cat ? 'categorias' : 'fornecedores'} WHERE id=?`, [id]) : {};
  const titulo = id ? `Editar ${cat ? 'categoria' : 'fornecedor'}` : (cat ? 'Nova categoria' : 'Novo fornecedor');
  abrir(`<form data-form="${tipo}" data-id="${id || ''}"><h2>${titulo}</h2><p class="apoio">&nbsp;</p>
    <div class="form-grade">${campo('Nome', 'nome', r.nome, 'required', 'cheio')}
    ${cat ? '' : campo('Telefone', 'telefone', r.telefone) + campo('E-mail', 'email', r.email, 'type="email"')}</div>
    <div class="erro" hidden></div>${rodape('Salvar')}</form>`);
}"

--------------------------------------------------------------------------------------------------------------------------------------------------

PROMPT 2 - "Estou evoluindo o projeto "Oficina Organizada" (HTML5, CSS3, JavaScript puro e SQLite via sql.js no navegador, salvo no localStorage). Anexei os arquivos atuais js/app.js e sql/schema.sql.

Quero implementar um Modo Administrador (ADM) ativo por padrão, liberando edição completa de tudo que faz sentido no sistema (inclusive direto na tela inicial/Painel e em Movimentações), mantendo a integridade do banco via gatilhos SQL.

Implemente exatamente os 5 pontos abaixo:

**Conta ADM e edição dos dados da loja (sem precisar alterar o index.html):**

Transforme o elemento .perfil do topo em um botão funcional que abre um modal de perfil/configurações.
Permita alternar o perfil entre ADM (padrão inicial ao abrir o sistema) e Balcão, atualizando o texto e o avatar no topo (ADM · Administrador ou OO · Balcão) e salvando a escolha no localStorage.
No modo ADM, permita também editar o Nome da loja (.barra__nome) e o Subtítulo (.barra__sub) dentro desse mesmo modal, persistindo no localStorage e aplicando ao carregar a página.

Edição e ações rápidas direto no Painel (tela inicial):

Na tabela "Pedem reposição", adicione coluna de ações com:
Botão de reposição rápida (abre formMov já preenchido com tipo = entrada e quantidade = Math.max(sugestao_compra, 1)).
No modo ADM, botão de Editar peça (editar-peca).
Na tabela "Últimas movimentações", no modo ADM, adicione botões de Editar (editar-mov) e Excluir (excluir-mov).

Editar e excluir Movimentações com gatilhos SQL (no Painel e na tela Movimentações):

Em sql/schema.sql, adicione gatilhos BEFORE UPDATE, AFTER UPDATE, BEFORE DELETE e AFTER DELETE na tabela movimentacoes para:
Bloquear (RAISE(ABORT, ...)) qualquer edição ou exclusão que deixaria pecas.estoque < 0.
Recalcular automaticamente pecas.estoque quando uma movimentação for editada ou excluída.
No js/app.js, dentro de iniciar() (quando abrir um banco já salvo no localStorage), execute esses mesmos 4 gatilhos com CREATE TRIGGER IF NOT EXISTS para garantir compatibilidade imediata sem precisar restaurar o banco.
Na tela #mov (Movimentações), no modo ADM, adicione a coluna Ações com botões de Editar e Excluir (com confirm()).
Atualize formMov e enviar para suportar edição de movimentação existente (tipo, quantidade e motivo).

Ajuste direto de estoque pelo ADM ao editar uma peça:

No modal formPeca(id) (edição), quando estiver no modo ADM, exiba o campo numérico Estoque atual (min="0") preenchido com o saldo atual.
Ao salvar em enviar(), NÃO faça UPDATE pecas SET estoque = ? direto. Em vez disso, calcule a diferença (novoEstoque - estoqueAnterior): se for diferente de zero, insira automaticamente uma movimentação de entrada ou saida com o motivo "Ajuste manual (ADM)", preservando a regra de negócio nos gatilhos SQL.

Separação de permissões (ADM vs Balcão):

No modo ADM: todas as ações de criar, editar e excluir ficam visíveis (Painel, Peças, Movimentações, Categorias, Fornecedores e dados da loja).
No modo Balcão: o usuário consegue consultar tudo e registrar entradas/saídas normalmente, mas botões de editar/excluir peças, movimentações, categorias e fornecedores ficam ocultos.

Restrições técnicas obrigatórias:
- Preserve a correção já feita na função formCad ("Nova categoria" / "Novo fornecedor").
- Mantenha todas as consultas SQL parametrizadas com ? (contra SQL Injection) e todo conteúdo escapado com e() (contra XSS).
- Reaproveite apenas as classes CSS já existentes (botao, mini, form-grade, campo, erro, acoes, dialog) mantendo o estilo enxuto do código atual.
- Retorne os arquivos sql/schema.sql e js/app.js completos e prontos para substituição, sem omitir partes com comentários como "// resto do código"."

RESPOSTA 2 - "Os dois arquivos completos estão prontos: js/app.js e sql/schema.sql. Testei os gatilhos no SQLite e o fluxo no navegador simulado (jsdom + sql.js) partindo de um banco antigo salvo no localStorage, e os 22 testes passaram.

Os 5 pontos estão implementados como pedido, e a correção do formCad ("Nova categoria" / "Novo fornecedor") foi mantida.

Alguns detalhes que valem saber:

Estrutura do .perfil presumida: não recebi o index.html. O código procura o avatar por uma classe com "avatar" (ou o primeiro filho) e escreve "ADM"/"OO" nele e "Administrador"/"Balcão" no outro elemento. Se o seu HTML for diferente, o ajuste é só na função aplicarPerfil().
Gatilhos de edição e exclusão: a edição desfaz o efeito antigo e aplica o novo num único UPDATE, para não dar saldo negativo no meio do caminho. O gatilho de exclusão deixa passar a exclusão em cascata quando a própria peça é apagada, senão não seria possível excluir uma peça com histórico.
Ajuste manual de estoque: o salvamento da peça e a movimentação "Ajuste manual (ADM)" acontecem na mesma transação, então ou entram os dois ou nenhum.
Perfil Balcão: os botões "Nova peça", "Nova categoria" e "Novo fornecedor" continuam visíveis, porque você pediu para ocultar só editar e excluir. Se quiser esconder também a criação de cadastros, é uma condição simples nos botões.
Nome e subtítulo da loja: se você apagar o campo, volta o texto original da página.
Segurança: a separação ADM/Balcão é só de interface, guardada no localStorage. Qualquer pessoa com acesso ao navegador pode trocar o perfil, então ela não protege de verdade os dados.
   CODE:app.js     CODE:schema.sql"

--------------------------------------------------------------------------------------------------------------------------------------------------

PROMPT 3 - "Estou finalizando as melhorias no projeto "Oficina Organizada" (HTML, CSS, JS puro e SQLite via sql.js). Anexei o arquivo js/app.js atual (que já contém o Modo ADM, edição no Painel, edição de movimentações e ajuste de estoque).

Hoje, nos formulários do sistema, os campos obrigatórios dependem apenas do atributo required do HTML: se o usuário digitar apenas espaços em branco (ex.: "   "), o formulário passa na validação do navegador e grava vazio no banco ou no localStorage. Além disso, os campos opcionais salvos por nul(v) não removem espaços extras.

Corrija a função enviar do arquivo anexado para:
1. Atualizar a função auxiliar nul(v) para aplicar .trim() em strings e retornar null quando o resultado ficar vazio.
2. Validar os campos obrigatórios após .trim() antes de gravar:
   - peca: codigo e nome não podem ficar vazios.
   - cat e forn: nome não pode ficar vazio.
   - perfil (ou formulário de dados da loja, caso passe por enviar): o nome da loja não pode ficar vazio.
3. Se algum campo obrigatório estiver vazio após .trim(), lançar um Error com mensagem clara em português para cair no bloco catch existente e aparecer na caixa .erro do modal, sem gravar no banco nem fechar o modal.

Restrições obrigatórias:
- Preserve integralmente toda a lógica já existente do Modo ADM (ajuste de estoque gerando movimentação "Ajuste manual (ADM)", edição de movimentações e dados da loja).
- Mantenha todas as consultas SQL parametrizadas com ?.
- Retorne apenas a função enviar atualizada (ou as funções alteradas, se o formulário de perfil usar outro handler), sem alterar o restante do arquivo."

RESPOSTA 3 - "function enviar(form) {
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

Pontos a conferir:

Sem dois-pontos nas mensagens de erro: o catch faz err.message.replace(/^.*?:\s*/, ''), que apaga tudo até o primeiro :. Uma mensagem como "Campo obrigatório: nome" apareceria só como "nome". Por isso as mensagens novas não usam :. Mantive o catch intacto.
Perfil e nome da loja: antes, nome em branco significava "voltar ao nome original da página". Agora é erro, como você pediu, e a validação roda antes de gravar o perfil e a loja, então nada é salvo parcialmente. O subtítulo continua opcional, e vazio ainda volta ao texto original. O Balcão não edita a loja, então não passa por essa validação.
Preservado: o ajuste de estoque dentro de tx() gerando "Ajuste manual (ADM)", a edição de movimentações, o bloqueio de edição fora do modo ADM, e todas as consultas com ?.
Sem alteração: motivo, marca e os demais campos opcionais passam por nul(), e tipo === 'mov' não tem campo de texto obrigatório."