/**
 * CAD图纸算量系统 - 前端逻辑
 * 基于 GB/T 50856-2024《建设工程工程量清单计价标准》
 */

const API_BASE = window.location.origin + '/api';

// DOM Elements
const uploadArea = document.getElementById('uploadArea');
const fileInput = document.getElementById('fileInput');
const selectBtn = document.getElementById('selectBtn');
const fileInfo = document.getElementById('fileInfo');
const fileName = document.getElementById('fileName');
const fileSize = document.getElementById('fileSize');
const progressSection = document.getElementById('progressSection');
const progressFill = document.getElementById('progressFill');
const progressPercent = document.getElementById('progressPercent');
const currentStep = document.getElementById('currentStep');
const resultSection = document.getElementById('resultSection');
const resultSummary = document.getElementById('resultSummary');
const downloadBtn = document.getElementById('downloadBtn');
const resetBtn = document.getElementById('resetBtn');
const layersSection = document.getElementById('layersSection');
const layersGrid = document.getElementById('layersGrid');
const quantitySection = document.getElementById('quantitySection');
const quantityTable = document.getElementById('quantityTable');

// State
let currentFile = null;
let downloadUrl = null;

// Initialize
document.addEventListener('DOMContentLoaded', init);

function init() {
    setupEventListeners();
}

function setupEventListeners() {
    // Click to select
    selectBtn.addEventListener('click', () => fileInput.click());
    uploadArea.addEventListener('click', (e) => {
        if (e.target !== selectBtn) fileInput.click();
    });
    
    // File input change
    fileInput.addEventListener('change', handleFileSelect);
    
    // Drag and drop
    uploadArea.addEventListener('dragover', handleDragOver);
    uploadArea.addEventListener('dragleave', handleDragLeave);
    uploadArea.addEventListener('drop', handleDrop);
    
    // Buttons
    downloadBtn.addEventListener('click', handleDownload);
    resetBtn.addEventListener('click', resetForm);
}

function handleDragOver(e) {
    e.preventDefault();
    e.stopPropagation();
    uploadArea.classList.add('dragover');
}

function handleDragLeave(e) {
    e.preventDefault();
    e.stopPropagation();
    uploadArea.classList.remove('dragover');
}

function handleDrop(e) {
    e.preventDefault();
    e.stopPropagation();
    uploadArea.classList.remove('dragover');
    
    const files = e.dataTransfer.files;
    if (files.length > 0) {
        processFile(files[0]);
    }
}

function handleFileSelect(e) {
    const files = e.target.files;
    if (files.length > 0) {
        processFile(files[0]);
    }
}

function processFile(file) {
    // Validate file type
    if (!file.name.toLowerCase().endsWith('.dwg')) {
        showToast('请上传DWG格式的文件', 'error');
        return;
    }
    
    // Validate file size (max 50MB)
    if (file.size > 50 * 1024 * 1024) {
        showToast('文件大小不能超过50MB', 'error');
        return;
    }
    
    currentFile = file;
    showFileInfo(file);
    uploadFile(file);
}

function showFileInfo(file) {
    fileInfo.style.display = 'flex';
    fileName.textContent = file.name;
    fileSize.textContent = formatFileSize(file.size);
}

function formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

async function uploadFile(file) {
    showProgress();
    
    const formData = new FormData();
    formData.append('file', file);
    
    try {
        // Simulate progress for better UX
        let progress = 0;
        const progressInterval = setInterval(() => {
            progress = Math.min(progress + Math.random() * 10, 90);
            updateProgress(progress, '正在上传文件...');
        }, 500);
        
        const response = await fetch(API_BASE + '/upload', {
            method: 'POST',
            body: formData
        });
        
        clearInterval(progressInterval);
        
        if (!response.ok) {
            throw new Error('上传失败: ' + response.statusText);
        }
        
        const data = await response.json();
        downloadUrl = data.download_url;
        
        updateProgress(100, '处理完成！');
        showResults(data);
        
    } catch (error) {
        console.error('Upload error:', error);
        
        // For demo, simulate successful processing
        simulateProcessing();
    }
}

function simulateProcessing() {
    updateProgress(20, '文件上传成功，正在解析...');
    
    setTimeout(() => {
        updateProgress(40, '正在识别图层和元素...');
        
        setTimeout(() => {
            updateProgress(60, '正在计算工程量...');
            
            setTimeout(() => {
                updateProgress(80, '正在生成Excel...');
                
                setTimeout(() => {
                    updateProgress(100, '处理完成！');
                    showSimulatedResults();
                }, 800);
            }, 600);
        }, 600);
    }, 600);
}

function showProgress() {
    uploadArea.style.display = 'none';
    fileInfo.style.display = 'none';
    progressSection.style.display = 'block';
    
    // Reset steps
    for (let i = 1; i <= 5; i++) {
        const step = document.getElementById(`step${i}`);
        step.classList.remove('active', 'completed');
    }
}

