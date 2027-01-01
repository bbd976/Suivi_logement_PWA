
import { useRef, useState } from "react";
import {
  exportStoredFiles,
  replaceStoredFiles,
} from "../storage/database";
import Icon from "../components/Icon";

type BackupFile = {
  id: string;
  type: string;
  data: string;
};

type BackupData = {
  format: string;
  version: number;
  createdAt: string;
  localStorage: Record<string, string>;
  files: BackupFile[];
};

type SauvegardeProps = {
  onClose: () => void;
};

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = () => {
      if (typeof reader.result === "string") {
        resolve(reader.result);
      } else {
        reject(new Error("Lecture du fichier impossible."));
      }
    };

    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

function dataUrlToBlob(dataUrl: string): Blob {
  const [header, content] = dataUrl.split(",");

  if (!header || content === undefined) {
    throw new Error("Un fichier de la sauvegarde est invalide.");
  }

  const mimeType =
    header.match(/data:(.*?);base64/)?.[1] || "application/octet-stream";

  const binary = atob(content);
  const bytes = new Uint8Array(binary.length);

  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }

  return new Blob([bytes], { type: mimeType });
}

export default function Sauvegarde({ onClose }: SauvegardeProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  const createBackup = async () => {
    setBusy(true);
    setMessage("");

    try {
      const localStorageData: Record<string, string> = {};

      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);

        if (key !== null) {
          localStorageData[key] = localStorage.getItem(key) ?? "";
        }
      }

      const storedFiles = await exportStoredFiles();

      const files: BackupFile[] = await Promise.all(
        storedFiles.map(async ({ id, blob }) => ({
          id,
          type: blob.type || "application/octet-stream",
          data: await blobToDataUrl(blob),
        }))
      );

      const backup: BackupData = {
        format: "suivi-logement-backup",
        version: 1,
        createdAt: new Date().toISOString(),
        localStorage: localStorageData,
        files,
      };

      const content = new Blob(
        [JSON.stringify(backup)],
        { type: "application/json" }
      );

      const url = URL.createObjectURL(content);
      const link = document.createElement("a");
      const date = new Date().toISOString().slice(0, 10);

      link.href = url;
      link.download = `suivi-logement-sauvegarde-${date}.json`;

      document.body.appendChild(link);
      link.click();
      link.remove();

      window.setTimeout(() => URL.revokeObjectURL(url), 1000);

      setMessage("Votre sauvegarde a été téléchargée.");
    } catch (error) {
      console.error(error);
      setMessage("La sauvegarde a échoué. Réessayez.");
    } finally {
      setBusy(false);
    }
  };

  const restoreBackup = async (file?: File) => {
    if (!file) return;

    setMessage("");

    try {
      const backup = JSON.parse(await file.text()) as BackupData;

      if (
        backup.format !== "suivi-logement-backup" ||
        backup.version !== 1 ||
        !backup.localStorage ||
        !Array.isArray(backup.files)
      ) {
        throw new Error(
          "Ce fichier n'est pas une sauvegarde Suivi_logement valide."
        );
      }

      const confirmed = window.confirm(
        "Attention : la restauration va remplacer les données actuellement présentes dans l'application. Voulez-vous continuer ?"
      );

      if (!confirmed) return;

      setBusy(true);

      const files = backup.files.map(item => {
        if (
          typeof item.id !== "string" ||
          typeof item.data !== "string"
        ) {
          throw new Error("Un fichier de la sauvegarde est invalide.");
        }

        return {
          id: item.id,
          blob: dataUrlToBlob(item.data),
        };
      });

      await replaceStoredFiles(files);

      localStorage.clear();

      Object.entries(backup.localStorage).forEach(([key, value]) => {
        localStorage.setItem(key, value);
      });

      window.alert(
        "La restauration est terminée. L'application va redémarrer."
      );

      window.location.reload();
    } catch (error) {
      console.error(error);
      setMessage(
        error instanceof Error
          ? error.message
          : "La restauration a échoué."
      );
    } finally {
      setBusy(false);

      if (inputRef.current) {
        inputRef.current.value = "";
      }
    }
  };

  return (
    <div className="backup-overlay" onClick={onClose}>
      <section
        className="backup-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="backup-title"
        onClick={event => event.stopPropagation()}
      >
        <div className="backup-modal-heading">
          <div>
            <h2 id="backup-title">Mes sauvegardes</h2>
            <p>Protégez les données de votre application.</p>
          </div>

          <button
            type="button"
            className="backup-close-button"
            onClick={onClose}
            aria-label="Fermer"
            disabled={busy}
          >
            <Icon name="x" size={23} />
          </button>
        </div>

        <div className="backup-actions">
          <div className="backup-card">
            <div className="backup-card-icon">↓</div>
            <div>
              <h3>Sauvegarder mes données</h3>
              <p>
                Téléchargez une copie complète de votre application.
              </p>
            </div>

            <button
              className="primary-button"
              onClick={createBackup}
              disabled={busy}
            >
              {busy ? "Préparation..." : "Créer une sauvegarde"}
            </button>
          </div>

          <div className="backup-card">
            <div className="backup-card-icon">↑</div>
            <div>
              <h3>Restaurer mes données</h3>
              <p>
                Retrouvez vos données à partir d'un fichier de sauvegarde.
              </p>
            </div>

            <button
              className="secondary-button"
              onClick={() => inputRef.current?.click()}
              disabled={busy}
            >
              Choisir une sauvegarde
            </button>

            <input
              ref={inputRef}
              type="file"
              accept=".json,application/json"
              hidden
              onChange={event =>
                restoreBackup(event.target.files?.[0])
              }
            />
          </div>
        </div>

        {message && (
          <p className="backup-message" role="status">
            {message}
          </p>
        )}

        <p className="backup-warning">
          Conseil : conservez votre fichier de sauvegarde dans un endroit
          sûr, par exemple sur votre ordinateur et sur une clé USB.
        </p>
      </section>
    </div>
  );
}
