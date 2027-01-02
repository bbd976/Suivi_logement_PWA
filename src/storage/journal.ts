const DB_NAME = "suivi-logement-db";
const DB_VERSION = 2;
const OPERATIONS_STORE = "journal-operations";
const CATEGORIES_STORE = "journal-categories";

export type JournalOperation = {
  id: string;
  propertyId: number;
  type: "recette" | "depense";
  date: string;
  categoryId: string;
  categoryName: string;
  description: string;
  amount: number;
};

export type JournalCategory = {
  id: string;
  propertyId: number;
  type: JournalOperation["type"];
  name: string;
};

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;

      if (!db.objectStoreNames.contains("files")) {
        db.createObjectStore("files");
      }
      if (!db.objectStoreNames.contains(OPERATIONS_STORE)) {
        db.createObjectStore(OPERATIONS_STORE, { keyPath: "id" });
      }
      if (!db.objectStoreNames.contains(CATEGORIES_STORE)) {
        db.createObjectStore(CATEGORIES_STORE, { keyPath: "id" });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function getAll<T>(storeName: string): Promise<T[]> {
  return openDatabase().then((db) => new Promise((resolve, reject) => {
    const request = db.transaction(storeName, "readonly").objectStore(storeName).getAll();
    request.onsuccess = () => {
      db.close();
      resolve(request.result as T[]);
    };
    request.onerror = () => {
      db.close();
      reject(request.error);
    };
  }));
}

function put<T>(storeName: string, value: T): Promise<void> {
  return openDatabase().then((db) => new Promise((resolve, reject) => {
    const transaction = db.transaction(storeName, "readwrite");
    transaction.objectStore(storeName).put(value);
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
  }));
}

export async function readJournalData(propertyId: number) {
  const [operations, categories] = await Promise.all([
    getAll<JournalOperation>(OPERATIONS_STORE),
    getAll<JournalCategory>(CATEGORIES_STORE),
  ]);

  return {
    operations: operations.filter((operation) => operation.propertyId === propertyId),
    categories: categories.filter((category) => category.propertyId === propertyId),
  };
}

export function saveJournalOperation(operation: JournalOperation) {
  return put(OPERATIONS_STORE, operation);
}

export function saveJournalCategory(category: JournalCategory) {
  return put(CATEGORIES_STORE, category);
}

export function deleteJournalOperation(id: string): Promise<void> {
  return openDatabase().then((db) => new Promise((resolve, reject) => {
    const transaction = db.transaction(OPERATIONS_STORE, "readwrite");
    transaction.objectStore(OPERATIONS_STORE).delete(id);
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
  }));
}
