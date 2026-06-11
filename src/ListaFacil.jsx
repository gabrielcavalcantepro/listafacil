// ============================================================================
// 1. IMPORTS
// ============================================================================
import React, {
  useState,
  useEffect,
  useMemo,
  useCallback,
  useRef,
} from "react";
import {
  ShoppingCart,
  Plus,
  Trash2,
  Check,
  Share2,
  Clock,
  TrendingUp,
  TrendingDown,
  Minus,
  DollarSign,
  Search,
  ArrowLeft,
  Copy,
  CopyCheck,
  Calculator as CalculatorIcon,
  Files,
  ListPlus,
  PartyPopper,
  Home as HomeIcon,
  Wallet,
  ChevronDown,
} from "lucide-react";

// ============================================================================
// 2. CONSTANTES
// ============================================================================

const STORAGE_KEYS = {
  lists: "listafacil_lists",
  priceHistory: "listafacil_pricehistory",
};

const MAX_LISTS = 50;

// Paleta de cores (referência central, usada inline onde Tailwind não cobre)
const C = {
  green: "#2D9F5D",
  greenDark: "#1A7A3E",
  cream: "#FBF8F1",
  white: "#FFFFFF",
  text: "#3D3D3D",
  gray: "#9CA3AF",
  yellow: "#F59E0B",
  red: "#EF4444",
  blue: "#3B82F6",
};

const CATEGORIES = [
  { key: "laticinios", label: "Laticínios", emoji: "🧀" },
  { key: "carnes", label: "Carnes", emoji: "🥩" },
  { key: "hortifruti", label: "Hortifruti", emoji: "🥦" },
  { key: "padaria", label: "Padaria", emoji: "🥖" },
  { key: "limpeza", label: "Limpeza", emoji: "🧽" },
  { key: "higiene", label: "Higiene", emoji: "🧴" },
  { key: "mercearia", label: "Mercearia", emoji: "🛒" },
  { key: "bebidas", label: "Bebidas", emoji: "🥤" },
  { key: "outros", label: "Outros", emoji: "📦" },
];

const CATEGORY_MAP = CATEGORIES.reduce((acc, c) => {
  acc[c.key] = c;
  return acc;
}, {});

// Ordem dos status para exibição
const STATUS_LABEL = {
  planning: "Planejando",
  shopping: "No mercado",
  done: "Finalizada",
};

const STATUS_STYLE = {
  planning: { bg: "#EAF6EF", color: C.greenDark },
  shopping: { bg: "#FEF3C7", color: "#92400E" },
  done: { bg: "#F1F5F9", color: "#475569" },
};

// ============================================================================
// 3. FUNÇÕES UTILITÁRIAS
// ============================================================================

function formatCurrency(value) {
  const v = Number.isFinite(value) ? value : 0;
  return `R$ ${v.toFixed(2).replace(".", ",")}`;
}

// Formata número (quantidade) sem casas desnecessárias: 2 -> "2", 0.5 -> "0,5"
function formatQty(value) {
  const v = Number.isFinite(value) ? value : 0;
  if (Number.isInteger(v)) return String(v);
  return String(v).replace(".", ",");
}

// Converte string de input (aceita vírgula ou ponto) em número
function parseNumber(input) {
  if (typeof input === "number") return input;
  if (!input) return 0;
  const cleaned = String(input).trim().replace(/\s/g, "").replace(",", ".");
  const n = parseFloat(cleaned);
  return Number.isFinite(n) ? n : 0;
}

// Normaliza nome para busca: lowercase, sem acentos, trim
function normalizeText(str) {
  if (!str) return "";
  return str
    .toString()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .trim();
}

function generateId() {
  try {
    if (typeof crypto !== "undefined" && crypto.randomUUID) {
      return crypto.randomUUID();
    }
  } catch (e) {
    /* fallback abaixo */
  }
  return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

function todayLabel() {
  const d = new Date();
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  return `${dd}/${mm}`;
}

function formatDate(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  if (isNaN(d)) return "";
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const yy = d.getFullYear();
  return `${dd}/${mm}/${yy}`;
}

function greeting() {
  const h = new Date().getHours();
  if (h >= 5 && h < 12) return "Bom dia!";
  if (h >= 12 && h < 18) return "Boa tarde!";
  return "Boa noite!";
}

// ---- Storage helpers --------------------------------------------------------

function loadStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return parsed ?? fallback;
  } catch (e) {
    return fallback;
  }
}

function saveStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (e) {
    /* ignora quota / indisponibilidade */
  }
}

// ---- Histórico de preços helpers -------------------------------------------

// priceHistory: array de { itemName(normalizado), displayName, entries: [{price, quantity, date, listId}] }
function getHistoryEntry(history, name) {
  const norm = normalizeText(name);
  return history.find((h) => h.itemName === norm) || null;
}

function getLastPrice(history, name) {
  const entry = getHistoryEntry(history, name);
  if (!entry || !entry.entries.length) return null;
  // mais recente por data
  const sorted = [...entry.entries].sort(
    (a, b) => new Date(b.date) - new Date(a.date)
  );
  return sorted[0].price;
}

function getAvgPrice(entry) {
  if (!entry || !entry.entries.length) return 0;
  const sum = entry.entries.reduce((s, e) => s + (e.price || 0), 0);
  return sum / entry.entries.length;
}

// Tendência: compara último preço com o anterior
function getTrend(entry) {
  if (!entry || entry.entries.length < 2) return "flat";
  const sorted = [...entry.entries].sort(
    (a, b) => new Date(b.date) - new Date(a.date)
  );
  const last = sorted[0].price;
  const prev = sorted[1].price;
  if (last > prev) return "up";
  if (last < prev) return "down";
  return "flat";
}

function makeEmptyItem(overrides = {}) {
  return {
    id: generateId(),
    name: "",
    quantity: 1,
    unit: "un",
    category: "outros",
    price: null,
    checked: false,
    historicalPrice: null,
    ...overrides,
  };
}

// ============================================================================
// 4. COMPONENTES MENORES
// ============================================================================

function CategoryBadge({ category }) {
  const cat = CATEGORY_MAP[category] || CATEGORY_MAP.outros;
  return (
    <span
      className="inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full"
      style={{ backgroundColor: "#F1F5F9", color: "#475569" }}
    >
      <span aria-hidden>{cat.emoji}</span>
      {cat.label}
    </span>
  );
}

function StatusBadge({ status }) {
  const style = STATUS_STYLE[status] || STATUS_STYLE.planning;
  return (
    <span
      className="text-xs font-semibold px-2 py-0.5 rounded-full"
      style={{ backgroundColor: style.bg, color: style.color }}
    >
      {STATUS_LABEL[status] || status}
    </span>
  );
}

