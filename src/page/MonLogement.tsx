
import { useState } from "react";
import type { Property, Details, DPE, Work } from "../types";
import Icon from "../components/Icon";

type Props = {
  property: Property;
  details: Details;
  onUpdateDetails: (details: Details) => void;
};

function readFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () =>
      typeof reader.result === "string" ? resolve(reader.result) : reject();
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export default function MonLogement({

  details,
  onUpdateDetails
}: Props) {
  const [editingDetails, setEditingDetails] = useState(false);
  const [draft, setDraft] = useState(details);

  const [showDpeModal, setShowDpeModal] = useState(false);
  const [dpeDate, setDpeDate] = useState("");
  const [dpeRating, setDpeRating] = useState("");
  const [dpeConsumption, setDpeConsumption] = useState("");
  const [dpeEmissions, setDpeEmissions] = useState("");
  const [viewingDpe, setViewingDpe] = useState<DPE | null>(null);
  const [dpeToDelete, setDpeToDelete] = useState<number | null>(null);

  const [galleryIndex, setGalleryIndex] = useState(0);
  const [viewingPhotoIndex, setViewingPhotoIndex] = useState<number | null>(null);

  const [showWorkModal, setShowWorkModal] = useState(false);
  const [editingWork, setEditingWork] = useState<Work | null>(null);
  const [workDate, setWorkDate] = useState("");
  const [workDescription, setWorkDescription] = useState("");
  const [workCost, setWorkCost] = useState("");
  const [workInvoice, setWorkInvoice] = useState("");
  const [workInvoiceName, setWorkInvoiceName] = useState("");

  const currentDpe = details.dpeHistory[0];
  const monthlyCharges = Number(details.annualCharges || 0) / 12;

  const totalWorks = details.works.reduce(
    (sum, item) => sum + Number(item.cost || 0),
    0
  );

  const update = (value: Details) => onUpdateDetails(value);

  const saveCharacteristics = () => {
    const previous = details;
    const next = { ...draft };

    if (draft.creditDueDay !== previous.creditDueDay && draft.creditDueDay) {
      const now = new Date();
      const day = Math.min(31, Math.max(1, Number(draft.creditDueDay) || 1));
      const lastDay = new Date(
        now.getFullYear(),
        now.getMonth() + 1,
        0
      ).getDate();

      const dueDate = new Date(
        now.getFullYear(),
        now.getMonth(),
        Math.min(day, lastDay)
      );

      const markerDate =
        now >= dueDate
          ? new Date(now.getFullYear(), now.getMonth(), 1)
          : new Date(now.getFullYear(), now.getMonth() - 1, 1);

      next.creditLastProcessedMonth =
        `${markerDate.getFullYear()}-${String(
          markerDate.getMonth() + 1
        ).padStart(2, "0")}`;
    }

    if (!draft.creditDueDay) {
      next.creditLastProcessedMonth = "";
    }

    update(next);
    setDraft(next);
    setEditingDetails(false);
  };

  const addPhotos = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const files = Array.from(event.target.files || []);
    event.target.value = "";

    if (!files.length) return;

    try {
      const photos = await Promise.all(
        files
          .filter(file => file.type.startsWith("image/"))
          .map(readFile)
      );

      const firstNewPhoto = details.photos.length;

      update({
        ...details,
        photos: [...details.photos, ...photos]
      });

      setGalleryIndex(firstNewPhoto);
    } catch {
      alert("Impossible d'importer les photos.");
    }
  };

  const deletePhoto = (index: number) => {
    if (!window.confirm("Voulez-vous vraiment supprimer cette photo ?")) {
      return;
    }

    const photos = details.photos.filter((_, i) => i !== index);

    update({ ...details, photos });

    setGalleryIndex(
      photos.length ? Math.min(index, photos.length - 1) : 0
    );

    setViewingPhotoIndex(null);
  };

  const openDpeModal = () => {
    setDpeDate("");
    setDpeRating("");
    setDpeConsumption("");
    setDpeEmissions("");
    setShowDpeModal(true);
  };

  const saveDpe = () => {
    const hasContent =
      dpeDate || dpeRating || dpeConsumption || dpeEmissions;

    if (!hasContent) {
      setShowDpeModal(false);
      return;
    }

    const record: DPE = {
      id: Date.now(),
      date: dpeDate,
      rating: dpeRating,
      consumption: dpeConsumption,
      emissions: dpeEmissions
    };

    update({
      ...details,
      dpeHistory: [record, ...details.dpeHistory]
    });

    setShowDpeModal(false);
  };

  const deleteDpe = (id: number) => {
    update({
      ...details,
      dpeHistory: details.dpeHistory.filter(item => item.id !== id)
    });

    setDpeToDelete(null);
    setViewingDpe(null);
  };

  const resetWork = () => {
    setShowWorkModal(false);
    setEditingWork(null);
    setWorkDate("");
    setWorkDescription("");
    setWorkCost("");
    setWorkInvoice("");
    setWorkInvoiceName("");
  };

  const openWorkModal = (work?: Work) => {
    if (work) {
      setEditingWork(work);
      setWorkDate(work.date);
      setWorkDescription(work.description);
      setWorkCost(String(work.cost));
      setWorkInvoice(work.invoice || "");
      setWorkInvoiceName(work.invoiceName || "");
    } else {
      setEditingWork(null);
      setWorkDate("");
      setWorkDescription("");
      setWorkCost("");
      setWorkInvoice("");
      setWorkInvoiceName("");
    }

    setShowWorkModal(true);
  };

  const saveWork = () => {
    const hasContent =
      workDate ||
      workDescription.trim() ||
      workCost ||
      workInvoice ||
      editingWork;

    if (!hasContent) {
      resetWork();
      return;
    }

    const item: Work = {
      id: editingWork?.id || Date.now(),
      date: workDate,
      description: workDescription.trim(),
      cost: Number(workCost) || 0,
      invoice: workInvoice || editingWork?.invoice,
      invoiceName: workInvoiceName || editingWork?.invoiceName
    };

    const works = editingWork
      ? details.works.map(work =>
          work.id === item.id ? item : work
        )
      : [...details.works, item];

    update({
      ...details,
      works: works.sort((a, b) => b.date.localeCompare(a.date))
    });

    resetWork();
  };

  const removeWork = (id: number) => {
    if (!window.confirm("Supprimer cette intervention ?")) return;

    update({
      ...details,
      works: details.works.filter(work => work.id !== id)
    });
  };

  const changePhoto = (direction: number) => {
    if (!details.photos.length) return;

    setGalleryIndex(
      index =>
        (index + direction + details.photos.length) %
        details.photos.length
    );
  };

  const changeViewingPhoto = (direction: number) => {
    if (viewingPhotoIndex === null || !details.photos.length) return;

    setViewingPhotoIndex(
      (viewingPhotoIndex + direction + details.photos.length) %
      details.photos.length
    );
  };

  return (
    <section className="mon-logement">

      {/* CARACTÉRISTIQUES ET DPE */}
      <div className="top-panels">

        <section className="info-panel characteristics-panel">
          <div className="panel-title">
            <h3>
              <Icon name="home" /> Caractéristiques générales
            </h3>

            <button
              className="small-action"
              onClick={() => {
                setDraft(details);
                setEditingDetails(true);
              }}
            >
              <Icon name="edit" size={16} /> Modifier
            </button>
          </div>

          <div className="characteristics-list">
            <div>
              <Icon name="building" />
              <span>N° d'appartement</span>
              <strong>{details.apartmentNumber || "—"}</strong>
            </div>

            <div>
              <Icon name="home" />
              <span>N° de cave</span>
              <strong>{details.cellarNumber || "—"}</strong>
            </div>

            <div>
              <Icon name="rooms" />
              <span>Nombre de pièce(s)</span>
              <strong>{details.rooms || "—"}</strong>
            </div>

            <div>
              <Icon name="home" />
              <span>Superficie</span>
              <strong>{details.surface ? `${details.surface} m²` : "—"}</strong>
            </div>

            <div>
              <Icon name="money" />
              <span>Loyer mensuel</span>
              <strong>
                {details.monthlyRent
                  ? `${Number(details.monthlyRent).toLocaleString("fr-FR")} €`
                  : "—"}
              </strong>
            </div>

            <div>
              <Icon name="money" />
              <span>
                Charges mensuelles
                <br />
                <small>(annuelles / 12)</small>
              </span>
              <strong>
                {details.annualCharges
                  ? `${monthlyCharges.toLocaleString("fr-FR", {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2
                    })} €`
                  : "—"}
              </strong>
            </div>

            <div>
              <Icon name="calendar" />
              <span>Crédit – Mois restants</span>
              <strong>
                {details.remainingPayments
                  ? `${details.remainingPayments} mois`
                  : "—"}
              </strong>
            </div>

            <div>
              <Icon name="calendar" />
              <span>Prélèvement du crédit</span>
              <strong>
                {details.creditDueDay
                  ? `Le ${details.creditDueDay} de chaque mois`
                  : "—"}
              </strong>
            </div>

            <div>
              <Icon name="calendar" />
              <span>Virement du locataire</span>
              <strong>
                {details.tenantTransferDay
                  ? `Le ${details.tenantTransferDay} de chaque mois`
                  : "—"}
              </strong>
            </div>
          </div>
        </section>

        {/* DPE */}
        <section className="info-panel dpe-panel">
          <div className="panel-title">
            <h3>
              <Icon name="leaf" /> DPE – Performance énergétique
            </h3>

            <button className="small-action" onClick={openDpeModal}>
              <Icon name="edit" size={16} /> Ajouter un DPE
            </button>
          </div>

          <div className="dpe-content">
            <div className="dpe-scale">
              {["A", "B", "C", "D", "E", "F", "G"].map(rating => (
                <div
                  key={rating}
                  className={`dpe-row dpe-${rating.toLowerCase()} ${
                    currentDpe?.rating === rating ? "active" : ""
                  }`}
                >
                  <strong>{rating}</strong>
                  <span />

                  {currentDpe?.rating === rating &&
                    currentDpe.consumption && (
                      <small>
                        {currentDpe.consumption} kWh/m²/an
                      </small>
                    )}
                </div>
              ))}
            </div>

            <div className="dpe-stats">
              <div>
                <span>Classe énergétique</span>
                <strong>{currentDpe?.rating || "—"}</strong>
              </div>

              <div>
                <span>Consommation</span>
                <strong>
                  {currentDpe?.consumption || "—"}{" "}
                  <small>kWh/m²/an</small>
                </strong>
              </div>

              <div>
                <span>Émissions CO₂</span>
                <strong>
                  {currentDpe?.emissions || "—"}{" "}
                  <small>kg CO₂/m²/an</small>
                </strong>
              </div>
            </div>
          </div>

          {currentDpe && (
            <div className="latest-dpe">
              <Icon name="file" size={21} />
              <div>
                <strong>Dernier DPE</strong>
                <span>
                  {currentDpe.date
                    ? new Date(
                        currentDpe.date + "T12:00:00"
                      ).toLocaleDateString("fr-FR")
                    : "Date non renseignée"}
                </span>
              </div>
            </div>
          )}

          <div className="dpe-history">
            {details.dpeHistory.length > 1 && (
              <>
                <strong>Historique des diagnostics</strong>

                {details.dpeHistory.slice(1).map(item => (
                  <div key={item.id}>
                    <span>
                      {item.date
                        ? new Date(
                            item.date + "T12:00:00"
                          ).toLocaleDateString("fr-FR")
                        : "Date non renseignée"}
                      {" · Classe "}
                      {item.rating || "—"}
                    </span>

                    <button
                      className="table-action"
                      onClick={() => setViewingDpe(item)}
                    >
                      Consulter
                    </button>

                    <button
                      className="table-action"
                      onClick={() => setDpeToDelete(item.id)}
                    >
                      Supprimer
                    </button>
                  </div>
                ))}
              </>
            )}
          </div>
        </section>

        {/* GALERIE PHOTOS */}
        <section className="info-panel gallery-panel">
          <div className="panel-title">
            <h3>
              <Icon name="image" /> Photos du logement
            </h3>

            <label className="small-action upload-button">
              ＋ Ajouter des photos
              <input
                type="file"
                accept="image/*"
                multiple
                onChange={addPhotos}
              />
            </label>
          </div>

          {details.photos.length > 0 ? (
            <div className="gallery-strip">
              <button
                type="button"
                className="gallery-arrow"
                onClick={() => changePhoto(-1)}
                aria-label="Photos précédentes"
              >
                ‹
              </button>

              <div className="gallery-photos">
                {details.photos.map((photo, index) => (
                  <button
                    type="button"
                    key={index}
                    className={`gallery-photo ${
                      galleryIndex === index ? "selected" : ""
                    }`}
                    onClick={() => {
                      setGalleryIndex(index);
                      setViewingPhotoIndex(index);
                    }}
                    title="Agrandir la photo"
                  >
                    <img
                      src={photo}
                      alt={`Photo du logement ${index + 1}`}
                    />
                  </button>
                ))}
              </div>

              <button
                type="button"
                className="gallery-arrow"
                onClick={() => changePhoto(1)}
                aria-label="Photos suivantes"
              >
                ›
              </button>
            </div>
          ) : (
            <div className="gallery-empty">
              <Icon name="image" size={32} />
              <span>Ajoutez les photos de votre logement.</span>
            </div>
          )}
        </section>
      </div>

      {/* HISTORIQUE DES TRAVAUX */}
      <div className="bottom-panels">
        <section className="info-panel works-panel">
          <div className="panel-title">
            <h3>
              <Icon name="tools" /> Historique des réparations / travaux
            </h3>

            <button
              className="small-action add-work-button"
              onClick={() => openWorkModal()}
            >
              <Icon name="plus" size={15} />
              Ajouter des travaux
            </button>
          </div>

          <div className="works-table-wrap">
            <table className="works-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Description</th>
                  <th>Coût</th>
                  <th>Facture</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {details.works.map(work => (
                  <tr key={work.id}>
                    <td>
                      {work.date
                        ? new Date(
                            work.date + "T12:00:00"
                          ).toLocaleDateString("fr-FR")
                        : "—"}
                    </td>

                    <td>{work.description || "—"}</td>

                    <td>
                      {Number(work.cost || 0).toLocaleString("fr-FR", {
                        style: "currency",
                        currency: "EUR"
                      })}
                    </td>

                    <td>
                      {work.invoice ? (
                        <a
                          href={work.invoice}
                          download={work.invoiceName || "facture"}
                        >
                          {work.invoiceName || "Voir"}
                        </a>
                      ) : (
                        "—"
                      )}
                    </td>

                    <td className="table-actions">
                      <button
                        type="button"
                        className="table-icon-action"
                        onClick={() => openWorkModal(work)}
                        title="Modifier"
                        aria-label="Modifier"
                      >
                        <Icon name="edit" size={16} />
                      </button>

                      <button
                        type="button"
                        className="table-icon-action"
                        onClick={() => removeWork(work.id)}
                        title="Supprimer"
                        aria-label="Supprimer"
                      >
                        <Icon name="trash" size={16} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {!details.works.length && (
              <p className="empty-note">
                Aucun travail ou réparation enregistré.
              </p>
            )}
          </div>

          <div className="works-total">
            <div>
              <strong>Total des travaux</strong>
              <span>
                {details.works.length} intervention(s) enregistrée(s)
              </span>
            </div>

            <strong className="works-total-amount">
              {totalWorks.toLocaleString("fr-FR", {
                style: "currency",
                currency: "EUR"
              })}
            </strong>
          </div>
        </section>
      </div>

      {/* PHOTO AGRANDIE AVEC ICÔNE POUBELLE */}
      {viewingPhotoIndex !== null &&
        details.photos[viewingPhotoIndex] && (
          <div
            className="photo-lightbox"
            onMouseDown={() => setViewingPhotoIndex(null)}
          >
            <div
              className="photo-lightbox-content"
              onMouseDown={event => event.stopPropagation()}
            >
              <button
                type="button"
                className="photo-lightbox-close"
                onClick={() => setViewingPhotoIndex(null)}
                aria-label="Fermer"
              >
                ×
              </button>

              <button
                type="button"
                className="photo-lightbox-arrow"
                onClick={() => changeViewingPhoto(-1)}
                aria-label="Photo précédente"
              >
                ‹
              </button>

              <img
                src={details.photos[viewingPhotoIndex]}
                alt="Photo agrandie du logement"
              />

              <button
                type="button"
                className="photo-lightbox-arrow"
                onClick={() => changeViewingPhoto(1)}
                aria-label="Photo suivante"
              >
                ›
              </button>

              <button
                type="button"
                className="photo-lightbox-delete"
                title="Supprimer cette photo"
                aria-label="Supprimer cette photo"
                onClick={() => deletePhoto(viewingPhotoIndex)}
              >
                <Icon name="trash" size={20} />
              </button>
            </div>
          </div>
        )}

      {/* MODALE DES CARACTÉRISTIQUES */}
      {editingDetails && (
        <div
          className="modal-backdrop"
          onMouseDown={() => setEditingDetails(false)}
        >
          <div
            className="modal details-modal"
            onMouseDown={event => event.stopPropagation()}
          >
            <button
              className="close-button"
              onClick={() => setEditingDetails(false)}
            >
              ×
            </button>

            <h3>Modifier les caractéristiques générales</h3>
            <p className="modal-subtitle">
              Modifiez les informations de votre logement.
            </p>

            <div className="edit-details-grid">
              <label>
                Nombre de pièces
                <input
                  value={draft.rooms}
                  onChange={event =>
                    setDraft({ ...draft, rooms: event.target.value })
                  }
                />
              </label>

              <label>
                Superficie (m²)
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={draft.surface || ""}
                  onChange={event =>
                    setDraft({ ...draft, surface: event.target.value })
                  }
                  placeholder="Ex. : 45"
                />
              </label>

              <label>
                N° d'appartement
                <input
                  value={draft.apartmentNumber}
                  onChange={event =>
                    setDraft({
                      ...draft,
                      apartmentNumber: event.target.value
                    })
                  }
                />
              </label>

              <label>
                N° de cave
                <input
                  value={draft.cellarNumber}
                  onChange={event =>
                    setDraft({
                      ...draft,
                      cellarNumber: event.target.value
                    })
                  }
                />
              </label>

              <label>
                Loyer mensuel (€)
                <input
                  type="number"
                  value={draft.monthlyRent}
                  onChange={event =>
                    setDraft({
                      ...draft,
                      monthlyRent: event.target.value
                    })
                  }
                />
              </label>

              <label>
                Charges annuelles (€)
                <input
                  type="number"
                  value={draft.annualCharges}
                  onChange={event =>
                    setDraft({
                      ...draft,
                      annualCharges: event.target.value
                    })
                  }
                />
              </label>

              <label>
                Crédit – mois restants
                <input
                  type="number"
                  min="0"
                  value={draft.remainingPayments}
                  onChange={event =>
                    setDraft({
                      ...draft,
                      remainingPayments: event.target.value
                    })
                  }
                />
              </label>

              <label>
                Jour de prélèvement du crédit (1 à 31)
                <input
                  type="number"
                  min="1"
                  max="31"
                  value={draft.creditDueDay}
                  onChange={event =>
                    setDraft({
                      ...draft,
                      creditDueDay: event.target.value
                    })
                  }
                  placeholder="Ex. : 5"
                />
              </label>

              <label>
                Jour de virement du locataire (1 à 31)
                <input
                  type="number"
                  min="1"
                  max="31"
                  value={draft.tenantTransferDay}
                  onChange={event =>
                    setDraft({
                      ...draft,
                      tenantTransferDay: event.target.value
                    })
                  }
                  placeholder="Ex. : 5"
                />
              </label>
            </div>

            <div className="modal-actions">
              <button
                className="secondary-button"
                onClick={() => setEditingDetails(false)}
              >
                Annuler
              </button>

              <button
                className="primary-button"
                onClick={saveCharacteristics}
              >
                Enregistrer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODALE DPE */}
      {showDpeModal && (
        <div
          className="modal-backdrop"
          onMouseDown={() => setShowDpeModal(false)}
        >
          <div
            className="modal form-modal"
            onMouseDown={event => event.stopPropagation()}
          >
            <button
              className="close-button"
              onClick={() => setShowDpeModal(false)}
            >
              ×
            </button>

            <h3>Ajouter un diagnostic DPE</h3>
            <p className="modal-subtitle">Tous les champs sont facultatifs.</p>

            <div className="form-modal-grid">
              <label>
                Date du diagnostic
                <input
                  type="date"
                  value={dpeDate}
                  onChange={event => setDpeDate(event.target.value)}
                />
              </label>

              <label>
                Classe énergétique
                <select
                  value={dpeRating}
                  onChange={event => setDpeRating(event.target.value)}
                >
                  <option value="">Non renseignée</option>
                  {["A", "B", "C", "D", "E", "F", "G"].map(value => (
                    <option key={value} value={value}>
                      {value}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Consommation (kWh/m²/an)
                <input
                  type="number"
                  value={dpeConsumption}
                  onChange={event =>
                    setDpeConsumption(event.target.value)
                  }
                />
              </label>

              <label>
                Émissions CO₂ (kg/m²/an)
                <input
                  type="number"
                  value={dpeEmissions}
                  onChange={event => setDpeEmissions(event.target.value)}
                />
              </label>
            </div>

            <div className="modal-actions">
              <button
                className="secondary-button"
                onClick={() => setShowDpeModal(false)}
              >
                Annuler
              </button>

              <button className="primary-button" onClick={saveDpe}>
                Enregistrer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODALE TRAVAUX */}
      {showWorkModal && (
        <div className="modal-backdrop" onMouseDown={resetWork}>
          <div
            className="modal form-modal"
            onMouseDown={event => event.stopPropagation()}
          >
            <button className="close-button" onClick={resetWork}>
              ×
            </button>

            <h3>
              {editingWork ? "Modifier les travaux" : "Ajouter des travaux"}
            </h3>

            <p className="modal-subtitle">Tous les champs sont facultatifs.</p>

            <div className="form-modal-grid">
              <label>
                Date
                <input
                  type="date"
                  value={workDate}
                  onChange={event => setWorkDate(event.target.value)}
                />
              </label>

              <label>
                Description
                <input
                  value={workDescription}
                  onChange={event =>
                    setWorkDescription(event.target.value)
                  }
                  placeholder="Description des travaux"
                />
              </label>

              <label>
                Coût (€)
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={workCost}
                  onChange={event => setWorkCost(event.target.value)}
                />
              </label>

              <label>
                Facture (facultatif)
                <input
                  type="file"
                  accept=".pdf,image/*"
                  onChange={async event => {
                    const file = event.target.files?.[0];

                    if (file) {
                      try {
                        setWorkInvoice(await readFile(file));
                        setWorkInvoiceName(file.name);
                      } catch {
                        alert("Impossible de lire la facture.");
                      }
                    }
                  }}
                />
              </label>
            </div>

            <div className="modal-actions">
              <button className="secondary-button" onClick={resetWork}>
                Annuler
              </button>

              <button className="primary-button" onClick={saveWork}>
                Enregistrer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CONSULTATION DPE */}
      {viewingDpe && (
        <div
          className="modal-backdrop"
          onMouseDown={() => setViewingDpe(null)}
        >
          <div
            className="modal"
            onMouseDown={event => event.stopPropagation()}
          >
            <button
              className="close-button"
              onClick={() => setViewingDpe(null)}
            >
              ×
            </button>

            <h3>Diagnostic énergétique</h3>

            <p className="modal-subtitle">
              {viewingDpe.date
                ? new Date(
                    viewingDpe.date + "T12:00:00"
                  ).toLocaleDateString("fr-FR")
                : "Date non renseignée"}
            </p>

            <div className="dpe-detail-list">
              <p>
                <strong>Classe énergétique :</strong>{" "}
                {viewingDpe.rating || "Non renseignée"}
              </p>

              <p>
                <strong>Consommation :</strong>{" "}
                {viewingDpe.consumption
                  ? `${viewingDpe.consumption} kWh/m²/an`
                  : "Non renseignée"}
              </p>

              <p>
                <strong>Émissions CO₂ :</strong>{" "}
                {viewingDpe.emissions
                  ? `${viewingDpe.emissions} kg CO₂/m²/an`
                  : "Non renseignées"}
              </p>
            </div>

            <div className="modal-actions">
              <button
                className="secondary-button"
                onClick={() => setViewingDpe(null)}
              >
                Fermer
              </button>

              <button
                className="danger-button"
                onClick={() => setDpeToDelete(viewingDpe.id)}
              >
                Supprimer ce diagnostic
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CONFIRMATION SUPPRESSION DPE */}
      {dpeToDelete !== null && (
        <div
          className="modal-backdrop"
          onMouseDown={() => setDpeToDelete(null)}
        >
          <div
            className="modal"
            onMouseDown={event => event.stopPropagation()}
          >
            <h3>Supprimer ce diagnostic ?</h3>

            <p className="modal-subtitle">
              Cette suppression est définitive. Les autres diagnostics seront
              conservés.
            </p>

            <div className="modal-actions">
              <button
                className="secondary-button"
                onClick={() => setDpeToDelete(null)}
              >
                Annuler
              </button>

              <button
                className="danger-button"
                onClick={() => deleteDpe(dpeToDelete)}
              >
                Supprimer
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
