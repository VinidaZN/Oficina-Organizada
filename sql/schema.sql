-- Organizador de autopeças — esquema SQLite
PRAGMA foreign_keys = ON;

CREATE TABLE categorias (
  id    INTEGER PRIMARY KEY AUTOINCREMENT,
  nome  TEXT NOT NULL UNIQUE
);

CREATE TABLE fornecedores (
  id        INTEGER PRIMARY KEY AUTOINCREMENT,
  nome      TEXT NOT NULL UNIQUE,
  telefone  TEXT,
  email     TEXT
);

CREATE TABLE pecas (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  codigo         TEXT NOT NULL UNIQUE,
  nome           TEXT NOT NULL,
  marca          TEXT,
  categoria_id   INTEGER REFERENCES categorias(id)  ON DELETE SET NULL,
  fornecedor_id  INTEGER REFERENCES fornecedores(id) ON DELETE SET NULL,
  aplicacao      TEXT,                       -- veículos compatíveis
  localizacao    TEXT,                       -- corredor / prateleira
  preco_custo    REAL NOT NULL DEFAULT 0 CHECK (preco_custo >= 0),
  preco_venda    REAL NOT NULL DEFAULT 0 CHECK (preco_venda >= 0),
  estoque        INTEGER NOT NULL DEFAULT 0 CHECK (estoque >= 0),
  estoque_minimo INTEGER NOT NULL DEFAULT 0 CHECK (estoque_minimo >= 0),
  criado_em      TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);

CREATE TABLE movimentacoes (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  peca_id    INTEGER NOT NULL REFERENCES pecas(id) ON DELETE CASCADE,
  tipo       TEXT NOT NULL CHECK (tipo IN ('entrada','saida')),
  quantidade INTEGER NOT NULL CHECK (quantidade > 0),
  motivo     TEXT,
  criado_em  TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);

CREATE INDEX idx_pecas_categoria ON pecas(categoria_id);
CREATE INDEX idx_mov_peca        ON movimentacoes(peca_id, criado_em);

-- Impede saída maior que o estoque
CREATE TRIGGER trg_mov_valida BEFORE INSERT ON movimentacoes
WHEN NEW.tipo = 'saida' AND NEW.quantidade > (SELECT estoque FROM pecas WHERE id = NEW.peca_id)
BEGIN
  SELECT RAISE(ABORT, 'Saída maior que o estoque disponível.');
END;

-- Mantém o estoque da peça em dia a cada movimentação
CREATE TRIGGER trg_mov_aplica AFTER INSERT ON movimentacoes
BEGIN
  UPDATE pecas
     SET estoque = estoque + CASE NEW.tipo WHEN 'entrada' THEN NEW.quantidade ELSE -NEW.quantidade END
   WHERE id = NEW.peca_id;
END;

-- Peças que pedem reposição
CREATE VIEW vw_reposicao AS
SELECT p.*, c.nome AS categoria, f.nome AS fornecedor,
       (p.estoque_minimo * 2 - p.estoque) AS sugestao_compra
  FROM pecas p
  LEFT JOIN categorias c   ON c.id = p.categoria_id
  LEFT JOIN fornecedores f ON f.id = p.fornecedor_id
 WHERE p.estoque <= p.estoque_minimo;

-- ---------------------------------------------------------------
-- Edição e exclusão de movimentações (Modo ADM)
-- O efeito de uma movimentação no estoque é +quantidade (entrada) ou -quantidade (saída).
-- ---------------------------------------------------------------

-- Edição: bloqueia se o saldo de alguma peça envolvida ficaria negativo
CREATE TRIGGER IF NOT EXISTS trg_mov_valida_upd BEFORE UPDATE OF peca_id, tipo, quantidade ON movimentacoes
BEGIN
  SELECT RAISE(ABORT, 'Edição bloqueada, o estoque da peça ficaria negativo.')
   WHERE EXISTS (
     SELECT 1 FROM pecas
      WHERE id IN (OLD.peca_id, NEW.peca_id)
        AND estoque
            - CASE WHEN id = OLD.peca_id THEN (CASE OLD.tipo WHEN 'entrada' THEN OLD.quantidade ELSE -OLD.quantidade END) ELSE 0 END
            + CASE WHEN id = NEW.peca_id THEN (CASE NEW.tipo WHEN 'entrada' THEN NEW.quantidade ELSE -NEW.quantidade END) ELSE 0 END < 0);
END;

-- Edição: desfaz o efeito antigo e aplica o novo em um único UPDATE (evita saldo negativo intermediário)
CREATE TRIGGER IF NOT EXISTS trg_mov_aplica_upd AFTER UPDATE OF peca_id, tipo, quantidade ON movimentacoes
BEGIN
  UPDATE pecas
     SET estoque = estoque
         - CASE WHEN id = OLD.peca_id THEN (CASE OLD.tipo WHEN 'entrada' THEN OLD.quantidade ELSE -OLD.quantidade END) ELSE 0 END
         + CASE WHEN id = NEW.peca_id THEN (CASE NEW.tipo WHEN 'entrada' THEN NEW.quantidade ELSE -NEW.quantidade END) ELSE 0 END
   WHERE id IN (OLD.peca_id, NEW.peca_id);
END;

-- Exclusão: bloqueia se desfazer a movimentação deixaria o saldo negativo
-- (o WHEN deixa passar a exclusão em cascata quando a própria peça está sendo apagada)
CREATE TRIGGER IF NOT EXISTS trg_mov_valida_del BEFORE DELETE ON movimentacoes
WHEN EXISTS (SELECT 1 FROM pecas WHERE id = OLD.peca_id)
BEGIN
  SELECT RAISE(ABORT, 'Exclusão bloqueada, o estoque da peça ficaria negativo.')
   WHERE (SELECT estoque FROM pecas WHERE id = OLD.peca_id)
         - (CASE OLD.tipo WHEN 'entrada' THEN OLD.quantidade ELSE -OLD.quantidade END) < 0;
END;

-- Exclusão: desfaz o efeito da movimentação no estoque
CREATE TRIGGER IF NOT EXISTS trg_mov_aplica_del AFTER DELETE ON movimentacoes
BEGIN
  UPDATE pecas
     SET estoque = estoque - CASE OLD.tipo WHEN 'entrada' THEN OLD.quantidade ELSE -OLD.quantidade END
   WHERE id = OLD.peca_id;
END;
