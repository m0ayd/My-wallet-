// Update Manager Module
const UpdateManager = {
    // Configuration
    config: {
        currentVersion: window.AppConfig ? window.AppConfig.version : '1.0.0',
        githubOwner: window.AppConfig ? window.AppConfig.github.owner : 'YOUR_GITHUB_USERNAME',
        githubRepo: window.AppConfig ? window.AppConfig.github.repo : 'YOUR_REPO_NAME',
        checkInterval: window.AppConfig ? window.AppConfig.updates.checkInterval : 24 * 60 * 60 * 1000,
        apiUrl: 'https://api.github.com/repos'
    },

    // Initialize update manager
    init() {
        this.loadSettings();
        this.displayCurrentVersion();
        this.setupEventListeners();
        
        // Check for updates on startup if enabled
        if (this.settings.autoCheck) {
            this.checkForUpdatesOnStartup();
        }
    },

    // Load update settings from localStorage
    loadSettings() {
        const savedSettings = localStorage.getItem('updateSettings');
        this.settings = savedSettings ? JSON.parse(savedSettings) : {
            autoCheck: true,
            lastCheckTime: null
        };

        // Update checkbox state
        const autoCheckBox = document.getElementById('autoCheckUpdates');
        if (autoCheckBox) {
            autoCheckBox.checked = this.settings.autoCheck;
        }
    },

    // Save update settings to localStorage
    saveSettings() {
        localStorage.setItem('updateSettings', JSON.stringify(this.settings));
    },

    // Display current version
    displayCurrentVersion() {
        const versionElement = document.getElementById('currentVersion');
        if (versionElement) {
            versionElement.textContent = `v${this.config.currentVersion}`;
        }
    },

    // Setup event listeners
    setupEventListeners() {
        // Check for updates button
        const checkBtn = document.getElementById('checkUpdateBtn');
        if (checkBtn) {
            checkBtn.addEventListener('click', () => this.checkForUpdates(true));
        }

        // Download update button
        const downloadBtn = document.getElementById('downloadUpdateBtn');
        if (downloadBtn) {
            downloadBtn.addEventListener('click', () => this.downloadLatestRelease());
        }

        // Auto-check updates checkbox
        const autoCheckBox = document.getElementById('autoCheckUpdates');
        if (autoCheckBox) {
            autoCheckBox.addEventListener('change', (e) => {
                this.settings.autoCheck = e.target.checked;
                this.saveSettings();
            });
        }
    },

    // Check for updates on startup
    async checkForUpdatesOnStartup() {
        const now = Date.now();
        const lastCheck = this.settings.lastCheckTime;

        // Only check if enough time has passed since last check
        if (!lastCheck || (now - lastCheck) >= this.config.checkInterval) {
            await this.checkForUpdates(false);
        }
    },

    // Check for updates from GitHub
    async checkForUpdates(showNotification = true) {
        const checkBtn = document.getElementById('checkUpdateBtn');
        const statusDiv = document.getElementById('updateStatus');
        const latestVersionSpan = document.getElementById('latestVersion');
        
        try {
            // Show loading state
            if (checkBtn) {
                checkBtn.disabled = true;
                checkBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> جاري التحقق...';
            }
            
            if (latestVersionSpan) {
                latestVersionSpan.textContent = 'جاري التحقق...';
                latestVersionSpan.className = 'version-badge checking';
            }

            // Fetch latest release from GitHub
            const response = await fetch(
                `${this.config.apiUrl}/${this.config.githubOwner}/${this.config.githubRepo}/releases/latest`
            );

            if (!response.ok) {
                throw new Error('Failed to fetch release information');
            }

            const release = await response.json();
            const latestVersion = release.tag_name.replace('v', '');
            
            // Store the latest release data
            this.latestRelease = release;

            // Update last check time
            this.settings.lastCheckTime = Date.now();
            this.saveSettings();

            // Display latest version
            if (latestVersionSpan) {
                latestVersionSpan.textContent = `v${latestVersion}`;
            }

            // Compare versions
            const hasUpdate = this.compareVersions(this.config.currentVersion, latestVersion) < 0;

            if (hasUpdate) {
                // New version available
                this.showUpdateAvailable(release, showNotification);
            } else {
                // Already up to date
                this.showUpToDate(showNotification);
            }

        } catch (error) {
            console.error('Error checking for updates:', error);
            this.showUpdateError(error, showNotification);
        } finally {
            // Reset button state
            if (checkBtn) {
                checkBtn.disabled = false;
                checkBtn.innerHTML = '<i class="fas fa-sync-alt"></i> التحقق من التحديثات';
            }
        }
    },

    // Compare version strings (e.g., "1.0.0" vs "1.1.0")
    compareVersions(current, latest) {
        const currentParts = current.split('.').map(Number);
        const latestParts = latest.split('.').map(Number);

        for (let i = 0; i < Math.max(currentParts.length, latestParts.length); i++) {
            const currentPart = currentParts[i] || 0;
            const latestPart = latestParts[i] || 0;

            if (currentPart < latestPart) return -1;
            if (currentPart > latestPart) return 1;
        }

        return 0;
    },

    // Show update available message
    showUpdateAvailable(release, showNotification) {
        const statusDiv = document.getElementById('updateStatus');
        const downloadBtn = document.getElementById('downloadUpdateBtn');
        const updateNotes = document.getElementById('updateNotes');
        const releaseNotes = document.getElementById('releaseNotes');
        const latestVersionSpan = document.getElementById('latestVersion');

        if (latestVersionSpan) {
            latestVersionSpan.className = 'version-badge update-available';
        }

        if (statusDiv) {
            statusDiv.innerHTML = `
                <div class="update-available">
                    <i class="fas fa-exclamation-circle"></i>
                    <span>يتوفر تحديث جديد!</span>
                </div>
            `;
        }

        if (downloadBtn) {
            downloadBtn.style.display = 'inline-block';
        }

        // Show release notes
        if (updateNotes && releaseNotes && release.body) {
            updateNotes.style.display = 'block';
            releaseNotes.innerHTML = this.formatReleaseNotes(release.body);
        }

        if (showNotification) {
            window.showToast(`يتوفر تحديث جديد: v${release.tag_name.replace('v', '')}`, 'info');
        }
    },

    // Show up to date message
    showUpToDate(showNotification) {
        const statusDiv = document.getElementById('updateStatus');
        const downloadBtn = document.getElementById('downloadUpdateBtn');
        const updateNotes = document.getElementById('updateNotes');
        const latestVersionSpan = document.getElementById('latestVersion');

        if (latestVersionSpan) {
            latestVersionSpan.className = 'version-badge up-to-date';
        }

        if (statusDiv) {
            statusDiv.innerHTML = `
                <div class="up-to-date">
                    <i class="fas fa-check-circle"></i>
                    <span>التطبيق محدث لآخر إصدار</span>
                </div>
            `;
        }

        if (downloadBtn) {
            downloadBtn.style.display = 'none';
        }

        if (updateNotes) {
            updateNotes.style.display = 'none';
        }

        if (showNotification) {
            window.showToast('التطبيق محدث لآخر إصدار', 'success');
        }
    },

    // Show update error message
    showUpdateError(error, showNotification) {
        const statusDiv = document.getElementById('updateStatus');
        const latestVersionSpan = document.getElementById('latestVersion');

        if (latestVersionSpan) {
            latestVersionSpan.textContent = 'خطأ';
            latestVersionSpan.className = 'version-badge error';
        }

        if (statusDiv) {
            statusDiv.innerHTML = `
                <div class="update-error">
                    <i class="fas fa-times-circle"></i>
                    <span>فشل التحقق من التحديثات</span>
                </div>
            `;
        }

        if (showNotification) {
            window.showToast('فشل التحقق من التحديثات. حاول مرة أخرى لاحقاً.', 'error');
        }
    },

    // Format release notes from markdown
    formatReleaseNotes(markdown) {
        // Basic markdown to HTML conversion
        let html = markdown
            .replace(/^### (.*$)/gim, '<h4>$1</h4>')
            .replace(/^## (.*$)/gim, '<h3>$1</h3>')
            .replace(/^# (.*$)/gim, '<h2>$1</h2>')
            .replace(/^\* (.+)/gim, '<li>$1</li>')
            .replace(/^- (.+)/gim, '<li>$1</li>')
            .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
            .replace(/\*(.+?)\*/g, '<em>$1</em>')
            .replace(/\n\n/g, '</p><p>')
            .replace(/\n/g, '<br>');

        // Wrap list items in ul
        html = html.replace(/(<li>.*<\/li>)/s, '<ul>$1</ul>');

        return `<p>${html}</p>`;
    },

    // Download latest release
    async downloadLatestRelease() {
        if (!this.latestRelease) {
            window.showToast('لا توجد معلومات عن التحديث', 'error');
            return;
        }

        const downloadBtn = document.getElementById('downloadUpdateBtn');
        
        try {
            // Show downloading state
            if (downloadBtn) {
                downloadBtn.disabled = true;
                downloadBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> جاري التحميل...';
            }

            // Find the appropriate asset (e.g., .zip file)
            const assets = this.latestRelease.assets;
            let downloadUrl = null;

            if (assets && assets.length > 0) {
                // Look for a zip file or the first asset
                const zipAsset = assets.find(asset => asset.name.endsWith('.zip'));
                downloadUrl = zipAsset ? zipAsset.browser_download_url : assets[0].browser_download_url;
            } else {
                // If no assets, download the source code
                downloadUrl = this.latestRelease.zipball_url;
            }

            if (downloadUrl) {
                // Create a temporary link and trigger download
                const link = document.createElement('a');
                link.href = downloadUrl;
                link.download = `${this.config.githubRepo}-${this.latestRelease.tag_name}.zip`;
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);

                window.showToast('بدأ تحميل التحديث', 'success');
                
                // Show instructions
                setTimeout(() => {
                    window.showCustomAlert(
                        'تعليمات التحديث',
                        `
                        <div style="text-align: right;">
                            <p>تم تحميل التحديث بنجاح. لتثبيت التحديث:</p>
                            <ol style="text-align: right; padding-right: 20px;">
                                <li>قم بفك ضغط الملف المحمل</li>
                                <li>احتفظ بنسخة احتياطية من بياناتك الحالية</li>
                                <li>انسخ الملفات الجديدة إلى مجلد التطبيق</li>
                                <li>أعد تشغيل التطبيق</li>
                            </ol>
                            <p><strong>ملاحظة:</strong> بياناتك محفوظة في المتصفح ولن تتأثر بالتحديث</p>
                        </div>
                        `,
                        () => {},
                        false,
                        'info'
                    );
                }, 1000);

            } else {
                throw new Error('No download URL found');
            }

        } catch (error) {
            console.error('Error downloading update:', error);
            window.showToast('فشل تحميل التحديث', 'error');
        } finally {
            // Reset button state
            if (downloadBtn) {
                downloadBtn.disabled = false;
                downloadBtn.innerHTML = '<i class="fas fa-download"></i> تحميل التحديث';
            }
        }
    },

    // Check if update notification should be shown
    shouldShowUpdateNotification() {
        const lastNotification = localStorage.getItem('lastUpdateNotification');
        const now = Date.now();
        const notificationInterval = 7 * 24 * 60 * 60 * 1000; // 7 days

        if (!lastNotification || (now - parseInt(lastNotification)) >= notificationInterval) {
            localStorage.setItem('lastUpdateNotification', now.toString());
            return true;
        }

        return false;
    }
};

// Export for use in other modules
window.UpdateManager = UpdateManager;
