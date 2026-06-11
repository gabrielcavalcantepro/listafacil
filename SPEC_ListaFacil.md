# 📋 SPEC — ListaFácil

> Documento de especificação completa para desenvolvimento via Spec-Driven Development.
> Este documento é a **única fonte de verdade** para o Claude Code durante a implementação.

---

## 1. Visão Geral

**Nome do App:** ListaFácil
**Conceito:** Aplicativo de listas de compras inteligente com calculadora ao vivo, histórico de preços e comparador automático.
**Público-alvo:** Pessoas que fazem compras recorrentes em supermercado e querem controle de gastos.
**Plataforma:** Web app responsivo (mobile-first), React com persistência via localStorage.
**Idioma da interface:** Português (BR).

---

## 2. User Stories

### Essenciais (MVP)
- **US01** — Como usuário, quero criar uma lista de compras com itens que preciso comprar, para me organizar antes de ir ao mercado.
- **US02** — Como usuário, quero usar uma calculadora ao vivo no mercado, adicionando itens com quantidade e preço, vendo o total atualizado em tempo real.
- **US03** — Como usuário, quero que os preços que registrei na calculadora sejam salvos automaticamente como histórico, para referência futura.
- **US04** — Como usuário, quero que ao criar uma nova lista, o app me mostre o preço da última vez que comprei cada item, para eu ter uma estimativa de quanto vou gastar.

### Extras
- **US05** — Como usuário, quero definir um orçamento limite para minha compra, e ver em tempo real quanto já gastei e quanto ainda posso gastar.
- **US06** — Como usuário, quero organizar os itens por categorias (laticínios, limpeza, hortifruti, etc.) para facilitar a navegação no mercado.
- **US07** — Como usuário, quero marcar itens como "comprado" conforme coloco no carrinho.
- **US08** — Como usuário, quero ter múltiplas listas salvas (mercado, farmácia, feira...).
- **US09** — Como usuário, quero poder compartilhar minha lista como texto (copiar para WhatsApp).

---

## 3. Funcionalidades Detalhadas

### 3.1 — Tela Inicial (Home)

A home é o ponto de entrada. Mostra:

- Saudação com horário do dia ("Bom dia!", "Boa tarde!", "Boa noite!")
- Botão principal: **"Nova Lista"**
- Botão secundário: **"Calculadora"**
- Seção: **"Suas Listas"** — lista de listas salvas, cada uma mostrando:
  - Nome da lista
  - Quantidade de itens
  - Data de criação
  - Status: "Planejando" ou "No mercado" ou "Finalizada"
  - Ações: abrir, duplicar, excluir, compartilhar

### 3.2 — Criar/Editar Lista (Modo Planejamento)

Tela para montar a lista antes de ir ao mercado.

- Campo para **nome da lista** (padrão: "Compras DD/MM")
- Campo de **orçamento** (opcional)
- **Adicionar item:**
  - Nome do item (com autocomplete baseado no histórico)
  - Quantidade (padrão: 1)
  - Categoria (seletor): Laticínios, Carnes, Hortifruti, Padaria, Limpeza, Higiene, Mercearia, Bebidas, Outros
- Ao adicionar, se existir preço no histórico:
  - Exibe badge: "Última vez: R$ X,XX"
  - Calcula estimativa de total automaticamente
- Lista dos itens adicionados, agrupados por categoria
- Rodapé fixo: **Estimativa total** (soma dos preços históricos) e botão **"Ir às Compras"**

### 3.3 — Calculadora (Modo Mercado)

Tela para usar no supermercado. Pode ser iniciada:
- A partir de uma lista existente (já vem com os itens)
- Do zero (lista vazia)

Interface:
- **Barra superior:** nome da lista + orçamento (se definido)
- **Barra de progresso do orçamento** (se definido):
  - Verde: 0-70% do orçamento
  - Amarelo: 70-90%
  - Vermelho: 90-100%+
- **Lista de itens** — cada item mostra:
  - Checkbox de "comprado"
  - Nome do item
  - Campo de preço unitário (input numérico)
  - Campo de quantidade
  - Subtotal do item (preço × quantidade)
  - Botão remover
- **Adicionar item rápido** — campo para adicionar itens que não estavam na lista
- **Rodapé fixo sempre visível:**
  - Total de itens comprados / total de itens
  - **TOTAL: R$ XXX,XX** (soma em tempo real, atualiza a cada digitação)
  - Se tem orçamento: "Resta: R$ XX,XX" ou "Estourou: R$ XX,XX"
- Botão **"Finalizar Compra"**

### 3.4 — Finalizar Compra