function BudgetBar({ spent, budget, pulse }) {
  if (!budget || budget <= 0) return null;
  const ratio = budget > 0 ? spent / budget : 0;
  const pct = Math.min(ratio, 1) * 100;

  let color = C.green;
  if (ratio >= 0.9) color = C.red;
  else if (ratio >= 0.7) color = C.yellow;

  const over = spent > budget;

  return (
    <div className="w-full">
      <div
        className="w-full h-3 rounded-full overflow-hidden"
        style={{ backgroundColor: "#E5E7EB" }}
      >
        <div
          className={over && pulse ? "animate-pulse" : ""}
          style={{
            width: `${pct}%`,
            height: "100%",
            backgroundColor: color,
            borderRadius: "9999px",
            transition: "width 0.3s ease, background-color 0.3s ease",
          }}
        />
      </div>
    </div>
  );
}

// Botão de compartilhar — gera texto e copia via Clipboard API
function ShareButton({ list, priceHistory, compact }) {
  const [copied, setCopied] = useState(false);

  const buildText = useCallback(() => {
    const lines = [];
    lines.push(`🛒 Lista: ${list.name}`);
    lines.push("");

    let estimate = 0;
    let hasPrice = false;

    list.items.forEach((it) => {
      const ref =
        it.price != null
          ? it.price
          : it.historicalPrice != null
          ? it.historicalPrice
          : getLastPrice(priceHistory, it.name);
      const qtyLabel =
        it.quantity && it.quantity !== 1
          ? ` (${formatQty(it.quantity)}${it.unit && it.unit !== "un" ? it.unit : ""})`
          : "";
      if (ref != null) {
        hasPrice = true;
        estimate += ref * (it.quantity || 1);
        lines.push(`□ ${it.name}${qtyLabel} — ~${formatCurrency(ref)}`);
      } else {
        lines.push(`□ ${it.name}${qtyLabel}`);
      }
    });

    lines.push("");
    if (hasPrice) {
      lines.push(`💰 Estimativa: ${formatCurrency(estimate)}`);
    }
    return lines.join("\n");
  }, [list, priceHistory]);

  const handleShare = useCallback(
    async (e) => {
      e.stopPropagation();
      const text = buildText();
      try {
        await navigator.clipboard.writeText(text);
      } catch (err) {
        // fallback: textarea temporária
        try {
          const ta = document.createElement("textarea");
          ta.value = text;
          document.body.appendChild(ta);
          ta.select();
          document.execCommand("copy");
          document.body.removeChild(ta);
        } catch (e2) {
          /* ignora */
        }
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    },
    [buildText]
  );

  if (compact) {
    return (
      <button
        onClick={handleShare}
        title="Compartilhar"
        className="p-2 rounded-lg transition-colors hover:bg-gray-100"
        style={{ color: copied ? C.green : C.gray }}
      >
        {copied ? <CopyCheck size={18} /> : <Share2 size={18} />}
      </button>
    );
  }

  return (
    <button
      onClick={handleShare}
      className="inline-flex items-center justify-center gap-2 w-full py-3 rounded-xl font-semibold transition-colors"
      style={{
        backgroundColor: copied ? "#EAF6EF" : C.white,
        color: copied ? C.greenDark : C.text,
        border: `1px solid ${copied ? C.green : "#E5E7EB"}`,
      }}
    >
      {copied ? <CopyCheck size={18} /> : <Copy size={18} />}
      {copied ? "Copiado!" : "Compartilhar lista"}
    </button>
  );
}

// Rodapé fixo com total
function TotalFooter({ children }) {
  return (
    <div
      className="fixed bottom-0 left-0 right-0 z-20"
      style={{
        backgroundColor: C.white,
        boxShadow: "0 -2px 12px rgba(0,0,0,0.08)",
      }}
    >
      <div className="max-w-md mx-auto px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        {children}
      </div>
    </div>
  );
}

// Input numérico reutilizável (aceita vírgula/ponto). Mantém estado local de texto.
function NumberField({ value, onCommit, placeholder, prefix, className, style }) {
  const [text, setText] = useState(value == null ? "" : formatQty(value));
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    if (!focused) {
      setText(value == null ? "" : formatQty(value));
    }
  }, [value, focused]);

  return (
    <div className="relative flex items-center">
      {prefix && (
        <span
          className="absolute left-2 text-sm font-medium pointer-events-none"
          style={{ color: C.gray }}
        >
          {prefix}
        </span>
      )}
      <input
        type="text"
        inputMode="decimal"
        value={text}
        placeholder={placeholder}
        onFocus={() => setFocused(true)}
        onChange={(e) => {
          const raw = e.target.value;
          if (/^[0-9.,]*$/.test(raw)) {
            setText(raw);
            onCommit(raw === "" ? null : parseNumber(raw));
          }
        }}
        onBlur={() => {
          setFocused(false);
          setText(value == null ? "" : formatQty(value));
        }}
        className={className}
        style={{ ...(prefix ? { paddingLeft: "1.75rem" } : {}), ...style }}
      />
    </div>
  );
}

// Checkbox customizado
function CheckBox({ checked, onToggle }) {
  return (
    <button
      onClick={onToggle}
      aria-label={checked ? "Desmarcar item" : "Marcar como comprado"}
      className="flex items-center justify-center rounded-md transition-all duration-200 shrink-0"
      style={{
        width: 26,
        height: 26,
        border: `2px solid ${checked ? C.green : "#D1D5DB"}`,
        backgroundColor: checked ? C.green : C.white,
      }}
    >
      {checked && <Check size={16} color="#fff" strokeWidth={3} />}
    </button>
  );
}

// ItemRow no modo PLANEJAMENTO (editor)
function PlanItemRow({ item, historicalPrice, onChangeQty, onRemove }) {
  return (
    <div
      className="flex items-center gap-3 px-3 py-2.5 rounded-xl bg-white"
      style={{ boxShadow: "0 1px 4px rgba(0,0,0,0.05)", transition: "all 0.2s ease" }}
    >
      <div className="flex-1 min-w-0">
        <p className="font-medium truncate" style={{ color: C.text }}>
          {item.name}
        </p>
        {historicalPrice != null && (
          <span
            className="inline-flex items-center gap-1 text-xs mt-0.5"
            style={{ color: C.blue }}
          >
            <Clock size={11} />
            Última vez: {formatCurrency(historicalPrice)}
          </span>
        )}
      </div>
      <div className="flex items-center gap-1 shrink-0">
        <NumberField
          value={item.quantity}
          onCommit={(v) => onChangeQty(item.id, v == null ? 1 : v)}
          className="w-14 text-center text-sm rounded-lg py-1.5 outline-none"
          style={{ border: "1px solid #E5E7EB", color: C.text }}
        />
        <button
          onClick={() => onRemove(item.id)}
          className="p-2 rounded-lg transition-colors hover:bg-red-50"
          style={{ color: C.red }}
          aria-label="Remover item"
        >
          <Trash2 size={16} />
        </button>
      </div>
    </div>
  );
}

