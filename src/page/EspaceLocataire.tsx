
import { useEffect, useMemo, useState } from "react";
import type { Property, Tenant } from "../types";

type QuittanceRecord = {
  id: number;
  ownerId: number;
  propertyId: number;
  tenantId: number;
  tenantName: string;
  tenantAddress?: string;
  propertyName?: string;
  propertyAddress?: string;
  ownerName?: string;
  ownerAddress?: string;
  issuePlace?: string;
  period: string;
  rent: number;
  charges: number;
  extraLabel: string;
  extraAmount: number;
  paymentDate: string;
  issueDate: string;
  total: number;
  signature?: string;
};

type Props = {
  tenants: Tenant[];
  properties: Property[];
  ownerId: number;
  onSaveTenant: (tenant: Tenant) => void;
};

const STORAGE_KEY = "sl-quittances";

const colors = {
  navy: "#20345f",
  blue: "#347fda",
  pale: "#f3f7fd",
  border: "#e3eaf3",
  text: "#344563",
  muted: "#8492a8",
  green: "#239b70",
  purple: "#8558c9",
};

const inputStyle: React.CSSProperties = {
  width: "100%",
  minWidth: 0,
  boxSizing: "border-box",
  padding: "12px 14px",
  border: `1px solid ${colors.border}`,
  borderRadius: 10,
  fontSize: 14,
  color: colors.navy,
  background: "#fff",
  outline: "none",
};

const labelStyle: React.CSSProperties = {
  display: "block",
  marginBottom: 7,
  color: colors.text,
  fontSize: 13,
  fontWeight: 600,
};

const primaryButton: React.CSSProperties = {
  border: 0,
  borderRadius: 10,
  padding: "12px 17px",
  background: colors.blue,
  color: "#fff",
  fontSize: 14,
  fontWeight: 600,
  cursor: "pointer",
};

const secondaryButton: React.CSSProperties = {
  border: `1px solid ${colors.border}`,
  borderRadius: 10,
  padding: "11px 16px",
  background: "#fff",
  color: colors.text,
  fontSize: 13,
  fontWeight: 600,
  cursor: "pointer",
};

function readQuittances(): QuittanceRecord[] {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
  } catch {
    return [];
  }
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div style={{ minWidth: 0 }}>
      <label style={labelStyle}>{label}</label>
      {children}
    </div>
  );
}

function formatDate(value: string) {
  if (!value) return "Non renseignée";

  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleDateString("fr-FR");
}

function formatMonth(value: string) {
  if (!value) return value;
  const [year, month] = value.split("-").map(Number);

  return new Date(year, month - 1, 1).toLocaleDateString("fr-FR", {
    month: "long",
    year: "numeric",
  });
}

function euros(value: number) {
  return Number(value || 0).toLocaleString("fr-FR", {
    style: "currency",
    currency: "EUR",
  });
}

