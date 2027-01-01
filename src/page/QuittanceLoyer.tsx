
import { useEffect, useRef, useState } from "react";
import type { Owner, Property, Details, Tenant } from "../types";

type QuittanceRecord = {
  id: number;
  ownerId: number;
  propertyId: number;
  tenantId: number;
  tenantName: string;
  tenantAddress: string;
  propertyName: string;
  propertyAddress: string;
  ownerName: string;
  ownerAddress: string;
  issuePlace: string;
  period: string;
  rent: number;
  charges: number;
  extraLabel: string;
  extraAmount: number;
  paymentDate: string;
  issueDate: string;
  total: number;
  signature: string;
};

type Props = {
  owner: Owner;
  properties: Property[];
  initialProperty: Property;
  getDetails: (id: number) => Details;
  tenants: Tenant[];
};

const STORAGE_KEY = "sl-quittances";
const SIGNATURE_KEY = "sl-quittance-signature";
const SETTINGS_KEY = "sl-quittance-settings";

const blue = "#20345f";
const accent = "#347fda";
const border = "#e3eaf3";
const muted = "#8492a8";

const inputStyle: React.CSSProperties = {
  width: "100%",
  boxSizing: "border-box",
  padding: "11px 13px",
  border: `1px solid ${border}`,
  borderRadius: 9,
  fontSize: 14,
  color: blue,
  background: "#fff",
};

function readRecords(): QuittanceRecord[] {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
  } catch {
    return [];
  }
}

function formatDate(value: string) {
  if (!value) return "";
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleDateString("fr-FR");
}

function euros(value: number) {
  return value.toLocaleString("fr-FR", {
    style: "currency",
    currency: "EUR",
  });
}

function monthLabel(value: string) {
  if (!value) return "";
  const [year, month] = value.split("-").map(Number);
  return new Date(year, month - 1, 1).toLocaleDateString("fr-FR", {
    month: "long",
    year: "numeric",
  });
}

function getPeriodDates(period: string) {
  const [year, month] = period.split("-").map(Number);
  if (!year || !month) return { start: "", end: "" };

  const lastDay = new Date(year, month, 0).getDate();

  return {
    start: `01/${String(month).padStart(2, "0")}/${year}`,
    end: `${String(lastDay).padStart(2, "0")}/${String(month).padStart(2, "0")}/${year}`,
  };
}