// ItemRow no modo CALCULADORA (mercado)
function CalcItemRow({ item, onUpdate, onToggle, onRemove }) {
  const subtotal = (item.price || 0) * (item.quantity || 0);
  return (
    <div
      className="flex flex-col gap-2 px-3 py-3 rounded-xl bg-white"
      style={{
        boxShadow: "0 1px 4px rgba(0,0,0,0.05)",
        opacity: item.checked ? 0.6 : 1,
        transition: "all 0.2s ease",
      }}
    >
      <div className="flex items-center gap-3">
        <CheckBox checked={item.checked} onToggle={() => onToggle(item.id)} />
        <p
          className="flex-1 min-w-0 font-medium truncate"
          style={{
            color: C.text,
            textDecoration: item.checked ? "line-through" : "none",
            transition: "all 0.2s ease",
          }}
        >
          {item.name}
        </p>
        <span className="font-semibold tabular-nums" style={{ color: C.greenDark }}>
          {formatCurrency(subtotal)}
        </span>
        <button
          onClick={() => onRemove(item.id)}
          className="p-1.5 rounded-lg transition-colors hover:bg-red-50"
          style={{ color: C.gray }}
          aria-label="Remover item"
        >
          <Trash2 size={16} />
        </button>
      </div>
      <div className="flex items-center gap-2 pl-9">
        <div className="flex flex-col">
          <label className="text-[10px] uppercase tracking-wide" style={{ color: C.gray }}>
            Preço un.
          </label>
          <NumberField
            value={item.price}
            prefix="R$"
            placeholder="0,00"
            onCommit={(v) => onUpdate(item.id, { price: v })}
            className="w-24 text-sm rounded-lg py-1.5 pr-2 outline-none"
            style={{ border: "1px solid #E5E7EB", color: C.text }}
          />
        </div>
        <span className="mt-4 text-sm" style={{ color: C.gray }}>
          ×
        </span>
        <div className="flex flex-col">
          <label className="text-[10px] uppercase tracking-wide" style={{ color: C.gray }}>
            Qtd
          </label>
          <NumberField
            value={item.quantity}
            placeholder="1"
            onCommit={(v) => onUpdate(item.id, { quantity: v == null ? 0 : v })}
            className="w-16 text-center text-sm rounded-lg py-1.5 outline-none"
            style={{ border: "1px solid #E5E7EB", color: C.text }}
          />
        </div>
        <div className="ml-auto mt-4">
          <CategoryBadge category={item.category} />
        </div>
      </div>
    </div>
  );
}

