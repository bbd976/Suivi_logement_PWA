
import { useEffect, useState } from "react";
import type { Owner, Property, Modal } from "../types";
import Icon from "../components/Icon";

type AccueilProps = {
  owners: Owner[];
  properties: Property[];
  selectedOwner: number | null;
  onSelectOwner: (id: number) => void;
  onOpenOwner: (owner?: Owner) => void;
  onOpenProperty: (property?: Property) => void;
  onSelectProperty: (property: Property) => void;
  onSetModal: (modal: Modal) => void;
  onRemoveOwnerPhoto: (owner: Owner) => void;
};

function getInitials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map(part => part[0].toUpperCase())
    .join("");
}

export default function Accueil({
  owners,
  properties,
  selectedOwner,
  onSelectOwner,
  onOpenOwner,
  onOpenProperty,
  onSelectProperty,
  onSetModal,
  onRemoveOwnerPhoto
}: AccueilProps) {
  const [updateVersion, setUpdateVersion] = useState<string | null>(null);

  useEffect(() => {
    window.appUpdates?.onAvailable(version => {
      setUpdateVersion(version);
    });
  }, []);

  const visibleProperties = properties.filter(
    property => property.ownerId === selectedOwner
  );

  const ownerTitle =
    owners.find(owner => owner.id === selectedOwner)?.name ||
    "Aucun propriétaire";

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
          <h1>Accueil</h1>
          <p>Choisissez un propriétaire, puis un logement.</p>
        </div>
      </header>

      <section className="owners-section">
        <h2 className="section-title">
          <Icon name="people" size={35} />
          Mes propriétaires
        </h2>

        <div className="owner-list">
          {owners.map(owner => (
            <div
              key={owner.id}
              className={`owner-card ${
                selectedOwner === owner.id ? "selected" : ""
              }`}
              onClick={() => onSelectOwner(owner.id)}
            >
              <div className="avatar">
                {owner.photo ? (
                  <>
                    <img src={owner.photo} alt="" />
                    <button
                      type="button"
                      className="avatar-remove-photo"
                      title="Supprimer la photo"
                      aria-label={`Supprimer la photo de ${owner.name}`}
                      onClick={event => {
                        event.stopPropagation();
                        onRemoveOwnerPhoto(owner);
                      }}
                    >
                      <Icon name="trash" size={14} />
                    </button>
                  </>
                ) : (
                  <span className="avatar-initials">
                    {getInitials(owner.name)}
                  </span>
                )}
              </div>

              <div className="owner-info">
                <strong>{owner.name}</strong>
                <span>
                  {properties.filter(p => p.ownerId === owner.id).length}
                  {" logement(s)"}
                </span>
              </div>

              <button
                className="icon-button"
                onClick={event => {
                  event.stopPropagation();
                  onOpenOwner(owner);
                }}
              >
                <Icon name="edit" />
              </button>

              <button
                className="icon-button"
                onClick={event => {
                  event.stopPropagation();
                  onSetModal({ type: "deleteOwner", item: owner });
                }}
              >
                <Icon name="trash" />
              </button>
            </div>
          ))}

          <button
            className="add-owner"
            onClick={() => onOpenOwner()}
          >
            +
          </button>
        </div>

        {!owners.length && (
          <p className="hint">
            Créez votre premier profil avec le bouton vert « + ».
          </p>
        )}
      </section>

      <section className="properties-section">
        <div className="properties-heading">
          <h2>
            <Icon name="home" size={38} />
            {" Logements de : "}
            <span className="owner-tag">{ownerTitle}</span>
          </h2>

          <button
            className="primary-button"
            disabled={selectedOwner === null}
            onClick={() => onOpenProperty()}
          >
            ＋ Ajouter un logement
          </button>
        </div>

        {visibleProperties.length ? (
          <div className="property-list">
            {visibleProperties.map(property => (
              <div
                className="property-card property-card-clickable"
                key={property.id}
                onClick={() => onSelectProperty(property)}
              >
                <div className="property-picture">
                  {property.photo ? (
                    <img src={property.photo} alt="" />
                  ) : (
                    <Icon name="home" size={36} />
                  )}
                </div>

                <div className="property-main">
                  <strong>{property.name}</strong>
                  <span className="address">
                    <Icon name="pin" />
                    {property.address || "Adresse non renseignée"}
                  </span>
                </div>

                <div className="tenant-info">
                  <span className="tenant-label">
                    <Icon name="user" />
                    Locataire actuel
                  </span>
                  <strong>
                    {property.tenant || "Aucun locataire"}
                  </strong>
                </div>

                <span className={`status ${property.tenant ? "occupied" : ""}`}>
                  {property.tenant ? "Loué" : "Vacant"}
                </span>

                <button
                  className="icon-button"
                  onClick={event => {
                    event.stopPropagation();
                    onOpenProperty(property);
                  }}
                >
                  <Icon name="edit" />
                </button>

                <button
                  className="icon-button"
                  onClick={event => {
                    event.stopPropagation();
                    onSetModal({
                      type: "deleteProperty",
                      item: property
                    });
                  }}
                >
                  <Icon name="trash" />
                </button>

                <span className="property-open-arrow">›</span>
              </div>
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <Icon name="home" size={38} />
            <strong>Bienvenue dans votre espace</strong>
            <p>
              {owners.length
                ? "Ajoutez votre premier logement."
                : "Commencez par créer votre premier propriétaire."}
            </p>
          </div>
        )}
      </section>

      <footer>
        Suivi_logement · Votre gestion immobilière en toute simplicité
      </footer>

      {updateVersion && (
        <button
          type="button"
          className="update-notification"
          onClick={() => window.appUpdates?.openDownload()}
        >
          <Icon name="download" size={18} />
          Une nouvelle mise à jour est disponible (v{updateVersion})
          <span>›</span>
        </button>
      )}
    </>
  );
}
