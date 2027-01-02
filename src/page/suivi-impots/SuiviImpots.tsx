import { useEffect, useMemo, useState } from "react";
import type { Property } from "../../types";
import type { Amortissement, Category, ChargeLine, Exercise, OtherReceipt, Props } from "./types";
import { categories, chargeCategories, createDefaultCharges } from "./data/categories";
import { readExercises, readItems, EXERCISES_KEY, STORAGE_KEY } from "./data/storage";
import { euro, numberValue } from "./utils/formatters";
import { getAnnualAmount, getCumulativeDeduction, getFullHistory, getProgress, getProposal, getRemainingAmountAtYear, getValidatedTotal } from "./utils/amortissements";
import { CategoryIcon, ChargeIcon, EditIcon, TrashIcon } from "./components/Icons";
import TaxTabs from "./components/TaxTabs";
import "./styles.css";

export default function SuiviImpots({
  owner,
  properties,
  initialProperty,
  onSelectProperty,
}: Props) {
  const currentYear = new Date().getFullYear();

  const [activeTab, setActiveTab] = useState<
    "logement" | "exercices"
  >("logement");

  const [selectedPropertyId, setSelectedPropertyId] = useState(
    initialProperty?.id ?? properties[0]?.id ?? 0
  );

  const [items, setItems] = useState<Amortissement[]>(readItems);
  const [exercises, setExercises] = useState<Exercise[]>(readExercises);

  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [modalCategory, setModalCategory] =
    useState<Category | null>(null);

  const [editingItemId, setEditingItemId] = useState<number | null>(
    null
  );

  const [name, setName] = useState("");
  const [amount, setAmount] = useState("");
  const [duration, setDuration] = useState("10");
  const [startYear, setStartYear] = useState(String(currentYear));
  const [error, setError] = useState("");

  const [showExerciseModal, setShowExerciseModal] = useState(false);
  const [exerciseYear, setExerciseYear] = useState(
    String(currentYear)
  );

  const [exercisePropertyId, setExercisePropertyId] = useState(
    String(initialProperty?.id ?? properties[0]?.id ?? "")
  );

  const [selectedExercise, setSelectedExercise] =
    useState<Exercise | null>(null);

  const [exerciseStep, setExerciseStep] = useState<
    "recettes" | "charges" | "amortissements"
  >("amortissements");

  const [editingDeductionId, setEditingDeductionId] =
    useState<number | null>(null);

  const [deductionValue, setDeductionValue] = useState("");
  const [showKeypad, setShowKeypad] = useState(false);

  const [expandedChargeCategories, setExpandedChargeCategories] =
    useState<string[]>([]);
    const [showAmortReport, setShowAmortReport] = useState(false);

  const property =
    properties.find((item) => item.id === selectedPropertyId) ||
    initialProperty ||
    properties[0] ||
    ({
      id: 0,
      ownerId: owner.id,
      name: "Logement",
      address: "",
      tenant: "",
    } as Property);

  const exerciseProperty =
    properties.find(
      (item) => item.id === selectedExercise?.propertyId
    ) ||
    initialProperty ||
    properties[0] ||
    property;

  const propertyItems = useMemo(
    () => items.filter((item) => item.propertyId === property.id),
    [items, property.id]
  );

  const exerciseItems = useMemo(
    () =>
      selectedExercise
        ? items.filter(
            (item) => item.propertyId === selectedExercise.propertyId
          )
        : [],
    [items, selectedExercise]
  );

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      alert(
        "Le stockage est plein. Impossible d'enregistrer les amortissements."
      );
    }
  }, [items]);

  useEffect(() => {
    try {
      localStorage.setItem(
        EXERCISES_KEY,
        JSON.stringify(exercises)
      );
    } catch {
      alert("Impossible d'enregistrer les exercices.");
    }
  }, [exercises]);

  useEffect(() => {
    if (!selectedExercise && exercises.length > 0) {
      const latest = [...exercises].sort(
        (a, b) => b.year - a.year
      )[0];

      setSelectedExercise(latest);
    }
  }, [exercises, selectedExercise]);

  const updateSelectedExercise = (changes: Partial<Exercise>) => {
    if (!selectedExercise) return;

    const updated = { ...selectedExercise, ...changes };

    setExercises((current) =>
      current.map((item) =>
        item.year === selectedExercise.year &&
        item.propertyId === selectedExercise.propertyId
          ? updated
          : item
      )
    );

    setSelectedExercise(updated);
  };

  const openAddModal = (category: Category) => {
    setModalCategory(category);
    setEditingItemId(null);
    setName("");
    setAmount("");
    setDuration("10");
    setStartYear(String(currentYear));
    setError("");
  };

  const openEditModal = (item: Amortissement) => {
    setModalCategory(item.category);
    setEditingItemId(item.id);
    setName(item.name);
    setAmount(String(item.amount));
    setDuration(String(item.duration));
    setStartYear(String(item.startYear));
    setError("");
  };

  const closeModal = () => {
    setModalCategory(null);
    setEditingItemId(null);
    setError("");
  };

  const saveItem = () => {
    const numericAmount = numberValue(amount);
    const numericDuration = Number(duration);
    const numericYear = Number(startYear);

    if (!name.trim()) {
      return setError("Indique le nom de l'élément.");
    }

    if (!numericAmount || numericAmount <= 0) {
      return setError("Indique un montant HT valide.");
    }

    if (
      !Number.isInteger(numericDuration) ||
      numericDuration <= 0
    ) {
      return setError("Indique une durée valide en années.");
    }

    if (
      !Number.isInteger(numericYear) ||
      numericYear < 1900 ||
      numericYear > currentYear + 1
    ) {
      return setError("Indique une année de début valide.");
    }

    if (editingItemId !== null) {
      setItems((current) =>
        current.map((item) =>
          item.id === editingItemId
            ? {
                ...item,
                name: name.trim(),
                amount: numericAmount,
                duration: numericDuration,
                startYear: numericYear,
              }
            : item
        )
      );
    } else {
      const newItem: Amortissement = {
        id: Date.now(),
        propertyId: property.id,
        category: modalCategory!,
        name: name.trim(),
        amount: numericAmount,
        duration: numericDuration,
        startYear: numericYear,
        deductions: {},
      };

      setItems((current) => [...current, newItem]);
      setExpandedId(newItem.id);
    }

    closeModal();
  };

  const deleteItem = (id: number) => {
    if (
      !window.confirm(
        "Supprimer définitivement cet élément et son historique ?"
      )
    ) {
      return;
    }

    setItems((current) =>
      current.filter((item) => item.id !== id)
    );

    if (expandedId === id) setExpandedId(null);
  };

  const getHistory = (item: Amortissement) => {
    const lastYear = Math.min(
      currentYear,
      item.startYear + item.duration - 1
    );

    return Array.from(
      { length: Math.max(0, lastYear - item.startYear + 1) },
      (_, index) => item.startYear + index
    );
  };

  const createExercise = () => {
    const year = Number(exerciseYear);
    const propertyId = Number(exercisePropertyId);

    if (!Number.isInteger(year) || year < 1900 || !propertyId) {
      alert("Choisis une année et un logement valides.");
      return;
    }

    const existing = exercises.find(
      (item) =>
        item.year === year && item.propertyId === propertyId
    );

    const exercise: Exercise = existing || {
      year,
      propertyId,
      rent: 0,
      recoveredCharges: 0,
      otherReceipts: [
        { id: Date.now(), label: "", amount: 0 },
      ],
      charges: createDefaultCharges(),
    };

    if (!existing) {
      setExercises((current) => [...current, exercise]);
    }

    setSelectedExercise(exercise);
    setExerciseStep("recettes");
    setExpandedChargeCategories([]);
    setShowExerciseModal(false);
    setEditingDeductionId(null);
    setShowKeypad(false);
  };

  const deleteExercise = () => {
    if (!selectedExercise) return;

    const confirmed = window.confirm(
      `Supprimer l'exercice ${selectedExercise.year} pour ${exerciseProperty.name} ?\n\nLes recettes, les charges et les amortissements fiscaux retenus pour cette année seront également supprimés.`
    );

    if (!confirmed) return;

    const { year, propertyId } = selectedExercise;

    setExercises((current) =>
      current.filter(
        (item) =>
          !(item.year === year && item.propertyId === propertyId)
      )
    );

    setItems((current) =>
      current.map((item) =>
        item.propertyId === propertyId
          ? {
              ...item,
              deductions: Object.fromEntries(
                Object.entries(item.deductions || {}).filter(
                  ([deductionYear]) =>
                    deductionYear !== String(year)
                )
              ),
            }
          : item
      )
    );

    setSelectedExercise(null);
    setEditingDeductionId(null);
    setShowKeypad(false);
    setExpandedChargeCategories([]);
  };

  const openDeductionEditor = (item: Amortissement) => {
    if (!selectedExercise) return;

    const saved = item.deductions?.[
      String(selectedExercise.year)
    ];

    setEditingDeductionId(item.id);
    setDeductionValue(
      saved === undefined ? "" : String(saved)
    );
    setShowKeypad(true);
  };

  const appendKey = (key: string) => {
    setDeductionValue((current) => {
      if (key === "effacer") return current.slice(0, -1);

      if (key === ",") {
        if (current.includes(",") || current.includes(".")) {
          return current;
        }

        return current + ",";
      }

      return current + key;
    });
  };

  const closeKeypad = () => {
    setShowKeypad(false);
    setEditingDeductionId(null);
    setDeductionValue("");
  };

  const saveDeduction = () => {
    if (!selectedExercise || editingDeductionId === null) {
      return;
    }

    const value = numberValue(deductionValue);
    const item = items.find(
      (entry) => entry.id === editingDeductionId
    );

    if (!item) return;

    const proposal = getProposal(
      item,
      selectedExercise.year
    );

    if (value > item.amount) {
      alert(
        "Le montant retenu ne peut pas dépasser le montant de l'élément."
      );
      return;
    }

    if (
      value > proposal &&
      !window.confirm(
        `Le montant saisi dépasse la proposition de ${euro(proposal)}. Souhaites-tu quand même le conserver ?`
      )
    ) {
      return;
    }

    setItems((current) =>
      current.map((entry) =>
        entry.id === editingDeductionId
          ? {
              ...entry,
              deductions: {
                ...entry.deductions,
                [String(selectedExercise.year)]: value,
              },
            }
          : entry
      )
    );

    closeKeypad();
  };

  

  const totalRetained = selectedExercise
    ? exerciseItems.reduce(
        (total, item) =>
          total +
          (Number(
            item.deductions?.[String(selectedExercise.year)]
          ) || 0),
        0
      )
    : 0;

  const chargeLines = selectedExercise?.charges || {};

  const getChargeCategoryTotal = (categoryId: string) =>
    (chargeLines[categoryId] || []).reduce(
      (total, line) => total + (Number(line.amount) || 0),
      0
    );

  const totalDeductibleCharges = selectedExercise
    ? chargeCategories
        .filter((category) => category.deductible)
        .reduce(
          (total, category) =>
            total + getChargeCategoryTotal(category.id),
          0
        )
    : 0;

  const updateChargeLine = (
    categoryId: string,
    lineId: number,
    changes: Partial<ChargeLine>
  ) => {
    if (!selectedExercise) return;

    const rows =
      selectedExercise.charges || createDefaultCharges();

    updateSelectedExercise({
      charges: {
        ...rows,
        [categoryId]: (rows[categoryId] || []).map((line) =>
          line.id === lineId
            ? { ...line, ...changes }
            : line
        ),
      },
    });
  };

  const addChargeLine = (categoryId: string) => {
    if (!selectedExercise) return;

    const rows =
      selectedExercise.charges || createDefaultCharges();

    updateSelectedExercise({
      charges: {
        ...rows,
        [categoryId]: [
          ...(rows[categoryId] || []),
          {
            id: Date.now() + Math.random(),
            label: "",
            amount: 0,
            custom: true,
          },
        ],
      },
    });

    setExpandedChargeCategories((current) =>
      current.includes(categoryId)
        ? current
        : [...current, categoryId]
    );
  };

  const removeChargeLine = (
    categoryId: string,
    lineId: number
  ) => {
    if (!selectedExercise) return;

    const rows =
      selectedExercise.charges || createDefaultCharges();

    updateSelectedExercise({
      charges: {
        ...rows,
        [categoryId]: (rows[categoryId] || []).filter(
          (line) => line.id !== lineId
        ),
      },
    });
  };

  const toggleChargeCategory = (categoryId: string) => {
    setExpandedChargeCategories((current) =>
      current.includes(categoryId)
        ? current.filter((id) => id !== categoryId)
        : [...current, categoryId]
    );
  };

  const totalOtherReceipts = (
    selectedExercise?.otherReceipts || []
  ).reduce(
    (total, item) => total + (Number(item.amount) || 0),
    0
  );

  const totalRecipes = selectedExercise
    ? (Number(selectedExercise.rent) || 0) +
      (Number(selectedExercise.recoveredCharges) || 0) +
      totalOtherReceipts
    : 0;

  const updateOtherReceipt = (
    id: number,
    changes: Partial<OtherReceipt>
  ) => {
    if (!selectedExercise) return;

    const rows = selectedExercise.otherReceipts || [];

    updateSelectedExercise({
      otherReceipts: rows.map((row) =>
        row.id === id ? { ...row, ...changes } : row
      ),
    });
  };

  const addOtherReceipt = () => {
    if (!selectedExercise) return;

    updateSelectedExercise({
      otherReceipts: [
        ...(selectedExercise.otherReceipts || []),
        {
          id: Date.now() + Math.random(),
          label: "",
          amount: 0,
        },
      ],
    });
  };

  const removeOtherReceipt = (id: number) => {
    if (!selectedExercise) return;

    const rows = (
      selectedExercise.otherReceipts || []
    ).filter((row) => row.id !== id);

    updateSelectedExercise({
      otherReceipts: rows.length
        ? rows
        : [{ id: Date.now(), label: "", amount: 0 }],
    });
  };

  return (
    <main className="amort-page">


      <TaxTabs activeTab={activeTab} setActiveTab={setActiveTab} />

      {activeTab === "logement" ? (
        <>
          {properties.length > 1 && (
            <div className="amort-property-select">
              <label htmlFor="amort-property-choice">
                Logement concerné :
              </label>

              <select
                id="amort-property-choice"
                value={property.id}
                onChange={(event) => {
                  const id = Number(event.target.value);
                  setSelectedPropertyId(id);
                  setExpandedId(null);

                  onSelectProperty(
                    properties.find((item) => item.id === id) ||
                      null
                  );
                }}
              >
                {properties.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="amort-heading-row">
  <div className="amort-heading">
    <h2>Mon logement et amortissements</h2>
    <p>
      Suivi des biens, équipements et travaux amortissables.
    </p>
  </div>

  <div className="amort-report-actions">
    <button
      type="button"
      className="amort-report-button"
      onClick={() => setShowAmortReport(true)}
    >
      Éditer le tableau d'immobilisations et d'amortissements
    </button>
  </div>
</div>
          {categories.map((category) => {
            const categoryItems = propertyItems.filter(
              (item) => item.category === category.name
            );

            return (
              <section
                className="amort-category"
                key={category.name}
              >
                <div className="amort-category-heading">
                  <div className="amort-category-title">
                    <span className="amort-category-icon">
                      <CategoryIcon type={category.icon} />
                    </span>
                    {category.name}
                  </div>

                  <button
                    type="button"
                    className="amort-add-button"
                    onClick={() => openAddModal(category.name)}
                  >
                    + Ajouter un élément
                  </button>
                </div>

                {categoryItems.length === 0 ? (
                  <div className="amort-empty">
                    Aucun élément enregistré dans cette catégorie.
                  </div>
                ) : (
                  categoryItems.map((item) => {
                    const annual = getAnnualAmount(item);
                    const isExpanded = expandedId === item.id;
                    const years = getHistory(item);
                    const validated = Math.min(
                      item.amount,
                      getValidatedTotal(item)
                    );
                    const proposal = getProposal(
                      item,
                      currentYear
                    );
                    const currentYearDeduction = Number(
                      item.deductions?.[String(currentYear)] || 0
                    );

                    const greenAmount = Math.min(
                      Math.max(
                        0,
                        proposal - currentYearDeduction
                      ),
                      Math.max(0, item.amount - validated)
                    );

                    const blueWidth = Math.min(
                      100,
                      (validated / item.amount) * 100
                    );

                    const greenWidth = Math.min(
                      Math.max(0, 100 - blueWidth),
                      (greenAmount / item.amount) * 100
                    );

                    return (
                      <div className="amort-item" key={item.id}>
                        <div className="amort-item-top">
                          <span className="amort-item-name">
                            {item.name}
                          </span>

                          <div className="amort-item-right">
                            {euro(item.amount)}

                            <div className="amort-item-actions">
                              <button
                                type="button"
                                className="amort-action"
                                title="Modifier cet élément"
                                onClick={() => openEditModal(item)}
                              >
                                <EditIcon />
                              </button>

                              <button
                                type="button"
                                className="amort-action delete"
                                title="Supprimer cet élément"
                                onClick={() => deleteItem(item.id)}
                              >
                                <TrashIcon />
                              </button>
                            </div>

                            <button
                              type="button"
                              className="amort-chevron"
                              onClick={() =>
                                setExpandedId(
                                  isExpanded ? null : item.id
                                )
                              }
                              aria-expanded={isExpanded}
                            >
                              {isExpanded ? "⌃" : "⌄"}
                            </button>
                          </div>
                        </div>

                        <div className="amort-item-info">
                          <span>
                            Durée prévue : {item.duration} ans
                          </span>
                          <strong>
                            {Math.round(getProgress(item))} % déduit
                          </strong>
                        </div>

                        <div className="amort-progress">
                          <div
                            className="amort-progress-blue"
                            style={{ width: `${blueWidth}%` }}
                          />
                          <div
                            className="amort-progress-green"
                            style={{ width: `${greenWidth}%` }}
                          />
                        </div>

                        <div className="amort-legend">
                          <span className="amort-legend-item">
                            <span
                              className="amort-dot"
                              style={{ background: "#2879c9" }}
                            />
                            Déjà déduit
                          </span>

                          <span className="amort-legend-item">
                            <span
                              className="amort-dot"
                              style={{ background: "#36a66b" }}
                            />
                            Proposition {currentYear}
                          </span>

                          <span className="amort-legend-item">
                            <span
                              className="amort-dot"
                              style={{ background: "#dce5ef" }}
                            />
                            Reste à amortir
                          </span>
                        </div>

                        {isExpanded && (
                          <div className="amort-history">
                            <div className="amort-history-title">
                              HISTORIQUE DES AMORTISSEMENTS
                            </div>

                            <div className="amort-history-row amort-history-head">
                              <span>ANNÉE</span>
                              <span>COMPTABLE</span>
                              <span>DÉDUIT FISCALEMENT</span>
                            </div>

                            {years.map((year) => {
                              const deduction =
                                item.deductions?.[String(year)];

                              return (
                                <div
                                  className="amort-history-row"
                                  key={year}
                                >
                                  <span>{year}</span>
                                  <span>{euro(annual)}</span>
                                  <span>
                                    {deduction === undefined
                                      ? "Non renseigné"
                                      : euro(deduction)}
                                  </span>
                                </div>
                              );
                            })}

                            <div className="amort-history-total">
                              <span>TOTAL</span>
                              <span>
                                {euro(
                                  Math.min(
                                    item.amount,
                                    annual * years.length
                                  )
                                )}
                              </span>
                              <span>{euro(validated)}</span>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </section>
            );
          })}
        </>
      ) : (
        <>
          <section className="exercise-top">
            <div className="exercise-top-title">
              <div className="exercise-title">
                {selectedExercise
                  ? `Exercice ${selectedExercise.year}`
                  : "Mes exercices"}
              </div>

              <div className="exercise-subtitle">
                {selectedExercise
                  ? exerciseProperty.name
                  : "Crée un exercice pour commencer."}
              </div>
            </div>

            {exercises.length > 0 && (
              <div className="exercise-selector-group">
                <label htmlFor="exercise-choice">
                  Consulter ou modifier :
                </label>

                <select
                  id="exercise-choice"
                  className="exercise-select"
                  value={
                    selectedExercise
                      ? `${selectedExercise.year}-${selectedExercise.propertyId}`
                      : ""
                  }
                  onChange={(event) => {
                    const exercise = exercises.find(
                      (item) =>
                        `${item.year}-${item.propertyId}` ===
                        event.target.value
                    );

                    setSelectedExercise(exercise || null);
                    setEditingDeductionId(null);
                    setShowKeypad(false);
                    setExpandedChargeCategories([]);
                  }}
                >
                  <option value="">
                    Choisir un exercice enregistré
                  </option>

                  {exercises
                    .slice()
                    .sort(
                      (a, b) =>
                        b.year - a.year ||
                        a.propertyId - b.propertyId
                    )
                    .map((item) => {
                      const linkedProperty = properties.find(
                        (entry) => entry.id === item.propertyId
                      );

                      return (
                        <option
                          key={`${item.year}-${item.propertyId}`}
                          value={`${item.year}-${item.propertyId}`}
                        >
                          {item.year} –{" "}
                          {linkedProperty?.name || "Logement"}
                        </option>
                      );
                    })}
                </select>

                {selectedExercise && (
                  <button
                    type="button"
                    className="exercise-delete"
                    onClick={deleteExercise}
                  >
                    <TrashIcon />
                    Supprimer
                  </button>
                )}
              </div>
            )}

            <button
              type="button"
              className="exercise-create"
              onClick={() => {
                setExerciseYear(String(currentYear));
                setExercisePropertyId(String(selectedPropertyId));
                setShowExerciseModal(true);
              }}
            >
              + Créer un exercice
            </button>
          </section>

          {selectedExercise && (
            <>
              <div className="exercise-summary">
                <div className="exercise-kpi recettes">
                  <div>
                    <span>Recettes</span>
                    <strong>{euro(totalRecipes)}</strong>
                  </div>
                </div>

                <div className="exercise-kpi charges">
                  <div>
                    <span>Charges déductibles</span>
                    <strong>{euro(totalDeductibleCharges)}</strong>
                  </div>
                </div>

                <div className="exercise-kpi amortissements">
                  <div>
                    <span>Amortissements</span>
                    <strong>{euro(totalRetained)}</strong>
                  </div>
                </div>

                <div className="exercise-kpi resultat">
                  <div>
                    <span>Résultat estimé</span>
                    <strong>
                      {euro(
                        totalRecipes -
                          totalDeductibleCharges -
                          totalRetained
                      )}
                    </strong>
                  </div>
                </div>
              </div>

              <div
                className="exercise-tabs"
                role="tablist"
                aria-label="Étapes de l'exercice"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={exerciseStep === "recettes"}
                  className={`exercise-tab ${
                    exerciseStep === "recettes" ? "active" : ""
                  }`}
                  onClick={() => setExerciseStep("recettes")}
                >
                  Mes recettes
                </button>

                <button
                  type="button"
                  role="tab"
                  aria-selected={exerciseStep === "charges"}
                  className={`exercise-tab ${
                    exerciseStep === "charges" ? "active" : ""
                  }`}
                  onClick={() => setExerciseStep("charges")}
                >
                  Mes charges déductibles
                </button>

                <button
                  type="button"
                  role="tab"
                  aria-selected={exerciseStep === "amortissements"}
                  className={`exercise-tab ${
                    exerciseStep === "amortissements"
                      ? "active"
                      : ""
                  }`}
                  onClick={() => setExerciseStep("amortissements")}
                >
                  Mes amortissements
                </button>
              </div>

              {exerciseStep === "recettes" && (
                <section className="exercise-list">
                  <h3>Mes recettes</h3>

                  <p>
                    Renseigne les loyers et les autres sommes perçues
                    pour cet exercice.
                  </p>

                  <div className="receipt-row">
                    <label htmlFor="receipt-rent">
                      Loyers annuels hors charges
                    </label>

                    <div className="receipt-input-euro">
                      <input
                        id="receipt-rent"
                        type="number"
                        min="0"
                        step="0.01"
                        value={
                          selectedExercise.rent
                            ? selectedExercise.rent
                            : ""
                        }
                        onChange={(event) =>
                          updateSelectedExercise({
                            rent: numberValue(event.target.value),
                          })
                        }
                      />
                      <span>€</span>
                    </div>
                  </div>

                  <div className="receipt-row">
                    <label htmlFor="receipt-charges">
                      Provisions pour charges
                    </label>

                    <div className="receipt-input-euro">
                      <input
                        id="receipt-charges"
                        type="number"
                        min="0"
                        step="0.01"
                        value={
                          selectedExercise.recoveredCharges
                            ? selectedExercise.recoveredCharges
                            : ""
                        }
                        onChange={(event) =>
                          updateSelectedExercise({
                            recoveredCharges: numberValue(
                              event.target.value
                            ),
                          })
                        }
                      />
                      <span>€</span>
                    </div>
                  </div>

                  <div
                    style={{
                      marginTop: 16,
                      color: "#17264d",
                      fontWeight: 750,
                    }}
                  >
                    Autres recettes
                  </div>

                  {(selectedExercise.otherReceipts || []).map(
                    (receipt, index) => (
                      <div
                        className="receipt-row other-receipt-row"
                        key={receipt.id}
                      >
                        <input
                          aria-label={`Libellé autre recette ${index + 1}`}
                          type="text"
                          placeholder="Libellé (ex. dépôt de garantie)"
                          value={receipt.label}
                          onChange={(event) =>
                            updateOtherReceipt(receipt.id, {
                              label: event.target.value,
                            })
                          }
                        />

                        <input
                          aria-label={`Montant autre recette ${index + 1}`}
                          type="number"
                          min="0"
                          step="0.01"
                          placeholder="Montant (€)"
                          value={receipt.amount || ""}
                          onChange={(event) =>
                            updateOtherReceipt(receipt.id, {
                              amount: numberValue(event.target.value),
                            })
                          }
                        />

                        <button
                          type="button"
                          className="receipt-remove"
                          title="Supprimer cette ligne"
                          onClick={() =>
                            removeOtherReceipt(receipt.id)
                          }
                        >
                          ×
                        </button>
                      </div>
                    )
                  )}

                  <button
                    type="button"
                    className="receipt-add"
                    onClick={addOtherReceipt}
                  >
                    + Ajouter une autre recette
                  </button>

                  <div className="receipt-total">
                    <span>Total des recettes</span>
                    <span>{euro(totalRecipes)}</span>
                  </div>

                  <div className="receipt-note">
                    Les montants sont enregistrés automatiquement
                    pour cet exercice. Une somme remboursable, comme
                    un dépôt de garantie, doit être distinguée des
                    recettes imposables dans ton suivi fiscal.
                  </div>
                </section>
              )}

              {exerciseStep === "charges" && (
                <section className="exercise-list charges-list">
                  <h3>Mes charges déductibles</h3>

                  <p>
                    Renseigne uniquement les montants que tu souhaites
                    déclarer. Tu peux ajouter une ligne personnalisée
                    dans chaque catégorie.
                  </p>

                  <div className="charge-categories">
                    {chargeCategories.map((category) => {
                      const rows =
                        selectedExercise.charges?.[category.id] || [];

                      const expanded =
                        expandedChargeCategories.includes(category.id);

                      const categoryTotal =
                        getChargeCategoryTotal(category.id);

                      return (
                        <section
                          className={`charge-category ${
                            expanded ? "expanded" : ""
                          }`}
                          key={category.id}
                        >
                          <button
                            type="button"
                            className="charge-category-heading"
                            onClick={() =>
                              toggleChargeCategory(category.id)
                            }
                            aria-expanded={expanded}
                          >
                            <span className="charge-category-icon">
                            <ChargeIcon categoryId={category.id} />
                            </span>

                            <span className="charge-category-title">
                              {category.title}
                            </span>

                            <span className="charge-category-total">
                              Total : {euro(categoryTotal)}
                            </span>

                            <span className="charge-category-chevron">
                              {expanded ? "⌃" : "⌄"}
                            </span>
                          </button>

                          {expanded && (
                            <div className="charge-category-content">
                              {rows.map((line, index) => (
                                <div
                                  className={`charge-line ${
                                    line.custom ? "custom" : ""
                                  }`}
                                  key={line.id}
                                >
                                  {line.custom ? (
                                    <input
                                      className="charge-label-input"
                                      type="text"
                                      aria-label={`Libellé personnalisé ${index + 1}`}
                                      placeholder="Titre de la charge"
                                      value={line.label}
                                      onChange={(event) =>
                                        updateChargeLine(
                                          category.id,
                                          line.id,
                                          {
                                            label: event.target.value,
                                          }
                                        )
                                      }
                                    />
                                  ) : (
                                    <label className="charge-line-label">
                                      {line.label}
                                    </label>
                                  )}

                                  <div className="charge-amount-wrap">
                                    <input
                                      className="charge-amount-input"
                                      type="number"
                                      min="0"
                                      step="0.01"
                                      aria-label={`Montant ${line.label || "charge personnalisée"}`}
                                      value={
                                        line.amount ? line.amount : ""
                                      }
                                      onChange={(event) =>
                                        updateChargeLine(
                                          category.id,
                                          line.id,
                                          {
                                            amount: numberValue(
                                              event.target.value
                                            ),
                                          }
                                        )
                                      }
                                    />
                                    <span>€</span>
                                  </div>

                                  {line.custom && (
                                    <button
                                      type="button"
                                      className="charge-remove"
                                      aria-label="Supprimer cette ligne"
                                      onClick={() =>
                                        removeChargeLine(
                                          category.id,
                                          line.id
                                        )
                                      }
                                    >
                                      ×
                                    </button>
                                  )}
                                </div>
                              ))}

                              <button
                                type="button"
                                className="charge-add"
                                onClick={() =>
                                  addChargeLine(category.id)
                                }
                              >
                                + Ajouter une charge
                              </button>

                              {!category.deductible && (
                                <div className="charge-category-note">
                                  Cette catégorie est suivie à part et
                                  n'est pas incluse dans le total des
                                  charges déductibles.
                                </div>
                              )}
                            </div>
                          )}
                        </section>
                      );
                    })}
                  </div>

                  <div className="charge-grand-total">
                    <span>Total des charges déductibles</span>
                    <strong>{euro(totalDeductibleCharges)}</strong>
                  </div>

                  <div className="receipt-note">
                    Les montants sont enregistrés automatiquement
                    pour le logement et l'exercice sélectionnés.
                    Vérifie leur traitement fiscal selon ton régime
                    avant déclaration.
                  </div>
                </section>
              )}

              {exerciseStep === "amortissements" && (
                <section className="exercise-list">
                  <h3>Mes amortissements</h3>

                  <p>
                    Les éléments sont repris automatiquement depuis
                    « Mon logement et amortissements ». Le montant
                    retenu est modifiable pour l'exercice sélectionné.
                  </p>

                  {exerciseItems.length === 0 ? (
                    <div className="exercise-empty">
                      Aucun amortissement n'a été paramétré pour ce
                      logement.
                      <br />
                      Ajoute tes éléments dans « Mon logement et
                      amortissements ».
                    </div>
                  ) : (
                    exerciseItems.map((item) => {
                      const category = categories.find(
                        (entry) => entry.name === item.category
                      )!;

                      const proposal = getProposal(
                        item,
                        selectedExercise.year
                      );

                      const retained =
                        item.deductions?.[
                          String(selectedExercise.year)
                        ];

                      return (
                        <div
                          className="exercise-row"
                          key={item.id}
                        >
                          <div className="exercise-row-name">
                            <span className="amort-category-icon">
                              <CategoryIcon type={category.icon} />
                            </span>

                            <span title={item.name}>
                              {item.name}
                            </span>
                          </div>

                          <div className="exercise-amount">
                            Proposition : {euro(proposal)}
                          </div>

                          <div className="exercise-retained">
                            <span className="exercise-retained-value">
                              {retained === undefined
                                ? "À renseigner"
                                : euro(retained)}
                            </span>

                            <button
                              type="button"
                              className="exercise-edit"
                              title="Saisir le montant retenu"
                              onClick={() =>
                                openDeductionEditor(item)
                              }
                            >
                              <EditIcon />
                            </button>
                          </div>

                          {editingDeductionId === item.id &&
                            showKeypad && (
                              <div
                                className="keypad"
                                role="dialog"
                                aria-label="Saisie du montant retenu"
                              >
                                <label htmlFor="deduction-input">
                                  Montant retenu pour{" "}
                                  {selectedExercise.year}
                                </label>

                                <input
                                  id="deduction-input"
                                  className="keypad-display"
                                  type="text"
                                  inputMode="decimal"
                                  autoFocus
                                  value={deductionValue}
                                  onChange={(event) =>
                                    setDeductionValue(
                                      event.target.value
                                    )
                                  }
                                  onKeyDown={(event) => {
                                    if (event.key === "Enter") {
                                      saveDeduction();
                                    }

                                    if (event.key === "Escape") {
                                      closeKeypad();
                                    }
                                  }}
                                  placeholder="0,00"
                                />

                                <div className="keypad-grid">
                                  {[
                                    "7",
                                    "8",
                                    "9",
                                    "4",
                                    "5",
                                    "6",
                                    "1",
                                    "2",
                                    "3",
                                    "0",
                                    ",",
                                    "effacer",
                                  ].map((key) => (
                                    <button
                                      type="button"
                                      key={key}
                                      className={
                                        key === "effacer"
                                          ? "keypad-delete"
                                          : ""
                                      }
                                      onClick={() =>
                                        appendKey(key)
                                      }
                                    >
                                      {key === "effacer"
                                        ? "⌫"
                                        : key}
                                    </button>
                                  ))}
                                </div>

                                <div className="amort-modal-actions">
                                  <button
                                    type="button"
                                    className="amort-cancel"
                                    onClick={closeKeypad}
                                  >
                                    Annuler
                                  </button>

                                  <button
                                    type="button"
                                    className="amort-save"
                                    onClick={saveDeduction}
                                  >
                                    Valider
                                  </button>
                                </div>

                                <div className="keypad-hint">
                                  Tu peux aussi saisir directement au
                                  clavier du Mac.
                                </div>
                              </div>
                            )}
                        </div>
                      );
                    })
                  )}

                  {exerciseItems.length > 0 && (
                    <div className="exercise-total">
                      <span>Total des amortissements retenus</span>
                      <span>{euro(totalRetained)}</span>
                    </div>
                  )}
                </section>
              )}
            </>
          )}

          {!selectedExercise && exercises.length === 0 && (
            <div className="exercise-empty">
              Aucun exercice créé pour le moment.
            </div>
          )}
        </>
      )}

      {showAmortReport && (
  <div
    className="amort-report-backdrop"
    onMouseDown={(event) => {
      if (event.target === event.currentTarget) {
        setShowAmortReport(false);
      }
    }}
  >
    <section
      className="amort-report-modal"
      role="dialog"
      aria-modal="true"
    >
      <div className="amort-report-header">
        <div>
          <h2>Tableau des immobilisations et amortissements</h2>
          <p>
            {owner.name} — {property.name}
          </p>
        </div>

        <button
          type="button"
          className="amort-modal-close"
          onClick={() => setShowAmortReport(false)}
        >
          ×
        </button>
      </div>

      <div className="amort-report-content">
        {propertyItems.length === 0 ? (
          <p>Aucun élément immobilisé pour ce logement.</p>
        ) : (
          categories.map((category) => {
            const categoryItems = propertyItems.filter(
              (item) => item.category === category.name
            );

            if (categoryItems.length === 0) return null;

            return (
              <section
                className="amort-report-category"
                key={category.name}
              >
                <h3>{category.name}</h3>

                {categoryItems.map((item) => (
                  <div
                    className="amort-report-item"
                    key={item.id}
                  >
                    <h4>{item.name}</h4>

                    <div className="amort-report-summary">
                      <span>
                        Montant initial :{" "}
                        <strong>{euro(item.amount)}</strong>
                      </span>

                      <span>
                        Durée :{" "}
                        <strong>{item.duration} ans</strong>
                      </span>

                      <span>
                        Total déduit :{" "}
                        <strong>
                          {euro(
                            Math.min(
                              item.amount,
                              getValidatedTotal(item)
                            )
                          )}
                        </strong>
                      </span>

                      <span>
                        Reste à amortir :{" "}
                        <strong>
                          {euro(
                            getRemainingAmountAtYear(
                              item,
                              item.startYear + item.duration - 1
                            )
                          )}
                        </strong>
                      </span>
                    </div>

                    <div className="amort-report-table-wrap">
                      <table>
                        <thead>
                          <tr>
                            <th>Année</th>
                            <th>Amortissement comptable</th>
                            <th>Déduction fiscale</th>
                            <th>Cumul déduit</th>
                            <th>Reste à amortir</th>
                          </tr>
                        </thead>

                        <tbody>
                          {getFullHistory(item).map((year) => {
                            const deduction =
                              item.deductions?.[String(year)];

                            return (
                              <tr key={year}>
                                <td>{year}</td>

                                <td>
                                  {euro(getAnnualAmount(item))}
                                </td>

                                <td>
                                  {deduction === undefined
                                    ? "Non renseigné"
                                    : euro(deduction)}
                                </td>

                                <td>
                                  {euro(
                                    getCumulativeDeduction(
                                      item,
                                      year
                                    )
                                  )}
                                </td>

                                <td>
                                  {euro(
                                    getRemainingAmountAtYear(
                                      item,
                                      year
                                    )
                                  )}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ))}
              </section>
            );
          })
        )}
      </div>

      <div className="amort-report-footer">
        <button
          type="button"
          className="amort-report-close-button"
          onClick={() => setShowAmortReport(false)}
        >
          Fermer
        </button>

        <button
          type="button"
          className="amort-report-print-button"
          onClick={() => window.print()}
        >
          Imprimer / Enregistrer en PDF
        </button>
      </div>
    </section>
  </div>
)}
      {modalCategory && (
        <div
          className="amort-modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closeModal();
            }
          }}
        >
          <div
            className="amort-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="amort-modal-title"
          >
            <button
              type="button"
              className="amort-modal-close"
              onClick={closeModal}
              aria-label="Fermer"
            >
              ×
            </button>

            <h3 id="amort-modal-title">
              {editingItemId !== null
                ? "Modifier un élément"
                : "Ajouter un élément"}
            </h3>

            <p className="amort-modal-subtitle">
              {editingItemId !== null
                ? "Modifie les informations de cet élément."
                : "Renseigne les informations de cet élément."}
            </p>

            <div className="amort-modal-category">
              {modalCategory}
            </div>

            <label htmlFor="amort-name">Libellé *</label>
            <input
              id="amort-name"
              autoFocus
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Ex. Appartement, réfrigérateur..."
            />

            <label htmlFor="amort-amount">Montant HT (€) *</label>
            <input
              id="amort-amount"
              type="number"
              min="0"
              step="0.01"
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
              placeholder="Ex. 8500"
            />

            <div className="amort-modal-grid">
              <div>
                <label htmlFor="amort-duration">
                  Durée prévue (années) *
                </label>
                <input
                  id="amort-duration"
                  type="number"
                  min="1"
                  step="1"
                  value={duration}
                  onChange={(event) =>
                    setDuration(event.target.value)
                  }
                />
              </div>

              <div>
                <label htmlFor="amort-start-year">
                  Exercice de début *
                </label>
                <input
                  id="amort-start-year"
                  type="number"
                  min="1900"
                  max={currentYear + 1}
                  value={startYear}
                  onChange={(event) =>
                    setStartYear(event.target.value)
                  }
                />
              </div>
            </div>

            {error && <div className="amort-error">{error}</div>}

            <div className="amort-modal-actions">
              <button
                type="button"
                className="amort-cancel"
                onClick={closeModal}
              >
                Annuler
              </button>

              <button
                type="button"
                className="amort-save"
                onClick={saveItem}
              >
                {editingItemId !== null
                  ? "Enregistrer les modifications"
                  : "Ajouter"}
              </button>
            </div>
          </div>
        </div>
      )}

      {showExerciseModal && (
        <div
          className="amort-modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setShowExerciseModal(false);
            }
          }}
        >
          <div className="amort-modal" role="dialog" aria-modal="true">
            <button
              type="button"
              className="amort-modal-close"
              onClick={() => setShowExerciseModal(false)}
              aria-label="Fermer"
            >
              ×
            </button>

            <h3>Créer un exercice</h3>

            <p className="amort-modal-subtitle">
              Choisis l'année et le logement concernés. Si cet
              exercice existe déjà, il sera simplement ouvert sans
              créer de doublon.
            </p>

            <label htmlFor="exercise-year">
              Année de l'exercice
            </label>
            <input
              id="exercise-year"
              type="number"
              min="1900"
              max={currentYear + 1}
              value={exerciseYear}
              onChange={(event) =>
                setExerciseYear(event.target.value)
              }
            />

            <label htmlFor="exercise-property">Logement</label>
            <select
              id="exercise-property"
              value={exercisePropertyId}
              onChange={(event) =>
                setExercisePropertyId(event.target.value)
              }
            >
              {properties.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>

            <div className="amort-modal-actions">
              <button
                type="button"
                className="amort-cancel"
                onClick={() => setShowExerciseModal(false)}
              >
                Annuler
              </button>

              <button
                type="button"
                className="amort-save"
                onClick={createExercise}
              >
                Ouvrir cet exercice
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
