
import { useEffect, useState } from "react";
import "./App.css";

import type { Owner, Property, Details, Modal, Tenant } from "./types";
import Accueil from "./page/Accueil";
import FicheLogement from "./page/FicheLogement";
import MonLogement from "./page/MonLogement";
import EspaceLocataire from "./page/EspaceLocataire";
import QuittanceLoyer from "./page/QuittanceLoyer";
import SuiviImpots from "./page/SuiviImpots";
import JournalRecettesDepenses from "./page/JournalRecettesDepenses";
import Icon from "./components/Icon";

const emptyDetails = (): Details => ({
  rooms: "",
  surface: "",
  apartmentNumber: "",
  cellarNumber: "",
  monthlyRent: "",
  annualCharges: "",
  remainingPayments: "",
  creditDueDay: "",
  creditLastProcessedMonth: "",
  tenantTransferDay: "",
  dpeHistory: [],
  photos: [],
  works: [],
});

function readFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () =>
      typeof reader.result === "string" ? resolve(reader.result) : reject();
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function App() {
  const [owners, setOwners] = useState<Owner[]>(() => {
    try {
      return JSON.parse(localStorage.getItem("sl-owners") || "[]");
    } catch {
      return [];
    }
  });

  const [properties, setProperties] = useState<Property[]>(() => {
    try {
      return JSON.parse(localStorage.getItem("sl-properties") || "[]");
    } catch {
      return [];
    }
  });

  const [details, setDetails] = useState<Record<number, Details>>(() => {
    try {
      return JSON.parse(localStorage.getItem("sl-details") || "{}");
    } catch {
      return {};
    }
  });

  const [tenants, setTenants] = useState<Tenant[]>(() => {
    try {
      return JSON.parse(localStorage.getItem("sl-tenants") || "[]");
    } catch {
      return [];
    }
  });

  const [selectedOwner, setSelectedOwner] = useState<number | null>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("sl-owners") || "[]");
      return saved[0]?.id ?? null;
    } catch {
      return null;
    }
  });

  const [selectedProperty, setSelectedProperty] =
    useState<Property | null>(null);
  const [selectedSpace, setSelectedSpace] = useState<string | null>(null);
  const [modal, setModal] = useState<Modal>(null);

  const [ownerName, setOwnerName] = useState("");
  const [ownerAddress, setOwnerAddress] = useState("");
  const [ownerPhoto, setOwnerPhoto] = useState("");

  const [propertyName, setPropertyName] = useState("");
  const [address, setAddress] = useState("");
  const [tenant, setTenant] = useState("");
  const [propertyPhoto, setPropertyPhoto] = useState("");

  const [crop, setCrop] = useState<{
    kind: "owner" | "property";
    source: string;
  } | null>(null);

  const [cropZoom, setCropZoom] = useState(1);

  useEffect(() => {
    try {
      localStorage.setItem("sl-owners", JSON.stringify(owners));
    } catch {
      alert("Le stockage est plein. Une photo est peut-être trop volumineuse.");
    }
  }, [owners]);

  useEffect(() => {
    try {
      localStorage.setItem("sl-properties", JSON.stringify(properties));
    } catch {
      alert("Le stockage est plein. Une photo est peut-être trop volumineuse.");
    }
  }, [properties]);

  useEffect(() => {
    try {
      localStorage.setItem("sl-details", JSON.stringify(details));
    } catch {
      alert("Le stockage est plein. Réduisez la taille des photos ou des documents.");
    }
  }, [details]);

  useEffect(() => {
    try {
      localStorage.setItem("sl-tenants", JSON.stringify(tenants));
    } catch {
      alert("Le stockage est plein.");
    }
  }, [tenants]);

  const getDetails = (id: number): Details => ({
    ...emptyDetails(),
    ...(details[id] || {}),
    surface: details[id]?.surface || "",
    creditDueDay: details[id]?.creditDueDay || "",
    creditLastProcessedMonth: details[id]?.creditLastProcessedMonth || "",
    tenantTransferDay: details[id]?.tenantTransferDay || "",
    dpeHistory: details[id]?.dpeHistory || [],
    photos: details[id]?.photos || [],
    works: details[id]?.works || [],
  });

  const updateDetails = (id: number, value: Details) => {
    setDetails((current) => ({ ...current, [id]: value }));
  };

  const saveTenant = (newTenant: Tenant) => {
    setTenants((current) => {
      const exists = current.some((item) => item.id === newTenant.id);

      return exists
        ? current.map((item) =>
            item.id === newTenant.id ? newTenant : item
          )
        : [...current, newTenant];
    });
  };

  // Décompte automatique du crédit
  useEffect(() => {
    const now = new Date();
    const currentMonth = now.getFullYear() * 12 + now.getMonth();
    let changed = false;
    const next = { ...details };

    properties.forEach((property) => {
      const saved = next[property.id];
      if (!saved?.creditDueDay || !saved.remainingPayments) return;

      const dueDay = Math.min(
        31,
        Math.max(1, Number(saved.creditDueDay) || 1)
      );

      const lastKey = saved.creditLastProcessedMonth;
      if (!lastKey) return;

      const [lastYear, lastMonth] = lastKey.split("-").map(Number);
      if (!lastYear || !lastMonth) return;

      let processedMonth = lastYear * 12 + (lastMonth - 1);
      let remaining = Math.max(0, Number(saved.remainingPayments) || 0);
      let didChange = false;

      while (processedMonth < currentMonth && remaining > 0) {
        const nextMonth = processedMonth + 1;
        const year = Math.floor(nextMonth / 12);
        const monthIndex = nextMonth % 12;
        const lastDay = new Date(year, monthIndex + 1, 0).getDate();

        const dueDate = new Date(
          year,
          monthIndex,
          Math.min(dueDay, lastDay)
        );

        if (now >= dueDate) {
          remaining -= 1;
          processedMonth = nextMonth;
          didChange = true;
        } else {
          break;
        }
      }

      if (didChange) {
        const year = Math.floor(processedMonth / 12);
        const month = String(processedMonth % 12 + 1).padStart(2, "0");

        next[property.id] = {
          ...saved,
          remainingPayments: String(remaining),
          creditLastProcessedMonth: `${year}-${month}`,
        };

        changed = true;
      }
    });

    if (changed) setDetails(next);
  }, [properties, details]);

  const openOwner = (item?: Owner) => {
    setOwnerName(item?.name || "");
    setOwnerAddress(item?.address || "");
    setOwnerPhoto(item?.photo || "");
    setModal({ type: "owner", item });
  };

  const openProperty = (item?: Property) => {
    setPropertyName(item?.name || "");
    setAddress(item?.address || "");
    setTenant(item?.tenant || "");
    setPropertyPhoto(item?.photo || "");
    setModal({ type: "property", item });
  };

  const choosePhoto = async (
    event: React.ChangeEvent<HTMLInputElement>,
    kind: "owner" | "property"
  ) => {
    const file = event.target.files?.[0];
    event.target.value = "";

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      alert("Sélectionnez une image.");
      return;
    }

    try {
      setCrop({ kind, source: await readFile(file) });
      setCropZoom(1);
    } catch {
      alert("Impossible de lire cette image.");
    }
  };

  const finishCrop = () => {
    if (!crop) return;

    const image = new Image();

    image.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = 500;
      canvas.height = 500;

      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const scale =
        Math.max(500 / image.width, 500 / image.height) * cropZoom;

      const width = image.width * scale;
      const height = image.height * scale;

      ctx.drawImage(
        image,
        (500 - width) / 2,
        (500 - height) / 2,
        width,
        height
      );

      const result = canvas.toDataURL("image/jpeg", 0.82);

      if (crop.kind === "owner") {
        setOwnerPhoto(result);
      } else {
        setPropertyPhoto(result);
      }

      setCrop(null);
    };

    image.src = crop.source;
  };

  const saveOwner = () => {
    if (!ownerName.trim() || modal?.type !== "owner") return;

    if (modal.item) {
      setOwners((list) =>
        list.map((item) =>
          item.id === modal.item!.id
            ? {
                ...item,
                name: ownerName.trim(),
                address: ownerAddress.trim(),
                photo: ownerPhoto || undefined,
              }
            : item
        )
      );
    } else {
      const id = Date.now();

      setOwners((list) => [
        ...list,
        {
          id,
          name: ownerName.trim(),
          address: ownerAddress.trim(),
          photo: ownerPhoto || undefined,
        },
      ]);

      setSelectedOwner(id);
    }

    setModal(null);
  };

  const removeOwnerPhoto = (owner: Owner) => {
    setOwners((list) =>
      list.map((item) =>
        item.id === owner.id ? { ...item, photo: undefined } : item
      )
    );
  };

  const saveProperty = () => {
    if (
      !propertyName.trim() ||
      selectedOwner === null ||
      modal?.type !== "property"
    ) {
      return;
    }

    let saved: Property;

    if (modal.item) {
      saved = {
        ...modal.item,
        name: propertyName.trim(),
        address: address.trim(),
        tenant: tenant.trim(),
        photo: propertyPhoto,
      };

      setProperties((list) =>
        list.map((item) => (item.id === saved.id ? saved : item))
      );
    } else {
      saved = {
        id: Date.now(),
        ownerId: selectedOwner,
        name: propertyName.trim(),
        address: address.trim(),
        tenant: tenant.trim(),
        photo: propertyPhoto,
      };

      setProperties((list) => [...list, saved]);
    }

    if (selectedProperty?.id === saved.id) {
      setSelectedProperty(saved);
    }

    setModal(null);
  };

  const deleteOwner = (owner: Owner) => {
    const removed = properties.filter((item) => item.ownerId === owner.id);

    setProperties((list) =>
      list.filter((item) => item.ownerId !== owner.id)
    );

    setDetails((list) => {
      const next = { ...list };
      removed.forEach((item) => delete next[item.id]);
      return next;
    });

    setOwners((list) => list.filter((item) => item.id !== owner.id));

    setSelectedOwner(
      owner.id === selectedOwner
        ? owners.find((item) => item.id !== owner.id)?.id ?? null
        : selectedOwner
    );

    setModal(null);
  };

  const deleteProperty = (property: Property) => {
    setProperties((list) =>
      list.filter((item) => item.id !== property.id)
    );

    setDetails((list) => {
      const next = { ...list };
      delete next[property.id];
      return next;
    });

    if (selectedProperty?.id === property.id) {
      setSelectedProperty(null);
      setSelectedSpace(null);
    }

    setModal(null);
  };

  const backToHome = () => {
    setSelectedProperty(null);
    setSelectedSpace(null);
  };

  const currentDetails = selectedProperty
    ? getDetails(selectedProperty.id)
    : emptyDetails();

  const currentOwner = selectedProperty
    ? owners.find((item) => item.id === selectedProperty.ownerId)
    : undefined;

  return (
    <main className="app-shell">
      {!selectedProperty ? (
        <Accueil
          owners={owners}
          properties={properties}
          selectedOwner={selectedOwner}
          onSelectOwner={setSelectedOwner}
          onOpenOwner={openOwner}
          onOpenProperty={openProperty}
          onSelectProperty={(property) => {
            setSelectedProperty(property);
            setSelectedSpace(null);
          }}
          onSetModal={setModal}
          onRemoveOwnerPhoto={removeOwnerPhoto}
        />
      ) : (
        <>
          <FicheLogement
            property={selectedProperty}
            selectedSpace={selectedSpace}
            onSelectSpace={setSelectedSpace}
            onBackHome={backToHome}
          />

          {selectedSpace === "Mon logement" && (
            <MonLogement
              property={selectedProperty}
              details={currentDetails}
              onUpdateDetails={(value) =>
                updateDetails(selectedProperty.id, value)
              }
            />
          )}

          {(selectedSpace === "Espace locataire" ||
            selectedSpace === "Locataires") && (
            <EspaceLocataire
              tenants={tenants}
              properties={properties}
              ownerId={selectedProperty.ownerId}
              onSaveTenant={saveTenant}
            />
          )}

          {selectedSpace === "Quittance de loyer" && currentOwner && (
            <QuittanceLoyer
              owner={currentOwner}
              properties={properties}
              initialProperty={selectedProperty}
              getDetails={getDetails}
              tenants={tenants}
            />
          )}

          {selectedSpace === "Suivi impôts" && currentOwner && (
            <SuiviImpots
              owner={currentOwner}
              properties={properties.filter(
                (item) => item.ownerId === currentOwner.id
              )}
              initialProperty={selectedProperty}
              getDetails={getDetails}
              tenants={tenants}
              onSelectProperty={setSelectedProperty}
            />
          )}

          {selectedSpace === "Journal des recettes et dépenses" && (
            <JournalRecettesDepenses property={selectedProperty} />
          )}

          {selectedSpace &&
            selectedSpace !== "Mon logement" &&
            selectedSpace !== "Espace locataire" &&
            selectedSpace !== "Locataires" &&
            selectedSpace !== "Quittance de loyer" &&
            selectedSpace !== "Suivi impôts" &&
            selectedSpace !== "Journal des recettes et dépenses" && (
              <section className="space-placeholder">
                <h2>{selectedSpace}</h2>
                <p>
                  Cette rubrique sera construite dans une prochaine étape.
                </p>
              </section>
            )}
        </>
      )}

      {modal && (
        <div
          className="modal-backdrop"
          onMouseDown={() => setModal(null)}
        >
          <div
            className="modal"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <button
              className="close-button"
              onClick={() => setModal(null)}
            >
              ×
            </button>

            {modal.type === "owner" && (
              <>
                <h3>
                  {modal.item
                    ? "Modifier le propriétaire"
                    : "Nouveau propriétaire"}
                </h3>

                <p className="modal-subtitle">
                  Renseignez son nom, son adresse et sa photo.
                </p>

                <label>Nom du propriétaire *</label>
                <input
                  autoFocus
                  value={ownerName}
                  onChange={(event) => setOwnerName(event.target.value)}
                  placeholder="Nom et prénom"
                />

                <label>Adresse du propriétaire</label>
                <textarea
                  className="owner-address-input"
                  value={ownerAddress}
                  onChange={(event) => setOwnerAddress(event.target.value)}
                  placeholder="Adresse complète"
                  rows={3}
                  style={{
                    display: "block",
                    width: "100%",
                    boxSizing: "border-box",
                    padding: "11px 13px",
                    border: "1px solid #e3eaf3",
                    borderRadius: 9,
                    fontSize: 14,
                    color: "#20345f",
                    background: "#fff",
                    fontFamily: "inherit",
                    resize: "vertical",
                    marginBottom: 15,
                  }}
                />

                <label>Photo (facultatif)</label>

                <label className="photo-upload" htmlFor="owner-photo">
                  {ownerPhoto ? (
                    <img src={ownerPhoto} alt="" />
                  ) : (
                    <Icon name="image" />
                  )}
                  <span>
                    {ownerPhoto ? "Modifier la photo" : "Ajouter une photo"}
                  </span>
                </label>

                <input
                  id="owner-photo"
                  className="file-input"
                  type="file"
                  accept="image/*"
                  onChange={(event) => choosePhoto(event, "owner")}
                />

                {ownerPhoto && (
                  <button
                    type="button"
                    className="remove-photo"
                    onClick={() => setOwnerPhoto("")}
                  >
                    <Icon name="trash" size={16} />
                    Supprimer la photo
                  </button>
                )}

                <div className="modal-actions">
                  <button
                    className="secondary-button"
                    onClick={() => setModal(null)}
                  >
                    Annuler
                  </button>

                  <button
                    className="primary-button"
                    onClick={saveOwner}
                  >
                    Enregistrer
                  </button>
                </div>
              </>
            )}

            {modal.type === "property" && (
              <>
                <h3>
                  {modal.item ? "Modifier le logement" : "Nouveau logement"}
                </h3>

                <p className="modal-subtitle">
                  Ajoutez un bien à votre propriétaire.
                </p>

                <label>Nom du logement *</label>
                <input
                  autoFocus
                  value={propertyName}
                  onChange={(event) => setPropertyName(event.target.value)}
                />

                <label>Adresse</label>
                <input
                  value={address}
                  onChange={(event) => setAddress(event.target.value)}
                />

                <label>Photo</label>

                <label
                  className="property-photo-upload"
                  htmlFor="property-photo"
                >
                  {propertyPhoto ? (
                    <img src={propertyPhoto} alt="" />
                  ) : (
                    <>
                      <Icon name="image" />
                      <span>Ajouter une photo</span>
                    </>
                  )}
                </label>

                <input
                  id="property-photo"
                  className="file-input"
                  type="file"
                  accept="image/*"
                  onChange={(event) => choosePhoto(event, "property")}
                />

                <label>Nom du locataire</label>
                <input
                  value={tenant}
                  onChange={(event) => setTenant(event.target.value)}
                />

                <div className="modal-actions">
                  <button
                    className="secondary-button"
                    onClick={() => setModal(null)}
                  >
                    Annuler
                  </button>

                  <button
                    className="primary-button"
                    onClick={saveProperty}
                  >
                    Enregistrer
                  </button>
                </div>
              </>
            )}

            {(modal.type === "deleteOwner" ||
              modal.type === "deleteProperty") && (
              <>
                <h3>Confirmer la suppression</h3>

                <p className="modal-subtitle">
                  {modal.type === "deleteOwner"
                    ? `Supprimer le propriétaire « ${modal.item.name} » et ses logements ?`
                    : `Supprimer le logement « ${modal.item.name} » ?`}
                </p>

                <div className="modal-actions">
                  <button
                    className="secondary-button"
                    onClick={() => setModal(null)}
                  >
                    Annuler
                  </button>

                  <button
                    className="danger-button"
                    onClick={() =>
                      modal.type === "deleteOwner"
                        ? deleteOwner(modal.item)
                        : deleteProperty(modal.item)
                    }
                  >
                    Supprimer
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {crop && (
        <div className="modal-backdrop crop-backdrop">
          <div className="crop-modal">
            <h3>Recadrer la photo</h3>

            <div className="crop-area">
              <img
                src={crop.source}
                alt="Aperçu"
                style={{ transform: `scale(${cropZoom})` }}
              />
            </div>

            <label className="zoom-label">
              Zoom
              <input
                type="range"
                min="1"
                max="3"
                step="0.05"
                value={cropZoom}
                onChange={(event) =>
                  setCropZoom(Number(event.target.value))
                }
              />
            </label>

            <div className="modal-actions">
              <button
                className="secondary-button"
                onClick={() => setCrop(null)}
              >
                Annuler
              </button>

              <button
                className="primary-button"
                onClick={finishCrop}
              >
                Valider
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

export default App;
