
import type { Property } from "../types";
import Icon from "../components/Icon";

type FicheLogementProps = {
  property: Property;
  selectedSpace: string | null;
  onSelectSpace: (space: string | null) => void;
  onBackHome: () => void;
};

const spaces = [
  { id: "home", title: "Mon logement", color: "#287ee5", bg: "#edf6ff" },
  { id: "tenant", title: "Espace locataire", color: "#8958d5", bg: "#f4efff" },
  { id: "receipt", title: "Quittance de loyer", color: "#159c5c", bg: "#edfaf2" },
  { id: "tax", title: "Suivi impôts", color: "#b77b00", bg: "#fff8e7" },
  { id: "journal", title: "Journal des recettes et dépenses", color: "#197c88", bg: "#e9f8f8" },
  { id: "bank", title: "Suivi bancaire", color: "#4355a5", bg: "#eff1ff" }
];

export default function FicheLogement({
  property,
  selectedSpace,
  onSelectSpace,
  onBackHome
}: FicheLogementProps) {
  return (
    <>
      <header className="header">
        <div className="brand">
          <div className="brand-icon">
            <Icon name="home" size={45} />
          </div>
          <strong>Suivi_logement</strong>
        </div>

        <div className="page-heading">
          <h1>{selectedSpace || "Détail du logement"}</h1>
          <p>
            {selectedSpace === "Mon logement"
              ? "Caractéristiques, DPE, photos et historique des travaux."
              : "Informations du logement et accès à son suivi."}
          </p>
        </div>
      </header>

      <button
        className="back-home-button"
        onClick={() => selectedSpace ? onSelectSpace(null) : onBackHome()}
      >
        ← {selectedSpace ? "Retour au logement" : "Retour à l'accueil"}
      </button>

      <section className="detail-property-banner">
        <div className="detail-property-picture">
          {property.photo ? (
            <img src={property.photo} alt="" />
          ) : (
            <Icon name="home" size={38} />
          )}
        </div>

        <div className="detail-property-main">
          <strong>{property.name}</strong>
          <span className="address">
            <Icon name="pin" />
            {property.address || "Adresse non renseignée"}
          </span>
          <span className={`status ${property.tenant ? "occupied" : ""}`}>
            {property.tenant ? "Loué" : "Vacant"}
          </span>
        </div>

        <div className="detail-tenant">
          <span>
            <Icon name="user" />
            Locataire(s)
          </span>
          <strong>{property.tenant || "Aucun locataire"}</strong>
        </div>
      </section>

      {!selectedSpace && (
        <section className="detail-menu">
          {spaces.map(item => (
            <button
              key={item.id}
              className="detail-menu-card"
              style={{ background: item.bg, color: item.color }}
              onClick={() => onSelectSpace(item.title)}
            >
              <span className="detail-menu-icon">
                <Icon
                  name={
                    item.id === "home" ? "home" :
                    item.id === "tenant" ? "people" :
                    item.id === "receipt" ? "money" :
                    item.id === "journal" ? "file" :
                    item.id === "bank" ? "building" : "file"
                  }
                  size={29}
                />
              </span>
              <span className="detail-menu-title">{item.title}</span>
              <span className="detail-menu-arrow">→</span>
            </button>
          ))}
        </section>
      )}
    </>
  );
}
