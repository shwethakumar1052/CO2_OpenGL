/**
 * 3D View Handler
 * Manages the 3D OpenGL visualization trigger from frontend
 */

// Track if 3D window is already open
let is3DWindowOpen = false;

/**
 * Initialize 3D button event listener
 */
function initialize3DButton() {
    console.log('🔍 Attempting to initialize 3D button...');
    const btn3D = document.getElementById('3d-view-btn');
    console.log('Button element:', btn3D);
    
    if (!btn3D) {
        console.error('❌ 3D button element not found!');
        return;
    }

    btn3D.addEventListener('click', () => {
        console.log('🖱️ 3D button clicked!');
        launch3DVisualization();
    });

    console.log('✅ 3D View button initialized successfully');
}

/**
 * Launch the 3D OpenGL visualization
 */
async function launch3DVisualization() {
    console.log('🚀 Launch3DVisualization called. Current state - is3DWindowOpen:', is3DWindowOpen);
    
    // Prevent multiple launches
    if (is3DWindowOpen) {
        console.warn('⚠️ 3D window already open, blocking duplicate launch');
        updateModal('warning', '3D View Already Open', 'The 3D visualization window is already running. Please close it first.');
        return;
    }

    console.log('📊 Opening modal...');
    // Show loading modal
    show3DModal();

    try {
        console.log('📡 Sending POST request to /open-3d...');
        
        // Call backend API to launch OpenGL window
        const response = await fetch('/open-3d', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                timestamp: new Date().toISOString()
            })
        });

        console.log('📨 Response received:', response.status, response.statusText);

        if (!response.ok) {
            throw new Error(`API error: ${response.status} ${response.statusText}`);
        }

        const data = await response.json();
        console.log('📦 Response data:', data);

        if (data.success) {
            console.log('✅ OpenGL process launched successfully (PID:', data.pid, ')');
            is3DWindowOpen = true;
            updateModal('success', '3D View Launched!', 'OpenGL visualization window is now open.');
            
            // Close modal after 2 seconds
            setTimeout(() => {
                console.log('⏱️ Closing modal...');
                hide3DModal();
                is3DWindowOpen = false;
            }, 2000);
        } else {
            throw new Error(data.message || 'Failed to launch 3D visualization');
        }
    } catch (error) {
        console.error('❌ Error launching 3D view:', error);
        console.error('Error details:', error.message);
        updateModal('error', 'Launch Failed', error.message);
        is3DWindowOpen = false;

        // Auto-close error modal after 3 seconds
        setTimeout(() => {
            hide3DModal();
        }, 3000);
    }
}

/**
 * Show 3D launch modal with loading state
 */
function show3DModal() {
    const modal = document.getElementById('3d-modal');
    if (modal) {
        modal.classList.add('active');
    }
}

/**
 * Hide 3D modal
 */
function hide3DModal() {
    const modal = document.getElementById('3d-modal');
    if (modal) {
        modal.classList.remove('active');
    }
}

/**
 * Update modal content
 */
function updateModal(type, title, message) {
    const modalContent = document.getElementById('modal-content');
    if (!modalContent) return;

    // Remove previous state classes
    modalContent.classList.remove('loading', 'success', 'error');

    // Add new state class
    if (type !== 'loading') {
        modalContent.classList.add(type);
    }

    // Update content
    const h3 = modalContent.querySelector('h3');
    const p = modalContent.querySelector('.modal-message');

    if (h3) h3.textContent = title;
    if (p) p.textContent = message;

    // Show/hide spinner based on type
    const spinner = modalContent.querySelector('.modal-spinner');
    if (spinner) {
        spinner.style.display = type === 'loading' ? 'block' : 'none';
    }
}

/**
 * Show generic modal
 */
function showModal(type, title, message) {
    show3DModal();
    updateModal(type, title, message);

    if (type !== 'loading') {
        setTimeout(() => {
            hide3DModal();
        }, 3000);
    }
}

/**
 * Set button loading state
 */
function setButtonLoading(isLoading) {
    const btn3D = document.getElementById('3d-view-btn');
    if (!btn3D) return;

    if (isLoading) {
        btn3D.classList.add('loading');
        btn3D.disabled = true;
    } else {
        btn3D.classList.remove('loading');
        btn3D.disabled = false;
    }
}

/**
 * Initialize when DOM is ready
 */
document.addEventListener('DOMContentLoaded', () => {
    console.log('📄 DOMContentLoaded event fired');
    initialize3DButton();
});

// Also try to initialize immediately if DOM is already loaded
if (document.readyState === 'loading') {
    console.log('⏳ DOM still loading, waiting for DOMContentLoaded...');
} else {
    console.log('✅ DOM already loaded, initializing immediately...');
    initialize3DButton();
}

// Export functions for external use
window.launch3DVisualization = launch3DVisualization;
window.show3DModal = show3DModal;
window.hide3DModal = hide3DModal;
window.initialize3DButton = initialize3DButton;
