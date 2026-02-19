// State Management
const state = {
    files: [],
    maxFileSize: 5 * 1024 * 1024, // 5MB
    allowedTypes: {
        'image/jpeg': '🖼️',
        'image/png': '🖼️',
        'image/gif': '🖼️',
        'image/webp': '🖼️',
        'application/pdf': '📄',
        'application/msword': '📝',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document': '📝',
        'text/plain': '📄'
    }
};

// DOM Elements
const elements = {
    dropZone: document.getElementById('dropZone'),
    fileInput: document.getElementById('fileInput'),
    browseBtn: document.getElementById('browseBtn'),
    fileList: document.getElementById('fileList'),
    uploadControls: document.getElementById('uploadControls'),
    fileCount: document.getElementById('fileCount'),
    totalSize: document.getElementById('totalSize'),
    clearAllBtn: document.getElementById('clearAllBtn'),
    uploadBtn: document.getElementById('uploadBtn'),
    themeToggle: document.getElementById('themeToggle'),
    toast: document.getElementById('toast')
};

// Initialize
function init() {
    setupEventListeners();
    loadTheme();
    loadFilesFromStorage();
}

// Event Listeners
function setupEventListeners() {
    // Drag & Drop
    elements.dropZone.addEventListener('dragover', handleDragOver);
    elements.dropZone.addEventListener('dragleave', handleDragLeave);
    elements.dropZone.addEventListener('drop', handleDrop);

    // Browse Button
    elements.browseBtn.addEventListener('click', () => elements.fileInput.click());
    elements.fileInput.addEventListener('change', handleFileSelect);

    // Upload Controls
    elements.clearAllBtn.addEventListener('click', clearAllFiles);
    elements.uploadBtn.addEventListener('click', uploadFiles);

    // Theme Toggle
    elements.themeToggle.addEventListener('click', toggleTheme);

    // Prevent default drag behavior
    ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
        document.body.addEventListener(eventName, preventDefaults, false);
    });
}

function preventDefaults(e) {
    e.preventDefault();
    e.stopPropagation();
}

// Drag & Drop Handlers
function handleDragOver(e) {
    e.preventDefault();
    elements.dropZone.classList.add('drag-over');
}

function handleDragLeave(e) {
    e.preventDefault();
    elements.dropZone.classList.remove('drag-over');
}

function handleDrop(e) {
    e.preventDefault();
    elements.dropZone.classList.remove('drag-over');
    
    const files = Array.from(e.dataTransfer.files);
    addFiles(files);
}

function handleFileSelect(e) {
    const files = Array.from(e.target.files);
    addFiles(files);
    e.target.value = ''; // Reset input
}

// File Management
function addFiles(newFiles) {
    newFiles.forEach(file => {
        // Validate file
        const validation = validateFile(file);
        
        if (!validation.valid) {
            showToast(validation.message, 'error');
            return;
        }

        // Check for duplicates
        const isDuplicate = state.files.some(f => 
            f.name === file.name && f.size === file.size
        );

        if (isDuplicate) {
            showToast(`${file.name} is already added`, 'warning');
            return;
        }

        // Add file to state
        const fileObj = {
            id: Date.now() + Math.random(),
            file: file,
            name: file.name,
            size: file.size,
            type: file.type,
            status: 'pending',
            progress: 0
        };

        state.files.push(fileObj);
    });

    renderFileList();
    updateStats();
    saveFilesToStorage();
}

function validateFile(file) {
    // Check file type
    if (!state.allowedTypes[file.type]) {
        return {
            valid: false,
            message: `${file.name}: File type not supported`
        };
    }

    // Check file size
    if (file.size > state.maxFileSize) {
        return {
            valid: false,
            message: `${file.name}: File size exceeds 5MB`
        };
    }

    return { valid: true };
}

function removeFile(fileId) {
    state.files = state.files.filter(f => f.id !== fileId);
    renderFileList();
    updateStats();
    saveFilesToStorage();
    
    if (state.files.length === 0) {
        elements.uploadControls.style.display = 'none';
    }
}

function clearAllFiles() {
    state.files = [];
    renderFileList();
    updateStats();
    elements.uploadControls.style.display = 'none';
    localStorage.removeItem('uploadFiles');
    showToast('All files cleared', 'success');
}