// Campo de adicionar item com autocomplete (usado no editor e na calculadora)
function AddItemField({
  priceHistory,
  onAdd,
  showCategory,
  placeholder,
}) {
  const [name, setName] = useState("");
  const [qty, setQty] = useState("1");
  const [category, setCategory] = useState("outros");
  const [open, setOpen] = useState(false);
  const boxRef = useRef(null);

  const suggestions = useMemo(() => {
    const norm = normalizeText(name);
    if (norm.length < 2) return [];
    return priceHistory
      .filter((h) => h.itemName.includes(norm))
      .slice(0, 6)
      .map((h) => {
        const last = getLastPrice(priceHistory, h.itemName);
        return { name: h.displayName || h.itemName, last };
      });
  }, [name, priceHistory]);

  useEffect(() => {
    function onDocClick(e) {
      if (boxRef.current && !boxRef.current.contains(e.target)) setOpen(false);
    }
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  const commit = (overrideName) => {
    const finalName = (overrideName ?? name).trim();
    if (!finalName) return;
    const last = getLastPrice(priceHistory, finalName);
    onAdd({
      name: finalName,
      quantity: parseNumber(qty) || 1,
      category,
      historicalPrice: last,
    });
    setName("");
    setQty("1");
    setCategory("outros");
    setOpen(false);
  };

  return (
    <div ref={boxRef} className="relative">
      <div className="flex flex-col gap-2">
        <div className="relative">
          <input
            type="text"
            value={name}
            placeholder={placeholder || "Nome do item"}
            onChange={(e) => {
              setName(e.target.value);
              setOpen(true);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") commit();
            }}
            className="w-full px-3 py-2.5 rounded-lg outline-none text-sm"
            style={{ border: "1px solid #E5E7EB", color: C.text }}
          />
          {open && suggestions.length > 0 && (
            <div
              className="absolute z-30 left-0 right-0 mt-1 rounded-xl overflow-hidden bg-white"
              style={{ boxShadow: "0 6px 20px rgba(0,0,0,0.12)", border: "1px solid #EEE" }}
            >
              {suggestions.map((s, i) => (
                <button
                  key={i}
                  onClick={() => {
                    setName(s.name);
                    commit(s.name);
                  }}
                  className="w-full text-left px-3 py-2 text-sm hover:bg-gray-50 flex items-center justify-between gap-2"
                  style={{ color: C.text }}
                >
                  <span className="truncate capitalize">{s.name}</span>
                  {s.last != null && (
                    <span className="text-xs shrink-0" style={{ color: C.blue }}>
                      Última: {formatCurrency(s.last)}
                    </span>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 shrink-0">
            <input
              type="text"
              inputMode="decimal"
              value={qty}
              onChange={(e) => {
                if (/^[0-9.,]*$/.test(e.target.value)) setQty(e.target.value);
              }}
              className="w-14 text-center px-2 py-2.5 rounded-lg outline-none text-sm"
              style={{ border: "1px solid #E5E7EB", color: C.text }}
              aria-label="Quantidade"
            />
          </div>

          {showCategory && (
            <div className="relative flex-1">
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full appearance-none px-3 py-2.5 pr-8 rounded-lg outline-none text-sm bg-white"
                style={{ border: "1px solid #E5E7EB", color: C.text }}
              >
                {CATEGORIES.map((c) => (
                  <option key={c.key} value={c.key}>
                    {c.emoji} {c.label}
                  </option>
                ))}
              </select>
              <ChevronDown
                size={16}
                className="absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none"
                style={{ color: C.gray }}
              />
            </div>
          )}

          <button
            onClick={() => commit()}
            disabled={!name.trim()}
            className="flex items-center justify-center gap-1 px-4 py-2.5 rounded-lg font-semibold text-white shrink-0 transition-colors disabled:opacity-50"
            style={{ backgroundColor: C.green }}
          >
            <Plus size={18} />
          </button>
        </div>
      </div>
    </div>
  );
}

// Header reutilizável com botão voltar
function ScreenHeader({ title, subtitle, onBack, right }) {
  return (
    <div
      className="sticky top-0 z-10"
      style={{ backgroundColor: C.greenDark, color: "#fff" }}
    >
      <div className="max-w-md mx-auto px-4 py-3 flex items-center gap-3">
        {onBack && (
          <button
            onClick={onBack}
            className="p-1.5 -ml-1.5 rounded-lg transition-colors hover:bg-white/10"
            aria-label="Voltar"
          >
            <ArrowLeft size={22} />
          </button>
        )}
        <div className="flex-1 min-w-0">
          <h1 className="font-bold text-lg leading-tight truncate">{title}</h1>
          {subtitle && (
            <p className="text-xs opacity-90 truncate">{subtitle}</p>
          )}
        </div>
        {right}
      </div>
    </div>
  );
}

// ============================================================================
// 5. TELAS
// ============================================================================

// ---- HOME -------------------------------------------------------------------
function Home({ lists, priceHistory, onNewList, onQuickCalc, onOpenList, onDuplicate, onDelete, onOpenHistory }) {
  return (
    <div className="min-h-screen pb-8" style={{ backgroundColor: C.cream }}>
      <div
        className="px-4 pt-8 pb-6"
        style={{
          background: `linear-gradient(135deg, ${C.green}, ${C.greenDark})`,
          color: "#fff",
        }}
      >
        <div className="max-w-md mx-auto">
          <div className="flex items-center gap-2">
            <ShoppingCart size={26} />
            <span className="font-bold text-xl">ListaFácil</span>
          </div>
          <p className="mt-4 text-2xl font-bold">{greeting()}</p>
          <p className="opacity-90 text-sm">O que vamos comprar hoje?</p>
        </div>
      </div>

      <div className="max-w-md mx-auto px-4 -mt-4">
        <div className="grid grid-cols-2 gap-3">
          <button
            onClick={onNewList}
            className="flex flex-col items-center justify-center gap-2 py-5 rounded-2xl font-semibold text-white transition-transform active:scale-95"
            style={{ backgroundColor: C.green, boxShadow: "0 4px 14px rgba(45,159,93,0.35)" }}
          >
            <ListPlus size={26} />
            Nova Lista
          </button>
          <button
            onClick={onQuickCalc}
            className="flex flex-col items-center justify-center gap-2 py-5 rounded-2xl font-semibold transition-transform active:scale-95 bg-white"
            style={{ color: C.greenDark, boxShadow: "0 2px 8px rgba(0,0,0,0.06)" }}
          >
            <CalculatorIcon size={26} />
            Calculadora
          </button>
        </div>

        <button
          onClick={onOpenHistory}
          className="mt-3 w-full flex items-center justify-center gap-2 py-3 rounded-xl font-medium bg-white transition-colors"
          style={{ color: C.text, boxShadow: "0 2px 8px rgba(0,0,0,0.06)" }}
        >
          <Clock size={18} style={{ color: C.blue }} />
          Histórico de Preços
        </button>

        <div className="mt-7">
          <h2 className="font-bold text-lg mb-3" style={{ color: C.text }}>
            Suas Listas
          </h2>

          {lists.length === 0 ? (
            <div
              className="flex flex-col items-center text-center gap-3 py-12 px-6 rounded-2xl bg-white"
              style={{ boxShadow: "0 2px 8px rgba(0,0,0,0.06)" }}
            >
              <div
                className="flex items-center justify-center rounded-full"
                style={{ width: 64, height: 64, backgroundColor: "#EAF6EF" }}
              >
                <ShoppingCart size={30} style={{ color: C.green }} />
              </div>
              <p className="font-semibold" style={{ color: C.text }}>
                Nenhuma lista ainda
              </p>
              <p className="text-sm" style={{ color: C.gray }}>
                Crie sua primeira lista e comece a economizar nas compras!
              </p>
              <button
                onClick={onNewList}
                className="mt-1 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-semibold text-white"
                style={{ backgroundColor: C.green }}
              >
                <Plus size={18} /> Criar lista
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {lists.map((list) => (
                <div
                  key={list.id}
                  onClick={() => onOpenList(list.id)}
                  className="px-4 py-3 rounded-2xl bg-white cursor-pointer transition-transform active:scale-[0.99]"
                  style={{ boxShadow: "0 2px 8px rgba(0,0,0,0.06)" }}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-semibold truncate" style={{ color: C.text }}>
                        {list.name}
                      </p>
                      <p className="text-xs mt-0.5" style={{ color: C.gray }}>
                        {list.items.length}{" "}
                        {list.items.length === 1 ? "item" : "itens"} ·{" "}
                        {formatDate(list.createdAt)}
                      </p>
                    </div>
                    <StatusBadge status={list.status} />
                  </div>
                  <div
                    className="mt-3 pt-2 flex items-center gap-1"
                    style={{ borderTop: "1px solid #F1F1F1" }}
                  >
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onOpenList(list.id);
                      }}
                      className="flex-1 text-sm font-medium py-1.5 rounded-lg transition-colors hover:bg-gray-50"
                      style={{ color: C.greenDark }}
                    >
                      Abrir
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onDuplicate(list.id);
                      }}
                      className="p-2 rounded-lg transition-colors hover:bg-gray-100"
                      style={{ color: C.gray }}
                      aria-label="Duplicar"
                      title="Duplicar"
                    >
                      <Files size={18} />
                    </button>
                    <ShareButton list={list} priceHistory={priceHistory} compact />
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onDelete(list.id);
                      }}
                      className="p-2 rounded-lg transition-colors hover:bg-red-50"
                      style={{ color: C.red }}
                      aria-label="Excluir"
                      title="Excluir"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ---- LIST EDITOR (planejamento) --------------------------------------------
function ListEditor({ list, priceHistory, onChange, onGoShopping, onBack }) {
  const updateList = (patch) => onChange({ ...list, ...patch, updatedAt: new Date().toISOString() });

  const addItem = ({ name, quantity, category, historicalPrice }) => {
    const item = makeEmptyItem({
      name,
      quantity,
      category,
      historicalPrice,
      price: null,
    });
    updateList({ items: [...list.items, item] });
  };

  const removeItem = (id) =>
    updateList({ items: list.items.filter((i) => i.id !== id) });

  const changeQty = (id, qty) =>
    updateList({
      items: list.items.map((i) => (i.id === id ? { ...i, quantity: qty } : i)),
    });

  // Estimativa total: Σ(preço histórico × quantidade)
  const estimate = useMemo(() => {
    return list.items.reduce((sum, it) => {
      const ref =
        it.historicalPrice != null
          ? it.historicalPrice
          : getLastPrice(priceHistory, it.name);
      return sum + (ref != null ? ref * (it.quantity || 1) : 0);
    }, 0);
  }, [list.items, priceHistory]);

  // Agrupar por categoria
  const grouped = useMemo(() => {
    const map = {};
    list.items.forEach((it) => {
      const cat = it.category || "outros";
      if (!map[cat]) map[cat] = [];
      map[cat].push(it);
    });
    return CATEGORIES.filter((c) => map[c.key]).map((c) => ({
      cat: c,
      items: map[c.key],
    }));
  }, [list.items]);

  return (
    <div className="min-h-screen pb-32" style={{ backgroundColor: C.cream }}>
      <ScreenHeader
        title="Montar Lista"
        subtitle="Planejamento"
        onBack={onBack}
        right={<ShareButton list={list} priceHistory={priceHistory} compact />}
      />

      <div className="max-w-md mx-auto px-4 pt-4">
        {/* Nome e orçamento */}
        <div
          className="rounded-2xl bg-white p-4 flex flex-col gap-3"
          style={{ boxShadow: "0 2px 8px rgba(0,0,0,0.06)" }}
        >
          <div>
            <label className="text-xs font-medium" style={{ color: C.gray }}>
              Nome da lista
            </label>
            <input
              type="text"
              value={list.name}
              onChange={(e) => updateList({ name: e.target.value })}
              className="w-full mt-1 px-3 py-2.5 rounded-lg outline-none font-medium"
              style={{ border: "1px solid #E5E7EB", color: C.text }}
            />
          </div>
          <div>
            <label className="text-xs font-medium" style={{ color: C.gray }}>
              Orçamento (opcional)
            </label>
            <NumberField
              value={list.budget || null}
              prefix="R$"
              placeholder="Sem orçamento"
              onCommit={(v) => updateList({ budget: v || 0 })}
              className="w-full mt-1 px-3 py-2.5 rounded-lg outline-none"
              style={{ border: "1px solid #E5E7EB", color: C.text }}
            />
          </div>
        </div>

        {/* Adicionar item */}
        <div
          className="mt-4 rounded-2xl bg-white p-4"
          style={{ boxShadow: "0 2px 8px rgba(0,0,0,0.06)" }}
        >
          <p className="text-sm font-semibold mb-2" style={{ color: C.text }}>
            Adicionar item
          </p>
          <AddItemField
            priceHistory={priceHistory}
            onAdd={addItem}
            showCategory
            placeholder="Ex.: Arroz, Café, Detergente..."
          />
        </div>

        {/* Itens agrupados */}
        <div className="mt-5">
          {list.items.length === 0 ? (
            <p className="text-center text-sm py-8" style={{ color: C.gray }}>
              Nenhum item ainda. Adicione o que você precisa comprar 👆
            </p>
          ) : (
            grouped.map((group) => (
              <div key={group.cat.key} className="mb-4">
                <div className="flex items-center gap-2 mb-2 px-1">
                  <span aria-hidden>{group.cat.emoji}</span>
                  <span className="text-sm font-semibold" style={{ color: C.text }}>
                    {group.cat.label}
                  </span>
                  <span className="text-xs" style={{ color: C.gray }}>
                    ({group.items.length})
                  </span>
                </div>
                <div className="flex flex-col gap-2">
                  {group.items.map((item) => {
                    const hist =
                      item.historicalPrice != null
                        ? item.historicalPrice
                        : getLastPrice(priceHistory, item.name);
                    return (
                      <PlanItemRow
                        key={item.id}
                        item={item}
                        historicalPrice={hist}
                        onChangeQty={changeQty}
                        onRemove={removeItem}
                      />
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Rodapé fixo */}
      <TotalFooter>
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-xs" style={{ color: C.gray }}>
              Estimativa
            </p>
            <p className="text-xl font-bold tabular-nums" style={{ color: C.greenDark }}>
              {formatCurrency(estimate)}
            </p>
          </div>
          <button
            onClick={onGoShopping}
            disabled={list.items.length === 0}
            className="flex items-center gap-2 px-5 py-3 rounded-xl font-semibold text-white transition-transform active:scale-95 disabled:opacity-50"
            style={{ backgroundColor: C.green }}
          >
            <ShoppingCart size={18} />
            Ir às Compras
          </button>
        </div>
      </TotalFooter>
    </div>
  );
}

// ---- CALCULATOR (mercado) ---------------------------------------------------
function Calculator({ list, priceHistory, onChange, onFinish, onBack }) {
  const [pulse, setPulse] = useState(false);
  const prevTotal = useRef(0);

  const updateList = (patch) =>
    onChange({ ...list, ...patch, updatedAt: new Date().toISOString() });

  const updateItem = (id, patch) =>
    updateList({
      items: list.items.map((i) => (i.id === id ? { ...i, ...patch } : i)),
    });

  const toggleItem = (id) =>
    updateList({
      items: list.items.map((i) =>
        i.id === id ? { ...i, checked: !i.checked } : i
      ),
    });

  const removeItem = (id) =>
    updateList({ items: list.items.filter((i) => i.id !== id) });

  const addItem = ({ name, quantity, category, historicalPrice }) => {
    const last = historicalPrice;
    const item = makeEmptyItem({
      name,
      quantity,
      category: category || "outros",
      historicalPrice: last,
      price: last != null ? last : null,
    });
    updateList({ items: [...list.items, item] });
  };

  const total = useMemo(
    () =>
      list.items.reduce(
        (sum, it) => sum + (it.price || 0) * (it.quantity || 0),
        0
      ),
    [list.items]
  );

  const checkedCount = list.items.filter((i) => i.checked).length;

  // pulse no total quando muda
  useEffect(() => {
    if (prevTotal.current !== total) {
      prevTotal.current = total;
      setPulse(true);
      const t = setTimeout(() => setPulse(false), 250);
      return () => clearTimeout(t);
    }
  }, [total]);

  const budget = list.budget || 0;
  const hasBudget = budget > 0;
  const remaining = budget - total;

  // Ordenar: não comprados primeiro, comprados ao final
  const sortedItems = useMemo(() => {
    return [...list.items].sort((a, b) => Number(a.checked) - Number(b.checked));
  }, [list.items]);

  return (
    <div className="min-h-screen pb-40" style={{ backgroundColor: C.cream }}>
      <ScreenHeader
        title={list.name}
        subtitle={hasBudget ? `Orçamento: ${formatCurrency(budget)}` : "No mercado"}
        onBack={onBack}
        right={<ShareButton list={list} priceHistory={priceHistory} compact />}
      />

      {/* Barra de orçamento */}
      {hasBudget && (
        <div
          className="sticky z-[9]"
          style={{ top: 60, backgroundColor: C.cream }}
        >
          <div className="max-w-md mx-auto px-4 py-3">
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span style={{ color: C.gray }}>
                {formatCurrency(total)} de {formatCurrency(budget)}
              </span>
              <span
                className="font-semibold"
                style={{ color: remaining < 0 ? C.red : C.greenDark }}
              >
                {remaining < 0
                  ? `Estourou ${formatCurrency(Math.abs(remaining))}`
                  : `Resta ${formatCurrency(remaining)}`}
              </span>
            </div>
            <BudgetBar spent={total} budget={budget} pulse />
          </div>
        </div>
      )}

      <div className="max-w-md mx-auto px-4 pt-3">
        {/* Adicionar item rápido */}
        <div
          className="rounded-2xl bg-white p-3 mb-4"
          style={{ boxShadow: "0 2px 8px rgba(0,0,0,0.06)" }}
        >
          <AddItemField
            priceHistory={priceHistory}
            onAdd={addItem}
            showCategory={false}
            placeholder="Adicionar item rápido..."
          />
        </div>

        {/* Lista de itens */}
        {list.items.length === 0 ? (
          <p className="text-center text-sm py-10" style={{ color: C.gray }}>
            Adicione itens e vá preenchendo os preços conforme coloca no carrinho 🛒
          </p>
        ) : (
          <div className="flex flex-col gap-2">
            {sortedItems.map((item) => (
              <CalcItemRow
                key={item.id}
                item={item}
                onUpdate={updateItem}
                onToggle={toggleItem}
                onRemove={removeItem}
              />
            ))}
          </div>
        )}
      </div>

      {/* Rodapé fixo sempre visível */}
      <TotalFooter>
        <div className="flex items-end justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs" style={{ color: C.gray }}>
              {checkedCount} de {list.items.length} itens
            </p>
            <p
              className="text-2xl font-bold tabular-nums leading-tight"
              style={{
                color: hasBudget && remaining < 0 ? C.red : C.greenDark,
                transform: pulse ? "scale(1.06)" : "scale(1)",
                transition: "transform 0.2s ease",
              }}
            >
              {formatCurrency(total)}
            </p>
            {hasBudget && (
              <p
                className="text-xs font-medium"
                style={{ color: remaining < 0 ? C.red : C.gray }}
              >
                {remaining < 0
                  ? `Estourou ${formatCurrency(Math.abs(remaining))}`
                  : `Resta ${formatCurrency(remaining)}`}
              </p>
            )}
          </div>
          <button
            onClick={onFinish}
            className="flex items-center gap-2 px-5 py-3 rounded-xl font-semibold text-white transition-transform active:scale-95 shrink-0"
            style={{ backgroundColor: C.green }}
          >
            <Check size={18} />
            Finalizar
          </button>
        </div>
      </TotalFooter>
    </div>
  );
}

// ---- SUMMARY (resumo) -------------------------------------------------------
function Summary({ list, comparison, onHome }) {
  const purchased = list.items.filter((i) => (i.price || 0) > 0);
  const total = purchased.reduce(
    (s, it) => s + (it.price || 0) * (it.quantity || 0),
    0
  );
  const budget = list.budget || 0;
  const hasBudget = budget > 0;
  const diffBudget = budget - total;

  return (
    <div
      className="min-h-screen flex flex-col"
      style={{ backgroundColor: C.cream }}
    >
      <div
        className="px-4 pt-10 pb-8 text-center text-white"
        style={{ background: `linear-gradient(135deg, ${C.green}, ${C.greenDark})` }}
      >
        <div className="max-w-md mx-auto flex flex-col items-center gap-2">
          <div
            className="flex items-center justify-center rounded-full mb-1"
            style={{ width: 72, height: 72, backgroundColor: "rgba(255,255,255,0.2)" }}
          >
            <PartyPopper size={36} />
          </div>
          <h1 className="text-xl font-bold">Compra finalizada!</h1>
          <p className="opacity-90 text-sm">{list.name}</p>
        </div>
      </div>

      <div className="max-w-md mx-auto w-full px-4 -mt-5 flex-1">
        <div
          className="rounded-2xl bg-white p-5"
          style={{ boxShadow: "0 2px 8px rgba(0,0,0,0.06)" }}
        >
          <p className="text-center text-sm" style={{ color: C.gray }}>
            Total gasto
          </p>
          <p
            className="text-center text-4xl font-bold tabular-nums my-1"
            style={{ color: C.greenDark }}
          >
            {formatCurrency(total)}
          </p>
          <p className="text-center text-sm" style={{ color: C.gray }}>
            {purchased.length} {purchased.length === 1 ? "item comprado" : "itens comprados"}
          </p>

          <div className="mt-5 flex flex-col gap-3">
            {hasBudget && (
              <div
                className="flex items-center justify-between px-4 py-3 rounded-xl"
                style={{
                  backgroundColor: diffBudget < 0 ? "#FEF2F2" : "#EAF6EF",
                }}
              >
                <span className="flex items-center gap-2 text-sm font-medium" style={{ color: C.text }}>
                  <Wallet size={18} style={{ color: diffBudget < 0 ? C.red : C.green }} />
                  Orçamento ({formatCurrency(budget)})
                </span>
                <span
                  className="font-semibold text-sm"
                  style={{ color: diffBudget < 0 ? C.red : C.greenDark }}
                >
                  {diffBudget < 0
                    ? `+${formatCurrency(Math.abs(diffBudget))}`
                    : `-${formatCurrency(diffBudget)}`}
                </span>
              </div>
            )}

            {comparison != null && (
              <div
                className="flex items-center gap-2 px-4 py-3 rounded-xl text-sm"
                style={{ backgroundColor: "#F1F5F9", color: C.text }}
              >
                {comparison.diff > 0 ? (
                  <TrendingUp size={18} style={{ color: C.red }} />
                ) : comparison.diff < 0 ? (
                  <TrendingDown size={18} style={{ color: C.green }} />
                ) : (
                  <Minus size={18} style={{ color: C.gray }} />
                )}
                <span>
                  {comparison.diff === 0
                    ? "Você gastou o mesmo que da última vez."
                    : comparison.diff > 0
                    ? `Você gastou ${formatCurrency(Math.abs(comparison.diff))} a mais que da última vez.`
                    : `Você economizou ${formatCurrency(Math.abs(comparison.diff))} em relação à última vez!`}
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="max-w-md mx-auto w-full px-4 py-5">
        <button
          onClick={onHome}
          className="w-full flex items-center justify-center gap-2 py-3.5 rounded-xl font-semibold text-white transition-transform active:scale-95"
          style={{ backgroundColor: C.green }}
        >
          <HomeIcon size={18} />
          Voltar para Início
        </button>
      </div>
    </div>
  );
}

// ---- PRICE HISTORY ----------------------------------------------------------
function PriceHistory({ priceHistory, onBack }) {
  const [query, setQuery] = useState("");
  const [sortBy, setSortBy] = useState("name"); // "name" | "date"

  const rows = useMemo(() => {
    const norm = normalizeText(query);
    let list = priceHistory
      .filter((h) => (norm ? h.itemName.includes(norm) : true))
      .map((h) => {
        const sorted = [...h.entries].sort(
          (a, b) => new Date(b.date) - new Date(a.date)
        );
        return {
          name: h.displayName || h.itemName,
          last: sorted[0]?.price ?? 0,
          lastDate: sorted[0]?.date,
          avg: getAvgPrice(h),
          trend: getTrend(h),
          count: h.entries.length,
        };
      });

    list.sort((a, b) => {
      if (sortBy === "name") return a.name.localeCompare(b.name, "pt-BR");
      return new Date(b.lastDate) - new Date(a.lastDate);
    });
    return list;
  }, [priceHistory, query, sortBy]);

  return (
    <div className="min-h-screen pb-8" style={{ backgroundColor: C.cream }}>
      <ScreenHeader title="Histórico de Preços" subtitle="Seus itens comprados" onBack={onBack} />

      <div className="max-w-md mx-auto px-4 pt-4">
        <div className="relative">
          <Search
            size={18}
            className="absolute left-3 top-1/2 -translate-y-1/2"
            style={{ color: C.gray }}
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar item..."
            className="w-full pl-10 pr-3 py-2.5 rounded-xl outline-none bg-white"
            style={{ border: "1px solid #E5E7EB", color: C.text }}
          />
        </div>

        <div className="flex items-center gap-2 mt-3">
          <span className="text-xs" style={{ color: C.gray }}>
            Ordenar:
          </span>
          {[
            { k: "name", l: "Nome" },
            { k: "date", l: "Data" },
          ].map((opt) => (
            <button
              key={opt.k}
              onClick={() => setSortBy(opt.k)}
              className="text-xs font-medium px-3 py-1 rounded-full transition-colors"
              style={{
                backgroundColor: sortBy === opt.k ? C.green : "#fff",
                color: sortBy === opt.k ? "#fff" : C.text,
                border: "1px solid #E5E7EB",
              }}
            >
              {opt.l}
            </button>
          ))}
        </div>

        <div className="mt-4 flex flex-col gap-2">
          {rows.length === 0 ? (
            <div
              className="flex flex-col items-center text-center gap-3 py-12 px-6 rounded-2xl bg-white"
              style={{ boxShadow: "0 2px 8px rgba(0,0,0,0.06)" }}
            >
              <Clock size={30} style={{ color: C.gray }} />
              <p className="font-semibold" style={{ color: C.text }}>
                {query ? "Nenhum item encontrado" : "Histórico vazio"}
              </p>
              <p className="text-sm" style={{ color: C.gray }}>
                Finalize uma compra para registrar os preços aqui.
              </p>
            </div>
          ) : (
            rows.map((r, i) => (
              <div
                key={i}
                className="flex items-center gap-3 px-4 py-3 rounded-xl bg-white"
                style={{ boxShadow: "0 1px 4px rgba(0,0,0,0.05)" }}
              >
                <div className="flex-1 min-w-0">
                  <p className="font-medium truncate capitalize" style={{ color: C.text }}>
                    {r.name}
                  </p>
                  <p className="text-xs mt-0.5" style={{ color: C.gray }}>
                    Médio: {formatCurrency(r.avg)} · {r.count}x
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <p className="font-semibold tabular-nums" style={{ color: C.greenDark }}>
                    {formatCurrency(r.last)}
                  </p>
                  <span
                    className="inline-flex items-center gap-0.5 text-xs"
                    style={{
                      color:
                        r.trend === "up"
                          ? C.red
                          : r.trend === "down"
                          ? C.green
                          : C.gray,
                    }}
                  >
                    {r.trend === "up" ? (
                      <TrendingUp size={13} />
                    ) : r.trend === "down" ? (
                      <TrendingDown size={13} />
                    ) : (
                      <Minus size={13} />
                    )}
                    {r.trend === "up" ? "subiu" : r.trend === "down" ? "caiu" : "estável"}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 6. COMPONENTE RAIZ — App
// ============================================================================

export default function App() {
  const [lists, setLists] = useState(() =>
    loadStorage(STORAGE_KEYS.lists, [])
  );
  const [priceHistory, setPriceHistory] = useState(() =>
    loadStorage(STORAGE_KEYS.priceHistory, [])
  );

  const [screen, setScreen] = useState("home");
  const [activeListId, setActiveListId] = useState(null);
  const [summaryData, setSummaryData] = useState(null);

  // Persistência: salva a cada mutação
  useEffect(() => {
    saveStorage(STORAGE_KEYS.lists, lists);
  }, [lists]);

  useEffect(() => {
    saveStorage(STORAGE_KEYS.priceHistory, priceHistory);
  }, [priceHistory]);

  const activeList = useMemo(
    () => lists.find((l) => l.id === activeListId) || null,
    [lists, activeListId]
  );

  // ---- CRUD de listas -------------------------------------------------------
  const upsertList = useCallback((updated) => {
    setLists((prev) => {
      const exists = prev.some((l) => l.id === updated.id);
      const next = exists
        ? prev.map((l) => (l.id === updated.id ? updated : l))
        : [updated, ...prev];
      return enforceMaxLists(next);
    });
  }, []);

  function enforceMaxLists(arr) {
    if (arr.length <= MAX_LISTS) return arr;
    // remover as mais antigas finalizadas primeiro
    const sorted = [...arr].sort(
      (a, b) => new Date(a.updatedAt) - new Date(b.updatedAt)
    );
    const toRemove = arr.length - MAX_LISTS;
    const removeIds = new Set();
    for (const l of sorted) {
      if (removeIds.size >= toRemove) break;
      if (l.status === "done") removeIds.add(l.id);
    }
    // se ainda faltam, remove os mais antigos quaisquer
    if (removeIds.size < toRemove) {
      for (const l of sorted) {
        if (removeIds.size >= toRemove) break;
        removeIds.add(l.id);
      }
    }
    return arr.filter((l) => !removeIds.has(l.id));
  }

  const createNewList = useCallback(() => {
    const now = new Date().toISOString();
    const list = {
      id: generateId(),
      name: `Compras ${todayLabel()}`,
      status: "planning",
      budget: 0,
      createdAt: now,
      updatedAt: now,
      items: [],
    };
    setLists((prev) => enforceMaxLists([list, ...prev]));
    setActiveListId(list.id);
    setScreen("editor");
  }, []);

  const createQuickCalc = useCallback(() => {
    const now = new Date().toISOString();
    const list = {
      id: generateId(),
      name: `Compra ${todayLabel()}`,
      status: "shopping",
      budget: 0,
      createdAt: now,
      updatedAt: now,
      items: [],
    };
    setLists((prev) => enforceMaxLists([list, ...prev]));
    setActiveListId(list.id);
    setScreen("calculator");
  }, []);

  const openList = useCallback((id) => {
    const list = lists.find((l) => l.id === id);
    if (!list) return;
    setActiveListId(id);
    // status define a tela
    if (list.status === "shopping") setScreen("calculator");
    else if (list.status === "done") setScreen("calculator");
    else setScreen("editor");
  }, [lists]);

  const duplicateList = useCallback((id) => {
    const src = lists.find((l) => l.id === id);
    if (!src) return;
    const now = new Date().toISOString();
    const copy = {
      ...src,
      id: generateId(),
      name: `${src.name} (cópia)`,
      status: "planning",
      createdAt: now,
      updatedAt: now,
      items: src.items.map((it) => ({
        ...it,
        id: generateId(),
        price: null,
        checked: false,
      })),
    };
    setLists((prev) => enforceMaxLists([copy, ...prev]));
  }, [lists]);

  const deleteList = useCallback((id) => {
    if (typeof window !== "undefined") {
      const ok = window.confirm("Excluir esta lista? Esta ação não pode ser desfeita.");
      if (!ok) return;
    }
    setLists((prev) => prev.filter((l) => l.id !== id));
  }, []);

  // ---- Ir às compras (editor -> calculator) --------------------------------
  const goShopping = useCallback(() => {
    if (!activeList) return;
    const updated = {
      ...activeList,
      status: "shopping",
      updatedAt: new Date().toISOString(),
      // pré-preenche preço com o histórico para agilizar
      items: activeList.items.map((it) => {
        const last =
          it.historicalPrice != null
            ? it.historicalPrice
            : getLastPrice(priceHistory, it.name);
        return { ...it, historicalPrice: last };
      }),
    };
    upsertList(updated);
    setScreen("calculator");
  }, [activeList, priceHistory, upsertList]);

  // ---- Finalizar compra -----------------------------------------------------
  const finishShopping = useCallback(() => {
    if (!activeList) return;
    const now = new Date().toISOString();

    // Comparação com compra anterior (mesma "assinatura" de nome de lista base)
    const purchasedTotal = activeList.items.reduce(
      (s, it) => s + (it.price || 0) * (it.quantity || 0),
      0
    );

    // Buscar última lista finalizada (diferente desta) para comparar
    const prevDone = lists
      .filter((l) => l.id !== activeList.id && l.status === "done")
      .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt))[0];

    let comparison = null;
    if (prevDone) {
      const prevTotal = prevDone.items.reduce(
        (s, it) => s + (it.price || 0) * (it.quantity || 0),
        0
      );
      comparison = { diff: purchasedTotal - prevTotal, prevTotal };
    }

    // Salvar histórico de preços (apenas itens com preço preenchido)
    setPriceHistory((prev) => {
      const map = new Map(prev.map((h) => [h.itemName, h]));
      activeList.items.forEach((it) => {
        if (it.price == null || it.price <= 0) return;
        const norm = normalizeText(it.name);
        if (!norm) return;
        const entry = map.get(norm) || {
          itemName: norm,
          displayName: it.name,
          entries: [],
        };
        entry.displayName = it.name;
        entry.entries = [
          ...entry.entries,
          {
            price: it.price,
            quantity: it.quantity || 1,
            date: now,
            listId: activeList.id,
          },
        ];
        map.set(norm, entry);
      });
      return Array.from(map.values());
    });

    const finished = { ...activeList, status: "done", updatedAt: now };
    upsertList(finished);
    setSummaryData({ list: finished, comparison });
    setScreen("summary");
  }, [activeList, lists, upsertList]);

  const goHome = useCallback(() => {
    setActiveListId(null);
    setSummaryData(null);
    setScreen("home");
  }, []);

  // ---- Render ---------------------------------------------------------------
  let content;
  if (screen === "home") {
    content = (
      <Home
        lists={lists}
        priceHistory={priceHistory}
        onNewList={createNewList}
        onQuickCalc={createQuickCalc}
        onOpenList={openList}
        onDuplicate={duplicateList}
        onDelete={deleteList}
        onOpenHistory={() => setScreen("history")}
      />
    );
  } else if (screen === "editor" && activeList) {
    content = (
      <ListEditor
        list={activeList}
        priceHistory={priceHistory}
        onChange={upsertList}
        onGoShopping={goShopping}
        onBack={goHome}
      />
    );
  } else if (screen === "calculator" && activeList) {
    content = (
      <Calculator
        list={activeList}
        priceHistory={priceHistory}
        onChange={upsertList}
        onFinish={finishShopping}
        onBack={goHome}
      />
    );
  } else if (screen === "summary" && summaryData) {
    content = (
      <Summary
        list={summaryData.list}
        comparison={summaryData.comparison}
        onHome={goHome}
      />
    );
  } else if (screen === "history") {
    content = <PriceHistory priceHistory={priceHistory} onBack={goHome} />;
  } else {
    // fallback de segurança
    content = (
      <Home
        lists={lists}
        priceHistory={priceHistory}
        onNewList={createNewList}
        onQuickCalc={createQuickCalc}
        onOpenList={openList}
        onDuplicate={duplicateList}
        onDelete={deleteList}
        onOpenHistory={() => setScreen("history")}
      />
    );
  }

  return (
    <div
      style={{
        fontFamily:
          "Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
        color: C.text,
      }}
    >
      {content}
    </div>
  );
}
