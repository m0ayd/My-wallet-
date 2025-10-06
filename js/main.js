/* -------------------------
   Main Application Script
------------------------- */

/**
 * Main entry point for the application.
 * This script runs once the DOM is fully loaded and ready.
 */
window.addEventListener("DOMContentLoaded", () => {
  // Initialize the User Interface module, which handles DOM caching,
  // event binding, and initial rendering.
  UI.init();
  
  // Initialize the Reports module.
  // Although most report rendering is triggered by UI actions,
  // this is good practice for any initial setup the module might need.
  Reports.init();
  
  // Initialize the Update Manager module for GitHub releases integration
  if (window.UpdateManager) {
    UpdateManager.init();
  }
});
