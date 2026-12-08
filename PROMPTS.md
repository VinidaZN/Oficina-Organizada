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