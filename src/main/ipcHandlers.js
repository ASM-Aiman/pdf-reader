const { ipcMain, dialog } = require('electron');
const fs = require('fs').promises;
const path = require('path');
const { app } = require('electron');

function setupIpcHandlers() {
  // Open file dialog
  ipcMain.handle('dialog:openFile', async () => {
    const result = await dialog.showOpenDialog({
      properties: ['openFile'],
      filters: [
        { name: 'PDF Files', extensions: ['pdf'] },
        { name: 'All Files', extensions: ['*'] }
      ]
    });
    
    if (result.canceled) return null;
    return result.filePaths[0];
  });

  // Read file as base64
  ipcMain.handle('file:read', async (event, filePath) => {
    try {
      const data = await fs.readFile(filePath);
      return data.toString('base64');
    } catch (error) {
      throw new Error(`Failed to read file: ${error.message}`);
    }
  });

  // Get file metadata
  ipcMain.handle('file:info', async (event, filePath) => {
    try {
      const stats = await fs.stat(filePath);
      const name = path.basename(filePath);
      return {
        path: filePath,
        name: name,
        size: stats.size,
        lastModified: stats.mtime.toISOString()
      };
    } catch (error) {
      throw new Error(`Failed to get file info: ${error.message}`);
    }
  });

  // Get user data path for storing metadata
  ipcMain.handle('path:userData', () => {
    return app.getPath('userData');
  });
}

module.exports = { setupIpcHandlers };