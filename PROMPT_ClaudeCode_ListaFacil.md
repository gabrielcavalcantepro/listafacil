# Prompt de Implementação — ListaFácil

> Copie e envie este prompt ao Claude Code para iniciar o desenvolvimento.

---

## PROMPT:

Você é o desenvolvedor responsável pelo app **ListaFácil**. Leia o arquivo `SPEC_ListaFacil.md` que está neste diretório — ele é a **única fonte de verdade** do projeto. Toda decisão de UI, dados, lógica e design deve seguir esse documento.

## Missão

Implemente o ListaFácil como um **React app single-file (.jsx)** usando **Tailwind CSS** (apenas classes utilitárias do core) e **Lucide React** para ícones. O app inteiro deve funcionar em um único arquivo `ListaFacil.jsx` com export default.

## Regras Técnicas Obrigatórias

1. **Single-file React (.jsx)** — todo o app em um arquivo, com export default do componente raiz.
2. **Tailwind CSS** — apenas classes utilitárias core (nada de plugins ou compilador customizado).
3. **Lucide React** — para todos os ícones. Import: `import { ShoppingCart, Plus, ... } from "lucide-react"`.
4. **State management** — apenas React hooks (useState, useReducer, useEffect, useCallback, useMemo). Sem bibliotecas externas de state.
5. **Persistência** — usar `localStorage` com as keys definidas no spec (`listafacil_lists`, `listafacil_pricehistory`). Sempre ler do storage na inicialização e salvar a cada mutação.
6. **Sem formulários HTML** — usar event handlers (onClick, onChange). Nenhuma tag `<form>`.
7. **Formato brasileiro** — moeda com `R$`, vírgula como separador decimal na exibição. Inputs numéricos aceitam ponto ou vírgula.
8. **IDs** — gerar com `crypto.randomUUID()` ou fallback com `Date.now().toString(36) + Math.random().toString(36).substr(2)`.
9. **Mobile-first** — todo o layout deve funcionar bem em 380px de largura. Responsivo até desktop.
10. **Português BR** — todos os textos, labels, placeholders, mensagens em português do Brasil.

## Paleta de Cores (usar inline ou classes Tailwind customizadas via style)

- Verde Mercado: `#2D9F5D` (primária, CTAs)
- Verde Escuro: `#1A7A3E` (hover, header)
- Creme: `#FBF8F1` (background geral)
- Branco: `#FFFFFF` (cards)
- Cinza Texto: `#3D3D3D` (texto principal)
- Cinza Leve: `#9CA3AF` (secundário)
- Amarelo: `#F59E0B` (alerta orçamento 70-90%)
- Vermelho: `#EF4444` (orçamento estourado, exclusão)
- Azul Info: `#3B82F6` (badges histórico)

## Estrutura Interna do Arquivo

Organize o arquivo nesta ordem:

```
1. Imports (React, Lucide)
2. Constantes (categorias, keys de storage)
3. Funções utilitárias (formatCurrency, normalizeText, generateId, storage helpers)
4. Componentes menores (ItemRow, BudgetBar, TotalFooter, CategoryBadge, ShareButton)
5. Telas (Home, ListEditor, Calculator, Summary, PriceHistory)
6. Componente raiz App (com roteamento via estado)
7. Export default
```

## Navegação entre Telas

Usar estado no componente raiz para controlar qual tela está ativa:

```jsx
const [screen, setScreen] = useState("home");
const [activeListId, setActiveListId] = useState(null);
```

Telas possíveis: `"home"`, `"editor"`, `"calculator"`, `"summary"`, `"history"`.

## Implementação por Tela

### Home
- Saudação baseada na hora (Bom dia/Boa tarde/Boa noite)
- Dois botões grandes: "Nova Lista" e "Calculadora Rápida"
- Lista de listas salvas com nome, qtd itens, data, status
- Cada lista: botões de abrir, duplicar, excluir, compartilhar
- Se não tem listas: estado vazio com mensagem convidativa

### ListEditor (Modo Planejamento)
- Input nome da lista (padrão: "Compras DD/MM")
- Input orçamento (opcional)
- Adicionar item: nome (com autocomplete do histórico), quantidade, categoria (select)
- Se item existe no histórico: mostrar badge "Última vez: R$ X,XX"
- Itens agrupados por categoria
- Rodapé fixo: estimativa total + botão "Ir às Compras" (vai pra Calculator)
- Botão voltar no header

### Calculator (Modo Mercado)
- Se veio de uma lista: carregar os itens
- Se é avulsa: começar vazio
- Header: nome da lista + orçamento
- BudgetBar se tem orçamento (verde/amarelo/vermelho)
- Cada item:
  - Checkbox comprado (risca o nome)
  - Nome
  - Input preço (numérico, aceita vírgula, converte internamente)
  - Input quantidade
  - Subtotal calculado
  - Botão remover
- Campo "Adicionar item rápido" sempre visível
- Rodapé fixo SEMPRE visível:
  - "X de Y itens"
  - TOTAL em destaque grande
  - Se tem orçamento: "Resta R$ XX" ou "Estourou R$ XX"
- Botão "Finalizar Compra"

### Summary (Resumo)
- Total gasto
- Quantidade de itens
- Comparação com orçamento
- Comparação com compra anterior (se existir)
- Botão "Voltar para Início"

### PriceHistory (Histórico)
- Lista de todos os itens já comprados alguma vez
- Cada item: nome, último preço, preço médio, ícone de tendência (↑↓)
- Busca por nome
- Ordenação: nome ou data

## Autocomplete de Itens

Quando o usuário digita 2+ caracteres no campo de nome do item:
- Buscar no histórico de preços (normalizado: lowercase, sem acentos)
- Mostrar dropdown com sugestões: "Nome — Última vez: R$ X,XX"
- Ao selecionar, preenche o nome e puxa o preço histórico

## Formatação de Moeda

```jsx
function formatCurrency(value) {
  return `R$ ${value.toFixed(2).replace(".", ",")}`;
}
```

## Micro-interações (CSS transitions)

- Itens: `transition: all 0.2s ease`
- Item comprado: `opacity: 0.6`, `text-decoration: line-through`
- Total atualizado: breve scale animation
- Barra de orçamento: `transition: width 0.3s ease, background-color 0.3s ease`

## Checklist Final

Antes de entregar, confirme:
- [ ] Criar lista funciona
- [ ] Adicionar itens com nome, quantidade e categoria funciona
- [ ] Calculadora atualiza total em tempo real
- [ ] Checkbox marca como comprado
- [ ] Finalizar salva preços no histórico
- [ ] Próxima lista mostra "última vez" nos itens
- [ ] Orçamento com barra de progresso funciona
- [ ] Compartilhar gera texto e copia
- [ ] localStorage persiste entre refreshes
- [ ] Funciona em mobile (380px)
- [ ] Tudo em português BR
- [ ] Valores em R$ com vírgula

## Comece agora.

Leia o SPEC completo e implemente fase por fase, testando cada tela antes de avançar. Entregue o arquivo `ListaFacil.jsx` completo e funcional.
