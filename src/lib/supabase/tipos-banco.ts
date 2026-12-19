
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "public": {
          Tables: {
            "categorias": {
                  Row: {
                    "criado_em": string,"id": string,"loja_id": string,"nome": string,"ordem": number,"visivel": boolean
                  }
                  ComputedFields: never
                  Insert: {
                    "criado_em"?: string,"id"?: string,"loja_id": string,"nome": string,"ordem"?: number,"visivel"?: boolean
                  }
                  Update: {
                    "criado_em"?: string,"id"?: string,"loja_id"?: string,"nome"?: string,"ordem"?: number,"visivel"?: boolean
                  }
                  Relationships: [
                    {
      foreignKeyName: "categorias_loja_id_fkey"
      columns: ["loja_id"]
isOneToOne: false
      referencedRelation: "lojas"
      referencedColumns: ["id"]
    }
                  ]
                },"chamados": {
                  Row: {
                    "atendido_em": string | null,"comanda_id": string | null,"criado_em": string,"forma_pagamento": Database["public"]['Enums']["forma_pagamento"] | null,"id": string,"loja_id": string,"mesa_id": string,"status": Database["public"]['Enums']["status_chamado"],"tipo": Database["public"]['Enums']["tipo_chamado"],"troco_para_centavos": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "atendido_em"?: string | null,"comanda_id"?: string | null,"criado_em"?: string,"forma_pagamento"?: Database["public"]['Enums']["forma_pagamento"] | null,"id"?: string,"loja_id": string,"mesa_id": string,"status"?: Database["public"]['Enums']["status_chamado"],"tipo": Database["public"]['Enums']["tipo_chamado"],"troco_para_centavos"?: number | null
                  }
                  Update: {
                    "atendido_em"?: string | null,"comanda_id"?: string | null,"criado_em"?: string,"forma_pagamento"?: Database["public"]['Enums']["forma_pagamento"] | null,"id"?: string,"loja_id"?: string,"mesa_id"?: string,"status"?: Database["public"]['Enums']["status_chamado"],"tipo"?: Database["public"]['Enums']["tipo_chamado"],"troco_para_centavos"?: number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "chamados_comanda_id_loja_id_fkey"
      columns: ["comanda_id","loja_id"]
isOneToOne: false
      referencedRelation: "comandas"
      referencedColumns: ["id","loja_id"]
    },{
      foreignKeyName: "chamados_loja_id_fkey"
      columns: ["loja_id"]
isOneToOne: false
      referencedRelation: "lojas"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "chamados_mesa_id_loja_id_fkey"
      columns: ["mesa_id","loja_id"]
isOneToOne: false
      referencedRelation: "mesas"
      referencedColumns: ["id","loja_id"]
    }
                  ]
                },"comandas": {
                  Row: {
                    "aberta_em": string,"fechada_em": string | null,"fechada_por": string | null,"id": string,"loja_id": string,"mesa_id": string,"status": Database["public"]['Enums']["status_comanda"]
                  }
                  ComputedFields: never
                  Insert: {
                    "aberta_em"?: string,"fechada_em"?: string | null,"fechada_por"?: string | null,"id"?: string,"loja_id": string,"mesa_id": string,"status"?: Database["public"]['Enums']["status_comanda"]
                  }
                  Update: {
                    "aberta_em"?: string,"fechada_em"?: string | null,"fechada_por"?: string | null,"id"?: string,"loja_id"?: string,"mesa_id"?: string,"status"?: Database["public"]['Enums']["status_comanda"]
                  }
                  Relationships: [
                    {
      foreignKeyName: "comandas_loja_id_fkey"
      columns: ["loja_id"]
isOneToOne: false
      referencedRelation: "lojas"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "comandas_mesa_id_loja_id_fkey"
      columns: ["mesa_id","loja_id"]
isOneToOne: false
      referencedRelation: "mesas"
      referencedColumns: ["id","loja_id"]
    }
                  ]
                },"grupos_adicionais": {
                  Row: {
                    "criado_em": string,"id": string,"loja_id": string,"maximo": number,"minimo": number,"nome": string
                  }
                  ComputedFields: never
                  Insert: {
                    "criado_em"?: string,"id"?: string,"loja_id": string,"maximo"?: number,"minimo"?: number,"nome": string
                  }
                  Update: {
                    "criado_em"?: string,"id"?: string,"loja_id"?: string,"maximo"?: number,"minimo"?: number,"nome"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "grupos_adicionais_loja_id_fkey"
      columns: ["loja_id"]
isOneToOne: false
      referencedRelation: "lojas"
      referencedColumns: ["id"]
    }
                  ]
                },"horarios": {
                  Row: {
                    "abre": string,"criado_em": string,"dia_semana": number,"fecha": string,"id": string,"loja_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "abre": string,"criado_em"?: string,"dia_semana": number,"fecha": string,"id"?: string,"loja_id": string
                  }
                  Update: {
                    "abre"?: string,"criado_em"?: string,"dia_semana"?: number,"fecha"?: string,"id"?: string,"loja_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "horarios_loja_id_fkey"
      columns: ["loja_id"]
isOneToOne: false
      referencedRelation: "lojas"
      referencedColumns: ["id"]
    }
                  ]
                },"itens_pedido": {
                  Row: {
                    "criado_em": string,"id": string,"loja_id": string,"nome_produto": string,"observacao": string | null,"pedido_id": string,"posicao": number,"preco_unitario_centavos": number,"produto_id": string | null,"quantidade": number,"total_centavos": number
                  }
                  ComputedFields: never
                  Insert: {
                    "criado_em"?: string,"id"?: string,"loja_id": string,"nome_produto": string,"observacao"?: string | null,"pedido_id": string,"posicao"?: number,"preco_unitario_centavos": number,"produto_id"?: string | null,"quantidade": number,"total_centavos": number
                  }
                  Update: {
                    "criado_em"?: string,"id"?: string,"loja_id"?: string,"nome_produto"?: string,"observacao"?: string | null,"pedido_id"?: string,"posicao"?: number,"preco_unitario_centavos"?: number,"produto_id"?: string | null,"quantidade"?: number,"total_centavos"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "itens_pedido_loja_id_fkey"
      columns: ["loja_id"]
isOneToOne: false
      referencedRelation: "lojas"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "itens_pedido_pedido_id_loja_id_fkey"
      columns: ["pedido_id","loja_id"]
isOneToOne: false
      referencedRelation: "pedidos"
      referencedColumns: ["id","loja_id"]
    },{
      foreignKeyName: "itens_pedido_produto_id_loja_id_fkey"
      columns: ["produto_id","loja_id"]
isOneToOne: false
      referencedRelation: "produtos"
      referencedColumns: ["id","loja_id"]
    }
                  ]
                },"itens_pedido_opcoes": {
                  Row: {
                    "criado_em": string,"id": string,"item_id": string,"loja_id": string,"nome_grupo": string,"nome_opcao": string,"opcao_id": string | null,"posicao": number,"preco_centavos": number
                  }
                  ComputedFields: never
                  Insert: {
                    "criado_em"?: string,"id"?: string,"item_id": string,"loja_id": string,"nome_grupo": string,"nome_opcao": string,"opcao_id"?: string | null,"posicao"?: number,"preco_centavos": number
                  }
                  Update: {
                    "criado_em"?: string,"id"?: string,"item_id"?: string,"loja_id"?: string,"nome_grupo"?: string,"nome_opcao"?: string,"opcao_id"?: string | null,"posicao"?: number,"preco_centavos"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "itens_pedido_opcoes_item_id_loja_id_fkey"
      columns: ["item_id","loja_id"]
isOneToOne: false
      referencedRelation: "itens_pedido"
      referencedColumns: ["id","loja_id"]
    },{
      foreignKeyName: "itens_pedido_opcoes_loja_id_fkey"
      columns: ["loja_id"]
isOneToOne: false
      referencedRelation: "lojas"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "itens_pedido_opcoes_opcao_id_loja_id_fkey"
      columns: ["opcao_id","loja_id"]
isOneToOne: false
      referencedRelation: "opcoes_adicionais"
      referencedColumns: ["id","loja_id"]
    }
                  ]
                },"lojas": {
                  Row: {
                    "capa_path": string | null,"criado_em": string,"descricao": string | null,"expira_em": string | null,"formas_pagamento": (Database["public"]['Enums']["forma_pagamento"])[],"fuso_horario": string,"id": string,"logo_path": string | null,"nome": string,"pedidos_pausados": boolean,"proximo_numero_pedido": number,"tipo": Database["public"]['Enums']["tipo_loja"]
                  }
                  ComputedFields: never
                  Insert: {
                    "capa_path"?: string | null,"criado_em"?: string,"descricao"?: string | null,"expira_em"?: string | null,"formas_pagamento"?: (Database["public"]['Enums']["forma_pagamento"])[],"fuso_horario"?: string,"id"?: string,"logo_path"?: string | null,"nome": string,"pedidos_pausados"?: boolean,"proximo_numero_pedido"?: number,"tipo"?: Database["public"]['Enums']["tipo_loja"]
                  }
                  Update: {
                    "capa_path"?: string | null,"criado_em"?: string,"descricao"?: string | null,"expira_em"?: string | null,"formas_pagamento"?: (Database["public"]['Enums']["forma_pagamento"])[],"fuso_horario"?: string,"id"?: string,"logo_path"?: string | null,"nome"?: string,"pedidos_pausados"?: boolean,"proximo_numero_pedido"?: number,"tipo"?: Database["public"]['Enums']["tipo_loja"]
                  }
                  Relationships: [
                    
                  ]
                },"membros_loja": {
                  Row: {
                    "criado_em": string,"loja_id": string,"papel": Database["public"]['Enums']["papel_membro"],"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "criado_em"?: string,"loja_id": string,"papel"?: Database["public"]['Enums']["papel_membro"],"user_id": string
                  }
                  Update: {
                    "criado_em"?: string,"loja_id"?: string,"papel"?: Database["public"]['Enums']["papel_membro"],"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "membros_loja_loja_id_fkey"
      columns: ["loja_id"]
isOneToOne: false
      referencedRelation: "lojas"
      referencedColumns: ["id"]
    }
                  ]
                },"mesas": {
                  Row: {
                    "ativa": boolean,"codigo": string,"criado_em": string,"id": string,"loja_id": string,"nome": string,"ordem": number
                  }
                  ComputedFields: never
                  Insert: {
                    "ativa"?: boolean,"codigo"?: string,"criado_em"?: string,"id"?: string,"loja_id": string,"nome": string,"ordem"?: number
                  }
                  Update: {
                    "ativa"?: boolean,"codigo"?: string,"criado_em"?: string,"id"?: string,"loja_id"?: string,"nome"?: string,"ordem"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "mesas_loja_id_fkey"
      columns: ["loja_id"]
isOneToOne: false
      referencedRelation: "lojas"
      referencedColumns: ["id"]
    }
                  ]
                },"opcoes_adicionais": {
                  Row: {
                    "criado_em": string,"esgotado": boolean,"grupo_id": string,"id": string,"loja_id": string,"nome": string,"ordem": number,"preco_centavos": number
                  }
                  ComputedFields: never
                  Insert: {
                    "criado_em"?: string,"esgotado"?: boolean,"grupo_id": string,"id"?: string,"loja_id": string,"nome": string,"ordem"?: number,"preco_centavos"?: number
                  }
                  Update: {
                    "criado_em"?: string,"esgotado"?: boolean,"grupo_id"?: string,"id"?: string,"loja_id"?: string,"nome"?: string,"ordem"?: number,"preco_centavos"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "opcoes_adicionais_grupo_id_loja_id_fkey"
      columns: ["grupo_id","loja_id"]
isOneToOne: false
      referencedRelation: "grupos_adicionais"
      referencedColumns: ["id","loja_id"]
    },{
      foreignKeyName: "opcoes_adicionais_loja_id_fkey"
      columns: ["loja_id"]
isOneToOne: false
      referencedRelation: "lojas"
      referencedColumns: ["id"]
    }
                  ]
                },"pedido_eventos": {
                  Row: {
                    "autor": Database["public"]['Enums']["autor_evento"],"criado_em": string,"id": number,"loja_id": string,"pedido_id": string,"status": Database["public"]['Enums']["status_pedido"],"user_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "autor": Database["public"]['Enums']["autor_evento"],"criado_em"?: string,"id"?: never,"loja_id": string,"pedido_id": string,"status": Database["public"]['Enums']["status_pedido"],"user_id"?: string | null
                  }
                  Update: {
                    "autor"?: Database["public"]['Enums']["autor_evento"],"criado_em"?: string,"id"?: never,"loja_id"?: string,"pedido_id"?: string,"status"?: Database["public"]['Enums']["status_pedido"],"user_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "pedido_eventos_loja_id_fkey"
      columns: ["loja_id"]
isOneToOne: false
      referencedRelation: "lojas"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "pedido_eventos_pedido_id_loja_id_fkey"
      columns: ["pedido_id","loja_id"]
isOneToOne: false
      referencedRelation: "pedidos"
      referencedColumns: ["id","loja_id"]
    }
                  ]
                },"pedidos": {
                  Row: {
                    "atualizado_em": string,"cancelado_por": Database["public"]['Enums']["autor_evento"] | null,"chave_idempotencia": string,"cliente_nome": string | null,"codigo_cliente": string,"comanda_id": string,"criado_em": string,"id": string,"loja_id": string,"motivo_cancelamento": string | null,"numero": number,"observacao": string | null,"status": Database["public"]['Enums']["status_pedido"],"total_centavos": number
                  }
                  ComputedFields: never
                  Insert: {
                    "atualizado_em"?: string,"cancelado_por"?: Database["public"]['Enums']["autor_evento"] | null,"chave_idempotencia": string,"cliente_nome"?: string | null,"codigo_cliente"?: string,"comanda_id": string,"criado_em"?: string,"id"?: string,"loja_id": string,"motivo_cancelamento"?: string | null,"numero": number,"observacao"?: string | null,"status"?: Database["public"]['Enums']["status_pedido"],"total_centavos": number
                  }
                  Update: {
                    "atualizado_em"?: string,"cancelado_por"?: Database["public"]['Enums']["autor_evento"] | null,"chave_idempotencia"?: string,"cliente_nome"?: string | null,"codigo_cliente"?: string,"comanda_id"?: string,"criado_em"?: string,"id"?: string,"loja_id"?: string,"motivo_cancelamento"?: string | null,"numero"?: number,"observacao"?: string | null,"status"?: Database["public"]['Enums']["status_pedido"],"total_centavos"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "pedidos_comanda_id_loja_id_fkey"
      columns: ["comanda_id","loja_id"]
isOneToOne: false
      referencedRelation: "comandas"
      referencedColumns: ["id","loja_id"]
    },{
      foreignKeyName: "pedidos_loja_id_fkey"
      columns: ["loja_id"]
isOneToOne: false
      referencedRelation: "lojas"
      referencedColumns: ["id"]
    }
                  ]
                },"produto_grupos": {
                  Row: {
                    "criado_em": string,"grupo_id": string,"loja_id": string,"ordem": number,"produto_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "criado_em"?: string,"grupo_id": string,"loja_id": string,"ordem"?: number,"produto_id": string
                  }
                  Update: {
                    "criado_em"?: string,"grupo_id"?: string,"loja_id"?: string,"ordem"?: number,"produto_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "produto_grupos_grupo_id_loja_id_fkey"
      columns: ["grupo_id","loja_id"]
isOneToOne: false
      referencedRelation: "grupos_adicionais"
      referencedColumns: ["id","loja_id"]
    },{
      foreignKeyName: "produto_grupos_loja_id_fkey"
      columns: ["loja_id"]
isOneToOne: false
      referencedRelation: "lojas"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "produto_grupos_produto_id_loja_id_fkey"
      columns: ["produto_id","loja_id"]
isOneToOne: false
      referencedRelation: "produtos"
      referencedColumns: ["id","loja_id"]
    }
                  ]
                },"produtos": {
                  Row: {
                    "atualizado_em": string,"categoria_id": string,"criado_em": string,"descricao": string | null,"esgotado": boolean,"foto_path": string | null,"id": string,"loja_id": string,"nome": string,"ordem": number,"preco_centavos": number,"visivel": boolean
                  }
                  ComputedFields: never
                  Insert: {
                    "atualizado_em"?: string,"categoria_id": string,"criado_em"?: string,"descricao"?: string | null,"esgotado"?: boolean,"foto_path"?: string | null,"id"?: string,"loja_id": string,"nome": string,"ordem"?: number,"preco_centavos": number,"visivel"?: boolean
                  }
                  Update: {
                    "atualizado_em"?: string,"categoria_id"?: string,"criado_em"?: string,"descricao"?: string | null,"esgotado"?: boolean,"foto_path"?: string | null,"id"?: string,"loja_id"?: string,"nome"?: string,"ordem"?: number,"preco_centavos"?: number,"visivel"?: boolean
                  }
                  Relationships: [
                    {
      foreignKeyName: "produtos_categoria_id_loja_id_fkey"
      columns: ["categoria_id","loja_id"]
isOneToOne: false
      referencedRelation: "categorias"
      referencedColumns: ["id","loja_id"]
    },{
      foreignKeyName: "produtos_loja_id_fkey"
      columns: ["loja_id"]
isOneToOne: false
      referencedRelation: "lojas"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "atender_chamado":
{ Args: { "p_chamado_id": string }; Returns: Json
                           },
"atualizar_status_pedido":
{ Args: { "p_motivo"?: string,"p_novo_status": Database["public"]['Enums']["status_pedido"],"p_pedido_id": string,"p_status_atual": Database["public"]['Enums']["status_pedido"] }; Returns: Json
                           },
"cancelar_pedido_cliente":
{ Args: { "p_codigo_cliente": string }; Returns: Json
                           },
"cardapio_da_mesa":
{ Args: { "p_codigo": string }; Returns: Json
                           },
"cardapio_principal":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"chamar":
{ Args: { "p_codigo_mesa": string,"p_forma_pagamento"?: Database["public"]['Enums']["forma_pagamento"],"p_tipo": Database["public"]['Enums']["tipo_chamado"],"p_troco_para_centavos"?: number }; Returns: Json
                           },
"criar_loja_teste":
{ Args: { "p_criar_outra"?: boolean }; Returns: Json
                           },
"criar_pedido":
{ Args: { "p_chave": string,"p_codigo_mesa": string,"p_itens": Json,"p_nome"?: string,"p_observacao"?: string,"p_total_esperado": number }; Returns: Json
                           },
"definir_grupos_do_produto":
{ Args: { "p_grupos": (string)[],"p_produto_id": string }; Returns: boolean
                           },
"definir_horarios":
{ Args: { "p_horarios": Json,"p_loja_id": string }; Returns: Json
                           },
"fechar_conta":
{ Args: { "p_comanda_id": string }; Returns: Json
                           },
"gerar_novo_codigo_mesa":
{ Args: { "p_mesa_id": string }; Returns: Json
                           },
"limpar_demo":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"mesa_de_demonstracao":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"pedidos_da_mesa":
{ Args: { "p_codigo": string }; Returns: Json
                           },
"reordenar":
{ Args: { "p_ids": (string)[],"p_tabela": string }; Returns: number
                           }
          }
          Enums: {
            "autor_evento": "cliente"|"equipe"|"sistema","forma_pagamento": "cartao"|"pix"|"dinheiro","papel_membro": "dono","status_chamado": "aberto"|"atendido","status_comanda": "aberta"|"fechada","status_pedido": "recebido"|"em_preparo"|"pronto"|"entregue"|"cancelado","tipo_chamado": "garcom"|"conta","tipo_loja": "real"|"modelo"|"teste"
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R
    }
    ? R
    : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Insert: infer I
    }
    ? I
    : never
  : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Update: infer U
    }
    ? U
    : never
  : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "public": {
          Enums: {
            "autor_evento": ["cliente", "equipe", "sistema"],"forma_pagamento": ["cartao", "pix", "dinheiro"],"papel_membro": ["dono"],"status_chamado": ["aberto", "atendido"],"status_comanda": ["aberta", "fechada"],"status_pedido": ["recebido", "em_preparo", "pronto", "entregue", "cancelado"],"tipo_chamado": ["garcom", "conta"],"tipo_loja": ["real", "modelo", "teste"]
          }
        }
} as const
