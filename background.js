// Cross-browser namespace (Firefox exposes both, Chrome only has chrome.*)
const api = typeof browser !== "undefined" ? browser : chrome;

// Forward icon click to content script
api.action.onClicked.addListener((tab) => {
  api.tabs.sendMessage(tab.id, { action: "toggle-cinema" });
});

// Forward keyboard shortcut to content script
api.commands.onCommand.addListener((command, tab) => {
  if (command === "toggle-cinema") {
    // Firefox doesn't always pass tab in onCommand, query the active tab
    if (tab) {
      api.tabs.sendMessage(tab.id, { action: "toggle-cinema" });
    } else {
      api.tabs.query({ active: true, currentWindow: true }).then((tabs) => {
        if (tabs[0]) api.tabs.sendMessage(tabs[0].id, { action: "toggle-cinema" });
      });
    }
  }
});