// Render File List
function renderFileList() {
    if (state.files.length === 0) {
        elements.fileList.innerHTML = '';
        elements.uploadControls.style.display = 'none';
        return;
    }

    elements.uploadControls.style.display = 'flex';

    elements.fileList.innerHTML = state.files.map(fileObj => {
        const icon = state.allowedTypes[fileObj.type] || '📎';
        const isImage = fileObj.type.startsWith('image/');
        
        return `
            <div class="file-item" data-file-id="${fileObj.id}">
                <div class="file-preview">
                    ${isImage ? 
                        `<img src="${URL.createObjectURL(fileObj.file)}" alt="${fileObj.name}">` : 
                        icon
                    }
                </div>
                <div class="file-details">
                    <div class="file-name">${fileObj.name}</div>
                    <div class="file-meta">
                        <span>${formatFileSize(fileObj.size)}</span>
                        <span>${fileObj.type.split('/')[1].toUpperCase()}</span>
                    </div>
                    ${fileObj.status === 'uploading' ? `
                        <div class="progress-bar">
                            <div class="progress-fill" style="width: ${fileObj.progress}%"></div>
                        </div>
                    ` : ''}
                    ${fileObj.status === 'success' ? `
                        <div class="file-status success">✓ Uploaded successfully</div>
                    ` : ''}
                    ${fileObj.status === 'error' ? `
                        <div class="file-status error">✗ Upload failed</div>
                    ` : ''}
                </div>
                <div class="file-actions">
                    ${fileObj.status === 'pending' ? `
                        <button class="icon-btn" onclick="removeFile(${fileObj.id})">🗑️</button>
                    ` : ''}
                </div>
            </div>
        `;
    }).join('');
}

// Update Stats
function updateStats() {
    const totalFiles = state.files.length;
    const totalBytes = state.files.reduce((sum, f) => sum + f.size, 0);
    
    elements.fileCount.textContent = `${totalFiles} file${totalFiles !== 1 ? 's' : ''} selected`;
    elements.totalSize.textContent = formatFileSize(totalBytes);
}

// Upload Files (Simulated)
async function uploadFiles() {
    const pendingFiles = state.files.filter(f => f.status === 'pending');
    
    if (pendingFiles.length === 0) {
        showToast('No files to upload', 'warning');
        return;
    }

    elements.uploadBtn.disabled = true;
    elements.uploadBtn.textContent = 'Uploading...';

    for (const fileObj of pendingFiles) {
        fileObj.status = 'uploading';
        renderFileList();

        // Simulate upload progress
        await simulateUpload(fileObj);
    }

    elements.uploadBtn.disabled = false;
    elements.uploadBtn.textContent = 'Upload Files';
    
    const successCount = state.files.filter(f => f.status === 'success').length;
    showToast(`${successCount} file${successCount !== 1 ? 's' : ''} uploaded successfully!`, 'success');
}

function simulateUpload(fileObj) {
    return new Promise((resolve) => {
        let progress = 0;
        const interval = setInterval(() => {
            progress += Math.random() * 30;
            
            if (progress >= 100) {
                progress = 100;
                fileObj.progress = 100;
                fileObj.status = Math.random() > 0.1 ? 'success' : 'error'; // 90% success rate
                clearInterval(interval);
                renderFileList();
                resolve();
            } else {
                fileObj.progress = Math.floor(progress);
                renderFileList();
            }
        }, 200);
    });
}

// Utility Functions
function formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i];
}

// Theme Toggle
function toggleTheme() {
    document.body.classList.toggle('light-mode');
    const isLight = document.body.classList.contains('light-mode');
    localStorage.setItem('theme', isLight ? 'light' : 'dark');
    elements.themeToggle.querySelector('.theme-icon').textContent = isLight ? '☀️' : '🌙';
}

function loadTheme() {
    const theme = localStorage.getItem('theme');
    if (theme === 'light') {
        document.body.classList.add('light-mode');
        elements.themeToggle.querySelector('.theme-icon').textContent = '☀️';
    }
}

// Local Storage
function saveFilesToStorage() {
    const fileData = state.files.map(f => ({
        name: f.name,
        size: f.size,
        type: f.type,
        status: f.status
    }));
    localStorage.setItem('uploadFiles', JSON.stringify(fileData));
}

function loadFilesFromStorage() {
    const stored = localStorage.getItem('uploadFiles');
    if (stored) {
        const fileData = JSON.parse(stored);
        // Note: Can't restore actual File objects, just metadata
        // This is for demonstration - in real app, you'd need backend storage
    }
}

// Toast Notification
function showToast(message, type = 'success') {
    elements.toast.textContent = message;
    elements.toast.className = `toast ${type} show`;
    
    setTimeout(() => {
        elements.toast.classList.remove('show');
    }, 3000);
}

// Initialize App
init();
