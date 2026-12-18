-- Loja modelo da demonstração: Brasa & Fumaça Burger (fictícia).
-- Usado localmente (npx supabase db reset) e, uma única vez, em produção (fase 7).
-- Nomes, descrições e preços são inventados para a demonstração.

do $$
declare
  v_loja constant uuid := '00000000-0000-4000-8000-000000000001';

  v_burgers uuid;
  v_acompanhamentos uuid;
  v_bebidas uuid;
  v_sobremesas uuid;

  v_ponto uuid;
  v_turbine uuid;
  v_molhos uuid;
  v_batata uuid;
  v_refrigerante uuid;
  v_suco uuid;
  v_agua uuid;
  v_milkshake uuid;
begin
  insert into public.lojas (id, nome, descricao, tipo)
  values (
    v_loja,
    'Brasa & Fumaça Burger',
    'Hambúrgueres artesanais grelhados na brasa. Loja fictícia criada para demonstração.',
    'modelo'
  );

  -- Fotos da loja modelo: arquivos estáticos em public/fotos/modelo (DT-21).
  update public.lojas set capa_path = 'modelo/capa.webp' where id = v_loja;

  -- Horário de demonstração: aberto 24 horas (HOR-08).
  insert into public.horarios (loja_id, dia_semana, abre, fecha)
  select v_loja, d, '00:00', '24:00' from generate_series(0, 6) as d;

  -- Mesas 1 a 6 (copiadas para cada loja de teste).
  insert into public.mesas (loja_id, nome, ordem)
  select v_loja, 'Mesa ' || n, n from generate_series(1, 6) as n;

  -- Categorias
  insert into public.categorias (loja_id, nome, ordem) values (v_loja, 'Burgers', 1) returning id into v_burgers;
  insert into public.categorias (loja_id, nome, ordem) values (v_loja, 'Acompanhamentos', 2) returning id into v_acompanhamentos;
  insert into public.categorias (loja_id, nome, ordem) values (v_loja, 'Bebidas', 3) returning id into v_bebidas;
  insert into public.categorias (loja_id, nome, ordem) values (v_loja, 'Sobremesas', 4) returning id into v_sobremesas;

  -- Grupos de adicionais (CARD-06, CARD-09)
  insert into public.grupos_adicionais (loja_id, nome, minimo, maximo) values (v_loja, 'Ponto da carne', 1, 1) returning id into v_ponto;
  insert into public.grupos_adicionais (loja_id, nome, minimo, maximo) values (v_loja, 'Turbine seu burger', 0, 3) returning id into v_turbine;
  insert into public.grupos_adicionais (loja_id, nome, minimo, maximo) values (v_loja, 'Molhos extras', 0, 2) returning id into v_molhos;
  insert into public.grupos_adicionais (loja_id, nome, minimo, maximo) values (v_loja, 'Tamanho da batata', 1, 1) returning id into v_batata;
  insert into public.grupos_adicionais (loja_id, nome, minimo, maximo) values (v_loja, 'Sabor do refrigerante', 1, 1) returning id into v_refrigerante;
  insert into public.grupos_adicionais (loja_id, nome, minimo, maximo) values (v_loja, 'Sabor do suco', 1, 1) returning id into v_suco;
  insert into public.grupos_adicionais (loja_id, nome, minimo, maximo) values (v_loja, 'Tipo de água', 1, 1) returning id into v_agua;
  insert into public.grupos_adicionais (loja_id, nome, minimo, maximo) values (v_loja, 'Sabor do milkshake', 1, 1) returning id into v_milkshake;

  insert into public.opcoes_adicionais (loja_id, grupo_id, nome, preco_centavos, esgotado, ordem) values
    (v_loja, v_ponto, 'Mal passado', 0, false, 1),
    (v_loja, v_ponto, 'Ao ponto', 0, false, 2),
    (v_loja, v_ponto, 'Bem passado', 0, false, 3),
    (v_loja, v_turbine, 'Bacon extra', 600, false, 1),
    (v_loja, v_turbine, 'Cheddar extra', 400, false, 2),
    (v_loja, v_turbine, 'Blend extra de 160 g', 1200, false, 3),
    (v_loja, v_turbine, 'Cebola caramelizada', 300, false, 4),
    (v_loja, v_turbine, 'Ovo frito', 300, true, 5),   -- esgotado de propósito (CARD-07)
    (v_loja, v_turbine, 'Picles', 200, false, 6),
    (v_loja, v_molhos, 'Maionese da casa', 300, false, 1),
    (v_loja, v_molhos, 'Barbecue defumado', 300, false, 2),
    (v_loja, v_molhos, 'Maionese de alho', 300, false, 3),
    (v_loja, v_molhos, 'Maionese de chipotle', 300, false, 4),
    (v_loja, v_batata, 'Média', 0, false, 1),
    (v_loja, v_batata, 'Grande', 600, false, 2),
    (v_loja, v_refrigerante, 'Cola', 0, false, 1),
    (v_loja, v_refrigerante, 'Cola sem açúcar', 0, false, 2),
    (v_loja, v_refrigerante, 'Guaraná', 0, false, 3),
    (v_loja, v_refrigerante, 'Laranja', 0, false, 4),
    (v_loja, v_suco, 'Laranja', 0, false, 1),
    (v_loja, v_suco, 'Limão', 0, false, 2),
    (v_loja, v_suco, 'Maracujá', 0, false, 3),
    (v_loja, v_suco, 'Abacaxi com hortelã', 0, false, 4),
    (v_loja, v_agua, 'Sem gás', 0, false, 1),
    (v_loja, v_agua, 'Com gás', 0, false, 2),
    (v_loja, v_milkshake, 'Chocolate', 0, false, 1),
    (v_loja, v_milkshake, 'Morango', 0, false, 2),
    (v_loja, v_milkshake, 'Doce de leite', 0, false, 3),
    (v_loja, v_milkshake, 'Chocolate branco', 0, false, 4);

  -- Produtos
  insert into public.produtos (loja_id, categoria_id, nome, descricao, preco_centavos, esgotado, ordem) values
    (v_loja, v_burgers, 'Clássico da Brasa',
      'Blend de 160 g, queijo prato, alface, tomate, cebola roxa e maionese da casa no pão brioche.', 3290, false, 1),
    (v_loja, v_burgers, 'Fumaça Bacon',
      'Blend de 160 g, cheddar, bacon crocante, cebola caramelizada e barbecue defumado.', 3890, false, 2),
    (v_loja, v_burgers, 'Duplo Smash',
      'Dois smash de 90 g, cheddar em dobro, picles e molho especial.', 3690, false, 3),
    (v_loja, v_burgers, 'Brasa Picante',
      'Blend de 160 g, queijo pepper jack, jalapeño, rúcula e maionese de chipotle.', 3790, false, 4),
    (v_loja, v_burgers, 'Frango Crocante',
      'Sobrecoxa empanada, queijo prato, salada de repolho e maionese de ervas.', 3390, false, 5),
    (v_loja, v_burgers, 'Vegetariano da Horta',
      'Hambúrguer de grão-de-bico, queijo coalho grelhado, tomate confit e pesto.', 3490, false, 6),
    (v_loja, v_acompanhamentos, 'Batata frita',
      'Batata frita crocante com sal.', 1690, false, 1),
    (v_loja, v_acompanhamentos, 'Batata rústica',
      'Batata com casca, páprica e alho assado.', 1990, false, 2),
    (v_loja, v_acompanhamentos, 'Anéis de cebola',
      'Oito unidades empanadas, com maionese de alho.', 1890, false, 3),
    (v_loja, v_acompanhamentos, 'Batata com cheddar e bacon',
      'Porção de batata frita coberta com cheddar cremoso e bacon.', 2490, false, 4),
    (v_loja, v_bebidas, 'Refrigerante lata', 'Lata de 350 ml.', 790, false, 1),
    (v_loja, v_bebidas, 'Suco natural', 'Copo de 400 ml, feito na hora.', 1190, false, 2),
    (v_loja, v_bebidas, 'Água mineral', 'Garrafa de 500 ml.', 490, false, 3),
    (v_loja, v_bebidas, 'Limonada da casa', 'Copo de 400 ml, com hortelã.', 1290, false, 4),
    (v_loja, v_sobremesas, 'Brownie com sorvete',
      'Brownie de chocolate meio amargo com uma bola de sorvete de creme.', 1890, false, 1),
    (v_loja, v_sobremesas, 'Milkshake', 'Copo de 400 ml.', 2190, false, 2),
    (v_loja, v_sobremesas, 'Petit gâteau',
      'Bolinho de chocolate com recheio cremoso e sorvete de creme.', 2290, true, 3); -- esgotado de propósito (CARD-04)

  -- Fotos dos produtos (DT-21). "Batata com cheddar e bacon" fica sem foto de propósito (CARD-03).
  update public.produtos p set foto_path = 'modelo/' || f.arquivo
  from (values
    ('Clássico da Brasa', 'classico-da-brasa.webp'),
    ('Fumaça Bacon', 'fumaca-bacon.webp'),
    ('Duplo Smash', 'duplo-smash.webp'),
    ('Brasa Picante', 'brasa-picante.webp'),
    ('Frango Crocante', 'frango-crocante.webp'),
    ('Vegetariano da Horta', 'vegetariano-da-horta.webp'),
    ('Batata frita', 'batata-frita.webp'),
    ('Batata rústica', 'batata-rustica.webp'),
    ('Anéis de cebola', 'aneis-de-cebola.webp'),
    ('Refrigerante lata', 'refrigerante.webp'),
    ('Suco natural', 'suco-natural.webp'),
    ('Água mineral', 'agua-mineral.webp'),
    ('Limonada da casa', 'limonada-da-casa.webp'),
    ('Brownie com sorvete', 'brownie-com-sorvete.webp'),
    ('Milkshake', 'milkshake.webp'),
    ('Petit gâteau', 'petit-gateau.webp')
  ) as f(produto, arquivo)
  where p.loja_id = v_loja and p.nome = f.produto;

  -- Grupos de cada produto
  insert into public.produto_grupos (loja_id, produto_id, grupo_id, ordem)
  select v_loja, p.id, g.grupo, g.ordem
  from public.produtos p
  join (values
    ('Clássico da Brasa', v_ponto, 1), ('Clássico da Brasa', v_turbine, 2), ('Clássico da Brasa', v_molhos, 3),
    ('Fumaça Bacon', v_ponto, 1), ('Fumaça Bacon', v_turbine, 2), ('Fumaça Bacon', v_molhos, 3),
    ('Duplo Smash', v_turbine, 1), ('Duplo Smash', v_molhos, 2),
    ('Brasa Picante', v_ponto, 1), ('Brasa Picante', v_turbine, 2), ('Brasa Picante', v_molhos, 3),
    ('Frango Crocante', v_turbine, 1), ('Frango Crocante', v_molhos, 2),
    ('Vegetariano da Horta', v_molhos, 1),
    ('Batata frita', v_batata, 1), ('Batata frita', v_molhos, 2),
    ('Batata rústica', v_batata, 1), ('Batata rústica', v_molhos, 2),
    ('Refrigerante lata', v_refrigerante, 1),
    ('Suco natural', v_suco, 1),
    ('Água mineral', v_agua, 1),
    ('Milkshake', v_milkshake, 1)
  ) as g(produto, grupo, ordem) on g.produto = p.nome
  where p.loja_id = v_loja;
end;
$$;
