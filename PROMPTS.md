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