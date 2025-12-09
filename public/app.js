const API_BASE = '/api';

// Utility Functions
function showToast(message, type = 'info') {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;
    
    const container = document.getElementById('toastContainer');
    container.appendChild(toast);
    
    setTimeout(() => {
        toast.style.animation = 'slideIn 0.3s ease reverse';
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

function showResponse(data) {
    const card = document.getElementById('responseCard');
    const content = document.getElementById('responseContent');
    content.textContent = JSON.stringify(data, null, 2);
    card.classList.remove('hidden');
    
    // Scroll to response
    card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function formatDate(dateString) {
    if (!dateString) return 'Never';
    const date = new Date(dateString);
    return date.toLocaleString();
}

function getChannelIcon(channel) {
    const icons = {
        email: '📧',
        slack: '💬',
        enrichment: '🔄'
    };
    return icons[channel] || '📍';
}

// API Functions
async function checkHealth() {
    try {
        const response = await fetch(`${API_BASE}/health`);
        const data = await response.json();
        
        const content = document.getElementById('healthContent');
        content.innerHTML = `
            <div class="detail-grid">
                <div class="detail-item">
                    <label>Status</label>
                    <span class="badge badge-success">${data.status}</span>
                </div>
                <div class="detail-item">
                    <label>Scheduler</label>
                    <span class="badge ${data.scheduler.running ? 'badge-success' : 'badge-warning'}">
                        ${data.scheduler.running ? 'Running' : 'Stopped'}
                    </span>
                </div>
                <div class="detail-item">
                    <label>Timestamp</label>
                    <span>${formatDate(data.timestamp)}</span>
                </div>
            </div>
        `;
        
        document.getElementById('healthStatus').classList.remove('hidden');
        showToast('System is healthy!', 'success');
        showResponse(data);
    } catch (error) {
        showToast('Health check failed: ' + error.message, 'error');
    }
}

async function addPOI(event) {
    event.preventDefault();
    
    const email = document.getElementById('email').value;
    const linkedinUrl = document.getElementById('linkedinUrl').value;
    const personId = document.getElementById('personId').value;
    
    if (!email && !linkedinUrl && !personId) {
        showToast('Please provide at least one identifier', 'error');
        return;
    }
    
    const identifier = {};
    if (email) identifier.email = email;
    if (linkedinUrl) identifier.linkedinUrl = linkedinUrl;
    if (personId) identifier.personId = personId;
    
    const frequency = document.getElementById('frequency').value;
    const channelCheckboxes = document.querySelectorAll('input[name="channels"]:checked');
    const channels = Array.from(channelCheckboxes).map(cb => cb.value);
    
    const body = { identifier };
    
    if (frequency || channels.length > 0) {
        body.config = {};
        if (frequency) body.config.frequencyMinutes = parseInt(frequency);
        if (channels.length > 0) body.config.channels = channels;
    }
    
    try {
        const response = await fetch(`${API_BASE}/pois`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body)
        });
        
        const data = await response.json();
        
        if (response.ok) {
            showToast('POI added successfully!', 'success');
            showResponse(data);
            document.getElementById('addPoiForm').reset();
            // Re-check default channels
            document.querySelectorAll('input[name="channels"]').forEach((cb, i) => {
                cb.checked = i < 2; // Check first two by default
            });
            loadPOIs();
        } else {
            showToast('Failed to add POI: ' + data.error, 'error');
            showResponse(data);
        }
    } catch (error) {
        showToast('Error adding POI: ' + error.message, 'error');
    }
}

async function loadPOIs() {
    try {
        const response = await fetch(`${API_BASE}/pois`);
        const data = await response.json();
        
        const list = document.getElementById('poiList');
        
        if (data.data.length === 0) {
            list.innerHTML = `
                <div class="empty-state">
                    <div class="empty-icon">📭</div>
                    <h3>No POIs Yet</h3>
                    <p>Add your first person above to start monitoring!</p>
                    <div class="empty-hint">
                        <strong>Quick Start:</strong>
                        <ol>
                            <li>Enter an email, LinkedIn URL, or ID above</li>
                            <li>Click "Add POI"</li>
                            <li>Your first monitored person will appear here</li>
                        </ol>
                    </div>
                </div>
            `;
            return;
        }
        
        list.innerHTML = data.data.map(poi => {
            const identifierText = poi.identifier.email || poi.identifier.linkedinUrl || poi.identifier.personId;
            const identifierType = poi.identifier.email ? 'Email' : poi.identifier.linkedinUrl ? 'LinkedIn' : 'Person ID';
            
            return `
                <div class="poi-item">
                    <div class="poi-header">
                        <div class="poi-identifier">
                            <h3>${identifierText}</h3>
                            <p>${identifierType} • ID: ${poi.id.substring(0, 8)}...</p>
                        </div>
                        <div class="poi-actions">
                            <button onclick="refreshPOI('${poi.id}')" class="btn btn-success btn-sm" title="Check for changes now">
                                <span class="icon">🔄</span> Refresh
                            </button>
                            <button onclick="viewPOI('${poi.id}')" class="btn btn-secondary btn-sm" title="View full details and update settings">
                                <span class="icon">👁️</span> View
                            </button>
                            <button onclick="confirmDeletePOI('${poi.id}', '${identifierText.replace(/'/g, "\\'")}')" class="btn btn-danger btn-sm" title="Stop monitoring and remove this POI">
                                <span class="icon">🗑️</span> Remove
                            </button>
                        </div>
                    </div>
                    <div class="poi-meta">
                        <div class="poi-meta-item">
                            <label>Frequency</label>
                            <span>${poi.config.frequencyMinutes} minutes</span>
                        </div>
                        <div class="poi-meta-item">
                            <label>Channels</label>
                            <span>${poi.config.channels.map(c => getChannelIcon(c) + ' ' + c).join(', ')}</span>
                        </div>
                        <div class="poi-meta-item">
                            <label>Last Refresh</label>
                            <span>${formatDate(poi.lastRefreshAt)}</span>
                        </div>
                        <div class="poi-meta-item">
                            <label>Next Refresh</label>
                            <span>${formatDate(poi.nextRefreshAt)}</span>
                        </div>
                    </div>
                </div>
            `;
        }).join('');
        
        showToast(`Loaded ${data.data.length} POI(s)`, 'info');
    } catch (error) {
        showToast('Error loading POIs: ' + error.message, 'error');
    }
}

async function viewPOI(id) {
    try {
        const response = await fetch(`${API_BASE}/pois/${id}`);
        const data = await response.json();
        
        if (!response.ok) {
            showToast('Failed to load POI details', 'error');
            return;
        }
        
        const poi = data.data;
        const identifierText = poi.identifier.email || poi.identifier.linkedinUrl || poi.identifier.personId;
        
        const content = document.getElementById('poiModalContent');
        content.innerHTML = `
            <div class="detail-section">
                <h3>Identifier</h3>
                <div class="detail-grid">
                    <div class="detail-item">
                        <label>ID</label>
                        <span>${poi.id}</span>
                    </div>
                    ${poi.identifier.email ? `
                    <div class="detail-item">
                        <label>Email</label>
                        <span>${poi.identifier.email}</span>
                    </div>` : ''}
                    ${poi.identifier.linkedinUrl ? `
                    <div class="detail-item">
                        <label>LinkedIn URL</label>
                        <span>${poi.identifier.linkedinUrl}</span>
                    </div>` : ''}
                    ${poi.identifier.personId ? `
                    <div class="detail-item">
                        <label>Person ID</label>
                        <span>${poi.identifier.personId}</span>
                    </div>` : ''}
                </div>
            </div>
            
            <div class="detail-section">
                <h3>Configuration</h3>
                <div class="detail-grid">
                    <div class="detail-item">
                        <label>Refresh Frequency</label>
                        <span>${poi.config.frequencyMinutes} minutes</span>
                    </div>
                    <div class="detail-item">
                        <label>Notification Channels</label>
                        <span>${poi.config.channels.map(c => getChannelIcon(c) + ' ' + c).join(', ')}</span>
                    </div>
                </div>
                <div style="margin-top: 1rem;">
                    <label style="display: block; margin-bottom: 0.5rem; font-size: 0.875rem; color: var(--text-secondary);">
                        Change Check Frequency
                        <span style="display: block; font-size: 0.75rem; margin-top: 0.25rem;">How often to automatically check for changes</span>
                    </label>
                    <div style="display: flex; gap: 0.5rem; align-items: center;">
                        <input type="number" id="updateFrequency" value="${poi.config.frequencyMinutes}" min="1" 
                               placeholder="e.g., 30"
                               style="flex: 1; padding: 0.5rem; border: 1px solid var(--border-color); border-radius: 8px;">
                        <span style="color: var(--text-secondary);">minutes</span>
                        <button onclick="updatePOI('${poi.id}')" class="btn btn-primary btn-sm" title="Save new frequency">Update</button>
                    </div>
                    <span style="display: block; margin-top: 0.5rem; font-size: 0.75rem; color: var(--text-secondary);">
                        💡 Tip: Use 1 for testing, 30-60 for normal monitoring
                    </span>
                </div>
            </div>
            
            <div class="detail-section">
                <h3>Refresh Status</h3>
                <div class="detail-grid">
                    <div class="detail-item">
                        <label>Created At</label>
                        <span>${formatDate(poi.createdAt)}</span>
                    </div>
                    <div class="detail-item">
                        <label>Last Updated</label>
                        <span>${formatDate(poi.updatedAt)}</span>
                    </div>
                    <div class="detail-item">
                        <label>Last Refresh</label>
                        <span>${formatDate(poi.lastRefreshAt)}</span>
                    </div>
                    <div class="detail-item">
                        <label>Next Refresh</label>
                        <span>${formatDate(poi.nextRefreshAt)}</span>
                    </div>
                </div>
            </div>
            
            <div style="display: flex; gap: 1rem; margin-top: 2rem; flex-wrap: wrap;">
                <button onclick="refreshPOI('${poi.id}'); closeModal();" class="btn btn-success" title="Check for changes immediately">
                    <span class="icon">🔄</span> Check for Changes Now
                </button>
                <button onclick="closeModal()" class="btn btn-secondary">Close</button>
                <button onclick="confirmDeletePOI('${poi.id}', '${identifierText.replace(/'/g, "\\'")}'); closeModal();" class="btn btn-danger" title="Stop monitoring and delete this POI">
                    <span class="icon">🗑️</span> Remove POI
                </button>
            </div>
            <div style="margin-top: 1rem; padding: 1rem; background: rgba(59, 130, 246, 0.05); border-left: 3px solid var(--primary-color); border-radius: 4px;">
                <p style="margin: 0; font-size: 0.875rem; color: var(--text-secondary);">
                    <strong>💡 What happens on refresh:</strong><br>
                    1. Fetches current data for this person<br>
                    2. Compares with last saved snapshot<br>
                    3. If changes found, triggers selected alerts (${poi.config.channels.join(', ')})<br>
                    4. Updates "Last Refresh" timestamp
                </p>
            </div>
        `;
        
        document.getElementById('poiModal').classList.remove('hidden');
    } catch (error) {
        showToast('Error loading POI: ' + error.message, 'error');
    }
}

async function updatePOI(id) {
    const frequency = document.getElementById('updateFrequency').value;
    
    if (!frequency || frequency < 1) {
        showToast('Frequency must be at least 1 minute', 'error');
        return;
    }
    
    try {
        const response = await fetch(`${API_BASE}/pois/${id}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ frequencyMinutes: parseInt(frequency) })
        });
        
        const data = await response.json();
        
        if (response.ok) {
            showToast('POI updated successfully!', 'success');
            closeModal();
            loadPOIs();
        } else {
            showToast('Failed to update POI: ' + data.error, 'error');
        }
    } catch (error) {
        showToast('Error updating POI: ' + error.message, 'error');
    }
}

async function refreshPOI(id) {
    showToast('Checking for changes...', 'info');
    
    try {
        const response = await fetch(`${API_BASE}/pois/${id}/refresh`, {
            method: 'POST'
        });
        
        const data = await response.json();
        
        if (response.ok) {
            const delta = data.data.delta;
            const hasChanges = delta.hasChanges;
            const changeCount = delta.changes.length;
            const actionCount = data.data.actionResults.length;
            
            const message = hasChanges
                ? `Found ${changeCount} change(s)! ${actionCount} alert(s) sent.`
                : 'No changes detected.';
            
            showToast(message, hasChanges ? 'success' : 'info');
            showResponse(data);
            loadPOIs();
            
            // Always show results modal (with changes or no changes)
            showRefreshResults(data.data);
        } else {
            showToast('Failed to refresh POI: ' + data.error, 'error');
            showResponse(data);
        }
    } catch (error) {
        showToast('Error refreshing POI: ' + error.message, 'error');
    }
}

function showRefreshResults(data) {
    const { delta, actionResults, poi } = data;
    const hasChanges = delta.hasChanges;
    const changes = delta.changes;
    
    const content = document.getElementById('poiModalContent');
    
    // Build changes section
    let changesHtml = '';
    if (hasChanges && changes.length > 0) {
        changesHtml = `
            <div class="detail-section">
                <h3>🔍 Changes Detected (${changes.length})</h3>
                <div class="changes-list">
                    ${changes.map(change => {
                        const isNew = change.oldValue === null || change.oldValue === undefined;
                        const isDeleted = change.newValue === undefined;
                        const isModified = !isNew && !isDeleted;
                        
                        let changeType = '';
                        let changeClass = '';
                        if (isNew) {
                            changeType = 'NEW';
                            changeClass = 'change-new';
                        } else if (isDeleted) {
                            changeType = 'REMOVED';
                            changeClass = 'change-deleted';
                        } else {
                            changeType = 'CHANGED';
                            changeClass = 'change-modified';
                        }
                        
                        return `
                            <div class="change-item ${changeClass}">
                                <div class="change-header">
                                    <strong>${change.field}</strong>
                                    <span class="change-badge">${changeType}</span>
                                </div>
                                ${isModified ? `
                                    <div class="change-comparison">
                                        <div class="change-before">
                                            <label>❌ Before</label>
                                            <div class="value-box old-value">${formatValue(change.oldValue)}</div>
                                        </div>
                                        <div class="change-arrow">→</div>
                                        <div class="change-after">
                                            <label>✅ After</label>
                                            <div class="value-box new-value">${formatValue(change.newValue)}</div>
                                        </div>
                                    </div>
                                ` : isNew ? `
                                    <div class="change-single">
                                        <label>✨ New Value</label>
                                        <div class="value-box new-value">${formatValue(change.newValue)}</div>
                                    </div>
                                ` : `
                                    <div class="change-single">
                                        <label>🗑️ Removed</label>
                                        <div class="value-box old-value">${formatValue(change.oldValue)}</div>
                                    </div>
                                `}
                            </div>
                        `;
                    }).join('')}
                </div>
            </div>
        `;
    } else {
        changesHtml = `
            <div class="detail-section">
                <div class="no-changes">
                    <div class="no-changes-icon">✅</div>
                    <h3>No Changes Detected</h3>
                    <p>All monitored data remains the same since last check.</p>
                </div>
            </div>
        `;
    }
    
    // Build action results section
    let actionsHtml = '';
    if (actionResults.length > 0) {
        actionsHtml = `
            <div class="detail-section">
                <h3>🔔 Alerts Sent (${actionResults.length})</h3>
                <div class="action-results">
                    ${actionResults.map(result => `
                        <div class="action-result ${result.success ? 'success' : 'error'}">
                            <span style="flex: 1;">
                                ${getChannelIcon(result.action)} <strong>${result.action}</strong>: ${result.message}
                            </span>
                            <span class="badge ${result.success ? 'badge-success' : 'badge-danger'}">
                                ${result.success ? '✓ Sent' : '✗ Failed'}
                            </span>
                        </div>
                    `).join('')}
                </div>
            </div>
        `;
    }
    
    content.innerHTML = `
        <div class="refresh-results">
            <div class="results-header">
                <h2>${hasChanges ? '📊 Changes Found!' : '✨ All Up to Date'}</h2>
                <p>${hasChanges ? `Detected ${changes.length} change(s) in monitored data` : 'No changes since last check'}</p>
            </div>
            
            ${changesHtml}
            ${actionsHtml}
            
            <div style="margin-top: 2rem; text-align: center;">
                <button onclick="closeModal()" class="btn btn-primary">Got It</button>
            </div>
        </div>
    `;
    
    document.getElementById('poiModal').classList.remove('hidden');
}

function formatValue(value) {
    if (value === null || value === undefined) {
        return '<em style="color: var(--text-secondary);">empty</em>';
    }
    if (typeof value === 'object') {
        return JSON.stringify(value);
    }
    return String(value);
}

function closeModal() {
    document.getElementById('poiModal').classList.add('hidden');
}

// Close modal when clicking outside
document.getElementById('poiModal').addEventListener('click', (e) => {
    if (e.target.id === 'poiModal') {
        closeModal();
    }
});

// Load POIs on page load
document.addEventListener('DOMContentLoaded', () => {
    loadPOIs();
    checkHealth();
});

// Delete POI with confirmation
async function confirmDeletePOI(id, identifier) {
    const confirmed = confirm(`Are you sure you want to stop monitoring "${identifier}"?\n\nThis will:\n• Stop all automatic refreshes\n• Remove all saved snapshots\n• Delete this POI permanently\n\nThis action cannot be undone.`);
    
    if (!confirmed) {
        return;
    }
    
    showToast('Removing POI...', 'info');
    
    try {
        const response = await fetch(`${API_BASE}/pois/${id}`, {
            method: 'DELETE'
        });
        
        if (response.ok) {
            showToast('POI removed successfully', 'success');
            loadPOIs();
            closeModal();
        } else {
            const data = await response.json();
            showToast('Failed to remove POI: ' + data.error, 'error');
        }
    } catch (error) {
        showToast('Error removing POI: ' + error.message, 'error');
    }
}

// Auto-refresh POI list every 30 seconds
setInterval(loadPOIs, 30000);

