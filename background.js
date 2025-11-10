// Combine PDF Files - Chrome Extension Background Script
// Licensed under AGPL-3.0

// Инициализация расширения
chrome.runtime.onInstalled.addListener(() => {
  console.log('Combine PDF Files extension installed');
});

// Обработка клика по иконке расширения
chrome.action.onClicked.addListener((tab) => {
  // Открываем расширение в новой вкладке
  chrome.tabs.create({
    url: chrome.runtime.getURL("index.html")
  });
});



// Обработка сообщений от content script или popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === "openFileDialog") {
    // Этот функционал будет обрабатываться в основном приложении
    sendResponse({ success: true });
  } else if (request.action === "openExtension") {
    // Просто открываем расширение для локальных файлов
    handleOpenExtension(request, sender, sendResponse);
    return true; // Асинхронный ответ
  } else if (request.action === "addPdfToExtension") {
    // Обработка добавления PDF из браузерного просмотрщика
    handleAddPdfFromViewer(request, sender, sendResponse);
    return true; // Асинхронный ответ
  }
});

// Обработка открытия расширения для локальных файлов
async function handleOpenExtension(request, sender, sendResponse) {
  try {
    const extensionUrl = chrome.runtime.getURL("index.html");
    
    // Ищем открытую вкладку с расширением
    const tabs = await chrome.tabs.query({ url: extensionUrl + "*" });
    
    if (tabs.length > 0) {
      // Есть открытая вкладка - переходим к ней
      const tab = tabs[0];
      await chrome.tabs.update(tab.id, { active: true });
      console.log('✅ Переключились на открытую вкладку расширения');
      sendResponse({ success: true, action: 'switched_to_existing' });
    } else {
      // Нет открытой вкладки - создаем новую
      const newTab = await chrome.tabs.create({ url: extensionUrl });
      console.log('✅ Создана новая вкладка расширения');
      sendResponse({ success: true, action: 'created_new_tab', tabId: newTab.id });
    }
  } catch (error) {
    console.error('Error opening extension:', error);
    sendResponse({ success: false, error: error.message });
  }
}

// Обработка добавления PDF из просмотрщика
async function handleAddPdfFromViewer(request, sender, sendResponse) {
  try {
    const extensionUrl = chrome.runtime.getURL("index.html");
    
    // Ищем открытую вкладку с расширением
    const tabs = await chrome.tabs.query({ url: extensionUrl + "*" });
    
    if (tabs.length > 0) {
      // Есть открытая вкладка - переходим к ней и добавляем файл
      const tab = tabs[0];
      await chrome.tabs.update(tab.id, { active: true });
      await chrome.tabs.sendMessage(tab.id, {
        action: 'addPdfFile',
        fileData: request.file,
        fileName: request.fileName,
        sourceUrl: request.url,
        showAlert: true
      });
      sendResponse({ success: true, action: 'added_to_existing' });
    } else {
      // Нет открытой вкладки - создаем новую с параметрами
      const newTab = await chrome.tabs.create({
        url: extensionUrl + `?addFile=true&fileName=${encodeURIComponent(request.fileName)}&fileData=${encodeURIComponent(request.file)}`
      });
      sendResponse({ success: true, action: 'created_new_tab', tabId: newTab.id });
    }
  } catch (error) {
    console.error('Error handling PDF addition:', error);
    sendResponse({ success: false, error: error.message });
  }
}