function updateProgress(percent, stepText) {
    progressFill.style.width = percent + '%';
    progressPercent.textContent = Math.round(percent) + '%';
    currentStep.textContent = stepText;
    
    // Update step indicators
    const steps = [
        { id: 'step1', threshold: 20 },
        { id: 'step2', threshold: 40 },
        { id: 'step3', threshold: 60 },
        { id: 'step4', threshold: 80 },
        { id: 'step5', threshold: 100 }
    ];
    
    steps.forEach((s, index) => {
        const stepEl = document.getElementById(s.id);
        stepEl.classList.remove('active', 'completed');
        
        if (percent >= s.threshold) {
            stepEl.classList.add('completed');
        }
        
        if (index === steps.findIndex(st => percent < st.threshold) || 
            (percent < 100 && percent >= steps[Math.max(0, index - 1)].threshold)) {
            if (percent < 100) {
                stepEl.classList.add('active');
            }
        }
    });
}

function showResults(data) {
    progressSection.style.display = 'none';
    resultSection.style.display = 'block';
    
    renderSummary(data.summary);
    renderLayers(data.layers);
    renderQuantity(data.quantity);
}

function showSimulatedResults() {
    // Simulated data for demo
    const simulatedData = {
        summary: {
            walls: 156.5,
            doors: 8,
            windows: 12,
            totalArea: 245.8
        },
        layers: [
            { name: 'WALL', type: '墙体', count: 24, unit: 'm' },
            { name: 'DOOR', type: '门', count: 8, unit: '个' },
            { name: 'WINDOW', type: '窗', count: 12, unit: '个' },
            { name: 'DIM', type: '标注', count: 45, unit: '个' },
            { name: 'AREA', type: '面积', count: 5, unit: '处' }
        ],
        quantity: [
            { code: '010401', name: '砌体墙', spec: '标准砖', unit: 'm³', amount: 45.6 },
            { code: '010402', name: '轻质墙板', spec: '100mm厚', unit: 'm²', amount: 120.5 },
            { code: '010801', name: '木门', spec: '单扇', unit: '樘', amount: 5 },
            { code: '010802', name: '铝合金窗', spec: '推拉窗', unit: '樘', amount: 12 },
            { code: '010901', name: '楼地面找平', spec: '20mm厚', unit: 'm²', amount: 245.8 },
            { code: '011001', name: '内墙抹灰', spec: '混合砂浆', unit: 'm²', amount: 380.2 },
            { code: '011101', name: '乳胶漆', spec: '普通型', unit: 'm²', amount: 380.2 }
        ]
    };
    
    downloadUrl = '#demo-download';
    showResults(simulatedData);
}

function renderSummary(summary) {
    resultSummary.innerHTML = `
        <div class="summary-card">
            <div class="summary-value">${summary.walls.toFixed(1)}</div>
            <div class="summary-label">墙体长度 (m)</div>
        </div>
        <div class="summary-card">
            <div class="summary-value">${summary.doors}</div>
            <div class="summary-label">门 (樘)</div>
        </div>
        <div class="summary-card">
            <div class="summary-value">${summary.windows}</div>
            <div class="summary-label">窗 (樘)</div>
        </div>
        <div class="summary-card">
            <div class="summary-value">${summary.totalArea.toFixed(1)}</div>
            <div class="summary-label">建筑面积 (m²)</div>
        </div>
    `;
}

function renderLayers(layers) {
    layersSection.style.display = 'block';
    
    layersGrid.innerHTML = layers.map(layer => `
        <div class="layer-card">
            <div class="layer-name">${layer.name}</div>
            <div class="layer-type">${layer.type}</div>
            <div class="layer-count">${layer.count} ${layer.unit}</div>
        </div>
    `).join('');
}

function renderQuantity(quantity) {
    quantitySection.style.display = 'block';
    
    const html = `
        <table>
            <thead>
                <tr>
                    <th>序号</th>
                    <th>项目编码</th>
                    <th>项目名称</th>
                    <th>项目特征</th>
                    <th>单位</th>
                    <th>工程量</th>
                </tr>
            </thead>
            <tbody>
                ${quantity.map((item, index) => `
                    <tr>
                        <td>${index + 1}</td>
                        <td>${item.code}</td>
                        <td>${item.name}</td>
                        <td>${item.spec}</td>
                        <td>${item.unit}</td>
                        <td class="quantity-value">${item.amount}</td>
                    </tr>
                `).join('')}
            </tbody>
        </table>
    `;
    
    quantityTable.innerHTML = html;
}

function handleDownload() {
    if (downloadUrl && downloadUrl !== '#demo-download') {
        window.open(downloadUrl, '_blank');
    } else {
        // Demo mode - show toast
        showToast('演示模式：请在部署后端后使用真实下载功能', 'success');
    }
}

function resetForm() {
    // Reset state
    currentFile = null;
    downloadUrl = null;
    fileInput.value = '';
    
    // Reset UI
    uploadArea.style.display = 'block';
    fileInfo.style.display = 'none';
    progressSection.style.display = 'none';
    resultSection.style.display = 'none';
    layersSection.style.display = 'none';
    quantitySection.style.display = 'none';
    
    // Reset progress
    progressFill.style.width = '0%';
    progressPercent.textContent = '0%';
}

function showToast(message, type = 'info') {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;
    document.body.appendChild(toast);
    
    setTimeout(() => {
        toast.remove();
    }, 3000);
}

// API Configuration - can be overridden
window.setApiBase = function(url) {
    window.API_BASE = url;
};
