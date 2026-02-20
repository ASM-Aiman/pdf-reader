import React, { useState, useEffect } from 'react';
import { HashRouter as Router, Routes, Route, useNavigate } from 'react-router-dom';
import LibraryView from './components/LibraryView';
import ReaderView from './components/ReaderView';
import TitleBar from './components/TitleBar';
import { initDB, getLibrary, addBook, updateBook, deleteBook } from './store/db';

function AppContent() {
  const [library, setLibrary] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const init = async () => {
      await initDB();
      const books = await getLibrary();
      setLibrary(books);
      setIsLoading(false);
    };
    init();
  }, []);

  const handleImportBook = async () => {
    const filePath = await window.electronAPI.openFileDialog();
    if (!filePath) return;

    const fileInfo = await window.electronAPI.getFileInfo(filePath);
    
    const exists = library.find(b => b.path === filePath);
    if (exists) {
      navigate(`/reader/${exists.id}`);
      return;
    }

    const newBook = {
      id: Date.now().toString(),
      ...fileInfo,
      addedAt: new Date().toISOString(),
      lastOpened: new Date().toISOString(),
      currentPage: 1,
      totalPages: 0
    };

    await addBook(newBook);
    setLibrary(prev => [newBook, ...prev]);
    navigate(`/reader/${newBook.id}`);
  };

  const handleOpenBook = async (book) => {
    await updateBook(book.id, { lastOpened: new Date().toISOString() });
    navigate(`/reader/${book.id}`);
  };

  const handleDeleteBook = async (bookId) => {
    if (!confirm('Are you sure you want to remove this book from your library?')) return;
    
    await deleteBook(bookId);
    setLibrary(prev => prev.filter(b => b.id !== bookId));
  };

  if (isLoading) {
    return <div className="loading-screen">Initializing Library...</div>;
  }

  return (
    <div className="app-container">
      <TitleBar />
      <div className="main-content">
        <Routes>
          <Route 
            path="/" 
            element={
              <LibraryView 
                library={library} 
                onImport={handleImportBook} 
                onOpenBook={handleOpenBook}
                onDeleteBook={handleDeleteBook}
              />
            } 
          />
          <Route 
            path="/reader/:bookId" 
            element={<ReaderView library={library} setLibrary={setLibrary} />} 
          />
        </Routes>
      </div>
    </div>
  );
}

function App() {
  return (
    <Router>
      <AppContent />
    </Router>
  );
}

export default App;