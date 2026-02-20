const DB_NAME = 'LuminPDFDB';
const DB_VERSION = 1;

let db = null;

export const initDB = () => {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      db = request.result;
      resolve(db);
    };

    request.onupgradeneeded = (event) => {
      const database = event.target.result;
      
      // Store for books
      if (!database.objectStoreNames.contains('books')) {
        const bookStore = database.createObjectStore('books', { keyPath: 'id' });
        bookStore.createIndex('path', 'path', { unique: true });
        bookStore.createIndex('lastOpened', 'lastOpened', { unique: false });
      }
      
      // Store for annotations
      if (!database.objectStoreNames.contains('annotations')) {
        const annStore = database.createObjectStore('annotations', { keyPath: 'id' });
        annStore.createIndex('bookId', 'bookId', { unique: false });
        annStore.createIndex('page', 'page', { unique: false });
      }
    };
  });
};

// Book operations
export const addBook = (book) => {
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(['books'], 'readwrite');
    const store = transaction.objectStore('books');
    const request = store.add(book);
    request.onsuccess = () => resolve(book);
    request.onerror = () => reject(request.error);
  });
};

export const getBook = (id) => {
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(['books'], 'readonly');
    const store = transaction.objectStore('books');
    const request = store.get(id);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
};

// Delete book and its annotations
export const deleteBook = (id) => {
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(['books', 'annotations'], 'readwrite');
    const bookStore = transaction.objectStore('books');
    const annStore = transaction.objectStore('annotations');
    
    // Delete book
    const deleteBookReq = bookStore.delete(id);
    
    // Delete all annotations for this book
    const index = annStore.index('bookId');
    const getAllReq = index.getAll(id);
    
    getAllReq.onsuccess = () => {
      const annotations = getAllReq.result;
      annotations.forEach(ann => {
        annStore.delete(ann.id);
      });
    };
    
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error);
  });
};

export const updateBook = (id, updates) => {
  return new Promise(async (resolve, reject) => {
    const book = await getBook(id);
    if (!book) return reject(new Error('Book not found'));
    
    const updated = { ...book, ...updates };
    const transaction = db.transaction(['books'], 'readwrite');
    const store = transaction.objectStore('books');
    const request = store.put(updated);
    request.onsuccess = () => resolve(updated);
    request.onerror = () => reject(request.error);
  });
};

export const getLibrary = () => {
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(['books'], 'readonly');
    const store = transaction.objectStore('books');
    const index = store.index('lastOpened');
    const request = index.openCursor(null, 'prev');
    
    const books = [];
    request.onsuccess = (event) => {
      const cursor = event.target.result;
      if (cursor) {
        books.push(cursor.value);
        cursor.continue();
      } else {
        resolve(books);
      }
    };
    request.onerror = () => reject(request.error);
  });
};

// Annotation operations
export const addAnnotation = (annotation) => {
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(['annotations'], 'readwrite');
    const store = transaction.objectStore('annotations');
    const request = store.add(annotation);
    request.onsuccess = () => resolve(annotation);
    request.onerror = () => reject(request.error);
  });
};

export const getAnnotations = (bookId) => {
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(['annotations'], 'readonly');
    const store = transaction.objectStore('annotations');
    const index = store.index('bookId');
    const request = index.getAll(bookId);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
};

export const deleteAnnotation = (id) => {
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(['annotations'], 'readwrite');
    const store = transaction.objectStore('annotations');
    const request = store.delete(id);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
};