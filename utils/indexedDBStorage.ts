import type { StateStorage } from 'zustand/middleware';

const DB_NAME = 'GeminiTravelDB';
const STORE_NAME = 'KeyValStore';
const DB_VERSION = 1;

let dbPromise: Promise<IDBDatabase> | null = null;

function getDb(): Promise<IDBDatabase> {
    if (!dbPromise) {
        dbPromise = new Promise((resolve, reject) => {
            if (typeof indexedDB === 'undefined') {
                reject('IndexedDB is not supported');
                return;
            }
            const request = indexedDB.open(DB_NAME, DB_VERSION);
            request.onupgradeneeded = () => {
                request.result.createObjectStore(STORE_NAME);
            };
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    }
    return dbPromise;
}

async function getFromDb(key: string): Promise<string | null> {
    const db = await getDb();
    return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const store = tx.objectStore(STORE_NAME);
        const request = store.get(key);
        request.onsuccess = () => resolve(request.result || null);
        request.onerror = () => reject(request.error);
    });
}

async function setInDb(key: string, value: string): Promise<void> {
    const db = await getDb();
    return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        const store = tx.objectStore(STORE_NAME);
        const request = store.put(value, key);
        request.onsuccess = () => resolve();
        request.onerror = () => reject(request.error);
    });
}

async function delFromDb(key: string): Promise<void> {
    const db = await getDb();
    return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        const store = tx.objectStore(STORE_NAME);
        const request = store.delete(key);
        request.onsuccess = () => resolve();
        request.onerror = () => reject(request.error);
    });
}

export const indexedDBStorage: StateStorage = {
    getItem: async (name) => {
        try {
            return await getFromDb(name);
        } catch (error) {
            console.error("Failed to get item from IndexedDB:", error);
            return null;
        }
    },
    setItem: async (name, value) => {
        try {
            await setInDb(name, value);
        } catch (error) {
            console.error("Failed to set item in IndexedDB:", error);
        }
    },
    removeItem: async (name) => {
        try {
            await delFromDb(name);
        } catch (error) {
            console.error("Failed to remove item from IndexedDB:", error);
        }
    },
};
