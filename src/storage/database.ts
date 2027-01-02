const DB_NAME = "suivi-logement-db";
const STORE_NAME = "files";
const DB_VERSION = 2;

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;

      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
      if (!db.objectStoreNames.contains("journal-operations")) {
        db.createObjectStore("journal-operations", { keyPath: "id" });
      }
      if (!db.objectStoreNames.contains("journal-categories")) {
        db.createObjectStore("journal-categories", { keyPath: "id" });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

/** Enregistre une photo ou un document et renvoie son identifiant. */
export async function saveFile(file: Blob): Promise<string> {
  const db = await openDatabase();
  const id = crypto.randomUUID();

  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, "readwrite");
    transaction.objectStore(STORE_NAME).put(file, id);

    transaction.oncomplete = () => {
      db.close();
      resolve(id);
    };

    transaction.onerror = () => {
      db.close();
      reject(transaction.error);
    };
  });
}

/** Récupère une photo ou un document à partir de son identifiant. */
export async function getFile(id: string): Promise<Blob | null> {
  const db = await openDatabase();

  return new Promise((resolve, reject) => {
    const request = db
      .transaction(STORE_NAME, "readonly")
      .objectStore(STORE_NAME)
      .get(id);

    request.onsuccess = () => {
      db.close();
      resolve(request.result ?? null);
    };

    request.onerror = () => {
      db.close();
      reject(request.error);
    };
  });
}

/** Supprime un fichier enregistré. */
export async function deleteFile(id: string): Promise<void> {
  const db = await openDatabase();

  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, "readwrite");
    transaction.objectStore(STORE_NAME).delete(id);

    transaction.oncomplete = () => {
      db.close();
      resolve();
    };

    transaction.onerror = () => {
      db.close();
      reject(transaction.error);
    };
  });
}

/** Exporte tous les fichiers enregistrés dans IndexedDB. */
export async function exportStoredFiles(): Promise<
  Array<{ id: string; blob: Blob }>
> {
  const db = await openDatabase();

  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, "readonly");
    const store = transaction.objectStore(STORE_NAME);
    const keysRequest = store.getAllKeys();
    const valuesRequest = store.getAll();

    transaction.oncomplete = () => {
      const files = keysRequest.result.map((key, index) => ({
        id: String(key),
        blob: valuesRequest.result[index] as Blob,
      }));

      db.close();
      resolve(files);
    };

    transaction.onerror = () => {
      db.close();
      reject(transaction.error);
    };
  });
}

/** Remplace les fichiers IndexedDB par ceux de la sauvegarde. */
export async function replaceStoredFiles(
  files: Array<{ id: string; blob: Blob }>
): Promise<void> {
  const db = await openDatabase();

  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, "readwrite");
    const store = transaction.objectStore(STORE_NAME);

    store.clear();

    files.forEach(({ id, blob }) => {
      store.put(blob, id);
    });

    transaction.oncomplete = () => {
      db.close();
      resolve();
    };

    transaction.onerror = () => {
      db.close();
      reject(transaction.error);
    };

    transaction.onabort = () => {
      db.close();
      reject(transaction.error);
    };
  });
}