function escapeHtml(value: string) {
  return String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function getDurationSinceEntry(entryDate: string) {
  if (!entryDate) return "";

  const start = new Date(`${entryDate}T00:00:00`);
  const today = new Date();

  if (Number.isNaN(start.getTime()) || start > today) return "";

  let months =
    (today.getFullYear() - start.getFullYear()) * 12 +
    today.getMonth() -
    start.getMonth();

  if (today.getDate() < start.getDate()) months--;

  months = Math.max(0, months);

  const years = Math.floor(months / 12);
  const remainingMonths = months % 12;

  if (years === 0 && remainingMonths === 0) {
    return "Depuis moins d'un mois";
  }

  const parts: string[] = [];

  if (years > 0) parts.push(`${years} an${years > 1 ? "s" : ""}`);
  if (remainingMonths > 0) parts.push(`${remainingMonths} mois`);

  return `Depuis ${parts.join(" et ")}`;
}

/* Même modèle A4 compact que dans QuittanceLoyer.tsx */
function printQuittance(record: QuittanceRecord) {
  const [year, month] = record.period.split("-").map(Number);
  const lastDay = new Date(year, month, 0).getDate();

  const start = `01/${String(month).padStart(2, "0")}/${year}`;
  const end = `${String(lastDay).padStart(2, "0")}/${String(month).padStart(2, "0")}/${year}`;

  const popup = window.open("", "_blank");

  if (!popup) {
    alert("Autorisez les fenêtres pop-up pour imprimer la quittance.");
    return;
  }

  const ownerName = escapeHtml(record.ownerName || "");
  const ownerAddress = escapeHtml(record.ownerAddress || "").replace(/\n/g, "<br>");
  const tenantName = escapeHtml(record.tenantName || "");
  const tenantAddress = escapeHtml(record.tenantAddress || "").replace(/\n/g, "<br>");
  const propertyName = escapeHtml(record.propertyName || "");
  const propertyAddress = escapeHtml(record.propertyAddress || "").replace(/\n/g, "<br>");
  const issuePlace = escapeHtml(record.issuePlace || "");

  const signature = record.signature
    ? `<img class="signature-image" src="${record.signature}" alt="Signature du bailleur" />`
    : "";

  const extraLine = record.extraAmount > 0
    ? `
      <div class="extra">
        <span>${escapeHtml(record.extraLabel || "Autre montant")}</span>
        <strong>${euros(record.extraAmount)}</strong>
        <small>Montant complémentaire distinct du loyer et des charges.</small>
      </div>
    `
    : "";

  const html = `
    <!DOCTYPE html>
    <html lang="fr">
    <head>
      <meta charset="UTF-8" />
      <title>Quittance de loyer - ${tenantName}</title>
      <style>
        @page {
          size: A4;
          margin: 0;
        }

        * {
          box-sizing: border-box;
        }

        html, body {
          margin: 0;
          padding: 0;
          width: 210mm;
          min-height: 297mm;
          background: #fff;
          color: #20345f;
          font-family: Arial, Helvetica, sans-serif;
          -webkit-print-color-adjust: exact;
          print-color-adjust: exact;
        }

        body {
          padding: 13mm 16mm 12mm;
          font-size: 11px;
          line-height: 1.4;
        }

        .document {
          width: 100%;
          height: 271mm;
          position: relative;
        }

        .topline {
          height: 4px;
          width: 100%;
          background: #347fda;
          border-radius: 3px;
          margin-bottom: 15px;
        }

        .eyebrow {
          color: #347fda;
          font-size: 9px;
          font-weight: bold;
          letter-spacing: 2px;
          text-transform: uppercase;
        }

        h1 {
          font-size: 25px;
          line-height: 1.15;
          margin: 6px 0 5px;
          color: #20345f;
          letter-spacing: -0.5px;
        }

        .period {
          font-size: 11px;
          color: #8492a8;
        }

        .header {
          padding-bottom: 15px;
          border-bottom: 1px solid #dfe7f1;
        }

        .parties {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 25px;
          margin-top: 21px;
        }

        .party {
          background: #f7f9fc;
          border: 1px solid #e5ebf3;
          border-radius: 8px;
          padding: 13px 15px;
          min-height: 82px;
        }

        .party-title {
          font-size: 9px;
          color: #347fda;
          font-weight: bold;
          letter-spacing: 1px;
          margin-bottom: 8px;
        }

        .party-name {
          font-size: 12px;
          font-weight: bold;
          margin-bottom: 4px;
          color: #20345f;
        }

        .party-address {
          color: #59677d;
          line-height: 1.45;
        }

        .property {
          margin-top: 15px;
          padding: 12px 15px;
          border-left: 3px solid #347fda;
          background: #f1f6fc;
          border-radius: 4px;
        }

        .property-title {
          font-size: 9px;
          font-weight: bold;
          color: #347fda;
          letter-spacing: 1px;
          margin-bottom: 5px;
        }

        .property-name {
          font-weight: bold;
          margin-bottom: 3px;
        }

        .intro {
          margin: 19px 0 15px;
          line-height: 1.55;
          color: #34445e;
        }

        table {
          width: 100%;
          border-collapse: collapse;
          margin-top: 10px;
        }

        td {
          padding: 10px 11px;
          border-bottom: 1px solid #e5ebf3;
        }

        td:last-child {
          text-align: right;
          font-weight: bold;
          white-space: nowrap;
        }

        .total {
          display: flex;
          justify-content: space-between;
          align-items: center;
          background: #edf4fc;
          border: 1px solid #dce8f7;
          border-radius: 8px;
          padding: 14px 16px;
          margin-top: 14px;
        }

        .total-label {
          font-size: 11px;
          font-weight: bold;
          letter-spacing: 0.4px;
        }

        .total-value {
          font-size: 21px;
          font-weight: bold;
          color: #347fda;
        }

        .words {
          margin-top: 10px;
          color: #59677d;
          font-size: 10px;
        }

        .extra {
          margin-top: 12px;
          padding: 10px 12px;
          border: 1px solid #e5ebf3;
          border-radius: 7px;
        }

        .extra strong {
          float: right;
        }

        .extra small {
          display: block;
          clear: both;
          padding-top: 5px;
          color: #8492a8;
          font-size: 9px;
        }

        .payment {
          margin-top: 18px;
          display: flex;
          justify-content: space-between;
          gap: 15px;
        }

        .payment div {
          flex: 1;
          padding: 10px 12px;
          background: #f7f9fc;
          border-radius: 7px;
        }

        .payment-label {
          color: #8492a8;
          font-size: 9px;
          margin-bottom: 4px;
        }

        .payment-value {
          font-weight: bold;
        }

        .signature-area {
          margin-top: 22px;
          width: 230px;
          text-align: left;
        }

        .signature-title {
          font-weight: bold;
          color: #20345f;
          margin-bottom: 3px;
        }

        .signature-image {
          display: block;
          width: 175px;
          height: 65px;
          object-fit: contain;
          object-position: left center;
          margin: 0;
        }

        .signature-name {
          font-weight: bold;
          margin-top: 0;
          color: #20345f;
        }

        .footer {
          position: absolute;
          bottom: 0;
          left: 0;
          right: 0;
          padding-top: 9px;
          border-top: 1px solid #e5ebf3;
          color: #8492a8;
          font-size: 8px;
          text-align: center;
        }

        @media screen {
          body {
            margin: 20px auto;
            box-shadow: 0 2px 18px rgba(32,52,95,0.12);
          }
        }

        @media print {
          html, body {
            width: 210mm;
            height: 297mm;
            overflow: hidden;
          }

          body {
            margin: 0;
          }
        }
      </style>
    </head>
    <body>
      <div class="document">
        <div class="header">
          <div class="topline"></div>
          <div class="eyebrow">Document locatif</div>
          <h1>QUITTANCE DE LOYER</h1>
          <div class="period">Période : ${escapeHtml(formatMonth(record.period))}</div>
        </div>

        <div class="parties">
          <div class="party">
            <div class="party-title">BAILLEUR</div>
            <div class="party-name">${ownerName}</div>
            <div class="party-address">${ownerAddress}</div>
          </div>

          <div class="party">
            <div class="party-title">LOCATAIRE</div>
            <div class="party-name">${tenantName}</div>
            <div class="party-address">${tenantAddress}</div>
          </div>
        </div>

        <div class="property">
          <div class="property-title">LOGEMENT LOUÉ</div>
          <div class="property-name">${propertyName}</div>
          <div>${propertyAddress}</div>
        </div>

        <p class="intro">
          Je soussigné(e), <strong>${ownerName}</strong>, reconnais avoir reçu
          de <strong>${tenantName}</strong> la somme correspondant au paiement
          intégral du loyer et des charges pour la période du
          <strong>${start}</strong> au <strong>${end}</strong>.
        </p>

        <table>
          <tbody>
            <tr>
              <td>Loyer hors charges</td>
              <td>${euros(record.rent)}</td>
            </tr>
            <tr>
              <td>Provision pour charges</td>
              <td>${euros(record.charges)}</td>
            </tr>
          </tbody>
        </table>

        <div class="total">
          <span class="total-label">TOTAL DE LA QUITTANCE</span>
          <span class="total-value">${euros(record.total)}</span>
        </div>

        <div class="words">
          Soit en toutes lettres :
          <strong>${escapeHtml(numberToWords(record.total))}</strong>.
        </div>

        ${extraLine}

        <div class="payment">
          <div>
            <div class="payment-label">PAIEMENT REÇU LE</div>
            <div class="payment-value">${formatDate(record.paymentDate)}</div>
          </div>
          <div>
            <div class="payment-label">LIEU ET DATE D'ÉMISSION</div>
            <div class="payment-value">
              Fait à ${issuePlace || "________________"}, le ${formatDate(record.issueDate)}
            </div>
          </div>
        </div>

        <div class="signature-area">
          <div class="signature-title">Signature du bailleur</div>
          ${signature}
          <div class="signature-name">${ownerName}</div>
        </div>

        <div class="footer">
          Document établi pour attester du paiement intégral du loyer et des charges pour la période indiquée.
        </div>
      </div>

      <script>
        window.onload = function () {
          setTimeout(function () {
            window.focus();
            window.print();
          }, 350);
        };
      </script>
    </body>
    </html>
  `;

  popup.document.open();
  popup.document.write(html);
  popup.document.close();
}

function numberToWords(number: number): string {
  const units = [
    "zéro", "un", "deux", "trois", "quatre", "cinq", "six",
    "sept", "huit", "neuf", "dix", "onze", "douze", "treize",
    "quatorze", "quinze", "seize", "dix-sept", "dix-huit", "dix-neuf",
  ];

  function belowHundred(n: number): string {
    if (n < 20) return units[n];

    if (n < 70) {
      const tens = ["", "", "vingt", "trente", "quarante", "cinquante", "soixante"];
      const ten = Math.floor(n / 10);
      const unit = n % 10;
      if (unit === 0) return tens[ten];
      if (unit === 1) return `${tens[ten]} et un`;
      return `${tens[ten]}-${units[unit]}`;
    }

    if (n < 80) {
      if (n === 71) return "soixante et onze";
      return `soixante-${belowHundred(n - 60)}`;
    }

    if (n === 80) return "quatre-vingts";
    return `quatre-vingt-${belowHundred(n - 80)}`;
  }

  function belowThousand(n: number): string {
    if (n < 100) return belowHundred(n);

    const hundreds = Math.floor(n / 100);
    const rest = n % 100;
    const prefix = hundreds === 1 ? "cent" : `${units[hundreds]} cent`;

    if (rest === 0) return prefix + (hundreds > 1 ? "s" : "");
    return `${prefix} ${belowHundred(rest)}`;
  }

  function convert(n: number): string {
    if (n < 1000) return belowThousand(n);

    if (n < 1000000) {
      const thousands = Math.floor(n / 1000);
      const rest = n % 1000;
      const prefix = thousands === 1 ? "mille" : `${belowThousand(thousands)} mille`;
      return prefix + (rest ? ` ${belowThousand(rest)}` : "");
    }

    const millions = Math.floor(n / 1000000);
    const rest = n % 1000000;
    return `${belowThousand(millions)} million${millions > 1 ? "s" : ""}` +
      (rest ? ` ${convert(rest)}` : "");
  }

  const safe = Math.max(0, Math.round(number * 100) / 100);
  const whole = Math.floor(safe);
  const cents = Math.round((safe - whole) * 100);

  return `${convert(whole)} euro${whole > 1 ? "s" : ""}` +
    (cents ? ` et ${convert(cents)} centime${cents > 1 ? "s" : ""}` : "");
}

export default function EspaceLocataire({
  tenants,
  properties,
  ownerId,
  onSaveTenant,
}: Props) {
  const [search, setSearch] = useState("");
  const [selectedTenantId, setSelectedTenantId] = useState<number | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [propertyId, setPropertyId] = useState("");
  const [postalAddress, setPostalAddress] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [entryDate, setEntryDate] = useState("");

  const [departureOpen, setDepartureOpen] = useState(false);
  const [departureDate, setDepartureDate] = useState("");
  const [quittances, setQuittances] = useState<QuittanceRecord[]>(readQuittances);

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [selectedTenantId, formOpen]);

  useEffect(() => {
    const refresh = () => setQuittances(readQuittances());
    window.addEventListener("focus", refresh);
    return () => window.removeEventListener("focus", refresh);
  }, []);

  const ownerProperties = properties.filter(
    (property) => property.ownerId === ownerId
  );

  const visibleTenants = useMemo(() => {
    const query = search.trim().toLowerCase();

    return tenants
      .filter((tenant) => tenant.ownerId === ownerId)
      .filter((tenant) => {
        if (!query) return true;

        const property = properties.find(
          (item) => item.id === tenant.propertyId
        );

        return [
          tenant.firstName,
          tenant.lastName,
          tenant.email,
          tenant.phone,
          property?.name,
          property?.address,
        ]
          .join(" ")
          .toLowerCase()
          .includes(query);
      })
      .sort((a, b) => {
        if (a.status !== b.status) {
          return a.status === "active" ? -1 : 1;
        }
        return a.lastName.localeCompare(b.lastName, "fr");
      });
  }, [tenants, properties, ownerId, search]);

  const selectedTenant = tenants.find(
    (tenant) => tenant.id === selectedTenantId
  );

  const activeCount = tenants.filter(
    (tenant) => tenant.ownerId === ownerId && tenant.status === "active"
  ).length;

  const formerCount = tenants.filter(
    (tenant) => tenant.ownerId === ownerId && tenant.status === "former"
  ).length;

  const tenantQuittances = selectedTenant
    ? quittances
        .filter(
          (record) =>
            record.ownerId === ownerId &&
            record.tenantId === selectedTenant.id
        )
        .sort((a, b) => b.period.localeCompare(a.period))
    : [];

  function deleteQuittance(record: QuittanceRecord) {
    const confirmed = window.confirm(
      `Supprimer définitivement la quittance de ${formatMonth(record.period)} (${euros(record.total)}) ?`
    );

    if (!confirmed) return;

    const updated = quittances.filter((item) => item.id !== record.id);

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      setQuittances(updated);
    } catch {
      alert("Impossible de supprimer cette quittance du stockage.");
    }
  }

  function resetForm() {
    setEditingId(null);
    setFirstName("");
    setLastName("");
    setPropertyId("");
    setPostalAddress("");
    setPhone("");
    setEmail("");
    setEntryDate("");
  }

  function openNewTenant() {
    resetForm();
    setSelectedTenantId(null);
    setFormOpen(true);
  }

  function openEditTenant(tenant: Tenant) {
    setEditingId(tenant.id);
    setFirstName(tenant.firstName);
    setLastName(tenant.lastName);
    setPropertyId(String(tenant.propertyId));
    setPostalAddress(tenant.postalAddress || "");
    setPhone(tenant.phone || "");
    setEmail(tenant.email || "");
    setEntryDate(tenant.entryDate || "");
    setFormOpen(true);
  }

  function saveTenant(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!firstName.trim() || !lastName.trim() || !propertyId || !entryDate) {
      alert("Merci de renseigner le prénom, le nom, le logement et la date d'entrée.");
      return;
    }

    const existingTenant = tenants.find(
      (tenant) => tenant.id === editingId
    );

    const tenant: Tenant = {
      id: editingId ?? Date.now(),
      ownerId,
      propertyId: Number(propertyId),
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      postalAddress: postalAddress.trim(),
      phone: phone.trim(),
      email: email.trim(),
      entryDate,
      exitDate: existingTenant?.exitDate || "",
      status: existingTenant?.status ?? "active",
    };

    onSaveTenant(tenant);
    setFormOpen(false);
    setSelectedTenantId(tenant.id);
    resetForm();
  }

  function backToList() {
    setSelectedTenantId(null);
    setFormOpen(false);
    setDepartureOpen(false);
    resetForm();
  }

  function declareDeparture() {
    if (!selectedTenant || !departureDate) {
      alert("Merci de renseigner la date de départ.");
      return;
    }

    if (selectedTenant.entryDate && departureDate < selectedTenant.entryDate) {
      alert("La date de départ ne peut pas être antérieure à la date d'entrée.");
      return;
    }

    onSaveTenant({
      ...selectedTenant,
      status: "former",
      exitDate: departureDate,
    });

    setDepartureOpen(false);
    setDepartureDate("");
  }

  const selectedProperty = selectedTenant
    ? properties.find((property) => property.id === selectedTenant.propertyId)
    : undefined;

  const cardStyle: React.CSSProperties = {
    background: "#fff",
    border: `1px solid ${colors.border}`,
    borderRadius: 16,
    padding: 22,
    boxShadow: "0 5px 20px rgba(32,52,95,0.045)",
  };

  return (
    <main
      className="tenant-page"
      style={{
        width: "100%",
        maxWidth: 1100,
        margin: "0 auto",
        padding: "20px 22px 40px",
        boxSizing: "border-box",
        minHeight: "60vh",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 16,
          flexWrap: "wrap",
          marginBottom: 22,
        }}
      >
        <div>
          <div
            style={{
              color: colors.blue,
              fontSize: 12,
              fontWeight: 700,
              letterSpacing: 1.1,
              textTransform: "uppercase",
              marginBottom: 7,
            }}
          >
            Gestion locative
          </div>

          <h1 style={{ color: colors.navy, fontSize: 27, margin: 0, fontWeight: 750 }}>
            Espace locataire
          </h1>

          <p style={{ color: colors.muted, margin: "7px 0 0", fontSize: 14 }}>
            Retrouvez les informations et l'historique de vos locataires.
          </p>
        </div>

        {!formOpen && !selectedTenant && (
          <button style={primaryButton} onClick={openNewTenant}>
            + Ajouter un locataire
          </button>
        )}
      </div>

      {!formOpen && !selectedTenant && (
        <>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
              gap: 14,
              marginBottom: 20,
            }}
          >
            {[
              { label: "Tous les locataires", value: activeCount + formerCount, color: colors.navy },
              { label: "Locataires actuels", value: activeCount, color: colors.green },
              { label: "Anciens locataires", value: formerCount, color: colors.purple },
            ].map((item) => (
              <div key={item.label} style={cardStyle}>
                <div style={{ color: colors.muted, fontSize: 13 }}>{item.label}</div>
                <div style={{ color: item.color, fontSize: 29, fontWeight: 750, marginTop: 7 }}>
                  {item.value}
                </div>
              </div>
            ))}
          </div>

          <section style={cardStyle}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 15,
                flexWrap: "wrap",
                marginBottom: 18,
              }}
            >
              <div>
                <h2 style={{ color: colors.navy, fontSize: 18, margin: 0 }}>
                  Mes locataires
                </h2>
                <p style={{ color: colors.muted, fontSize: 13, margin: "5px 0 0" }}>
                  Sélectionnez un locataire pour consulter sa fiche.
                </p>
              </div>

              <div style={{ width: "min(100%, 290px)" }}>
                <input
                  style={inputStyle}
                  placeholder="Rechercher un locataire..."
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                />
              </div>
            </div>

            {visibleTenants.length === 0 ? (
              <div style={{ textAlign: "center", padding: "35px 15px", background: colors.pale, borderRadius: 13 }}>
                <div style={{ fontSize: 34, marginBottom: 10 }}>👤</div>
                <h3 style={{ color: colors.navy, margin: "0 0 7px" }}>
                  {search ? "Aucun résultat" : "Aucun locataire enregistré"}
                </h3>
                <p style={{ color: colors.muted, fontSize: 13, margin: 0 }}>
                  {search
                    ? "Essayez avec un autre nom ou une autre adresse."
                    : "Ajoutez votre premier locataire avec le bouton en haut de la page."}
                </p>
              </div>
            ) : (
              <div style={{ display: "grid", gap: 10 }}>
                {visibleTenants.map((tenant) => {
                  const property = properties.find(
                    (item) => item.id === tenant.propertyId
                  );

                  return (
                    <button
                      key={tenant.id}
                      type="button"
                      onClick={() => setSelectedTenantId(tenant.id)}
                      style={{
                        width: "100%",
                        display: "flex",
                        alignItems: "center",
                        gap: 14,
                        padding: "14px 16px",
                        border: `1px solid ${colors.border}`,
                        borderRadius: 12,
                        background: "#fff",
                        textAlign: "left",
                        cursor: "pointer",
                      }}
                    >
                      <div
                        style={{
                          width: 43,
                          height: 43,
                          flexShrink: 0,
                          borderRadius: 13,
                          display: "grid",
                          placeItems: "center",
                          background: tenant.status === "active" ? "#edf5ff" : "#f4efff",
                          color: tenant.status === "active" ? colors.blue : colors.purple,
                          fontWeight: 750,
                          fontSize: 15,
                        }}
                      >
                        {(tenant.firstName[0] || "").toUpperCase()}
                        {(tenant.lastName[0] || "").toUpperCase()}
                      </div>

                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ color: colors.navy, fontWeight: 700, fontSize: 14 }}>
                          {tenant.firstName} {tenant.lastName}
                        </div>
                        <div style={{ color: colors.muted, fontSize: 12, marginTop: 5 }}>
                          {property?.name || "Logement non disponible"}
                          {property?.address ? ` · ${property.address}` : ""}
                        </div>
                      </div>

                      <div style={{ flexShrink: 0, display: "flex", flexDirection: "column", alignItems: "center", gap: 5 }}>
                        <span
                          style={{
                            borderRadius: 20,
                            padding: "6px 10px",
                            fontSize: 11,
                            fontWeight: 700,
                            background: tenant.status === "active" ? "#e9f8f1" : "#f2edfc",
                            color: tenant.status === "active" ? colors.green : colors.purple,
                          }}
                        >
                          {tenant.status === "active" ? "Actuel" : "Ancien"}
                        </span>

                        {tenant.status === "active" && (
                          <span style={{ color: colors.muted, fontSize: 10, whiteSpace: "nowrap" }}>
                            {getDurationSinceEntry(tenant.entryDate)}
                          </span>
                        )}
                      </div>

                      <span style={{ color: colors.muted, fontSize: 19 }}>›</span>
                    </button>
                  );
                })}
              </div>
            )}
          </section>
        </>
      )}

      {formOpen && (
        <section style={cardStyle}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, marginBottom: 20 }}>
            <div>
              <h2 style={{ color: colors.navy, fontSize: 20, margin: 0 }}>
                {editingId ? "Modifier le locataire" : "Nouveau locataire"}
              </h2>
              <p style={{ color: colors.muted, fontSize: 13, margin: "6px 0 0" }}>
                Renseignez les informations du locataire.
              </p>
            </div>

            <button type="button" style={secondaryButton} onClick={backToList}>
              Retour
            </button>
          </div>

          <form onSubmit={saveTenant}>
            <h3 style={{ color: colors.navy, fontSize: 15, margin: "0 0 15px" }}>
              Identité
            </h3>

            <div style={formGrid}>
              <Field label="Prénom *">
                <input style={inputStyle} value={firstName} onChange={(event) => setFirstName(event.target.value)} required />
              </Field>

              <Field label="Nom *">
                <input style={inputStyle} value={lastName} onChange={(event) => setLastName(event.target.value)} required />
              </Field>

              <Field label="Téléphone">
                <input style={inputStyle} type="tel" value={phone} onChange={(event) => setPhone(event.target.value)} />
              </Field>

              <Field label="Adresse e-mail">
                <input style={inputStyle} type="email" value={email} onChange={(event) => setEmail(event.target.value)} />
              </Field>
            </div>

            <hr style={separator} />

            <h3 style={{ color: colors.navy, fontSize: 15, margin: "0 0 15px" }}>
              Adresse postale du locataire
            </h3>

            <Field label="Adresse complète">
              <textarea
                style={{ ...inputStyle, minHeight: 75, resize: "vertical", fontFamily: "inherit" }}
                value={postalAddress}
                onChange={(event) => setPostalAddress(event.target.value)}
                placeholder="Numéro, rue, code postal, ville..."
              />
            </Field>

            <hr style={separator} />

            <h3 style={{ color: colors.navy, fontSize: 15, margin: "0 0 15px" }}>
              Location
            </h3>

            <div style={formGrid}>
              <Field label="Logement concerné *">
                <select style={inputStyle} value={propertyId} onChange={(event) => setPropertyId(event.target.value)} required>
                  <option value="">Choisir un logement</option>
                  {ownerProperties.map((property) => (
                    <option key={property.id} value={property.id}>
                      {property.name}{property.address ? ` — ${property.address}` : ""}
                    </option>
                  ))}
                </select>
              </Field>

              <Field label="Date d'entrée *">
                <input style={inputStyle} type="date" value={entryDate} onChange={(event) => setEntryDate(event.target.value)} required />
              </Field>
            </div>

            <div style={formActions}>
              <button type="button" style={secondaryButton} onClick={backToList}>
                Annuler
              </button>
              <button type="submit" style={primaryButton}>
                Enregistrer le locataire
              </button>
            </div>
          </form>
        </section>
      )}

      {selectedTenant && !formOpen && (
        <section style={{ display: "grid", gap: 14 }}>
          <div>
            <button style={{ ...secondaryButton, padding: "9px 13px", marginBottom: 12 }} onClick={backToList}>
              ← Retour aux locataires
            </button>

            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 15, flexWrap: "wrap" }}>
              <div>
                <h2 style={{ color: colors.navy, fontSize: 24, margin: 0 }}>
                  {selectedTenant.firstName} {selectedTenant.lastName}
                </h2>
                <p style={{ color: colors.muted, fontSize: 13, margin: "6px 0 0" }}>
                  Fiche individuelle du locataire
                </p>
              </div>

              <div style={{ display: "flex", gap: 9, flexWrap: "wrap" }}>
                {selectedTenant.status === "active" && (
                  <button
                    style={{ ...secondaryButton, color: colors.purple, borderColor: "#ded2f3" }}
                    onClick={() => {
                      setDepartureDate(new Date().toISOString().slice(0, 10));
                      setDepartureOpen((open) => !open);
                    }}
                  >
                    Déclarer le départ
                  </button>
                )}

                <button style={primaryButton} onClick={() => openEditTenant(selectedTenant)}>
                  Modifier la fiche
                </button>
              </div>
            </div>
          </div>

          {departureOpen && selectedTenant.status === "active" && (
            <div style={{ ...cardStyle, background: "#faf8ff", borderColor: "#e5dcf5" }}>
              <h3 style={{ color: colors.navy, fontSize: 16, margin: "0 0 8px" }}>
                Départ du locataire
              </h3>

              <p style={{ color: colors.muted, fontSize: 13, margin: "0 0 15px", lineHeight: 1.6 }}>
                Indiquez la date à laquelle le locataire a quitté le logement.
                Sa fiche et son historique seront conservés.
              </p>

              <div style={{ display: "flex", gap: 12, alignItems: "flex-end", flexWrap: "wrap" }}>
                <div style={{ width: "min(100%, 250px)" }}>
                  <Field label="Date de départ *">
                    <input
                      style={inputStyle}
                      type="date"
                      value={departureDate}
                      min={selectedTenant.entryDate || undefined}
                      onChange={(event) => setDepartureDate(event.target.value)}
                      required
                    />
                  </Field>
                </div>

                <button type="button" style={primaryButton} onClick={declareDeparture}>
                  Confirmer le départ
                </button>

                <button type="button" style={secondaryButton} onClick={() => setDepartureOpen(false)}>
                  Annuler
                </button>
              </div>
            </div>
          )}

          <div style={cardStyle}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, marginBottom: 16 }}>
              <h3 style={{ color: colors.navy, fontSize: 16, margin: 0 }}>
                Informations personnelles
              </h3>

              <span
                style={{
                  borderRadius: 20,
                  padding: "7px 11px",
                  fontSize: 11,
                  fontWeight: 700,
                  background: selectedTenant.status === "active" ? "#e9f8f1" : "#f2edfc",
                  color: selectedTenant.status === "active" ? colors.green : colors.purple,
                }}
              >
                {selectedTenant.status === "active" ? "Locataire actuel" : "Ancien locataire"}
              </span>
            </div>

            {selectedTenant.status === "active" && (
              <p style={{ color: colors.muted, fontSize: 12, margin: "-8px 0 16px" }}>
                {getDurationSinceEntry(selectedTenant.entryDate)}
              </p>
            )}

            <div style={formGrid}>
              <div>
                <div style={labelStyle}>Téléphone</div>
                <div style={{ color: colors.text }}>{selectedTenant.phone || "Non renseigné"}</div>
              </div>

              <div>
                <div style={labelStyle}>Adresse e-mail</div>
                <div style={{ color: colors.text }}>{selectedTenant.email || "Non renseignée"}</div>
              </div>

              <div style={{ gridColumn: "1 / -1" }}>
                <div style={labelStyle}>Adresse postale</div>
                <div style={{ color: colors.text, whiteSpace: "pre-line" }}>
                  {selectedTenant.postalAddress || "Non renseignée"}
                </div>
              </div>
            </div>
          </div>

          <div style={cardStyle}>
            <h3 style={{ color: colors.navy, fontSize: 16, margin: "0 0 16px" }}>
              Informations sur la location
            </h3>

            <div style={formGrid}>
              <div>
                <div style={labelStyle}>Logement</div>
                <div style={{ color: colors.text, fontWeight: 600 }}>
                  {selectedProperty?.name || "Logement non disponible"}
                </div>
              </div>

              <div>
                <div style={labelStyle}>Adresse du logement</div>
                <div style={{ color: colors.text }}>
                  {selectedProperty?.address || "Non renseignée"}
                </div>
              </div>

              <div>
                <div style={labelStyle}>Date d'entrée</div>
                <div style={{ color: colors.text }}>{formatDate(selectedTenant.entryDate)}</div>
              </div>

              {selectedTenant.status === "former" && (
                <div>
                  <div style={labelStyle}>Date de départ</div>
                  <div style={{ color: colors.text }}>{formatDate(selectedTenant.exitDate)}</div>
                </div>
              )}
            </div>
          </div>

          <div style={cardStyle}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap", marginBottom: 14 }}>
              <h3 style={{ color: colors.navy, fontSize: 16, margin: 0 }}>
                Historique des quittances
              </h3>
              <span style={{ color: colors.muted, fontSize: 12 }}>
                {tenantQuittances.length} document{tenantQuittances.length > 1 ? "s" : ""}
              </span>
            </div>

            {tenantQuittances.length === 0 ? (
              <div style={{ padding: "22px 15px", background: colors.pale, borderRadius: 12, textAlign: "center" }}>
                <p style={{ color: colors.text, fontWeight: 600, margin: "0 0 6px" }}>
                  Aucune quittance enregistrée
                </p>
                <p style={{ color: colors.muted, fontSize: 13, margin: 0 }}>
                  Les quittances créées pour ce locataire apparaîtront ici.
                </p>
              </div>
            ) : (
              <div style={{ display: "grid", gap: 9 }}>
                {tenantQuittances.map((record) => (
                  <div
                    key={record.id}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: 12,
                      flexWrap: "wrap",
                      padding: 13,
                      border: `1px solid ${colors.border}`,
                      borderRadius: 11,
                    }}
                  >
                    <div style={{ flex: 1, minWidth: 180 }}>
                      <strong style={{ color: colors.navy, textTransform: "capitalize" }}>
                        {formatMonth(record.period)}
                      </strong>
                      <div style={{ color: colors.muted, fontSize: 12, marginTop: 5 }}>
                        {record.propertyName || selectedProperty?.name || "Logement"} · {euros(record.total)}
                      </div>
                      <div style={{ color: colors.muted, fontSize: 11, marginTop: 3 }}>
                        Paiement : {formatDate(record.paymentDate)}
                      </div>
                    </div>

                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <button
                        type="button"
                        style={secondaryButton}
                        onClick={() => printQuittance(record)}
                      >
                        Réimprimer / PDF
                      </button>

                      <button
                        type="button"
                        title="Supprimer cette quittance"
                        aria-label="Supprimer cette quittance"
                        onClick={() => deleteQuittance(record)}
                        style={{
                          width: 42,
                          height: 42,
                          display: "grid",
                          placeItems: "center",
                          border: "1px solid #f0dada",
                          borderRadius: 10,
                          background: "#fff7f7",
                          color: "#c34d4d",
                          cursor: "pointer",
                          fontSize: 19,
                        }}
                      >
                        <svg
                          width="18"
                          height="18"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.8"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden="true"
                        >
                          <path d="M3 6h18" />
                          <path d="M8 6V4h8v2" />
                          <path d="m19 6-1 14H6L5 6" />
                          <path d="M10 11v5M14 11v5" />
                        </svg>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      )}
    </main>
  );
}

const formGrid: React.CSSProperties = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
  gap: 16,
};

const separator: React.CSSProperties = {
  border: 0,
  borderTop: `1px solid ${colors.border}`,
  margin: "22px 0",
};

const formActions: React.CSSProperties = {
  display: "flex",
  justifyContent: "flex-end",
  gap: 10,
  flexWrap: "wrap",
  marginTop: 26,
  paddingTop: 20,
  borderTop: `1px solid ${colors.border}`,
};