Ao finalizar:
- Salva todos os preços no histórico de preços (vinculados ao item)
- Muda status da lista para "Finalizada"
- Mostra resumo:
  - Total gasto
  - Quantidade de itens comprados
  - Comparação com orçamento (se tinha)
  - Comparação com compra anterior (se existir): "Você gastou R$ X a mais/menos que da última vez"

### 3.5 — Histórico de Preços

Acessível pela home ou ao tocar em um item:
- Lista de todos os itens já comprados
- Para cada item: nome, último preço, preço médio, variação (↑ ou ↓)
- Ordenação por nome ou por data

### 3.6 — Compartilhar Lista

Gera um texto formatado para copiar:

```
🛒 Lista: Compras 11/06

□ Arroz (2kg) — ~R$ 7,38
□ Café solúvel — ~R$ 4,99
□ Queijo — ~R$ 26,49
...

💰 Estimativa: R$ XXX,XX
```

Botão "Copiar" que usa a Clipboard API.

---

## 4. Modelo de Dados

### Lista (`List`)
```json
{
  "id": "uuid",
  "name": "Compras 11/06",
  "status": "planning | shopping | done",
  "budget": 500.00,
  "createdAt": "2026-06-11T10:00:00Z",
  "updatedAt": "2026-06-11T14:30:00Z",
  "items": [Item]
}
```

### Item (`Item`)
```json
{
  "id": "uuid",
  "name": "Arroz",
  "quantity": 2,
  "unit": "kg",
  "category": "mercearia",
  "price": null,
  "checked": false,
  "historicalPrice": 3.69
}
```

### Histórico de Preços (`PriceHistory`)
```json
{
  "itemName": "arroz",
  "entries": [
    {
      "price": 3.69,
      "quantity": 4,
      "date": "2026-05-15T00:00:00Z",
      "listId": "uuid"
    }
  ]
}
```

### Categorias (enum)
```
laticínios | carnes | hortifruti | padaria | limpeza | higiene | mercearia | bebidas | outros
```

---

## 5. Fluxo de Telas

```
HOME
 ├── Nova Lista → EDITOR (modo planejamento)
 │     └── "Ir às Compras" → CALCULADORA (modo mercado)
 │           └── "Finalizar" → RESUMO → HOME
 ├── Calculadora → CALCULADORA (modo avulso, lista vazia)
 │     └── "Finalizar" → RESUMO → HOME
 ├── Lista salva → EDITOR ou CALCULADORA (depende do status)
 └── Histórico de Preços → HISTÓRICO
```

---

## 6. Design System

### 6.1 — Identidade
- **Personalidade:** Prático, acolhedor, limpo. Sente como um app que seu amigo organizado fez pra te ajudar.
- **Tom:** Informal, direto, brasileiro. Nada de "Submit" ou "Enter" — é "Adicionar", "Ir às Compras", "Finalizar".

### 6.2 — Paleta de Cores
| Nome | Hex | Uso |
|---|---|---|
| Verde Mercado | `#2D9F5D` | Primária, CTAs, preços bons |
| Verde Escuro | `#1A7A3E` | Hover, header |
| Creme | `#FBF8F1` | Background geral |
| Branco | `#FFFFFF` | Cards e superfícies |
| Cinza Texto | `#3D3D3D` | Texto principal |
| Cinza Leve | `#9CA3AF` | Texto secundário, placeholders |
| Amarelo Alerta | `#F59E0B` | Orçamento 70-90% |
| Vermelho Alerta | `#EF4444` | Orçamento estourado, remoção |
| Azul Info | `#3B82F6` | Badges de histórico, links |

### 6.3 — Tipografia
- **Display/Títulos:** `Inter`, bold (700), tamanhos 24-32px
- **Corpo:** `Inter`, regular (400) e medium (500), 14-16px
- **Números/Preços:** `JetBrains Mono` ou `Inter` tabular, medium, para alinhamento de valores
- **Formato monetário:** Sempre `R$ XX,XX` com vírgula decimal (padrão BR)

### 6.4 — Componentes Visuais
- **Cards:** border-radius 12px, sombra suave (`0 2px 8px rgba(0,0,0,0.06)`)
- **Botões primários:** Verde Mercado, border-radius 10px, padding 12px 24px, texto branco
- **Inputs:** border 1px cinza leve, border-radius 8px, foco com borda verde
- **Checkbox:** Customizado, verde quando marcado, com animação de check
- **Barra de progresso:** Arredondada, com transição de cor suave
- **Rodapé fixo (total):** Background branco, sombra para cima, sempre visível

