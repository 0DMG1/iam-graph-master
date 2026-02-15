export {} 
chrome.sidePanel
  .setPanelBehavior({ openPanelOnActionClick: true })
  .catch((error) => console.error(error))

chrome.action.onClicked.addListener((tab) => {
  console.log("Abriendo IAM Graph Master...");
});