function escapeHtml(value: string) {
  return String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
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

export default function QuittanceLoyer({
  owner,
  properties,
  initialProperty,
  getDetails,
  tenants,
}: Props) {
  const ownerProperties = properties.filter(
    (item) => item.ownerId === owner.id
  );

  const [propertyId, setPropertyId] = useState(String(initialProperty.id));

  const property =
    ownerProperties.find((item) => item.id === Number(propertyId)) ||
    initialProperty;

  const details = getDetails(property.id);

  const activeTenants = tenants.filter(
    (item) =>
      item.ownerId === owner.id &&
      item.propertyId === property.id &&
      item.status === "active"
  );

  const [tenantId, setTenantId] = useState(
    String(activeTenants[0]?.id || "")
  );

  const selectedTenant = activeTenants.find(
    (item) => item.id === Number(tenantId)
  );

  const today = new Date();

  const currentPeriod = `${today.getFullYear()}-${String(
    today.getMonth() + 1
  ).padStart(2, "0")}`;

  const todayString = [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, "0"),
    String(today.getDate()).padStart(2, "0"),
  ].join("-");

  const [period, setPeriod] = useState(currentPeriod);
  const [paymentDate, setPaymentDate] = useState(todayString);
  const [issueDate, setIssueDate] = useState(todayString);

  const [rent, setRent] = useState(details.monthlyRent || "");
  const [charges, setCharges] = useState(
    String((Number(details.annualCharges) || 0) / 12)
  );

  const [addExtra, setAddExtra] = useState(false);
  const [extraLabel, setExtraLabel] = useState("Dépôt de garantie");
  const [extraAmount, setExtraAmount] = useState("");

  const [signature, setSignature] = useState(
    localStorage.getItem(SIGNATURE_KEY) || ""
  );
  const [signatureMode, setSignatureMode] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);

  const [records, setRecords] = useState<QuittanceRecord[]>(readRecords);

  const [settings, setSettings] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(SETTINGS_KEY) || "{}");
    } catch {
      return {};
    }
  });

  const [issuePlace, setIssuePlace] = useState(settings.place || "");
  const landlordAddress = owner.address || "";

  const rentValue = Math.max(0, Number(rent) || 0);
  const chargesValue = Math.max(0, Number(charges) || 0);
  const extraValue = addExtra ? Math.max(0, Number(extraAmount) || 0) : 0;

  const rentTotal = rentValue + chargesValue;
  const grandTotal = rentTotal + extraValue;

  const duplicate = records.some(
    (record) =>
      record.propertyId === property.id &&
      record.period === period
  );

  useEffect(() => {
    setRent(details.monthlyRent || "");
    setCharges(String((Number(details.annualCharges) || 0) / 12));
  }, [property.id, details.monthlyRent, details.annualCharges]);

  useEffect(() => {
    setTenantId(String(activeTenants[0]?.id || ""));
  }, [property.id]);

  useEffect(() => {
    if (!activeTenants.some((item) => item.id === Number(tenantId))) {
      setTenantId(String(activeTenants[0]?.id || ""));
    }
  }, [tenants, property.id]);

  function saveSettings() {
    const next = { ...settings, place: issuePlace };
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
    setSettings(next);
  }

  function startDrawing(event: React.PointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current;
    if (!canvas) return;

    drawing.current = true;
    canvas.setPointerCapture(event.pointerId);

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    ctx.beginPath();
    ctx.moveTo(
      (event.clientX - rect.left) * (canvas.width / rect.width),
      (event.clientY - rect.top) * (canvas.height / rect.height)
    );
  }

  function draw(event: React.PointerEvent<HTMLCanvasElement>) {
    if (!drawing.current || !canvasRef.current) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();

    ctx.lineWidth = 2.5;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = blue;

    ctx.lineTo(
      (event.clientX - rect.left) * (canvas.width / rect.width),
      (event.clientY - rect.top) * (canvas.height / rect.height)
    );
    ctx.stroke();
  }

  function stopDrawing() {
    drawing.current = false;
  }

  function clearSignature() {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (canvas && ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
  }

  function saveSignature() {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const data = canvas.toDataURL("image/png");
    setSignature(data);
    localStorage.setItem(SIGNATURE_KEY, data);
    setSignatureMode(false);
  }

  function printQuittance(record: QuittanceRecord) {
    const printWindow = window.open("", "_blank");

    if (!printWindow) {
      alert("Autorise les fenêtres pop-up pour imprimer ou exporter la quittance.");
      return;
    }

    const periodDates = getPeriodDates(record.period);
    const tenantName = escapeHtml(record.tenantName);
    const ownerName = escapeHtml(record.ownerName);
    const ownerAddressText = escapeHtml(record.ownerAddress).replace(/\n/g, "<br>");
    const tenantAddressText = escapeHtml(record.tenantAddress).replace(/\n/g, "<br>");
    const propertyName = escapeHtml(record.propertyName);
    const propertyAddress = escapeHtml(record.propertyAddress).replace(/\n/g, "<br>");
    const place = escapeHtml(record.issuePlace);

    const fileName = `Quittance de loyer - ${monthLabel(record.period)}`;

    const signatureImage = record.signature
      ? `<img class="signature-image" src="${record.signature}" alt="Signature du bailleur" />`
      : "";

    const extraLine = record.extraAmount > 0
      ? `
        <div class="extra">
          <span>${escapeHtml(record.extraLabel || "Autre montant")}</span>
          <strong>${euros(record.extraAmount)}</strong>
          <small>Montant complémentaire ajouté pour cette période.</small>
        </div>
      `
      : "";

    const html = `
      <!DOCTYPE html>
      <html lang="fr">
      <head>
        <meta charset="UTF-8" />
        <title>${escapeHtml(fileName)}</title>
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
            background: #ffffff;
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
            position: relative;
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
        </style>
      </head>
      <body>
        <div class="document">
          <div class="header">
            <div class="topline"></div>
            <div class="eyebrow">Document locatif</div>
            <h1>QUITTANCE DE LOYER</h1>
            <div class="period">Période : ${escapeHtml(monthLabel(record.period))}</div>
          </div>

          <div class="parties">
            <div class="party">
              <div class="party-title">BAILLEUR</div>
              <div class="party-name">${ownerName}</div>
              <div class="party-address">${ownerAddressText}</div>
            </div>

            <div class="party">
              <div class="party-title">LOCATAIRE</div>
              <div class="party-name">${tenantName}</div>
              <div class="party-address">${tenantAddressText}</div>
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
            <strong>${periodDates.start}</strong> au
            <strong>${periodDates.end}</strong>.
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
            <span class="total-label">TOTAL GÉNÉRAL REÇU</span>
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
                Fait à ${place || "________________"}, le ${formatDate(record.issueDate)}
              </div>
            </div>
          </div>

          <div class="signature-area">
            <div class="signature-title">Signature du bailleur</div>
            ${signatureImage}
            <div class="signature-name">${ownerName}</div>
          </div>

          <div class="footer">
            Document établi pour attester du paiement du loyer et des sommes indiquées pour la période mentionnée.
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

    printWindow.document.open();
    printWindow.document.write(html);
    printWindow.document.close();
    printWindow.document.title = fileName;
  }

  function saveQuittance(shouldPrint: boolean) {
    if (!selectedTenant) {
      alert("Sélectionnez un locataire actuel pour ce logement.");
      return;
    }

    if (!paymentDate || !issueDate || !period) {
      alert("Renseignez la période, la date de paiement et la date d'émission.");
      return;
    }

    if (rentTotal <= 0) {
      alert("Le montant du loyer et des charges doit être supérieur à zéro.");
      return;
    }

    if (addExtra && extraValue <= 0) {
      alert("Renseignez le montant supplémentaire.");
      return;
    }

    if (duplicate) {
      const proceed = window.confirm(
        "Une quittance existe déjà pour ce logement et cette période. Voulez-vous tout de même en créer une autre ?"
      );
      if (!proceed) return;
    }

    if (!landlordAddress.trim()) {
      alert("Renseignez d'abord l'adresse du propriétaire dans sa fiche.");
      return;
    }

    const record: QuittanceRecord = {
      id: Date.now(),
      ownerId: owner.id,
      propertyId: property.id,
      tenantId: selectedTenant.id,
      tenantName: `${selectedTenant.firstName} ${selectedTenant.lastName}`,
      tenantAddress: selectedTenant.postalAddress || "",
      propertyName: property.name,
      propertyAddress: property.address || "",
      ownerName: owner.name,
      ownerAddress: landlordAddress,
      issuePlace,
      period,
      rent: rentValue,
      charges: chargesValue,
      extraLabel: addExtra ? extraLabel : "",
      extraAmount: extraValue,
      paymentDate,
      issueDate,
      total: grandTotal,
      signature,
    };

    try {
      saveSettings();

      const next = [...records, record];

      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      setRecords(next);

      if (shouldPrint) {
        printQuittance(record);
      } else {
        alert("Quittance enregistrée dans l'espace locataire.");
      }
    } catch {
      alert("Impossible d'enregistrer cette quittance. Vérifie l'espace disponible.");
    }
  }

  return (
    <main style={{ maxWidth: 1050, margin: "0 auto", padding: "25px 22px 50px" }}>
      <div style={{ color: accent, fontSize: 12, fontWeight: 700, letterSpacing: 1 }}>
        GESTION LOCATIVE
      </div>

      <h1 style={{ color: blue, margin: "7px 0", fontSize: 27 }}>
        Quittance de loyer
      </h1>

      <p style={{ color: muted, margin: "0 0 24px", fontSize: 14 }}>
        Préparez, personnalisez et imprimez votre quittance.
      </p>

      <section style={cardStyle}>
        <h2 style={sectionTitle}>1. Informations de la location</h2>

        <div style={gridStyle}>
          <Field label="Logement">
            <select
              style={inputStyle}
              value={propertyId}
              onChange={(event) => setPropertyId(event.target.value)}
            >
              {ownerProperties.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
          </Field>

          <Field label="Locataire">
            <select
              style={inputStyle}
              value={tenantId}
              onChange={(event) => setTenantId(event.target.value)}
            >
              {activeTenants.length === 0 && (
                <option value="">Aucun locataire actuel</option>
              )}
              {activeTenants.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.firstName} {item.lastName}
                </option>
              ))}
            </select>
          </Field>

          <Field label="Mois et année">
            <input
              style={inputStyle}
              type="month"
              value={period}
              onChange={(event) => setPeriod(event.target.value)}
            />
          </Field>

          <Field label="Date réelle du paiement">
            <input
              style={inputStyle}
              type="date"
              value={paymentDate}
              onChange={(event) => setPaymentDate(event.target.value)}
            />
          </Field>
        </div>
      </section>

      <section style={cardStyle}>
        <h2 style={sectionTitle}>2. Montants de la quittance</h2>

        <p style={helper}>
          Les montants sont repris de la fiche du logement. Tu peux les modifier
          ici sans changer les informations enregistrées dans le logement.
        </p>

        <div style={gridStyle}>
          <Field label="Loyer hors charges (€)">
            <input
              style={inputStyle}
              type="number"
              min="0"
              step="0.01"
              value={rent}
              onChange={(event) => setRent(event.target.value)}
            />
          </Field>

          <Field label="Provision pour charges (€)">
            <input
              style={inputStyle}
              type="number"
              min="0"
              step="0.01"
              value={charges}
              onChange={(event) => setCharges(event.target.value)}
            />
          </Field>
        </div>

        <div style={totalBox}>
          <span>Montant de la quittance</span>
          <strong>{euros(rentTotal)}</strong>
        </div>

        <label style={checkboxLabel}>
          <input
            type="checkbox"
            checked={addExtra}
            onChange={(event) => setAddExtra(event.target.checked)}
          />
          Ajouter un autre montant (ex. : dépôt de garantie)
        </label>

        {addExtra && (
          <>
            <div style={{ ...gridStyle, marginTop: 16 }}>
              <Field label="Libellé du montant supplémentaire">
                <input
                  style={inputStyle}
                  value={extraLabel}
                  onChange={(event) => setExtraLabel(event.target.value)}
                  placeholder="Dépôt de garantie"
                />
              </Field>

              <Field label="Montant supplémentaire (€)">
                <input
                  style={inputStyle}
                  type="number"
                  min="0"
                  step="0.01"
                  value={extraAmount}
                  onChange={(event) => setExtraAmount(event.target.value)}
                />
              </Field>
            </div>

            <p style={helper}>
              Ce montant est indiqué séparément du loyer et des charges.
            </p>

            <div style={{ ...totalBox, marginTop: 8 }}>
              <span>Total général reçu (loyer, charges et supplément)</span>
              <strong>{euros(grandTotal)}</strong>
            </div>
          </>
        )}
      </section>

      <section style={cardStyle}>
        <h2 style={sectionTitle}>3. Coordonnées du bailleur</h2>

        <div style={gridStyle}>
          <Field label="Nom du bailleur">
            <input style={inputStyle} value={owner.name} readOnly />
          </Field>

          <Field label="Adresse complète du bailleur">
            <textarea
              style={{
                ...inputStyle,
                minHeight: 75,
                resize: "vertical",
                fontFamily: "inherit",
              }}
              value={landlordAddress}
              readOnly
              placeholder="Ajoutez l'adresse dans la fiche propriétaire"
            />
          </Field>

          <Field label="Lieu d'émission">
            <input
              style={inputStyle}
              value={issuePlace}
              onChange={(event) => setIssuePlace(event.target.value)}
              placeholder="Ex. : Colmar"
            />
          </Field>

          <Field label="Date d'émission de la quittance">
            <input
              style={inputStyle}
              type="date"
              value={issueDate}
              onChange={(event) => setIssueDate(event.target.value)}
            />
          </Field>
        </div>

        {!landlordAddress && (
          <p style={{ ...helper, marginTop: 12, color: "#a36b22" }}>
            L'adresse du propriétaire n'est pas renseignée dans sa fiche.
            Ajoutez-la dans les informations du propriétaire.
          </p>
        )}
      </section>

      <section style={cardStyle}>
        <h2 style={sectionTitle}>4. Signature</h2>

        {signature ? (
          <div>
            <p style={helper}>Signature enregistrée et réutilisable.</p>

            <img
              src={signature}
              alt="Signature du bailleur"
              style={{ maxWidth: 260, maxHeight: 100, objectFit: "contain" }}
            />

            <div style={{ display: "flex", gap: 10, marginTop: 12, flexWrap: "wrap" }}>
              <button style={secondaryButton} onClick={() => setSignatureMode(true)}>
                Modifier la signature
              </button>

              <button
                style={secondaryButton}
                onClick={() => {
                  setSignature("");
                  localStorage.removeItem(SIGNATURE_KEY);
                  setSignatureMode(true);
                }}
              >
                Effacer la signature
              </button>
            </div>
          </div>
        ) : (
          <button style={primaryButton} onClick={() => setSignatureMode(true)}>
            Dessiner ma signature
          </button>
        )}

        {signatureMode && (
          <div style={{ marginTop: 15 }}>
            <p style={helper}>Dessine ta signature avec la souris ou le doigt.</p>

            <canvas
              ref={canvasRef}
              width={650}
              height={180}
              style={{
                width: "100%",
                maxWidth: 650,
                height: 180,
                border: `1px solid ${border}`,
                borderRadius: 10,
                background: "#fff",
                touchAction: "none",
              }}
              onPointerDown={startDrawing}
              onPointerMove={draw}
              onPointerUp={stopDrawing}
              onPointerCancel={stopDrawing}
              onPointerLeave={stopDrawing}
            />

            <div style={{ display: "flex", gap: 10, marginTop: 12 }}>
              <button style={secondaryButton} onClick={clearSignature}>
                Effacer le dessin
              </button>

              <button style={primaryButton} onClick={saveSignature}>
                Enregistrer la signature
              </button>
            </div>
          </div>
        )}
      </section>

      <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
        <button
          style={{
            ...primaryButton,
            flex: "1 1 250px",
            padding: 15,
            fontSize: 14,
          }}
          onClick={() => saveQuittance(false)}
          disabled={!selectedTenant}
        >
          Enregistrer dans l'espace locataire
        </button>

        <button
          style={{
            ...secondaryButton,
            flex: "1 1 250px",
            padding: 15,
            border: `1px solid ${accent}`,
            color: accent,
            fontSize: 14,
          }}
          onClick={() => saveQuittance(true)}
          disabled={!selectedTenant}
        >
          Enregistrer et imprimer
        </button>
      </div>

      <p style={{ color: muted, fontSize: 12, textAlign: "center", marginTop: 10 }}>
        Les deux boutons enregistrent la quittance dans l'espace locataire.
        Le second ouvre l'impression : tu peux alors choisir « Enregistrer au format PDF ».
        Le nom proposé reprend le mois et l'année de la quittance.
      </p>
    </main>
  );
}

const cardStyle: React.CSSProperties = {
  background: "#fff",
  border: `1px solid ${border}`,
  borderRadius: 15,
  padding: 22,
  marginBottom: 16,
  boxShadow: "0 5px 20px rgba(32,52,95,0.04)",
};

const sectionTitle: React.CSSProperties = {
  color: blue,
  fontSize: 17,
  margin: "0 0 17px",
};

const helper: React.CSSProperties = {
  color: muted,
  fontSize: 13,
  lineHeight: 1.5,
  margin: "0 0 15px",
};

const gridStyle: React.CSSProperties = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
  gap: 15,
};

const totalBox: React.CSSProperties = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  gap: 15,
  padding: 16,
  borderRadius: 11,
  background: "#edf4fc",
  color: blue,
  marginTop: 18,
};

const primaryButton: React.CSSProperties = {
  border: 0,
  borderRadius: 10,
  padding: "12px 17px",
  background: accent,
  color: "#fff",
  fontSize: 14,
  fontWeight: 650,
  cursor: "pointer",
};

const secondaryButton: React.CSSProperties = {
  border: `1px solid ${border}`,
  borderRadius: 10,
  padding: "10px 14px",
  background: "#fff",
  color: blue,
  fontSize: 13,
  fontWeight: 600,
  cursor: "pointer",
};

const checkboxLabel: React.CSSProperties = {
  display: "flex",
  gap: 10,
  alignItems: "center",
  marginTop: 22,
  color: blue,
  fontWeight: 650,
};

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div style={{ minWidth: 0 }}>
      <label style={{ display: "block", color: blue, fontSize: 13, fontWeight: 600, marginBottom: 7 }}>
        {label}
      </label>
      {children}
    </div>
  );
}
