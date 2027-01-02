import type { Dispatch, SetStateAction } from "react";

type Tab = "logement" | "exercices";

export default function TaxTabs({
  activeTab,
  setActiveTab,
}: {
  activeTab: Tab;
  setActiveTab: Dispatch<SetStateAction<Tab>>;
}) {
  return (
    <div className="tax-tabs">
      <button
        type="button"
        className={`tax-tab ${activeTab === "logement" ? "active" : ""}`}
        onClick={() => setActiveTab("logement")}
      >
        Mon logement et amortissements
      </button>
      <button
        type="button"
        className={`tax-tab ${activeTab === "exercices" ? "active" : ""}`}
        onClick={() => setActiveTab("exercices")}
      >
        Mes exercices
      </button>
    </div>
  );
}