### 6.5 — Ícones
Usar **Lucide React** para ícones (já disponível no ambiente).
Ícones-chave: ShoppingCart, Plus, Trash2, Check, Share2, Clock, TrendingUp, TrendingDown, DollarSign, Search.

### 6.6 — Micro-interações
- Item adicionado: leve slide-in da esquerda
- Item marcado como comprado: risca o nome com transição suave + move para o final da categoria
- Total atualizado: número faz um breve "pulse"
- Orçamento estourado: barra pulsa em vermelho uma vez

---

## 7. Regras de Negócio

### 7.1 — Preços e Cálculos
- Todos os valores são em **Reais (BRL)**
- Preço aceita até 2 casas decimais
- Quantidade aceita inteiros e decimais (ex.: 0.5 kg)
- Total = Σ(preço × quantidade) de cada item
- Estimativa = Σ(preço histórico × quantidade) de cada item

### 7.2 — Histórico de Preços
- Ao finalizar uma compra, salvar preço de cada item que teve preço preenchido
- O "último preço" é o mais recente no histórico
- Normalizar nomes para busca: lowercase, sem acentos, trim
- Autocomplete sugere itens do histórico ao digitar 2+ caracteres

### 7.3 — Orçamento
- Se orçamento não for definido, não exibir barra de progresso
- Orçamento = 0 é tratado como "sem orçamento"
- Permitir editar orçamento durante as compras

### 7.4 — Persistência
- Todos os dados persistem em **localStorage**
- Keys:
  - `listafacil_lists` — array de listas
  - `listafacil_pricehistory` — histórico de preços
- Máximo de 50 listas salvas (excluir automaticamente as mais antigas finalizadas)

### 7.5 — Compartilhamento
- Usar Clipboard API (`navigator.clipboard.writeText`)
- Formato de texto limpo, legível no WhatsApp
- Incluir estimativa total se houver preços

---

## 8. Estrutura de Arquivos Sugerida

```
src/
├── App.jsx                    # Roteamento entre telas
├── components/
│   ├── Home.jsx               # Tela inicial
│   ├── ListEditor.jsx         # Criar/editar lista (planejamento)
│   ├── Calculator.jsx         # Calculadora ao vivo (no mercado)
│   ├── Summary.jsx            # Resumo pós-compra
│   ├── PriceHistory.jsx       # Histórico de preços
│   └── ui/
│       ├── ItemRow.jsx        # Linha de item (lista e calculadora)
│       ├── BudgetBar.jsx      # Barra de orçamento
│       ├── CategoryBadge.jsx  # Badge de categoria
│       ├── TotalFooter.jsx    # Rodapé fixo com total
│       └── ShareButton.jsx    # Botão de compartilhar
├── hooks/
│   ├── useLists.js            # CRUD de listas
│   ├── usePriceHistory.js     # Leitura e gravação de histórico
│   └── useBudget.js           # Lógica de orçamento
├── utils/
│   ├── storage.js             # Wrapper de localStorage
│   ├── format.js              # Formatação de moeda, datas
│   └── normalize.js           # Normalização de nomes para busca
└── constants/
    └── categories.js          # Lista de categorias com ícones
```

---

## 9. Plano de Implementação (Fases)

### Fase 1 — Fundação
- Setup do projeto React
- Componente Home com navegação
- Storage utils (localStorage)
- Constantes e categorias

### Fase 2 — Lista de Compras
- ListEditor: criar, editar, adicionar itens
- Categorias e agrupamento
- Salvar e carregar listas

### Fase 3 — Calculadora
- Calculator: interface completa
- Input de preço e quantidade
- Total em tempo real
- Checkbox de comprado
- Rodapé fixo

### Fase 4 — Histórico e Inteligência
- Salvar preços ao finalizar
- Autocomplete com histórico
- Badge de "último preço"
- Estimativa na lista

### Fase 5 — Extras
- Orçamento com barra de progresso
- Compartilhar lista
- Resumo pós-compra
- Micro-interações e polish

---

## 10. Critérios de Aceite

- [ ] Posso criar uma lista de compras com nome e itens
- [ ] Posso adicionar itens com nome, quantidade e categoria
- [ ] A calculadora mostra o total em tempo real ao digitar preços
- [ ] Posso marcar itens como comprados
- [ ] Ao finalizar, os preços são salvos no histórico
- [ ] Na próxima lista, itens mostram o último preço pago
- [ ] Posso definir e acompanhar um orçamento
- [ ] Posso compartilhar a lista como texto
- [ ] Os dados persistem entre sessões (localStorage)
- [ ] A interface é responsiva e funciona bem no celular
- [ ] Todos os textos estão em português do Brasil
- [ ] Valores monetários usam formato brasileiro (R$ XX,XX com vírgula)
