/**
 * Application Configuration
 * 
 * This file contains all the configuration settings for the application.
 * Update these values according to your setup.
 */

const AppConfig = {
    // Application Version - Update this with each release
    version: '1.0.0',
    
    // GitHub Repository Settings for Update Feature
    github: {
        // Your GitHub username
        owner: 'm0ayd',
        
        // Your repository name
        repo: 'My-wallet-',
        
        // Repository URL: https://github.com/m0ayd/My-wallet-
    },
    
    // Update Settings
    updates: {
        // Check for updates automatically on startup
        autoCheck: true,
        
        // Interval between automatic update checks (in milliseconds)
        // Default: 24 hours
        checkInterval: 24 * 60 * 60 * 1000,
        
        // Show notification if update is available
        showNotification: true
    },
    
    // Application Settings
    app: {
        // Application name
        name: 'محفظتي - مدير المالية الشخصية',
        
        // Default currency
        currency: 'SDG',
        
        // Date format
        dateFormat: 'DD/MM/YYYY',
        
        // Enable debug mode (shows console logs)
        debug: false
    }
};

// Make config available globally
window.AppConfig = AppConfig;
