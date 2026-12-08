INSERT INTO categorias (nome) VALUES
 ('Freios'),('Motor'),('Suspensão'),('Elétrica'),('Filtros'),('Transmissão');

INSERT INTO fornecedores (nome, telefone, email) VALUES
 ('Distribuidora Rota 116','(11) 4002-8922','vendas@rota116.example'),
 ('Auto Peças Central','(21) 3030-1010','contato@central.example'),
 ('Importadora Sul','(51) 3222-4455','pedidos@importsul.example');

INSERT INTO pecas (codigo,nome,marca,categoria_id,fornecedor_id,aplicacao,localizacao,preco_custo,preco_venda,estoque_minimo) VALUES
 ('FRE-0001','Pastilha de freio dianteira','Cobreq',1,1,'Gol G5/G6, Voyage, Fox','A1-03',58.90,109.90,6),
 ('FRE-0002','Disco de freio ventilado','Fremax',1,1,'Onix 2013-2019, Prisma','A1-05',142.00,239.00,4),
 ('MOT-0001','Vela de ignição','NGK',2,2,'Motores 1.0 e 1.6 flex','B2-01',18.50,34.90,16),
 ('MOT-0002','Correia dentada','Gates',2,2,'Palio 1.0/1.4, Uno','B2-04',49.00,92.00,5),
 ('SUS-0001','Amortecedor dianteiro','Cofap',3,3,'Corolla 2009-2014','C1-02',210.00,389.00,4),
 ('SUS-0002','Pivô de suspensão','Nakata',3,3,'HB20, Creta','C1-06',46.00,89.90,6),
 ('ELE-0001','Bateria 60Ah','Moura',4,2,'Linha leve em geral','D1-01',340.00,519.00,3),
 ('ELE-0002','Lâmpada H7 55W','Philips',4,1,'Faróis baixos diversos','D2-02',22.00,44.90,10),
 ('FIL-0001','Filtro de óleo','Tecfil',5,1,'Gol, Fox, Polo 1.0/1.6','E1-01',11.90,24.90,20),
 ('FIL-0002','Filtro de ar','Mann',5,3,'Onix, Prisma, Cobalt','E1-03',27.00,52.00,10),
 ('TRA-0001','Kit de embreagem','Sachs',6,3,'Gol G4/G5 1.0 e 1.6','F1-01',298.00,545.00,2);

-- Estoque inicial entra como movimentação; o gatilho atualiza pecas.estoque
INSERT INTO movimentacoes (peca_id,tipo,quantidade,motivo) VALUES
 (1,'entrada',14,'Estoque inicial'),(2,'entrada',8,'Estoque inicial'),
 (3,'entrada',40,'Estoque inicial'),(4,'entrada',3,'Estoque inicial'),
 (5,'entrada',6,'Estoque inicial'),(6,'entrada',12,'Estoque inicial'),
 (7,'entrada',5,'Estoque inicial'),(8,'entrada',9,'Estoque inicial'),
 (9,'entrada',32,'Estoque inicial'),(10,'entrada',2,'Estoque inicial'),
 (11,'entrada',0+1,'Estoque inicial'),
 (1,'saida',3,'Venda balcão'),(3,'saida',8,'Venda balcão'),(9,'saida',6,'Venda oficina parceira'),
 (8,'saida',2,'Venda balcão'),(4,'saida',1,'Venda balcão');
