import { useEffect, useMemo, useState } from "react";
import type { Property } from "../types";
import {
  readJournalData,
  saveJournalCategory,
  saveJournalOperation,
  deleteJournalOperation,
  type JournalCategory,
  type JournalOperation,
} from "../storage/journal";
import Icon from "../components/Icon";
import "./JournalRecettesDepenses.css";

type Props = { property: Property };
type Tab = "general" | "categorie" | "periode";
type PeriodKind = "mois" | "trimestre" | "annee" | "personnalisee";
type ExportRange = "affichage" | "toutes" | "personnalisee";

const today = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
};

const currentMonth = () => today().slice(0, 7);
const categoryKey = (name: string) => name.trim().toLocaleLowerCase("fr-FR");
const euro = (value: number) => value.toLocaleString("fr-FR", { style: "currency", currency: "EUR" });
const displayDate = (value: string) => {
  if (!value) return "";
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day).toLocaleDateString("fr-FR");
};

function csvCell(value: string | number) {
  return `"${String(value).replace(/"/g, '""')}"`;
}

function getPeriodRange(kind: PeriodKind, month: string, year: string, quarter: string, start: string, end: string) {
  if (kind === "mois" && month) {
    const [y, m] = month.split("-").map(Number);
    return { start: `${month}-01`, end: `${month}-${String(new Date(y, m, 0).getDate()).padStart(2, "0")}` };
  }
  if (kind === "trimestre" && year) {
    const firstMonth = (Number(quarter) - 1) * 3 + 1;
    const lastMonth = firstMonth + 2;
    return {
      start: `${year}-${String(firstMonth).padStart(2, "0")}-01`,
      end: `${year}-${String(lastMonth).padStart(2, "0")}-${String(new Date(Number(year), lastMonth, 0).getDate()).padStart(2, "0")}`,
    };
  }
  if (kind === "annee" && year) return { start: `${year}-01-01`, end: `${year}-12-31` };
  if (kind === "personnalisee") return { start, end };
  return { start: "", end: "" };
}

export default function JournalRecettesDepenses({ property }: Props) {
  const [operations, setOperations] = useState<JournalOperation[]>([]);
  const [categories, setCategories] = useState<JournalCategory[]>([]);
  const [activeTab, setActiveTab] = useState<Tab>("general");
  const [sortOrder, setSortOrder] = useState<"recent" | "oldest">("recent");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [periodKind, setPeriodKind] = useState<PeriodKind>("mois");
  const [month, setMonth] = useState(currentMonth);
  const [periodYear, setPeriodYear] = useState(String(new Date().getFullYear()));
  const [quarter, setQuarter] = useState("1");
  const [customStart, setCustomStart] = useState("");
  const [customEnd, setCustomEnd] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingOperationId, setEditingOperationId] = useState<string | null>(null);
  const [creatingCategory, setCreatingCategory] = useState(false);
  const [showExportModal, setShowExportModal] = useState(false);
  const [exportRange, setExportRange] = useState<ExportRange>("affichage");
  const [exportStart, setExportStart] = useState("");
  const [exportEnd, setExportEnd] = useState("");
  const [type, setType] = useState<JournalOperation["type"]>("depense");
  const [date, setDate] = useState(today);
  const [categoryId, setCategoryId] = useState("");
  const [newCategory, setNewCategory] = useState("");
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    readJournalData(property.id)
      .then((data) => {
        if (!active) return;
        setOperations(data.operations);
        setCategories(data.categories);
      })
      .catch(() => {
        if (active) setError("Impossible de lire les données du journal.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [property.id]);

  const availableCategories = useMemo(() => {
    const unique = new Map<string, JournalCategory>();
    categories.forEach((category) => {
      const key = categoryKey(category.name);
      if (!unique.has(key)) unique.set(key, category);
    });
    return [...unique.values()].sort((a, b) => a.name.localeCompare(b.name, "fr"));
  }, [categories]);
  const categoriesByUsage = useMemo(() => {
    const usage = new Map<string, number>();
    operations.forEach((operation) => {
      const key = categoryKey(operation.categoryName);
      usage.set(key, (usage.get(key) || 0) + 1);
    });
    return [...availableCategories].sort((a, b) =>
      (usage.get(categoryKey(b.name)) || 0) - (usage.get(categoryKey(a.name)) || 0) ||
      a.name.localeCompare(b.name, "fr")
    );
  }, [availableCategories, operations]);
  const periodRange = getPeriodRange(periodKind, month, periodYear, quarter, customStart, customEnd);

  const shownOperations = useMemo(() => operations
    .filter((operation) => activeTab !== "categorie" || !categoryFilter || categoryKey(operation.categoryName) === categoryFilter)
    .filter((operation) => activeTab !== "periode" || (!periodRange.start || operation.date >= periodRange.start) && (!periodRange.end || operation.date <= periodRange.end))
    .sort((a, b) => sortOrder === "recent"
      ? b.date.localeCompare(a.date) || b.id.localeCompare(a.id)
      : a.date.localeCompare(b.date) || a.id.localeCompare(b.id)),
  [operations, activeTab, categoryFilter, periodRange.start, periodRange.end, sortOrder]);

  const totals = shownOperations.reduce((result, operation) => {
    if (operation.type === "recette") result.recettes += operation.amount;
    else result.depenses += operation.amount;
    return result;
  }, { recettes: 0, depenses: 0 });

  const getTotals = (rows: JournalOperation[]) => rows.reduce((result, operation) => {
    if (operation.type === "recette") result.recettes += operation.amount;
    else result.depenses += operation.amount;
    return result;
  }, { recettes: 0, depenses: 0 });

  const getExportOperations = () => {
    if (exportRange === "affichage") return shownOperations;
    const categoryFiltered = operations.filter((operation) =>
      activeTab !== "categorie" || !categoryFilter || categoryKey(operation.categoryName) === categoryFilter
    );
    if (exportRange === "toutes") return categoryFiltered;
    return categoryFiltered.filter((operation) =>
      (!exportStart || operation.date >= exportStart) &&
      (!exportEnd || operation.date <= exportEnd)
    );
  };

  const resetForm = (initialType: JournalOperation["type"] = "depense") => {
    setEditingOperationId(null);
    setCreatingCategory(false);
    setType(initialType);
    setDate(today());
    setCategoryId("");
    setNewCategory("");
    setDescription("");
    setAmount("");
    setError("");
  };

  const openForm = (initialType: JournalOperation["type"]) => {
    resetForm(initialType);
    setShowForm(true);
  };

  const openEditForm = (operation: JournalOperation) => {
    setEditingOperationId(operation.id);
    setCreatingCategory(false);
    setType(operation.type);
    setDate(operation.date);
    setCategoryId(availableCategories.find((category) => categoryKey(category.name) === categoryKey(operation.categoryName))?.id || operation.categoryId);
    setNewCategory("");
    setDescription(operation.description);
    setAmount(String(operation.amount));
    setError("");
    setShowForm(true);
  };

  const saveNewCategory = async () => {
    const name = newCategory.trim();
    if (!name) {
      setError("Saisis le nom de la catégorie.");
      return;
    }
    const existing = availableCategories.find((category) => categoryKey(category.name) === categoryKey(name));
    if (existing) {
      setCategoryId(existing.id);
      setNewCategory("");
      setCreatingCategory(false);
      setError("");
      return;
    }
    const category: JournalCategory = {
      id: crypto.randomUUID(),
      propertyId: property.id,
      type,
      name,
    };
    try {
      await saveJournalCategory(category);
      setCategories((current) => [...current, category]);
      setCategoryId(category.id);
      setNewCategory("");
      setCreatingCategory(false);
      setError("");
    } catch {
      setError("Impossible d’enregistrer cette catégorie. Réessaie.");
    }
  };

  const submitOperation = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const numericAmount = Number(amount.replace(",", "."));
    const selectedCategory = availableCategories.find((category) => category.id === categoryId);
    const categoryName = selectedCategory?.name || "";
    if (!date || !categoryName || !description.trim() || !Number.isFinite(numericAmount) || numericAmount <= 0) {
      setError("Renseigne la date, la catégorie, la description et un montant valide.");
      return;
    }

    try {
      const chosenCategory = selectedCategory;
      if (!chosenCategory) {
        setError("Choisis ou crée une catégorie.");
        return;
      }
      const operation: JournalOperation = {
        id: editingOperationId || crypto.randomUUID(), propertyId: property.id, type, date,
        categoryId: chosenCategory.id, categoryName: chosenCategory.name,
        description: description.trim(), amount: numericAmount,
      };
      await saveJournalOperation(operation);
      setOperations((current) => editingOperationId
        ? current.map((entry) => entry.id === editingOperationId ? operation : entry)
        : [...current, operation]);
      setShowForm(false);
      resetForm();
    } catch {
      setError("Impossible d’enregistrer cette opération. Réessaie.");
    }
  };

  const exportCsv = (exportedOperations: JournalOperation[]) => {
    const exportedTotals = getTotals(exportedOperations);
    const rows = [
      ["Date", "Type", "Catégorie", "Description", "Recette (€)", "Dépense (€)"],
      ...exportedOperations.map((operation) => [
        displayDate(operation.date), operation.type === "recette" ? "Recette" : "Dépense",
        operation.categoryName, operation.description,
        operation.type === "recette" ? operation.amount.toFixed(2) : "",
        operation.type === "depense" ? operation.amount.toFixed(2) : "",
      ]),
      ["", "", "", "Totaux", exportedTotals.recettes.toFixed(2), exportedTotals.depenses.toFixed(2)],
      ["", "", "", "Solde", (exportedTotals.recettes - exportedTotals.depenses).toFixed(2), ""],
    ];
    const content = `\uFEFF${rows.map((row) => row.map(csvCell).join(";")).join("\r\n")}`;
    const url = URL.createObjectURL(new Blob([content], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "journal-recettes-depenses.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  const exportPdf = (exportedOperations: JournalOperation[]) => {
    const exportedTotals = getTotals(exportedOperations);
    const popup = window.open("", "_blank", "width=1000,height=800");
    if (!popup) {
      setError("Autorise l’ouverture de la fenêtre d’impression pour exporter le PDF.");
      return;
    }
    const esc = (value: string) => value.replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" }[char]!));
    const body = exportedOperations.map((operation) => `<tr><td>${displayDate(operation.date)}</td><td>${operation.type === "recette" ? "Recette" : "Dépense"}</td><td>${esc(operation.categoryName)}</td><td>${esc(operation.description)}</td><td>${operation.type === "recette" ? euro(operation.amount) : ""}</td><td>${operation.type === "depense" ? euro(operation.amount) : ""}</td></tr>`).join("");
    popup.document.write(`<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>Journal des recettes et dépenses</title><style>body{font:13px Arial,sans-serif;color:#17264d;padding:24px}h1{font-size:20px}table{width:100%;border-collapse:collapse;margin-top:20px}th,td{padding:9px;border-bottom:1px solid #dfe6ef;text-align:left}th{background:#f5f8fc}.num{text-align:right}.totals{margin-top:18px;text-align:right;line-height:1.8}.income{color:#16834b}.expense{color:#c62828}</style></head><body><h1>Journal des recettes et dépenses — ${esc(property.name)}</h1><table><thead><tr><th>Date</th><th>Type</th><th>Catégorie</th><th>Description</th><th>Recette</th><th>Dépense</th></tr></thead><tbody>${body}</tbody></table><div class="totals"><span class="income">Total des recettes : ${euro(exportedTotals.recettes)}</span><br><span class="expense">Total des dépenses : ${euro(exportedTotals.depenses)}</span><br>Solde : ${euro(exportedTotals.recettes - exportedTotals.depenses)}</div><script>window.onload=()=>window.print()</script></body></html>`);
    popup.document.close();
  };

  const openExport = (format: "csv" | "pdf") => {
    if (exportRange === "personnalisee" && (!exportStart || !exportEnd || exportStart > exportEnd)) {
      setError("Choisis une date de début et une date de fin valides.");
      return;
    }
    const exportedOperations = getExportOperations();
    setError("");
    setShowExportModal(false);
    if (format === "csv") exportCsv(exportedOperations);
    else exportPdf(exportedOperations);
  };

  const removeOperation = async (operation: JournalOperation) => {
    if (!window.confirm(`Supprimer cette ${operation.type === "recette" ? "recette" : "dépense"} ?`)) return;
    try {
      await deleteJournalOperation(operation.id);
      setOperations((current) => current.filter((entry) => entry.id !== operation.id));
    } catch {
      setError("Impossible de supprimer cette opération. Réessaie.");
    }
  };

  return (
    <main className="journal-page">
      <div className="journal-heading">
        <div className="journal-title-actions">
          <h2>Journal des recettes et dépenses</h2>
          <div className="journal-add-actions" aria-label="Ajouter une opération">
            <button type="button" className="journal-add-type recette" onClick={() => openForm("recette")}>+ Recette</button>
            <button type="button" className="journal-add-type depense" onClick={() => openForm("depense")}>+ Dépense</button>
          </div>
        </div>
        <div className="journal-actions">
          <button type="button" className="journal-export-button" onClick={() => { setError(""); setExportRange("affichage"); setShowExportModal(true); }}>Exporter</button>
        </div>
      </div>

      <nav className="journal-tabs" aria-label="Affichage du journal">
        <button type="button" className={activeTab === "general" ? "active" : ""} onClick={() => setActiveTab("general")}>Général</button>
        <button type="button" className={activeTab === "categorie" ? "active" : ""} onClick={() => setActiveTab("categorie")}>Par catégorie</button>
        <button type="button" className={activeTab === "periode" ? "active" : ""} onClick={() => setActiveTab("periode")}>Par période</button>
      </nav>

      {activeTab === "categorie" && (
        <div className="journal-filter">
          <label htmlFor="journal-category-filter">Catégorie</label>
          <select id="journal-category-filter" value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)}>
            <option value="">Toutes les catégories</option>
            {categoriesByUsage.map((category) => <option key={category.id} value={categoryKey(category.name)}>{category.name}</option>)}
          </select>
          <div className="journal-category-tags" aria-label="Catégories les plus utilisées">
            {categoriesByUsage.map((category) => {
              const key = categoryKey(category.name);
              const count = operations.filter((operation) => categoryKey(operation.categoryName) === key).length;
              if (!count) return null;
              return (
                <button
                  type="button"
                  key={category.id}
                  className={categoryFilter === key ? "active" : ""}
                  aria-pressed={categoryFilter === key}
                  onClick={() => setCategoryFilter((current) => current === key ? "" : key)}
                >
                  {category.name}<span>{count}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {activeTab === "periode" && (
        <div className="journal-filter journal-period-filter">
          <label htmlFor="journal-period-kind">Période</label>
          <select id="journal-period-kind" value={periodKind} onChange={(event) => setPeriodKind(event.target.value as PeriodKind)}>
            <option value="mois">Un mois</option><option value="trimestre">Un trimestre</option><option value="annee">Une année</option><option value="personnalisee">Une période personnalisée</option>
          </select>
          {periodKind === "mois" && <input aria-label="Mois" type="month" value={month} onChange={(event) => setMonth(event.target.value)} />}
          {periodKind === "trimestre" && <><select aria-label="Trimestre" value={quarter} onChange={(event) => setQuarter(event.target.value)}><option value="1">1er trimestre</option><option value="2">2e trimestre</option><option value="3">3e trimestre</option><option value="4">4e trimestre</option></select><input aria-label="Année" type="number" min="1900" value={periodYear} onChange={(event) => setPeriodYear(event.target.value)} /></>}
          {periodKind === "annee" && <input aria-label="Année" type="number" min="1900" value={periodYear} onChange={(event) => setPeriodYear(event.target.value)} />}
          {periodKind === "personnalisee" && <><label htmlFor="journal-start">Du</label><input id="journal-start" type="date" value={customStart} onChange={(event) => setCustomStart(event.target.value)} /><label htmlFor="journal-end">au</label><input id="journal-end" type="date" value={customEnd} onChange={(event) => setCustomEnd(event.target.value)} /></>}
        </div>
      )}

      {error && !showForm && !showExportModal && <p className="journal-error" role="alert">{error}</p>}
      {loading ? <p className="journal-empty">Chargement…</p> : (
        <div className="journal-table-wrap">
          <table className="journal-table">
            <thead><tr><th><button type="button" className="journal-date-sort" onClick={() => setSortOrder((current) => current === "recent" ? "oldest" : "recent")} aria-label={sortOrder === "recent" ? "Trier du plus ancien au plus récent" : "Trier du plus récent au plus ancien"} title={sortOrder === "recent" ? "Plus récent au plus ancien" : "Plus ancien au plus récent"}><span>Date</span><span className="journal-date-sort-arrow" aria-hidden="true">{sortOrder === "recent" ? "↓" : "↑"}</span></button></th><th>Type</th><th>Catégorie</th><th>Description</th><th className="journal-number">Recette</th><th className="journal-number">Dépense</th><th className="journal-action-heading"><span className="visually-hidden">Actions</span></th></tr></thead>
            <tbody>
              {shownOperations.map((operation) => (
                <tr key={operation.id}>
                  <td>{displayDate(operation.date)}</td>
                  <td><span className={`journal-type-badge ${operation.type}`}>{operation.type === "recette" ? "Recette" : "Dépense"}</span></td>
                  <td>{operation.categoryName}</td>
                  <td>{operation.description}</td>
                  <td className="journal-number journal-income">{operation.type === "recette" ? euro(operation.amount) : ""}</td>
                  <td className="journal-number journal-expense">{operation.type === "depense" ? euro(operation.amount) : ""}</td>
                  <td className="journal-row-actions">
                    <button type="button" className="journal-row-action edit" aria-label={`Modifier ${operation.type === "recette" ? "la recette" : "la dépense"} : ${operation.description}`} title="Modifier cette opération" onClick={() => openEditForm(operation)}><Icon name="edit" size={16} /></button>
                    <button type="button" className="journal-row-action delete" aria-label={`Supprimer ${operation.type === "recette" ? "la recette" : "la dépense"} : ${operation.description}`} title="Supprimer cette opération" onClick={() => removeOperation(operation)}><Icon name="trash" size={16} /></button>
                  </td>
                </tr>
              ))}
              {!shownOperations.length && <tr><td className="journal-empty-cell" colSpan={7}>Aucune opération pour cet affichage.</td></tr>}
            </tbody>
            <tfoot>
              <tr><th colSpan={4}>Total</th><th className="journal-number journal-income">{euro(totals.recettes)}</th><th className="journal-number journal-expense">{euro(totals.depenses)}</th><th /></tr>
              <tr><th colSpan={4}>Solde</th><th className={`journal-number ${totals.recettes - totals.depenses < 0 ? "journal-expense" : "journal-income"}`} colSpan={2}>{euro(totals.recettes - totals.depenses)}</th><th /></tr>
            </tfoot>
          </table>
        </div>
      )}

      {showForm && (
        <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setShowForm(false); }}>
          <form className="modal journal-modal" onSubmit={submitOperation} onMouseDown={(event) => event.stopPropagation()}>
            <button type="button" className="close-button" aria-label="Fermer" onClick={() => setShowForm(false)}>×</button>
            <h3>{editingOperationId ? "Modifier une opération" : "Ajouter une opération"}</h3>
            <span className="journal-form-label">Type</span>
            <div className="journal-type-toggle" role="group" aria-label="Type d’opération">
              <button type="button" className={type === "recette" ? "active recette" : "recette"} aria-pressed={type === "recette"} onClick={() => setType("recette")}>Recette</button>
              <button type="button" className={type === "depense" ? "active depense" : "depense"} aria-pressed={type === "depense"} onClick={() => setType("depense")}>Dépense</button>
            </div>
            <label htmlFor="journal-date">Date</label>
            <input id="journal-date" type="date" value={date} onChange={(event) => setDate(event.target.value)} required />
            <label htmlFor="journal-category">Catégorie</label>
            <select id="journal-category" value={categoryId} disabled={creatingCategory} onChange={(event) => setCategoryId(event.target.value)}>
              <option value="">Sélectionner une catégorie</option>
              {availableCategories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
            </select>
            {!creatingCategory ? (
              <button type="button" className="journal-new-category-trigger" onClick={() => { setCreatingCategory(true); setCategoryId(""); setNewCategory(""); setError(""); }}>+ Nouvelle catégorie</button>
            ) : (
              <div className="journal-new-category-editor">
                <input id="journal-new-category" aria-label="Nom de la nouvelle catégorie" autoFocus value={newCategory} onChange={(event) => setNewCategory(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); void saveNewCategory(); } }} placeholder="Nom de la catégorie" />
                <button type="button" className="journal-category-save" onClick={saveNewCategory}>Ajouter la catégorie</button>
                <button type="button" className="journal-category-cancel" onClick={() => { setCreatingCategory(false); setNewCategory(""); setError(""); }}>Annuler</button>
              </div>
            )}
            <label htmlFor="journal-description">Description</label>
            <input id="journal-description" value={description} onChange={(event) => setDescription(event.target.value)} required />
            <label htmlFor="journal-amount">Montant (€)</label>
            <input id="journal-amount" type="number" min="0.01" step="0.01" value={amount} onChange={(event) => setAmount(event.target.value)} required />
            {error && <p className="journal-error" role="alert">{error}</p>}
            <div className="modal-actions"><button type="button" className="secondary-button" onClick={() => setShowForm(false)}>Annuler</button><button type="submit" className="journal-save">{editingOperationId ? "Enregistrer les modifications" : "Enregistrer"}</button></div>
          </form>
        </div>
      )}

      {showExportModal && (
        <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setShowExportModal(false); }}>
          <div className="modal journal-modal journal-export-modal" onMouseDown={(event) => event.stopPropagation()}>
            <button type="button" className="close-button" aria-label="Fermer" onClick={() => setShowExportModal(false)}>×</button>
            <h3>Exporter les opérations</h3>
            <label htmlFor="journal-export-range">Période à exporter</label>
            <select id="journal-export-range" value={exportRange} onChange={(event) => setExportRange(event.target.value as ExportRange)}>
              <option value="affichage">Période actuellement affichée</option>
              <option value="toutes">Toutes les dates</option>
              <option value="personnalisee">Choisir une période</option>
            </select>
            {exportRange === "personnalisee" && (
              <div className="journal-export-dates">
                <label htmlFor="journal-export-start">Du</label>
                <input id="journal-export-start" type="date" value={exportStart} onChange={(event) => setExportStart(event.target.value)} />
                <label htmlFor="journal-export-end">au</label>
                <input id="journal-export-end" type="date" value={exportEnd} onChange={(event) => setExportEnd(event.target.value)} />
              </div>
            )}
            {error && <p className="journal-error" role="alert">{error}</p>}
            <div className="modal-actions">
              <button type="button" className="secondary-button" onClick={() => setShowExportModal(false)}>Annuler</button>
              <button type="button" className="journal-export-format" onClick={() => openExport("csv")}>Excel / CSV</button>
              <button type="button" className="journal-export-format" onClick={() => openExport("pdf")}>PDF</button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
