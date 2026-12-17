// Google Fonts 异步启用：MV3 CSP 禁止 inline onload，改由 JS 在字体样式表加载完成后切换 media
(function () {
  var gf = document.getElementById('gfAsync');
  if (gf) gf.addEventListener('load', function () { gf.media = 'all'; });
})();

// 记录反向同步（v0.25.0）：localStorage 写入 → chrome.storage（扩展侧同步，映射表见 background.js）
        function elRelayRecord(key, value) {
            try {
                if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.id) {
                    chrome.runtime.sendMessage({ action: 'linguaflow:saveRecord', key: key, value: value }, function () {});
                } else {
                    (window.top || window).postMessage({ source: 'linguaflow-page', type: 'save-record', key: key, value: value }, '*');
                }
            } catch (e) {}
        }

// ===== Chrome Extension Storage Adapter =====
        // Safely bridge localStorage <-> chrome.storage.local
        // If anything fails, fall back to native localStorage (page still works)
        (function() {
          try {
            if (typeof chrome === 'undefined' || !chrome.storage || !chrome.storage.local) return;

            // Test that chrome.storage.local actually works
            chrome.storage.local.get('__test__', function() {
              if (chrome.runtime.lastError) return;
            });

            // 同步引导：以 chrome.storage 为权威源。
            // 远端已有值 → 拉回本页 localStorage（扩展页的本地副本可能是上次会话的
            // 旧数据，反向覆盖会让网页端新记录"消失"）；远端没有 → 才把本地数据迁移上去。
            try {
              var keys = ['apiConfig', 'englishLearningData', 'learningHistory'];
              chrome.storage.local.get(keys, function (res) {
                if (chrome.runtime.lastError) return;
                var patch = {};
                keys.forEach(function (k) {
                  var remote = res ? res[k] : undefined;
                  var localRaw = window.localStorage.getItem(k);
                  if (remote === undefined || remote === null) {
                    if (localRaw !== null) { try { patch[k] = JSON.parse(localRaw); } catch (e) {} }
                  } else {
                    try { window.localStorage.setItem(k, typeof remote === 'string' ? remote : JSON.stringify(remote)); } catch (e) {}
                  }
                });
                if (Object.keys(patch).length) chrome.storage.local.set(patch);
              });
            } catch(e) {}

            // Listen for changes from other extension pages
            chrome.storage.onChanged.addListener(function(changes) {
              Object.keys(changes).forEach(function(k) {
                if (changes[k].newValue !== undefined) {
                  // chrome.storage 的值可能是对象，必须序列化后写入 localStorage，
                  // 否则存成 "[object Object]" 会毒化共享 origin 的其他模块（JSON.parse 崩溃）
                  try {
                    var nv = changes[k].newValue;
                    window.localStorage.setItem(k, typeof nv === 'string' ? nv : JSON.stringify(nv));
                  } catch(e) {}
                }
              });
            });
          } catch(e) {
            // Any error -> use native localStorage, page still functional
            console.warn('[EnglishLearning] Storage adapter skipped:', e.message);
          }
        })();

        console.log('%c✨ 英语学习助手 v5.0 已加载', 'color: #F59E0B; font-size: 18px; font-weight: bold;');

        const wordEditor = MdEditor.create(document.getElementById('wordInput'), {
          placeholder: '输入英文单词/短语或中文，例如: apple / 苹果 / hello world',
          onInput: updateMdPreview
        });

        // 当前展示结果对应的 Markdown 原文（结果区复制 / 微信格式转换用）
        let currentResultMd = '';
        let autoCardLastText = '';
        let cardRate = 1;
        try {
            const savedRate = parseFloat(localStorage.getItem('englishCardRate'));
            if (isFinite(savedRate) && savedRate >= 0.5 && savedRate <= 2) cardRate = savedRate;
        } catch (e) {}

        // 学习卡当前类型：word（单词卡）/ sentence（句子卡）
        let currentCardMode = 'word';

        // ===== MdEditor helpers =====
        let _mdPreviewOpen = false;
        function toggleMdPreview() {
          _mdPreviewOpen = !_mdPreviewOpen;
          const panel = document.getElementById('mdPreviewPanel');
          const btn = document.getElementById('previewToggleBtn');
          if (_mdPreviewOpen) {
            panel.style.display = 'block';
            if (btn) btn.classList.add('active');
            updateMdPreview();
          } else {
            panel.style.display = 'none';
            if (btn) btn.classList.remove('active');
          }
        }
        function updateMdPreview() {
          if (!_mdPreviewOpen || !wordEditor) return;
          const text = wordEditor.getMarkdown();
          const preview = document.getElementById('mdPreviewContent');
          if (preview) {
            if (text.trim()) {
              preview.innerHTML = renderMarkdown(text);
            } else {
              preview.innerHTML = '<p style="color:var(--el-text-faint);font-style:italic;">输入内容即可实时预览...</p>';
            }
          }
        }

        const presets = {
            deepseek: { url: 'https://api.deepseek.com', model: 'deepseek-v4-pro' },
            openai: { url: 'https://api.openai.com/v1', model: 'gpt-4o' },
            siliconflow: { url: 'https://api.siliconflow.cn/v1', model: 'Pro/deepseek-ai/DeepSeek-V3' },
            ollama: { url: 'http://localhost:11434/v1', model: 'llama2' },
            custom: { url: '', model: '' }
        };

        function usePreset(service) {
            const preset = presets[service];
            document.getElementById('apiUrl').value = preset.url;
            document.getElementById('modelName').value = preset.model;
            
            if (service === 'custom') {
                document.getElementById('apiUrl').focus();
            }
            
            showTestResult('info', `已选择预设，请填写 API Key 后测试连接`);
        }

        async function testApiConnection() {
            const apiUrl = document.getElementById('apiUrl').value.trim();
            const apiKey = document.getElementById('apiKey').value.trim();
            const modelName = document.getElementById('modelName').value.trim();
            const testBtn = document.getElementById('testBtn');
            
            if (!apiUrl || !apiKey || !modelName) {
                showTestResult('error', '请填写完整的API配置信息');
                return;
            }
            
            testBtn.innerHTML = '<svg viewBox="0 0 24 24" style="width:18px;height:18px;stroke:currentColor;stroke-width:1.5;fill:none;animation:elSpin 0.8s linear infinite"><circle cx="12" cy="12" r="10" stroke-dasharray="30 70"/></svg> 测试中...';
            testBtn.disabled = true;

            try {
                // URL 归一化 + 推理模型参数自适应：与 AiService.chat() 同一模式（推理模型不发送 max_tokens）
                const _as = window.AiService || {};
                const _url = _as.buildUrl ? _as.buildUrl(apiUrl) : apiUrl.replace(/\/+$/, '') + '/chat/completions';
                const _reasoning = _as.isReasoningModel ? _as.isReasoningModel(modelName) : false;
                const _pf = _as.proxyFetch || fetch;
                const reqBody = { model: modelName, messages: [{ role: 'user', content: 'Hello! Connection test.' }] };
                if (!_reasoning) reqBody.max_tokens = 50;
                const response = await _pf(_url, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${apiKey}`
                    },
                    body: JSON.stringify(reqBody)
                });

                if (!response.ok) {
                    await response.text();
                    throw new Error(`HTTP ${response.status}: ${response.statusText}`);
                }
                
                const data = await response.json();
                const reply = data.choices[0].message.content;
                
                showTestResult('success', `连接成功！模型: ${data.model || modelName}<br><p>AI回复: ${escapeHtml(reply)}</p><p style="margin-top: 10px;"><strong>配置可以正常使用！</strong></p>`);
                
            } catch (error) {
                showTestResult('error', `连接失败<br><p><strong>错误:</strong> ${escapeHtml(error.message)}</p>`);
            } finally {
                testBtn.innerHTML = '<svg viewBox="0 0 24 24" style="width:18px;height:18px;stroke:currentColor;stroke-width:1.5;fill:none"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg> 测试连接';
                testBtn.disabled = false;
            }
        }

        function showTestResult(type, message) {
            const testResult = document.getElementById('testResult');
            testResult.className = `el-test-result ${type}`;
            testResult.innerHTML = message;
        }

        function escapeHtml(text) {
            const div = document.createElement('div');
            div.textContent = text;
            return div.innerHTML;
        }

        function saveApiConfig() {
            const apiUrl = document.getElementById('apiUrl').value.trim();
            const apiKey = document.getElementById('apiKey').value.trim();
            const modelName = document.getElementById('modelName').value.trim();
            
            if (!apiUrl || !apiKey || !modelName) {
                showTestResult('error', '请填写完整的API配置信息');
                return;
            }
            
            localStorage.setItem('apiConfig', JSON.stringify({ apiUrl, apiKey, modelName, savedAt: new Date().toISOString() }));
            showTestResult('success', `配置已保存！<br><p>URL: ${apiUrl}</p><p>Model: ${modelName}</p>`);
        }

        function clearApiConfig() {
            if (confirm('确定要清除API配置吗?')) {
                document.getElementById('apiUrl').value = '';
                document.getElementById('apiKey').value = '';
                document.getElementById('modelName').value = '';
                localStorage.removeItem('apiConfig');
                document.getElementById('testResult').style.display = 'none';
                document.querySelectorAll('.el-preset-card').forEach(card => card.classList.remove('active'));
            }
        }

        function loadApiConfig() {
            if (window.__elExtSynced) return; // v0.40.0: 已被扩展同步覆盖时，不用旧 localStorage 值回填
            var config;
            try { config = JSON.parse(localStorage.getItem('apiConfig')); } catch(e) { config = null; }
            if (config) {
                document.getElementById('apiUrl').value = config.apiUrl || '';
                document.getElementById('apiKey').value = config.apiKey || '';
                document.getElementById('modelName').value = config.modelName || '';
            }
        }

        // ===== 插件配置同步（LinguaFlow 扩展广播） =====
        function applySyncedApiConfig(cfg) {
            if (!cfg || !cfg.baseUrl) return;
            window.__elExtSynced = true;
            const apiUrlEl = document.getElementById('apiUrl');
            const apiKeyEl = document.getElementById('apiKey');
            const modelEl = document.getElementById('modelName');
            if (cfg.baseUrl && apiUrlEl) apiUrlEl.value = cfg.baseUrl;
            if (cfg.apiKey && apiKeyEl) apiKeyEl.value = cfg.apiKey;
            if (cfg.model && modelEl) modelEl.value = cfg.model;
            try {
                localStorage.setItem('apiConfig', JSON.stringify({ apiUrl: cfg.baseUrl, apiKey: cfg.apiKey, modelName: cfg.model, savedAt: new Date().toISOString() }));
            } catch (e) {}
            if (typeof showTestResult === 'function') showTestResult('success', `已同步插件配置（Base URL / API Key / Model）`);
        }
        // 网页环境：content script 通过 postMessage 广播
        window.addEventListener('message', (e) => {
            const d = e.data;
            if (d && d.source === 'linguaflow-extension' && d.config) applySyncedApiConfig(d.config);
        });
        // 扩展环境：直接监听 chrome.storage
        if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.onChanged) {
            chrome.storage.onChanged.addListener((changes, area) => {
                if ((area === 'local' || (area && area.areaName === 'local')) && changes.config && changes.config.newValue) {
                    applySyncedApiConfig(changes.config.newValue);
                }
            });
            chrome.storage.local.get(['config'], ({ config: xcfg }) => {
                if (xcfg && xcfg.baseUrl) applySyncedApiConfig(xcfg);
            });
        }
        // v0.40.0 配置同步补强：storage 事件通道 —— 顶层 content.js 写 translate_config、
        // 桥接适配器写 config；postMessage 只触达顶层窗口，跨窗口/iframe 场景 storage 事件才是可靠通道
        window.addEventListener('storage', function (e) {
            if (!e.newValue || (e.key !== 'translate_config' && e.key !== 'config')) return;
            try {
                var c = JSON.parse(e.newValue);
                if (c && c.baseUrl) applySyncedApiConfig(c);
            } catch (err) {}
        });
        // v0.41.0 复用其他页面已验证可用的统一配置同步通道（AiService.initConfigSync：
        // 扩展环境 chrome.storage.onChanged + 启动 get('config')；网页环境 postMessage +
        // v0.55.1 启动握手）。修复：此前漏写调用括号从未执行，重开页面停留在旧 apiConfig
        (function () {
            try {
                var Ai = window.AiService;
                if (Ai && typeof Ai.initConfigSync === 'function') {
                    Ai.initConfigSync(function (cfg) {
                        if (cfg && cfg.baseUrl) applySyncedApiConfig(cfg);
                    });
                }
            } catch (e) {}
        })();

        function toggleSection(sectionId) {
            const content = document.getElementById(`${sectionId}-content`);
            const icon = document.getElementById(`apiConfig-icon`);
            const header = document.getElementById(`${sectionId}Header`);
            if (!content || !icon) return;
            const opening = content.classList.contains('collapsed');
            content.classList.toggle('collapsed', !opening);
            icon.classList.toggle('collapsed', !opening);
            icon.setAttribute('aria-expanded', opening ? 'true' : 'false');
            if (header) header.setAttribute('aria-expanded', opening ? 'true' : 'false');
        }

        document.addEventListener('DOMContentLoaded', function() {
            loadApiConfig();
            loadFromStorage();
            displayHistory();
            try { initVoices(); } catch(e) { console.warn('[EL] initVoices:', e.message); }
            try { if (speechSynthesis && speechSynthesis.onvoiceschanged !== undefined) { speechSynthesis.onvoiceschanged = initVoices; } } catch(e) {}
            try {
                if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
                    chrome.storage.local.get(['apiConfig', 'englishLearningData', 'learningHistory'], function(data) {
                        if (chrome.runtime.lastError) return;
                        var needsReload = false;
                        ['apiConfig', 'englishLearningData', 'learningHistory'].forEach(function(k) {
                            if (data[k] !== undefined && !localStorage.getItem(k)) {
                                localStorage.setItem(k, typeof data[k] === 'string' ? data[k] : JSON.stringify(data[k]));
                                needsReload = true;
                            }
                        });
                        if (needsReload) {
                            loadApiConfig();
                            loadFromStorage();
                            displayHistory();
                        }
                    });
                }
            } catch(e) {}
        });

        function getSelectedLang() {
            const langSelect = document.getElementById('langSelect');
            return langSelect ? langSelect.value : 'en-US';
        }

        function initVoices() {
            const voiceSelect = document.getElementById('voiceSelect');
            const langSelect = document.getElementById('langSelect');
            if (!voiceSelect) return;
            const voices = speechSynthesis.getVoices();
            const currentLang = langSelect ? langSelect.value : 'en-US';
            voiceSelect.innerHTML = '';

            // Filter voices by selected language (match prefix, e.g. 'en' matches 'en-US', 'en-GB')
            const langPrefix = currentLang.split('-')[0];
            const filtered = voices.filter(v => v.lang.startsWith(langPrefix));
            const list = filtered.length > 0 ? filtered : voices;

            list.forEach(voice => {
                const option = document.createElement('option');
                option.value = voice.name;
                option.textContent = `${voice.name} (${voice.lang})`;
                if (voice.lang === currentLang) option.selected = true;
                voiceSelect.appendChild(option);
            });

            // If no voice matched the exact lang, select first one
            if (!voiceSelect.value && voiceSelect.options.length > 0) {
                voiceSelect.selectedIndex = 0;
            }
        }

        function pickVoice(voices, wantLang) {
            const prefix = String(wantLang || 'en-US').split('-')[0].toLowerCase();
            const sel = document.getElementById('voiceSelect');
            const selected = sel ? voices.find(v => v.name === sel.value) : null;
            // 选中音色与目标语言一致才用；否则优先找目标语言的系统音色
            if (selected && selected.lang.toLowerCase().startsWith(prefix)) return selected;
            const matched = voices.find(v => v.lang.toLowerCase().startsWith(prefix));
            if (matched) return matched;
            return selected || null;
        }

        const CARD_RATE_OPTIONS = [1.2, 1.0, 0.9, 0.8, 0.7, 0.6, 0.5];

        function applyCardRate(rate, source) {
            const r = Number(rate);
            if (!isFinite(r)) return;
            cardRate = Math.min(2, Math.max(0.5, r));
            try { localStorage.setItem('englishCardRate', String(cardRate)); } catch (e) {}
            const slider = document.getElementById('rateSlider');
            if (slider && Number(slider.value) !== cardRate) slider.value = cardRate;
            const rv = document.getElementById('rateValue');
            if (rv) rv.textContent = cardRate.toFixed(1) + 'x';
            document.querySelectorAll('.el-deck-rate').forEach(function (sel) {
                if (sel !== source) sel.value = cardRate.toFixed(1);
            });
        }

        function speakText(text, langOverride, rateOverride) {
            if (!text) return;
            stopSpeaking();

            const wantLang = langOverride || getSelectedLang();
            const voices = speechSynthesis.getVoices();
            const voice = pickVoice(voices, wantLang);
            const utterance = new SpeechSynthesisUtterance(text);
            if (voice) {
                utterance.voice = voice;
                utterance.lang = voice.lang;
            } else {
                utterance.lang = wantLang;
            }
            utterance.rate = (typeof rateOverride === 'number')
                ? rateOverride
                : parseFloat(document.getElementById('rateSlider').value);
            try { speechSynthesis.speak(utterance); } catch(e) { console.warn("[EL] speak:", e.message); }

            // 无英文音色时给出可操作提示（仍会用可用音色尽量读出来）
            if (/^en/i.test(wantLang) && !voices.some(v => v.lang.toLowerCase().startsWith('en'))) {
                if (!window.__elNoEnglishVoiceWarned) {
                    window.__elNoEnglishVoiceWarned = true;
                    showError('系统未安装英文语音包，已用可用语音朗读；可在 Windows 设置 → 时间和语言 → 语言 → 英语(美国) → 语音 中安装');
                }
            }
        }

        function speakWord() {
            speakText(wordEditor.getMarkdown().trim());
        }

        function stopSpeaking() {
            try { if (speechSynthesis && speechSynthesis.speaking) speechSynthesis.cancel(); } catch(e) {}
        }

        function speakSlowly() {
            const word = wordEditor.getMarkdown().trim();
            if (!word) return;
            speakText(word, null, 0.6);
        }

        document.getElementById('rateSlider').addEventListener('input', function() {
            applyCardRate(this.value);
        });
        applyCardRate(cardRate);

        // Re-filter voices when language changes
        var langSelectEl = document.getElementById('langSelect');
        if (langSelectEl) {
            langSelectEl.addEventListener('change', function() {
                initVoices();
            });
        }

        function saveToStorage() {
            const autoSection = document.getElementById('autoCardsSection');
            const autoContent = document.getElementById('autoCardsContent');
            const autoDeck = autoContent ? autoContent.querySelector('.el-deck') : null;
            const data = {
                wordInput: wordEditor.getMarkdown(),
                resultContent: document.getElementById('resultContent').innerHTML,
                resultSectionVisible: document.getElementById('resultSection').style.display !== 'none',
                resultMarkdown: currentResultMd,
                autoCardsVisible: !!(autoSection && autoSection.style.display !== 'none' && autoContent && autoContent.innerHTML),
                autoCardsContent: autoContent ? autoContent.innerHTML : '',
                autoCardsMode: autoDeck ? autoDeck.getAttribute('data-card-mode') : '',
                autoCardsText: autoCardLastText || ''
            };
            localStorage.setItem('englishLearningData', JSON.stringify(data));
            elRelayRecord('englishLearningData', data);
        }

        function loadFromStorage() {
            let data = null;
            try { data = JSON.parse(localStorage.getItem('englishLearningData')); } catch(e) { data = null; }
            if (data) {
                wordEditor.setMarkdown(data.wordInput || '');
                currentResultMd = data.resultMarkdown || '';
                if (data.resultSectionVisible && data.resultContent) {
                    const restored = document.getElementById('resultContent');
                    restored.innerHTML = data.resultContent;
                    restored.className = restored.querySelector('.el-deck') ? '' : 'el-result-grid';
                    document.getElementById('resultSection').style.display = 'block';
                    const deck = document.querySelector('#resultContent .el-deck');
                    if (deck) {
                        const dMode = deck.getAttribute('data-card-mode');
                        setCardMode(dMode);
                        hydrateCardImages(document.getElementById('resultContent'), dMode, []);
                    }
                    updateCardProgress();
                }
                if (data.autoCardsVisible && data.autoCardsContent) {
                    const aSec = document.getElementById('autoCardsSection');
                    const aContent = document.getElementById('autoCardsContent');
                    if (aSec && aContent) {
                        aSec.style.display = 'block';
                        aContent.innerHTML = data.autoCardsContent;
                        autoCardLastText = data.autoCardsText || '';
                        const aDeck = aContent.querySelector('.el-deck');
                        if (aDeck) {
                            const aMode = aDeck.getAttribute('data-card-mode') || data.autoCardsMode || 'word';
                            hydrateCardImages(aContent, aMode, []);
                            updateCardProgress(aContent);
                        }
                    }
                }
                // 恢复的卡片 HTML 里 select 是生成时的值，按持久化语速统一刷新
                applyCardRate(cardRate);
            }
        }

        function getHistory() {
            try {
                const h = JSON.parse(localStorage.getItem('learningHistory') || '[]');
                return Array.isArray(h) ? h : [];
            } catch(e) { return []; }
        }

        function saveHistory(item) {
            const history = getHistory();
            history.unshift(item);
            if (history.length > 50) history.pop();
            localStorage.setItem('learningHistory', JSON.stringify(history));
            elRelayRecord('learningHistory', history);
            displayHistory();
        }

        function deleteHistoryItem(index, event) {
            event.stopPropagation();
            if (confirm('确定要删除这条学习记录吗?')) {
                const history = getHistory();
                history.splice(index, 1);
                localStorage.setItem('learningHistory', JSON.stringify(history));
            elRelayRecord('learningHistory', history);
                displayHistory();
            }
        }

        function clearAllHistory() {
            if (confirm('确定要清空所有学习历史吗?此操作不可撤销！')) {
                localStorage.setItem('learningHistory', JSON.stringify([]));
                elRelayRecord('learningHistory', []);
                displayHistory();
            }
        }

        function displayHistory() {
            const history = getHistory();
            const historyList = document.getElementById('historyList');
            
            if (history.length === 0) {
                historyList.innerHTML = `
                    <div class="el-empty-state">
                        <svg viewBox="0 0 24 24"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>
                        <div class="el-empty-state-title">暂无学习记录</div>
                        <div class="el-empty-state-desc">开始学习你的第一个单词吧</div>
                    </div>
                `;
                return;
            }

            const selAllBox = document.getElementById('historySelectAll');
            if (selAllBox) selAllBox.checked = false;
            historyList.innerHTML = history.map((item, index) => `
                <div class="el-history-item" data-index="${index}">
                    <input type="checkbox" class="el-history-check" data-index="${index}" title="勾选后可导出选中项">
                    <div style="flex: 1;">
                        <div class="el-history-word">${escapeHtml(item.label || item.word)}</div>
                        <div class="el-history-time">${new Date(item.timestamp).toLocaleString('zh-CN')}</div>
                    </div>
                    <div class="el-history-actions">
                        <button class="el-btn-delete-sm" data-del-index="${index}">
                            <svg viewBox="0 0 24 24"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
                            删除
                        </button>
                    </div>
                </div>
            `).join('');
        }

        // ---------- 输入分诊：词数统计 / 句子切分（v0.47.1） ----------
        // 词数：只统计含字母或数字的 token（"—"、"..." 这类纯标点不算单词），决定 50 词分界走哪个分支
        function countWords(text) {
            return String(text || '').split(/\s+/).filter(t => /[\p{L}\p{N}]/u.test(t)).length;
        }

        // 句末缩写白名单：这些缩写后的句点不是句子边界，避免单个长句被误判成多句而落入材料模式
        const SENT_ABBR = new Set(['mr','mrs','ms','dr','prof','st','jr','sr','inc','ltd','co','corp','vs','etc','no','fig','approx','dept','univ','gov','sen','rep','gen','col','capt','lt','sgt','mt','ft','ave','blvd','rd','u.s','u.s.a','u.k','u.n','e.g','i.e','a.m','p.m','jan','feb','mar','apr','jun','jul','aug','sep','sept','oct','nov','dec']);

        // 句子切分：句末标点须后接空白或文本结尾，并排除缩写、小数、省略号
        function countSentences(text) {
            const s = String(text || '').replace(/\s+/g, ' ').trim();
            if (!s) return 0;
            const re = /[.!?…]+["'”’)\]]*/g;
            let count = 0, m;
            while ((m = re.exec(s)) !== null) {
                const next = s.slice(m.index + m[0].length);
                if (next && !/^\s/.test(next)) continue;                    // 3.14 / U.S. 这类词内句点
                if (next && /^\s*[a-z,;]/.test(next)) continue;              // 后接小写字母或逗号 → 非句末
                const token = m[0].replace(/["'”’)\]]+$/, '');
                if (/^\.{2,}$/.test(token) || /^…+$/.test(token)) continue;  // 省略号不是句子边界
                const wm = s.slice(0, m.index + 1).match(/([A-Za-z][A-Za-z.]*)\.$/);
                if (wm) {
                    const w = wm[1].toLowerCase();
                    if (SENT_ABBR.has(w) || /^[a-z](\.[a-z])+$/.test(w)) continue; // 缩写 / 单字母点链
                }
                count++;
            }
            if (!/[.!?…]["'”’)\]]*$/.test(s)) count++;                       // 末尾无句末标点也算一句
            return count;
        }

        // ===== 学习卡（单词卡 / 句子卡） v0.58.0 =====
        const CARD_MAX = 3;
        const CARD_STYLES = {
            word: [
                { id: 'core', label: '核心' },
                { id: 'context', label: '场景' },
                { id: 'expand', label: '拓展' }
            ],
            sentence: [
                { id: 'structure', label: '结构' },
                { id: 'context', label: '场景' },
                { id: 'upgrade', label: '升级' }
            ]
        };

        function cardStyleLabel(mode, style) {
            const list = CARD_STYLES[mode] || CARD_STYLES.word;
            const hit = list.find(function (x) { return x.id === style; });
            return hit ? hit.label : '';
        }

        function setCardMode(mode) {
            currentCardMode = mode === 'sentence' ? 'sentence' : 'word';
            document.querySelectorAll('.el-card-seg-btn').forEach(btn => {
                btn.classList.toggle('active', btn.getAttribute('data-card-mode') === currentCardMode);
            });
            const inputEl = document.getElementById('wordInput');
            if (inputEl && inputEl.tagName === 'TEXTAREA') {
                inputEl.placeholder = currentCardMode === 'word'
                    ? '输入英文单词或短语，每行一个，例如: deadline / leverage'
                    : '输入英文句子，每行一句，例如: We are up against a hard deadline.';
            }
            const hint = document.getElementById('cardModeHint');
            if (hint) {
                hint.textContent = currentCardMode === 'word'
                    ? '输入单词或短语，每行一个 · 每个词 3 张风格卡（最多 3 个）'
                    : '输入英文句子，每行一句 · 每句 3 张风格卡（最多 3 个）';
            }
        }

        function splitCardWords(text) {
            const raw = String(text || '').split(/\r?\n|[,，;；、]/);
            const seen = new Set();
            const out = [];
            raw.forEach(function (part) {
                let w = part.replace(/^\s*(?:[-*•]|\d+[.)、])\s*/, '').trim();
                w = w.replace(/^["'“”]+|["'“”]+$/g, '').trim();
                if (!w) return;
                const k = w.toLowerCase();
                if (seen.has(k)) return;
                seen.add(k);
                out.push(w);
            });
            return out;
        }

        function splitCardSentences(text) {
            const out = [];
            String(text || '').split(/\r?\n/).forEach(function (line) {
                const s = line.trim();
                if (!s) return;
                let start = 0;
                const re = /[.!?…]+["'”’)\]]*/g;
                let m;
                while ((m = re.exec(s)) !== null) {
                    const end = m.index + m[0].length;
                    const next = s.slice(end);
                    if (next && !/^\s/.test(next)) continue;
                    if (next && /^\s*[a-z,;]/.test(next)) continue;
                    const token = m[0].replace(/["'”’)\]]+$/, '');
                    if (/^\.{2,}$/.test(token) || /^…+$/.test(token)) continue;
                    const wm = s.slice(0, m.index + 1).match(/([A-Za-z][A-Za-z.]*)\.$/);
                    if (wm) {
                        const w = wm[1].toLowerCase();
                        if (SENT_ABBR.has(w) || /^[a-z](\.[a-z])+$/.test(w)) continue;
                    }
                    out.push(s.slice(start, end).trim());
                    start = end;
                }
                const rest = s.slice(start).trim();
                if (rest) out.push(rest);
            });
            return out;
        }

        function buildCardItems(mode, text) {
            const items = mode === 'word' ? splitCardWords(text) : splitCardSentences(text);
            if (!items.length) throw new Error(mode === 'word' ? '请先输入单词或短语' : '请先输入英文句子');
            if (!/[A-Za-z]/.test(items.join(' '))) throw new Error('请输入英文单词或句子');
            if (mode === 'word' && items.some(w => countWords(w) > 8)) {
                throw new Error('这看起来是句子；整句学习请切换到「句子卡」');
            }
            if (items.length > CARD_MAX) {
                throw new Error('一次最多 ' + CARD_MAX + ' 个单词/句子（每个生成 3 张风格卡），当前有 ' + items.length + ' 条');
            }
            return items;
        }

        function buildCardPrompt(mode, items) {
            const list = items.map((t, i) => (i + 1) + '. ' + t).join('\n');
            if (mode === 'word') {
                return '请为下面每个单词或短语各制作 3 张不同风格的学习卡（共 ' + (items.length * 3) + ' 张；每个输入连续输出 core / context / expand 三张，顺序与输入一致，不增不减）：\n' + list +
                    '\n\n要求：\n' +
                    '1. 每个输入必须连续返回 3 个对象，style 依次为 "core"、"context"、"expand"；word 与输入完全一致（保留短语空格），不合并、不遗漏。\n' +
                    '2. core 核心卡：cn 不超过 8 个字，meaning 不超过 30 个字，sents 恰好 1 句最典型例句，tip 给一句记忆点；tag 是 2–4 个字的真实使用场景（如「会议 · 议程」），不要写「核心」。\n' +
                    '3. context 场景卡：给 2 个高频职场搭配/用法，sents 恰好 2 句不同场景例句（Slack / 邮件 / 会议），tip 讲语气或使用边界；tag 要换一个更具体的场景。\n' +
                    '4. expand 拓展卡：给词族、近反义或易混词，sents 恰好 2 句进阶例句，tip 讲易错点或语体差异；tag 换第三个场景或主题。\n' +
                    '5. 三张卡的 meaning、sents、tip、syn 不得照抄；目标词必须在每句例句中原样出现；内容各有侧重，但 word / ipa / pos 必须一致。ipa 用美式音标 /…/，pos 用 n. / v. / adj. / adv. / phr. v. 等。\n' +
                    '6. 每张卡给不同的 imageQuery：1–4 个纯英文具体名词短语（最后一个词必须是要拍的那个主体，如 whiteboard / apple / charging station），分别匹配该卡侧重的画面（核心→实物或动作；场景→办公室或会议；拓展→书写、对比、词族）；抽象词、中文、整句、文字、logo 一律不要——搜不到就留空。\n' +
                    '只返回一个 JSON 对象，不要 markdown 代码围栏、不要任何解释：\n' +
                    '{"kind":"cards","mode":"word","cards":[{"word":"","style":"core","ipa":"","pos":"","tag":"","cn":"","meaning":"","sents":[{"en":"","cn":""}],"tip":"","syn":"","imageQuery":""}]}';
            }
            return '请为下面每个英语句子各制作 3 张不同风格的学习卡（共 ' + (items.length * 3) + ' 张；每个输入连续输出 structure / context / upgrade 三张，顺序与输入一致，不增不减）：\n' + list +
                '\n\n要求：\n' +
                '1. 每个输入必须连续返回 3 个对象，style 依次为 "structure"、"context"、"upgrade"；sentence 必须逐字保留输入句（大小写、标点都不改），不要合并或改写。\n' +
                '2. structure 结构卡：translation 给自然译文；structure 给「句型 · 时态」标签；chunks 给 2–4 个关键意群（text 必须原样出现在 sentence 中），note 不超过 30 字；tip 讲语法或易错点；alts 给 1 个同义改写。\n' +
                '3. context 场景卡：translation 换一种更口语的说法；structure 写「场景 · 使用场合」；chunks 选 2–4 个体现语气的片段；tip 讲潜台词、礼貌程度或使用边界；alts 给 2 个同义改写。\n' +
                '4. upgrade 升级卡：translation 给更精炼的译文；structure 写「升级 · 正式/简洁/高级」；chunks 选 2–4 个升级表达；tip 讲升级后的语气差异或易错点；alts 给 2 个更正式或更地道的改写。\n' +
                '5. 三张卡的 translation、chunks、tip、alts 不得照抄；各有侧重，但 sentence 必须一致。\n' +
                '6. 每张卡给不同的 imageQuery：1–4 个纯英文具体名词短语（最后一个词必须是要拍的那个主体，如 whiteboard / subway platform / email draft），分别匹配该卡侧重（结构→会议白板；场景→办公室或通勤；升级→正式邮件或演示）；抽象词、中文、整句、文字、logo 一律不要——搜不到就留空。\n' +
                '只返回一个 JSON 对象，不要 markdown 代码围栏、不要任何解释：\n' +
                '{"kind":"cards","mode":"sentence","cards":[{"sentence":"","style":"structure","translation":"","structure":"","chunks":[{"text":"","note":""}],"tip":"","alts":[],"imageQuery":""}]}';
        }

        function parseCardPayload(content) {
            let s = String(content || '').trim();
            s = s.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/i, '').trim();
            try { return JSON.parse(s); } catch (e) {}
            const om = s.match(/\{[\s\S]*\}/);
            if (om) { try { return JSON.parse(om[0]); } catch (e) {} }
            const am = s.match(/\[[\s\S]*\]/);
            if (am) { try { return { cards: JSON.parse(am[0]) }; } catch (e) {} }
            return null;
        }

        function cardStr(v) { return typeof v === 'string' ? v.trim() : ''; }

        // 无 imageQuery 时的兜底：取句子里的实词，或直接用单词本身
        // （只保留实词，长度 1–5，见 saneImageQuery 对 AI 返回值的校验）
        const IMG_STOP = new Set(('a an the and or but if so to of in on at for with from by as is are was were be been being this that these those it its we our you your they their he she his her i me my not no do does did have has had will would can could should may might must very just about after before over under into out up down than then there here what which who whom whose when where why how').split(' '));
        function fallbackImageQuery(text) {
            const words = String(text || '').toLowerCase().replace(/[^a-z0-9'\-\s]/g, ' ').split(/\s+/)
                .filter(w => w.length > 2 && !IMG_STOP.has(w));
            return words.slice(0, 5).join(' ');
        }

        function normalizeCard(mode, card, fallback, styleFallback) {
            if (!card || typeof card !== 'object') return null;
            if (mode === 'word') {
                const word = cardStr(card.word) || fallback;
                if (!word) return null;
                const sents = (Array.isArray(card.sents) ? card.sents : [])
                    .filter(x => x && cardStr(x.en))
                    .slice(0, 2)
                    .map(x => ({ en: cardStr(x.en), cn: cardStr(x.cn) }));
                return {
                    word: word,
                    ipa: cardStr(card.ipa),
                    pos: cardStr(card.pos),
                    tag: cardStr(card.tag),
                    cn: cardStr(card.cn),
                    meaning: cardStr(card.meaning),
                    sents: sents,
                    tip: cardStr(card.tip),
                    syn: cardStr(card.syn),
                    style: cardStr(card.style) || styleFallback || '',
                    imageQuery: saneImageQuery(card.imageQuery || card.image_query, word)
                };
            }
            const sentence = cardStr(card.sentence) || fallback;
            if (!sentence) return null;
            const chunks = (Array.isArray(card.chunks) ? card.chunks : [])
                .filter(x => x && cardStr(x.text))
                .slice(0, 4)
                .map(x => ({ text: cardStr(x.text), note: cardStr(x.note) }));
            const alts = (Array.isArray(card.alts) ? card.alts : [])
                .map(cardStr).filter(Boolean).slice(0, 2);
            return {
                sentence: sentence,
                translation: cardStr(card.translation),
                structure: cardStr(card.structure),
                chunks: chunks,
                tip: cardStr(card.tip),
                alts: alts,
                style: cardStr(card.style) || styleFallback || '',
                imageQuery: saneImageQuery(card.imageQuery || card.image_query, fallbackImageQuery(sentence))
            };
        }

        function fcAttr(v) {
            return escapeHtml(v).replace(/"/g, '&quot;').replace(/'/g, '&#39;');
        }

        function highlightCardWord(en, word) {
            const safe = escapeHtml(en || '');
            if (!word) return safe;
            const target = escapeHtml(String(word)).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            try { return safe.replace(new RegExp('(' + target + ')', 'i'), '<b>$1</b>'); }
            catch (e) { return safe; }
        }

        function fcSpeakBtn(text) {
            return '<button type="button" class="el-fc-say" data-speak="' + fcAttr(text) + '" title="朗读" aria-label="朗读">' +
                '<svg viewBox="0 0 24 24"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/></svg></button>';
        }

        function fcFlipHint() {
            return '点击翻面 <svg viewBox="0 0 24 24"><path d="M21 12a9 9 0 1 1-3-6.7"/><polyline points="21 3 21 9 15 9"/></svg>';
        }

        function fcMedia(c, mode) {
            const q = c.imageQuery || (mode === 'word' ? c.word : fallbackImageQuery(c.sentence));
            const fallback = mode === 'word' ? String(c.word || 'A').slice(0, 1).toUpperCase() : '“';
            const alt = mode === 'word' ? ('配图：' + (c.word || '')) : ('配图：' + (c.sentence || ''));
            const img = c.img
                ? '<img src="' + fcAttr(c.img) + '" alt="' + fcAttr(alt) + '" loading="lazy" decoding="async" referrerpolicy="no-referrer">'
                : '';
            const anchor = mode === 'word' ? String(c.word || '') : fallbackImageQuery(c.sentence);
            return '<div class="el-fc-media' + (c.img ? ' has-img' : '') + '" data-img-query="' + fcAttr(q) +
                '" data-img-anchor="' + fcAttr(anchor) + '">' +
                '<span class="el-fc-media-fallback" aria-hidden="true">' + escapeHtml(fallback) + '</span>' + img + '</div>';
        }

        function fcStyleChip(mode, style) {
            const label = cardStyleLabel(mode, style);
            if (!label) return '';
            return '<span class="el-fc-style" data-style="' + fcAttr(style) + '">' + escapeHtml(label) + '</span>';
        }

        function renderWordFlashcard(c, i, n) {
            const idx = String(i + 1).padStart(2, '0');
            const sents = (c.sents || []).map(s =>
                '<li><div class="el-fc-sent-en">' + highlightCardWord(s.en, c.word) + '</div>' +
                (s.cn ? '<div class="el-fc-sent-cn">' + escapeHtml(s.cn) + '</div>' : '') +
                fcSpeakBtn(s.en) + '</li>'
            ).join('');
            return '<article class="el-flashcard" data-card-index="' + i + '" tabindex="0" role="button" aria-label="单词卡 ' + fcAttr(c.word) + '，点击翻面" style="--fc-i:' + i + '">' +
                '<div class="el-flashcard-inner">' +
                    '<div class="el-flashcard-face el-fc-front">' +
                        '<div class="el-fc-top"><span class="el-fc-index">' + idx + ' / ' + n + '</span>' +
                            '<span class="el-fc-badges">' + fcStyleChip('word', c.style) +
                            (c.tag ? '<span class="el-fc-tag">' + escapeHtml(c.tag) + '</span>' : '') + '</span></div>' +
                        fcMedia(c, 'word') +
                        '<div class="el-fc-main">' +
                            '<div class="el-fc-word">' + escapeHtml(c.word) + '</div>' +
                            '<div class="el-fc-ipa">' + escapeHtml(c.ipa || '') + (c.pos ? '<span class="el-fc-pos">' + escapeHtml(c.pos) + '</span>' : '') + '</div>' +
                        '</div>' +
                        '<div class="el-fc-foot"><span class="el-fc-cn">' + escapeHtml(c.cn || '') + '</span><span class="el-fc-hint">' + fcFlipHint() + '</span></div>' +
                    '</div>' +
                    '<div class="el-flashcard-face el-fc-back">' +
                        '<div class="el-fc-back-head"><div><div class="el-fc-word-sm">' + escapeHtml(c.word) + '</div>' +
                            '<div class="el-fc-ipa-sm">' + escapeHtml(c.ipa || '') + (c.pos ? ' · ' + escapeHtml(c.pos) : '') + '</div></div>' +
                            fcSpeakBtn(c.word) + '</div>' +
                        (c.meaning || c.cn ? '<p class="el-fc-meaning">' + escapeHtml(c.meaning || c.cn) + (c.cn && c.meaning ? '<small>' + escapeHtml(c.cn) + '</small>' : '') + '</p>' : '') +
                        (sents ? '<div class="el-fc-rule"></div><ul class="el-fc-sents">' + sents + '</ul>' : '') +
                        (c.syn ? '<div class="el-fc-syn"><b>同义替换</b><span>' + escapeHtml(c.syn) + '</span></div>' : '') +
                        (c.tip ? '<div class="el-fc-tip"><b>地道一点</b>' + escapeHtml(c.tip) + '</div>' : '') +
                        '<div class="el-fc-back-foot"><span class="el-fc-hint">' + fcFlipHint() + '</span><span>返回正面</span></div>' +
                    '</div>' +
                '</div></article>';
        }

        function renderSentenceFlashcard(c, i, n) {
            const idx = String(i + 1).padStart(2, '0');
            const chunks = (c.chunks || []).map(k =>
                '<li><span class="el-fc-chunk">' + escapeHtml(k.text) + '</span>' +
                (k.note ? '<span class="el-fc-chunk-note">' + escapeHtml(k.note) + '</span>' : '') + '</li>'
            ).join('');
            const alts = (c.alts || []).map(a => '<span>' + escapeHtml(a) + '</span>').join('');
            return '<article class="el-flashcard" data-card-index="' + i + '" tabindex="0" role="button" aria-label="句子卡，点击翻面" style="--fc-i:' + i + '">' +
                '<div class="el-flashcard-inner">' +
                    '<div class="el-flashcard-face el-fc-front">' +
                        '<div class="el-fc-top"><span class="el-fc-index">' + idx + ' / ' + n + '</span>' +
                            '<span class="el-fc-badges">' + fcStyleChip('sentence', c.style) + '<span class="el-fc-tag">句子卡</span></span></div>' +
                        fcMedia(c, 'sentence') +
                        '<div class="el-fc-main">' +
                            '<div class="el-fc-word is-sentence">' + escapeHtml(c.sentence) + '</div>' +
                            (c.structure ? '<div class="el-fc-ipa">' + escapeHtml(c.structure) + '</div>' : '') +
                        '</div>' +
                        '<div class="el-fc-foot"><span class="el-fc-cn">先读一遍，再翻面</span><span class="el-fc-hint">' + fcFlipHint() + '</span></div>' +
                    '</div>' +
                    '<div class="el-flashcard-face el-fc-back">' +
                        '<div class="el-fc-back-head"><div><div class="el-fc-word-sm is-sentence">' + escapeHtml(c.sentence) + '</div>' +
                            (c.structure ? '<span class="el-fc-structure">' + escapeHtml(c.structure) + '</span>' : '') + '</div>' +
                            fcSpeakBtn(c.sentence) + '</div>' +
                        (c.translation ? '<p class="el-fc-trans">' + escapeHtml(c.translation) + '</p>' : '') +
                        (chunks ? '<div class="el-fc-rule"></div><ul class="el-fc-chunks">' + chunks + '</ul>' : '') +
                        (c.tip ? '<div class="el-fc-tip"><b>地道一点</b>' + escapeHtml(c.tip) + '</div>' : '') +
                        (alts ? '<div class="el-fc-alts"><b>换个说法</b>' + alts + '</div>' : '') +
                        '<div class="el-fc-back-foot"><span class="el-fc-hint">' + fcFlipHint() + '</span><span>返回正面</span></div>' +
                    '</div>' +
                '</div></article>';
        }

        function renderCardDeck(mode, cards) {
            const label = mode === 'word' ? '单词卡' : '句子卡';
            const body = cards.map((c, i) => mode === 'word'
                ? renderWordFlashcard(c, i, cards.length)
                : renderSentenceFlashcard(c, i, cards.length)).join('');
            return '<div class="el-deck-head">' +
                    '<div class="el-deck-title">学习卡<small>' + label + ' · ' + cards.length + ' 张 · ' + CARD_STYLES[mode].length + ' 种风格</small></div>' +
                    '<div class="el-deck-meter"><span>已翻 <b class="el-deck-count">0</b> / ' + cards.length + '</span><div class="el-deck-track"><i class="el-deck-bar"></i></div></div>' +
                '</div>' +
                '<p class="el-deck-hint">点击卡片翻面；喇叭可单独朗读单词或句子。' +
                    '<label class="el-deck-rate-wrap">语速<select class="el-deck-rate" aria-label="卡片朗读语速">' +
                        CARD_RATE_OPTIONS.map(function (r) {
                            return '<option value="' + r.toFixed(1) + '"' + (Math.abs(r - cardRate) < 0.001 ? ' selected' : '') + '>' + r.toFixed(1) + 'x</option>';
                        }).join('') +
                    '</select></label></p>' +
                '<div class="el-deck" data-card-mode="' + mode + '">' + body + '</div>';
        }

        function cardsToMarkdown(mode, cards) {
            if (mode === 'word') {
                return '## 学习卡 · 单词卡\n\n' + cards.map((c, i) => {
                    let md = '### ' + (i + 1) + '. ' + c.word + '\n\n';
                    md += '- 音标：' + (c.ipa || '—') + (c.pos ? ' · ' + c.pos : '') + '\n';
                    if (c.style) md += '- 风格：' + (cardStyleLabel('word', c.style) || c.style) + '\n';
                    if (c.tag) md += '- 场景：' + c.tag + '\n';
                    if (c.cn) md += '- 中文：' + c.cn + '\n';
                    if (c.meaning) md += '- 释义：' + c.meaning + '\n';
                    (c.sents || []).forEach(s => { md += '- 例句：' + s.en + (s.cn ? '（' + s.cn + '）' : '') + '\n'; });
                    if (c.syn) md += '- 同义替换：' + c.syn + '\n';
                    if (c.tip) md += '- 地道一点：' + c.tip + '\n';
                    return md;
                }).join('\n');
            }
            return '## 学习卡 · 句子卡\n\n' + cards.map((c, i) => {
                let md = '### ' + (i + 1) + '. ' + c.sentence + '\n\n';
                if (c.style) md += '- 风格：' + (cardStyleLabel('sentence', c.style) || c.style) + '\n';
                if (c.translation) md += '- 翻译：' + c.translation + '\n';
                if (c.structure) md += '- 句型：' + c.structure + '\n';
                (c.chunks || []).forEach(k => { md += '- 拆解：**' + k.text + '** — ' + (k.note || '') + '\n'; });
                if (c.tip) md += '- 地道一点：' + c.tip + '\n';
                (c.alts || []).forEach(a => { md += '- 换个说法：' + a + '\n'; });
                return md;
            }).join('\n');
        }

        // ===== 卡片配图（Openverse，CC0/公共领域，无需 key）=====
        // 相关性优先于「有图」：Openverse 是全文检索，抽象词与技术词命中的往往是档案照片
        // 说明文字里的同形词——真机实测 `schedule` 返回 F-35 战机（标题里是 scheduled）、
        // `onboarding` 返回军舰甲板（on board）、`fixture` 返回教堂彩窗、`salt` 返回圣经文句。
        // 因此：① 只认「整词命中」（scheduled ≠ schedule）；② 重试链只允许保留 ≥2 个实词的
        // 相邻组合，绝不退化成单个泛词；③ 凑不出讲得通的图就返回空，走渐变+首字母排版兜底
        // ——一张与词义无关的照片比没有照片更糟（它会同时污染用户对词的记忆）。
        const CARD_IMG_CACHE_KEY = 'englishCardImageCacheV7';
        const CARD_IMG_LEGACY_KEYS = ['englishCardImageCacheV6'];
        const CARD_IMG_TTL = 30 * 24 * 60 * 60 * 1000;
        const CARD_IMG_NOISE = /\b(3d|render|rendering|illustration|clipart|clip art|drawing|vector|logo|diagram|chart|map)\b/i;
        // 档案照片标题里到处是这些词，靠它们锚定会串味（真机：「salt spray test」配到
        // 飞行测试中队、「aging test fixture」配到三位一体核试验，都是因为命中了 test）
        const IMG_GENERIC = new Set('test tests photo pictures day time people person team office meeting work jobs news view case part side lot group house area'.split(' '));

        function readImageCache() {
            try {
                const o = JSON.parse(localStorage.getItem(CARD_IMG_CACHE_KEY) || '{}');
                return o && typeof o === 'object' ? o : {};
            } catch (e) { return {}; }
        }
        // 清掉旧版本缓存：V6 里存着「单泛词凑出来的错图」，留着会继续顶替新结果
        function dropLegacyImageCache() {
            try { CARD_IMG_LEGACY_KEYS.forEach(k => localStorage.removeItem(k)); } catch (e) {}
        }
        // hydrate 会并发发起多张配图查询，每个查询都持有自己那份 cache 快照；
        // 直接整体覆盖写会把先完成的结果冲掉（实测：9 张卡只剩 1 个缓存键）。
        // 写回前重读合并，只加不删。
        function rememberCardImage(key, val) {
            try {
                const fresh = readImageCache();
                fresh[key] = val;
                writeImageCache(fresh);
            } catch (e) {}
        }
        function writeImageCache(cache) {
            try {
                const keys = Object.keys(cache).sort((a, b) => (cache[b].ts || 0) - (cache[a].ts || 0)).slice(0, 60);
                const out = {};
                keys.forEach(k => { out[k] = cache[k]; });
                localStorage.setItem(CARD_IMG_CACHE_KEY, JSON.stringify(out));
            } catch (e) {}
        }

        function imgWords(s) {
            return String(s || '').toLowerCase().match(/[a-z0-9][a-z0-9'\-]+/g) || [];
        }
        // 查询侧实词：过短或虚词一律剔除，避免把它们当成检索锚点
        function imgTokens(q) {
            return imgWords(q).filter(w => w.length > 2 && !IMG_STOP.has(w));
        }
        // AI 给的 imageQuery 经常失焦（中文、整句、抽象词）。只接受 1–5 个英文实词，
        // 否则退回词本身 / 句中实词，让检索锚点始终贴在词义上。
        function saneImageQuery(raw, fallbackQ) {
            const fb = String(fallbackQ || '').trim();
            const s = cardStr(raw).replace(/\s+/g, ' ');
            if (!s || /[\u3400-\u9fff\uf900-\ufaff\uff00-\uffef]/.test(s)) return fb;
            const t = imgTokens(s);
            if (!t.length || t.length > 5) return fb;
            return t.join(' ');
        }
        // 整词相关性：标题与 tags 分开统计（tags 是策展关键词，权重更高）
        function imgRelevance(it, tokens) {
            const titleSet = new Set(imgWords(it.title));
            const tagSet = new Set(imgWords((Array.isArray(it.tags) ? it.tags : [])
                .map(t => (t && t.name) || '').join(' ')));
            let titleHits = 0, tagHits = 0, headHit = false;
            // 中心词取「最后一个非泛词实词」：test/office 这类词不能代表画面主体
            const anchor = tokens.filter(w => !IMG_GENERIC.has(w));
            const head = anchor.length ? anchor[anchor.length - 1] : tokens[tokens.length - 1];
            tokens.forEach(function (w) {
                if (titleSet.has(w)) titleHits += 1;
                if (tagSet.has(w)) tagHits += 1;
            });
            if (head && (titleSet.has(head) || tagSet.has(head))) headHit = true;
            const hitSet = new Set([...tokens].filter(w => titleSet.has(w) || tagSet.has(w)));
            const hits = hitSet.size;
            const strongHit = anchor.length === 0 || anchor.some(w => titleSet.has(w) || tagSet.has(w));
            // 单词查询：整词命中即可。多词查询：非泛词中心词必须命中**且**至少两个实词命中。
            const ok = hits >= 1 && strongHit && (tokens.length === 1 || (headHit && hits >= 2));
            return { ok: ok, score: tagHits * 3 + titleHits * 2 + (headHit ? 2 : 0) };
        }
        // 窄化重试只允许「保留 ≥2 个实词的相邻组合」——单个泛词（fixture / salt / rack）
        // 一定搜得出东西，但那已经是别的东西了，正是“配图与词义不符”的主要来源
        function cardImageTries(q0) {   // 最多 4 次窄化，宁可无图不可错图
            const tries = [q0];
            const t = imgTokens(q0);
            const joined = t.join(' ');
            if (joined && joined !== q0) tries.push(joined);
            if (t.length > 2) {
                tries.push(t.slice(0, 2).join(' '));
                tries.push(t.slice(-2).join(' '));
            }
            return Array.from(new Set(tries.filter(Boolean))).slice(0, 4);
        }
        function cardImageShapeOK(r) {
            const w = Number(r.width) || 0, h = Number(r.height) || 0;
            if (w < 500 || h < 300) return false;
            const ar = w / h;
            if (ar < 1.15 || ar > 2.25) return false;
            if (CARD_IMG_NOISE.test(String(r.title || ''))) return false;
            if (/\.(svg|gif)(\?|$)/i.test(String(r.url || ''))) return false;
            return true;
        }

        async function searchCardImage(query, used, anchor) {
            const q0 = String(query || '').trim().replace(/\s+/g, ' ').slice(0, 80);
            if (!q0 || !navigator.onLine) return '';
            const cache = readImageCache();
            const ck = q0 + '|' + String(anchor || '').trim();
            if (cache[ck] && (Date.now() - (cache[ck].ts || 0) < CARD_IMG_TTL) && !used.has(cache[ck].url)) {
                return cache[ck].url;
            }
            const tokens = imgTokens(q0);
            if (!tokens.length) return '';
            // 词锚定：AI 给的短语过窄搜不到时，最后用「单词本身 / 句子实词」再试一次
            const anchorQ = imgTokens(anchor || '').join(' ');
            const tries = cardImageTries(q0);
            if (anchorQ && anchorQ !== q0 && anchorQ !== imgTokens(q0).join(' ')) tries.push(anchorQ);
            for (const q of tries) {
                const qt = q === q0 ? tokens : imgTokens(q);
                try {
                    const u = 'https://api.openverse.org/v1/images/?q=' + encodeURIComponent(q) +
                        '&license=cc0,pdm&page_size=20&mature=false';
                    const res = await fetch(u, { headers: { 'Accept': 'application/json' } });
                    if (!res.ok) continue;
                    const data = await res.json();
                    const seenTitles = new Set();
                    const cands = [];
                    (Array.isArray(data.results) ? data.results : []).forEach(function (r) {
                        if (cands.length >= 3) return;            // 只看相关度前三，别拿全池高分覆盖前排好结果
                        if (!cardImageShapeOK(r)) return;
                        const key = String(r.title || '').slice(0, 40).toLowerCase();
                        if (key && seenTitles.has(key)) return;   // 同一组图刷榜（真机「Team Andersen」三连）
                        if (key) seenTitles.add(key);
                        if (used.has(r.url) || used.has(r.thumbnail)) return;
                        const g = imgRelevance(r, qt);
                        if (!g.ok) return;
                        cands.push({ url: r.thumbnail || r.url, title: r.title, score: g.score });
                    });
                    const best = cands.length ? cands.reduce((a, b) => (b.score > a.score ? b : a)) : null;
                    if (!best || !best.url) continue;
                    // 统一走 Openverse 缩略图代理：Flickr/Stocksnap 直链在部分地区会 403 或被墙
                    used.add(best.url);
                    used.add(best.title);
                    rememberCardImage(ck, { url: best.url, ts: Date.now(), q: q, score: best.score });
                    return best.url;
                } catch (e) {}
            }
            return '';
        }

        function hydrateCardImages(root, mode, cards) {
            if (!root || !Array.isArray(cards)) return;
            dropLegacyImageCache();
            const slots = root.querySelectorAll('.el-fc-media');
            const used = new Set();
            slots.forEach(function (slot, i) {
                // 槽位→卡片按 data-card-index 对齐（DOM 顺序被样式或复用打乱时不会串图）
                const host = slot.closest ? slot.closest('.el-flashcard') : null;
                const idx = host && host.dataset.cardIndex != null ? Number(host.dataset.cardIndex) : i;
                const card = cards[idx] || {};
                if (slot.querySelector('img')) {
                    if (card.img) used.add(card.img);
                    return;
                }
                let q = slot.getAttribute('data-img-query') || '';
                if (!q) q = mode === 'word' ? card.word : fallbackImageQuery(card.sentence);
                if (!q) return;
                searchCardImage(q, used, slot.getAttribute('data-img-anchor') || '').then(function (url) {
                    if (!url || !slot.isConnected || slot.querySelector('img')) return;
                    const img = document.createElement('img');
                    img.alt = mode === 'word' ? ('配图：' + (card.word || '')) : ('配图：' + (card.sentence || ''));
                    img.loading = 'lazy';
                    img.decoding = 'async';
                    img.referrerPolicy = 'no-referrer';
                    img.onload = function () {
                        slot.classList.add('has-img');
                        slot.classList.remove('is-loading');
                        card.img = url;
                    };
                    img.onerror = function () { img.remove(); slot.classList.remove('has-img', 'is-loading'); };
                    img.src = url;
                    slot.appendChild(img);
                });
            });
        }

        function displayCards(mode, cards) {
            setCardMode(mode);
            currentResultMd = cardsToMarkdown(mode, cards);
            const root = document.getElementById('resultContent');
            root.className = '';
            root.innerHTML = renderCardDeck(mode, cards);
            document.getElementById('resultSection').style.display = 'block';
            hydrateCardImages(root, mode, cards);
            updateCardProgress(root);
        }

        function updateCardProgress(root) {
            const scope = (root && root.querySelector) ? root : document.getElementById('resultContent');
            const deck = scope ? scope.querySelector('.el-deck') : null;
            if (!deck) return;
            const total = deck.querySelectorAll('.el-flashcard').length;
            const done = deck.querySelectorAll('.el-flashcard.flipped').length;
            const count = deck.querySelector('.el-deck-count');
            const bar = deck.querySelector('.el-deck-bar');
            if (count) count.textContent = done;
            if (bar) bar.style.width = (total ? Math.round(done / total * 100) : 0) + '%';
        }

        async function requestCardSet(mode, items) {
            const apiUrl = document.getElementById('apiUrl').value.trim();
            const apiKey = document.getElementById('apiKey').value.trim();
            const modelName = document.getElementById('modelName').value.trim();
            if (!apiUrl || !apiKey || !modelName) throw new Error('请先配置并测试API连接');

            const _as = window.AiService || {};
            const _url = _as.buildUrl ? _as.buildUrl(apiUrl) : apiUrl.replace(/\/+$/, '') + '/chat/completions';
            const _reasoning = _as.isReasoningModel ? _as.isReasoningModel(modelName) : false;
            const _pf = _as.proxyFetch || fetch;
            const prompt = buildCardPrompt(mode, items);
            const body = {
                model: modelName,
                messages: [
                    { role: 'system', content: '你是资深职场英语教练，擅长把单词和句子做成可记忆的学习卡。只返回 JSON，不要代码围栏或解释。' },
                    { role: 'user', content: prompt }
                ]
            };
            if (!_reasoning) body.temperature = 0.5;
            async function cardReq(includeTemp) {
                if (!includeTemp) delete body.temperature;
                return await _pf(_url, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + apiKey },
                    body: JSON.stringify(body)
                });
            }
            let res = await cardReq(!_reasoning);
            let resText = await res.text();
            if (!res.ok && !_reasoning && res.status === 400 && /temperature/i.test(resText)) {
                res = await cardReq(false);
                resText = await res.text();
            }
            if (!res.ok) throw new Error('API请求失败: ' + res.status + (resText ? ': ' + resText.slice(0, 150) : ''));
            const data = JSON.parse(resText);
            const content = data && data.choices && data.choices[0] && data.choices[0].message
                ? data.choices[0].message.content : '';
            const payload = parseCardPayload(content);
            if (!payload) throw new Error('AI 返回的内容不是有效 JSON，请重试');
            const raw = Array.isArray(payload) ? payload : (Array.isArray(payload.cards) ? payload.cards : []);
            const styles = CARD_STYLES[mode] || CARD_STYLES.word;
            const expected = items.length * styles.length;
            const cards = [];
            for (let i = 0; i < expected; i++) {
                const itemIndex = Math.floor(i / styles.length);
                const style = styles[i % styles.length].id;
                const source = raw[i] || raw[itemIndex] || (mode === 'word'
                    ? { word: items[itemIndex] }
                    : { sentence: items[itemIndex] });
                const card = normalizeCard(mode, source, items[itemIndex], style);
                if (card) cards.push(card);
            }
            if (!cards.length) throw new Error('AI 没有返回可用的学习卡，请重试');
            return cards;
        }

        async function generateCards() {
            const text = wordEditor.getMarkdown().trim();
            if (!text) { showError('请先输入学习内容'); return; }
            const apiUrl = document.getElementById('apiUrl').value.trim();
            const apiKey = document.getElementById('apiKey').value.trim();
            const modelName = document.getElementById('modelName').value.trim();
            if (!apiUrl || !apiKey || !modelName) { showError('请先配置并测试API连接'); return; }

            let items;
            try { items = buildCardItems(currentCardMode, text); }
            catch (err) { showError(err.message); return; }

            hideAutoCards();
            hideError();
            document.getElementById('loading').style.display = 'block';
            document.getElementById('resultSection').style.display = 'none';
            try {
                const cards = await requestCardSet(currentCardMode, items);
                displayCards(currentCardMode, cards);
                const first = currentCardMode === 'word' ? cards[0].word : cards[0].sentence;
                const label = items.length > 1
                    ? (currentCardMode === 'word'
                        ? first + ' 等 ' + items.length + ' 词 · 3 种风格'
                        : items.length + ' 个句子 · ' + first.slice(0, 16) + (first.length > 16 ? '…' : '') + ' · 3 种风格')
                    : first + ' · 3 种风格';
                saveHistory({
                    word: text,
                    label: label,
                    content: JSON.stringify({ kind: 'cards', mode: currentCardMode, cards: cards }),
                    timestamp: new Date().toISOString()
                });
                saveToStorage();
            } catch (err) {
                showError('生成学习卡失败: ' + err.message);
            } finally {
                document.getElementById('loading').style.display = 'none';
            }
        }

        // ===== 查询后自动生成学习卡（v0.59.0） =====
        let autoCardRun = 0;

        function autoCardsEnabled() {
            const el = document.getElementById('autoCardsToggle');
            return !el || el.checked;
        }

        function detectAutoCardMode(text) {
            const wc = countWords(text);
            if (!wc) return null;
            if (wc <= 4) return 'word';
            const sc = countSentences(text);
            if (sc >= 1 && sc <= CARD_MAX) return 'sentence';
            return null;
        }

        function hideAutoCards() {
            autoCardRun++;
            const section = document.getElementById('autoCardsSection');
            const content = document.getElementById('autoCardsContent');
            if (section) section.style.display = 'none';
            if (content) content.innerHTML = '';
        }

        async function autoGenerateCards(text, force) {
            if (!force && !autoCardsEnabled()) return;
            const mode = detectAutoCardMode(text);
            if (!mode) return;
            const apiUrl = document.getElementById('apiUrl').value.trim();
            const apiKey = document.getElementById('apiKey').value.trim();
            const modelName = document.getElementById('modelName').value.trim();
            if (!apiUrl || !apiKey || !modelName) return;
            let items;
            try { items = buildCardItems(mode, text); } catch (e) { return; }

            const run = ++autoCardRun;
            autoCardLastText = text;
            const section = document.getElementById('autoCardsSection');
            const content = document.getElementById('autoCardsContent');
            if (!section || !content) return;
            section.style.display = 'block';
            content.innerHTML = '<div class="el-auto-loading"><span class="el-auto-spin"></span>正在为你生成学习卡…</div>';
            try {
                const cards = await requestCardSet(mode, items);
                if (run !== autoCardRun) return;
                content.innerHTML = renderCardDeck(mode, cards);
                setCardMode(mode);
                hydrateCardImages(content, mode, cards);
                updateCardProgress(content);
                saveToStorage();
            } catch (err) {
                if (run !== autoCardRun) return;
                content.innerHTML = '<div class="el-auto-error">自动生成学习卡失败：' + escapeHtml(err.message) + '。可稍后点「换一批」重试。</div>';
            }
        }

        // 历史条目 content 为结构化 JSON（displayResult 可回放）；解析失败或旧格式按原文兜底渲染
        function parseHistoryItem(item) {
            try {
                const parsed = JSON.parse(item.content);
                if (parsed && parsed.fallback !== undefined) return { fallback: String(parsed.fallback) };
                if (parsed) return { result: parsed };
            } catch (e) {}
            return { fallback: item.content || '' };
        }

        function loadHistory(index) {
            const history = getHistory();
            const item = history[index];
            // 载入历史会替换输入框：有内容时先确认，避免误丢用户输入的内容
            const cur = wordEditor.getMarkdown();
            if (cur.trim() && cur !== item.word && !confirm('输入框中还有内容，载入这条历史会替换它。确定继续吗？')) return;
            hideAutoCards();
            wordEditor.setMarkdown(item.word);
            const parsed = parseHistoryItem(item);
            if (parsed.fallback !== undefined) {
                currentResultMd = parsed.fallback;
                document.getElementById('resultContent').className = 'el-result-grid';
                document.getElementById('resultContent').innerHTML = `<div class="el-result-card"><div class="el-result-card-title"><svg viewBox="0 0 24 24" style="width:20px;height:20px;stroke:var(--el-accent);stroke-width:1.5;fill:none"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg> 学习结果</div><div class="md-rendered">${renderMarkdown(parsed.fallback)}</div></div>`;
            } else {
                displayResult(parsed.result, { wordCount: countWords(item.word) });
            }
            document.getElementById('resultSection').style.display = 'block';
            saveToStorage();
        }

        async function learnWord() {
            const word = wordEditor.getMarkdown().trim();
            const apiUrl = document.getElementById('apiUrl').value.trim();
            const apiKey = document.getElementById('apiKey').value.trim();
            const modelName = document.getElementById('modelName').value.trim();

            if (!word) {
                showError('请输入单词或短语');
                return;
            }

            if (!apiUrl || !apiKey || !modelName) {
                showError('请先配置并测试API连接');
                return;
            }

            hideError();
            hideAutoCards();
            document.getElementById('loading').style.display = 'block';
            document.getElementById('resultSection').style.display = 'none';

            try {
                // URL 归一化 + 推理模型参数自适应：与 AiService.chat() 同一模式
                const _as = window.AiService || {};
                const _url = _as.buildUrl ? _as.buildUrl(apiUrl) : apiUrl.replace(/\/+$/, '') + '/chat/completions';
                const _reasoning = _as.isReasoningModel ? _as.isReasoningModel(modelName) : false;
                const _pf = _as.proxyFetch || fetch;
                // 短输入（≤4 词）按单词学习；句子（>4 词且 ≤2 句，不限长度）进入句式讲解模式：
                // ≤50 词逐词讲解并重点讲难点，>50 词只重点讲难点单词；≥3 句的长材料按材料提取关键词汇（v0.47.0）
                // 词数/句数改用 countWords / countSentences：纯标点不计词、缩写与小数不误判句末（v0.47.1）
                const wordCount = countWords(word);
                const sentenceCount = countSentences(word);
                const isSentence = wordCount > 4 && sentenceCount <= 2;
                const isShortSentence = isSentence && wordCount <= 50;
                const isPassage = wordCount > 4 && !isSentence;
                let material = word;
                if (material.length > 15000) material = material.slice(0, 15000) + '\n[...内容过长，已截断...]';
                const SINGLE_SCHEMA = '{"word":"","phonetic_uk":"","phonetic_us":"","part_of_speech":"","chinese_meaning":"","english_definition":"","usage":"","examples":[{"en":"","zh":""}],"synonyms":[],"antonyms":[],"memory_tip":""}';
                const SENTENCE_SCHEMA = '{"type":"sentence","translation":"","structure":"","words":[{"word":"","phonetic_uk":"","phonetic_us":"","part_of_speech":"","meaning":"","is_difficult":false,"detail":""}]}';
                const userPrompt = isPassage
                    ? `请处理以下英语材料：1. 给出材料全文的中文翻译（保持段落结构，不要遗漏或概括）；2. 从材料中提取值得学习的较难词汇（按重要性排序，最多 20 个，优先选择较难、专业或在文中关键的词，跳过最常见的基础词），对每个词汇提供：音标(英美)、词性、中英文释义、用法、2-3个例句、同义词、反义词、记忆技巧。\n只返回 JSON 对象，不要任何其他文字。格式:\n{"translation":"全文中文翻译","words":[${SINGLE_SCHEMA}]}\n\n英语材料：\n${material}`
                    : isSentence
                    ? `请讲解这个英语句子："${material}"\n要求：\n1. translation：整句中文翻译；\n2. structure：句式讲解（简短 markdown）——先点明本句的句型与核心时态的英文名称（如 "主从复合句 · 一般过去时"），再分析句子成分（主语/谓语/宾语/定语/状语/补语、从句类型）以及本句值得注意的语法点（非谓语、倒装、虚拟语气、固定句式等）；\n3. words：单词讲解。${isShortSentence ? '句子较短（少于50词）：请把句中所有单词（同一个词只讲一次）逐一讲解，一个都不要漏' : '句子较长（多于50词）：不要逐词罗列，只挑选 8-15 个重点或较难的单词讲解（固定搭配、熟词僻义、长难词、关键动词优先），跳过 the/is/of 等最常见基础词'}。每个单词给出：音标（英式/美式）、词性、在句中的中文含义；${isShortSentence ? '其中较难的重点单词把 is_difficult 设为 true，并额外给出 detail 难点讲解（难在哪、常见搭配与用法、易错点，简短 markdown），简单词 is_difficult 为 false 且 detail 留空' : '上面挑选出来的每个单词都把 is_difficult 设为 true，并逐一给出 detail 难点讲解（难在哪、常见搭配与用法、易错点，简短 markdown），detail 不可省略'}。\n只返回 JSON 对象，不要任何其他文字。格式：\n${SENTENCE_SCHEMA}\n\n英语句子：${material}`
                    : `请为"${word}"提供: 1.音标(英美) 2.词性 3.中英文释义 4.用法 5.3-5个例句 6.同义词 7.反义词 8.记忆技巧。JSON格式: ${SINGLE_SCHEMA}`;
                async function wordReq(includeTemp) {
                    const body = {
                        model: modelName,
                        messages: [
                            { role: 'system', content: isPassage ? '你是专业的英语教学助手，擅长翻译英语材料并从中提取较难词汇进行教学讲解。请用JSON格式返回结果。' : isSentence ? '你是专业的英语教学助手，擅长句子结构（语法）分析与重点单词讲解。请用JSON格式返回结果。' : '你是专业的英语教学助手，请用JSON格式返回结果。' },
                            { role: 'user', content: userPrompt }
                        ]
                    };
                    if (!_reasoning && includeTemp) body.temperature = 0.7;
                    return await _pf(_url, {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json',
                            'Authorization': `Bearer ${apiKey}`
                        },
                        body: JSON.stringify(body)
                    });
                }
                let res = await wordReq(!_reasoning);
                let resText = await res.text();
                // 部分推理模型收到 temperature 仍报 400 → 去参重试一次
                if (!res.ok && !_reasoning && res.status === 400 && /temperature/i.test(resText)) {
                    res = await wordReq(false);
                    resText = await res.text();
                }
                if (!res.ok) throw new Error(`API请求失败: ${res.status}${resText ? ': ' + resText.slice(0, 150) : ''}`);

                const data = JSON.parse(resText);
                const content = data.choices[0].message.content;
                
                let result;
                try {
                    if (isSentence) {
                        // 句子模式：{type:'sentence', translation, structure, words:[...]}；容错模型漏掉 type 字段
                        const objMatch = content.match(/\{[\s\S]*\}/);
                        if (objMatch) {
                            const o = JSON.parse(objMatch[0]);
                            if (o && Array.isArray(o.words)) {
                                if (!o.type) o.type = 'sentence';
                                result = o;
                            }
                        }
                    } else if (isPassage) {
                        // 材料模式：{translation, words:[...]}；容错裸数组 / {words:[...]} 等包裹 / 单词对象
                        const objMatch = content.match(/\{[\s\S]*\}/);
                        if (objMatch) {
                            const o = JSON.parse(objMatch[0]);
                            if (o && Array.isArray(o.words)) {
                                result = { translation: typeof o.translation === 'string' ? o.translation : '', words: o.words };
                            } else if (o && o.word) {
                                result = { translation: typeof o.translation === 'string' ? o.translation : '', words: [o] };
                            }
                        }
                        if (!result) {
                            const arrMatch = content.match(/\[[\s\S]*\]/);
                            if (arrMatch) {
                                const arr = JSON.parse(arrMatch[0]);
                                if (Array.isArray(arr) && arr.length) result = { translation: '', words: arr };
                            }
                        }
                    } else {
                        const jsonMatch = content.match(/\{[\s\S]*\}/);
                        result = jsonMatch ? JSON.parse(jsonMatch[0]) : null;
                    }
                } catch (e) {
                    result = null;
                }

                if (result) {
                    displayResult(result, { wordCount: wordCount });
                    // 历史列表显示短标签（word 字段保留完整输入，供点击恢复编辑器内容）
                    const words = Array.isArray(result) ? result : (result.words || []);
                    const isSentenceResult = result && !Array.isArray(result) &&
                        (result.type === 'sentence' || (!!result.structure && Array.isArray(result.words)));
                    const label = Array.isArray(result)
                        ? word
                        : isSentenceResult
                        ? (word.length > 26 ? word.slice(0, 26) + '…' : word)
                        : (words.length ? ((words[0] && words[0].word ? words[0].word : '词汇') + ' 等 ' + words.length + ' 词') : word);
                    saveHistory({ word: word, label: label, content: JSON.stringify(result), timestamp: new Date().toISOString() });
                    autoGenerateCards(word);
                } else {
                    currentResultMd = content;
                    document.getElementById('resultContent').className = 'el-result-grid';
                    document.getElementById('resultContent').innerHTML = `<div class="el-result-card"><div class="el-result-card-title"><svg viewBox="0 0 24 24" style="width:20px;height:20px;stroke:var(--el-accent);stroke-width:1.5;fill:none"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg> 学习结果</div><div class="md-rendered">${renderMarkdown(content)}</div></div>`;
                    document.getElementById('resultSection').style.display = 'block';
                    saveHistory({ word, content: JSON.stringify({ fallback: content }), timestamp: new Date().toISOString() });
                    autoGenerateCards(word);
                }
                
                saveToStorage();

            } catch (error) {
                showError(`请求失败: ${error.message}`);
            } finally {
                document.getElementById('loading').style.display = 'none';
            }
        }

        function displayResult(result, meta) {
            // 学习卡结果：{kind:'cards', mode:'word'|'sentence', cards:[...]}
            if (result && result.kind === 'cards' && Array.isArray(result.cards)) {
                displayCards(result.mode === 'sentence' ? 'sentence' : 'word', result.cards);
                return;
            }
            // 句子模式：{type:'sentence', translation, structure, words:[...]} → 句子翻译 / 句式讲解 / 单词讲解三卡
            const isSentenceResult = result && !Array.isArray(result) &&
                (result.type === 'sentence' || (!!result.structure && Array.isArray(result.words)));
            // 材料模式：{translation, words:[...]} → 全文翻译卡 + 逐词卡片；单词模式：单对象
            currentResultMd = resultToMarkdown(result);
            const isPassageResult = result && !Array.isArray(result) && !isSentenceResult && Array.isArray(result.words);
            let html;
            if (isSentenceResult) {
                const sw = Array.isArray(result.words) ? result.words : [];
                const diffCount = sw.filter(w => w.is_difficult || w.detail).length;
                // 模式提示：按输入词数回显走的是「≤50 词逐词讲解」还是「>50 词难点精选」（历史回放同样按 item.word 统计）
                const wc = meta && Number(meta.wordCount) > 0 ? Number(meta.wordCount) : 0;
                const modeNote = wc
                    ? (wc <= 50
                        ? `句子较短（<strong>${wc}</strong> 词）：已对句中全部 <strong>${sw.length}</strong> 个单词逐一讲解${diffCount ? `，其中 <strong>${diffCount}</strong> 个难点单词已深入讲解` : ''}（点击喇叭可朗读）`
                        : `句子较长（<strong>${wc}</strong> 词）：已挑选 <strong>${sw.length}</strong> 个重点/难点单词讲解${diffCount ? `，其中 <strong>${diffCount}</strong> 个附难点详解` : ''}（点击喇叭可朗读）`)
                    : `句子单词讲解（共 <strong>${sw.length}</strong> 个${diffCount ? `，其中 <strong>${diffCount}</strong> 个难点单词已重点讲解` : ''}，点击喇叭可朗读）`;
                html = `
                <div class="el-result-card">
                    <div class="el-result-card-title">
                        <svg viewBox="0 0 24 24"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>
                        句子翻译
                    </div>
                    <div class="md-rendered">${renderMarkdown(result.translation || 'N/A')}</div>
                </div>
                ${result.structure ? `
                <div class="el-result-card">
                    <div class="el-result-card-title">
                        <svg viewBox="0 0 24 24"><path d="M4 6h16M4 12h10M4 18h14"/></svg>
                        句式讲解
                    </div>
                    <div class="md-rendered">${renderMarkdown(result.structure)}</div>
                </div>` : ''}
                ${sw.length ? `
                <div class="el-result-card el-result-wide">
                    <div class="el-result-card-title">
                        <svg viewBox="0 0 24 24"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>
                        单词讲解
                    </div>
                    <p class="el-sense-note">${modeNote}</p>
                    <div class="el-sense-grid">${renderSentenceWords(sw)}</div>
                </div>` : ''}`;
            } else {
                const translation = isPassageResult && result.translation ? `
                <div class="el-result-card el-result-wide">
                    <div class="el-result-card-title">
                        <svg viewBox="0 0 24 24"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>
                        全文翻译
                    </div>
                    <div class="md-rendered">${renderMarkdown(result.translation)}</div>
                </div>` : '';
                const items = isPassageResult ? result.words : (Array.isArray(result) ? result : [result]);
                const summary = isPassageResult ? `
                <div class="el-result-card">
                    <div class="el-result-card-title">
                        <svg viewBox="0 0 24 24"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>
                        词汇讲解
                    </div>
                    <p>从材料中提取了 <strong>${items.length}</strong> 个较难词汇（按重要性排序，点击词头喇叭可朗读）</p>
                </div>` : '';
                html = translation + summary + items.map((w, i) => renderWordCard(w, isPassageResult ? (i + 1) + ' / ' + items.length : '')).join('<div style="height:14px"></div>');
            }
            const resultRoot = document.getElementById('resultContent');
            resultRoot.className = 'el-result-grid';
            resultRoot.innerHTML = html;
            document.getElementById('resultSection').style.display = 'block';
        }

        // 句子模式逐词讲解：紧凑网格，每项词头 + 朗读 + 音标 + 词性 + 句中含义；难点单词（is_difficult/detail）高亮并附深入讲解
        function renderSentenceWords(words) {
            return (words || []).map(w => {
                const phon = [w.phonetic_uk, w.phonetic_us].filter(Boolean).join(' / ');
                const difficult = !!(w.is_difficult || w.detail);
                return `
                <div class="el-sense-item${difficult ? ' el-sense-difficult' : ''}">
                    <div class="el-sense-head">
                        <strong>${escapeHtml(w.word || '')}</strong>
                        ${difficult ? '<span class="el-sense-difficult-badge">难点</span>' : ''}
                        ${w.part_of_speech ? `<span class="el-sense-pos">${escapeHtml(w.part_of_speech)}</span>` : ''}
                        <button type="button" class="el-speak-btn" data-speak="${escapeHtml(w.word || '')}" title="朗读该单词" aria-label="朗读该单词">
                            <svg viewBox="0 0 24 24"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>
                        </button>
                    </div>
                    ${phon ? `<div class="el-sense-phon">${escapeHtml(phon)}</div>` : ''}
                    <div class="el-sense-mean">${escapeHtml(w.meaning || '')}</div>
                    ${w.detail ? `<div class="el-sense-detail md-rendered">${renderMarkdown(w.detail)}</div>` : ''}
                </div>`;
            }).join('');
        }

        function renderWordCard(w, badge) {
            return `
                <div class="el-result-card el-result-word-header">
                    <div class="el-result-card-title">
                        <svg viewBox="0 0 24 24"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                        ${escapeHtml(w.word || 'N/A')}
                        ${badge ? `<span style="font-size:0.8em;opacity:0.75;margin-left:8px;">${escapeHtml(badge)}</span>` : ''}
                        <button type="button" class="el-speak-btn" data-speak="${escapeHtml(w.word || '')}" title="朗读该单词" aria-label="朗读该单词">
                            <svg viewBox="0 0 24 24"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>
                        </button>
                    </div>
                    <div class="el-phonetic-grid">
                        <div class="el-phonetic-item">
                            <div class="el-phonetic-label">英式音标</div>
                            <div class="el-phonetic-value">${escapeHtml(w.phonetic_uk || 'N/A')}</div>
                        </div>
                        <div class="el-phonetic-item">
                            <div class="el-phonetic-label">美式音标</div>
                            <div class="el-phonetic-value">${escapeHtml(w.phonetic_us || 'N/A')}</div>
                        </div>
                    </div>
                    <p style="margin-top:12px"><strong>词性:</strong> ${escapeHtml(w.part_of_speech || 'N/A')}</p>
                </div>
                <div class="el-result-card">
                    <div class="el-result-card-title">
                        <svg viewBox="0 0 24 24"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>
                        释义
                    </div>
                    <p><strong>中文:</strong> ${renderMarkdown(w.chinese_meaning || 'N/A')}</p>
                    <p><strong>英文:</strong> ${renderMarkdown(w.english_definition || 'N/A')}</p>
                </div>
                <div class="el-result-card">
                    <div class="el-result-card-title">
                        <svg viewBox="0 0 24 24"><path d="M9 18l6-6-6-6"/></svg>
                        用法
                    </div>
                    <div class="md-rendered">${renderMarkdown(w.usage || 'N/A')}</div>
                </div>
                <div class="el-result-card">
                    <div class="el-result-card-title">
                        <svg viewBox="0 0 24 24"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>
                        例句
                    </div>
                    ${(w.examples || []).map((ex, i) => `<div class="el-example-item"><span class="el-example-num">${i + 1}.</span><div class="el-example-body"><div class="el-example-en">${renderMarkdown(ex.en)}</div>${ex.zh ? `<div class="el-example-zh">${renderMarkdown(ex.zh)}</div>` : ''}</div></div>`).join('')}
                </div>
                ${w.synonyms && w.synonyms.length ? `<div class="el-result-card"><div class="el-result-card-title"><svg viewBox="0 0 24 24"><polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/></svg> 同义词</div><p>${w.synonyms.join(', ')}</p></div>` : ''}
                ${w.antonyms && w.antonyms.length ? `<div class="el-result-card"><div class="el-result-card-title"><svg viewBox="0 0 24 24"><path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/></svg> 反义词</div><p>${w.antonyms.join(', ')}</p></div>` : ''}
                ${w.memory_tip ? `<div class="el-result-card"><div class="el-result-card-title"><svg viewBox="0 0 24 24"><path d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 1 1 7.072 0l-.548.547A3.374 3.374 0 0 0 14 18.469V19a2 2 0 1 1-4 0v-.531c0-.89-.356-1.751-.988-2.386l-.548-.547z"/></svg> 记忆技巧</div><div class="md-rendered">${renderMarkdown(w.memory_tip)}</div></div>` : ''}
            `;
        }

        // 获取UTC+8时间信息
        function getUTC8Time(date) {
            const utc8Ms = date.getTime() + (date.getTimezoneOffset() * 60000) + (8 * 3600000);
            const utc8Date = new Date(utc8Ms);
            
            const pad = n => String(n).padStart(2, '0');
            const year = utc8Date.getFullYear();
            const month = pad(utc8Date.getMonth() + 1);
            const day = pad(utc8Date.getDate());
            const hours = pad(utc8Date.getHours());
            const minutes = pad(utc8Date.getMinutes());
            const seconds = pad(utc8Date.getSeconds());
            
            const timestamp = `${year}-${month}-${day}_${hours}-${minutes}-${seconds}`;
            const dateStr = `${year}-${month}-${day}`;
            const display = `${year}-${month}-${day} ${hours}:${minutes}:${seconds} (UTC+8)`;
            
            return { timestamp, dateStr, display, utc8Date };
        }

        function getUTC8DateString(date) {
            return getUTC8Time(date).dateStr;
        }

        function saveContent() {
            console.log('开始保存今天内容...');
            const history = getHistory();
            
            if (history.length === 0) {
                showError('还没有学习内容，请先学习一些单词');
                return;
            }

            const now = new Date();
            const utc8 = getUTC8Time(now);
            
            const todayHistory = history.filter(item => {
                const itemDate = getUTC8DateString(new Date(item.timestamp));
                return itemDate === utc8.dateStr;
            });
            
            if (todayHistory.length === 0) {
                showError('今天还没有学习内容，请先学习一些单词');
                return;
            }

            try {
                const md = generateMarkdown(todayHistory, now);
                const html = generateHTML(todayHistory, now);

                downloadFile(`${utc8.timestamp}-英语学习笔记.md`, md, 'text/markdown');
                
                setTimeout(() => {
                    downloadFile(`${utc8.timestamp}-英语学习笔记.html`, html, 'text/html');
                }, 500);

                const successMsg = `已保存今天(UTC+8) ${todayHistory.length} 个单词\n\n${utc8.timestamp}-英语学习笔记.md\n${utc8.timestamp}-英语学习笔记.html\n\n如果浏览器阻止下载,请允许弹出窗口`;
                
                showSuccess(successMsg);
                
            } catch (error) {
                console.error('保存失败:', error);
                showError(`保存失败: ${error.message}`);
            }
        }

        function showSuccess(message) {
            const errorEl = document.getElementById('errorMessage');
            errorEl.style.background = 'var(--green-a08)';
            errorEl.style.color = 'var(--green)';
            errorEl.style.border = '1px solid var(--green-a15)';
            errorEl.textContent = message;
            errorEl.classList.add('active');
            
            setTimeout(() => {
                errorEl.classList.remove('active');
                errorEl.style.background = '';
                errorEl.style.color = '';
                errorEl.style.border = '';
            }, 10000);
        }

        // 把当前展示的学习结果转回 Markdown 原文（结构与 generateMarkdown 的词条正文一致）
        function resultToMarkdown(result) {
            if (result && !Array.isArray(result) && result.kind === 'cards' && Array.isArray(result.cards)) {
                return cardsToMarkdown(result.mode === 'sentence' ? 'sentence' : 'word', result.cards);
            }
            const isSentence = result && !Array.isArray(result) &&
                (result.type === 'sentence' || (!!result.structure && Array.isArray(result.words)));
            const isPassage = !isSentence && result && !Array.isArray(result) && Array.isArray(result.words);
            let md = '';
            if (isSentence) {
                md += `## 📄 句子翻译\n\n${result.translation || ''}\n\n`;
                if (result.structure) md += `## 🏗️ 句式讲解\n\n${result.structure}\n\n`;
                if (Array.isArray(result.words) && result.words.length) {
                    md += `## 📖 单词讲解\n\n`;
                    result.words.forEach(w => {
                        const phon = [w.phonetic_uk, w.phonetic_us].filter(Boolean).join(' / ');
                        const difficult = w.is_difficult || w.detail;
                        md += `- ${difficult ? '⭐ ' : ''}**${w.word || ''}**${w.part_of_speech ? ` _${w.part_of_speech}_` : ''}${phon ? ` \`${phon}\`` : ''} — ${w.meaning || ''}\n`;
                        if (w.detail) md += `  - 难点讲解：${String(w.detail).replace(/\s*\n+\s*/g, ' ')}\n`;
                    });
                    md += `\n`;
                }
                return md.trim();
            }
            if (isPassage && result.translation) md += `## 📄 全文翻译\n\n${result.translation}\n\n`;
            const items = isPassage ? result.words : (Array.isArray(result) ? result : [result]);
            if (isPassage) md += `## 📖 词汇讲解\n\n从材料中提取了 **${items.length}** 个较难词汇（按重要性排序）\n\n`;
            items.forEach((w, wi) => {
                if (items.length > 1) md += `### ${wi + 1}. ${w.word || ''}\n\n`;
                md += `| 项目 | 内容 |\n|------|------|\n`;
                if (w.phonetic_uk) md += `| 🔊 英式音标 | ${w.phonetic_uk} |\n`;
                if (w.phonetic_us) md += `| 🔊 美式音标 | ${w.phonetic_us} |\n`;
                if (w.part_of_speech) md += `| 🏷️ 词性 | ${w.part_of_speech} |\n`;
                md += `\n`;
                if (w.chinese_meaning) md += `**🇨 中文释义**: ${w.chinese_meaning}\n\n`;
                if (w.english_definition) md += `**🇬🇧 英文释义**: ${w.english_definition}\n\n`;
                if (w.usage) md += `### 💡 用法说明\n\n${w.usage}\n\n`;
                if (w.examples && w.examples.length) {
                    md += `### 📚 经典例句\n\n`;
                    w.examples.forEach((ex, i) => {
                        md += `${i + 1}. **${ex.en || ''}**\n\n   > ${ex.zh || ''}\n\n`;
                    });
                }
                if (w.synonyms && w.synonyms.length) {
                    md += `### 🔄 同义词\n\n`;
                    w.synonyms.forEach(s => { md += `- ${s}\n`; });
                    md += `\n`;
                }
                if (w.antonyms && w.antonyms.length) {
                    md += `### ⚡ 反义词\n\n`;
                    w.antonyms.forEach(a => { md += `- ${a}\n`; });
                    md += `\n`;
                }
                if (w.memory_tip) md += `### 🧠 记忆技巧\n\n> 💭 ${w.memory_tip}\n\n`;
            });
            return md.trim();
        }

        function fallbackCopy(text) {
            const ta = document.createElement('textarea');
            ta.value = text;
            ta.style.position = 'fixed';
            ta.style.opacity = '0';
            document.body.appendChild(ta);
            ta.select();
            try { document.execCommand('copy'); } catch (e) {}
            document.body.removeChild(ta);
        }

        function copyText(text, okMsg) {
            if (!text || !text.trim()) { showError('内容为空，没有可复制的内容'); return; }
            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(text).then(() => showSuccess(okMsg))
                    .catch(() => { fallbackCopy(text); showSuccess(okMsg); });
            } else {
                fallbackCopy(text);
                showSuccess(okMsg);
            }
        }

        // 微信格式预览区开关：首次点开转换并展示，再次点击收起
        function toggleWechatSection(sectionId, resultId, md) {
            const sec = document.getElementById(sectionId);
            if (!md || !md.trim()) { showError('内容为空，请先输入或生成学习内容'); return; }
            if (sec.style.display === 'none') {
                document.getElementById(resultId).textContent = markdownToWechat(md);
                sec.style.display = 'block';
                showSuccess('已转换为微信格式，可直接复制粘贴到微信发送');
            } else {
                sec.style.display = 'none';
            }
        }

        function generateMarkdown(history, date) {
            let md = `# 📚 英语学习笔记\n\n`;
            md += `---\n\n`;
            md += `> 📅 **学习日期**: ${date.toLocaleDateString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric' })}\n>\n`;
            md += `> ⏰ **导出时间**: ${date.toLocaleString('zh-CN')} (UTC: ${date.toISOString()})\n>\n`;
            md += `> 📊 **今日学习**: **${history.length}** 个单词/短语\n>\n`;
            md += `> 💡 **学习建议**: 每天坚持学习10-20个单词,配合复习效果更佳!\n\n---\n\n`;
            
            md += `## 📖 目录\n\n`;
            history.forEach((item, index) => {
                const time = new Date(item.timestamp).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });
                const anchor = item.word.toLowerCase().replace(/[^a-z0-9一-龥]/g, '-').replace(/-+/g, '-');
                md += `${index + 1}. [**${item.label || item.word}**](#${anchor}) - _${time}_\n`;
            });
            md += `\n---\n\n`;

            history.forEach((item, index) => {
                const anchor = item.word.toLowerCase().replace(/[^a-z0-9一-龥]/g, '-').replace(/-+/g, '-');
                md += `## ${index + 1}. ${item.label || item.word} {#${anchor}}\n\n`;

                const parsed = parseHistoryItem(item);
                if (parsed.fallback !== undefined) {
                    md += `${parsed.fallback}\n\n---\n\n`;
                    return;
                }
                const result = parsed.result;
                // 学习卡片条目：按 Markdown 展开
                if (result && result.kind === 'cards' && Array.isArray(result.cards)) {
                    md += cardsToMarkdown(result.mode === 'sentence' ? 'sentence' : 'word', result.cards) + '\n\n---\n\n';
                    return;
                }
                // 句子模式条目：句子翻译 / 句式讲解 / 单词讲解
                if (result && !Array.isArray(result) &&
                    (result.type === 'sentence' || (result.structure && Array.isArray(result.words)))) {
                    if (result.translation) md += `### 📄 句子翻译\n\n${result.translation}\n\n`;
                    if (result.structure) md += `### 🏗️ 句式讲解\n\n${result.structure}\n\n`;
                    if (Array.isArray(result.words) && result.words.length) {
                        md += `### 📖 单词讲解\n\n`;
                        result.words.forEach(w => {
                            const phon = [w.phonetic_uk, w.phonetic_us].filter(Boolean).join(' / ');
                            const difficult = w.is_difficult || w.detail;
                            md += `- ${difficult ? '⭐ ' : ''}**${w.word || ''}**${w.part_of_speech ? ` _${w.part_of_speech}_` : ''}${phon ? ` \`${phon}\`` : ''} — ${w.meaning || ''}\n`;
                            if (w.detail) md += `  - 难点讲解：${String(w.detail).replace(/\s*\n+\s*/g, ' ')}\n`;
                        });
                        md += `\n`;
                    }
                    md += `---\n\n`;
                    return;
                }
                const words = Array.isArray(result) ? result : (Array.isArray(result.words) ? result.words : [result]);
                if (result && result.translation) {
                    md += `### 📄 全文翻译\n\n${result.translation}\n\n`;
                }
                words.forEach((w, wi) => {
                    if (words.length > 1) md += `### ${wi + 1}. ${w.word || ''}\n\n`;
                    md += `| 项目 | 内容 |\n|------|------|\n`;
                    if (w.phonetic_uk) md += `| 🔊 英式音标 | ${w.phonetic_uk} |\n`;
                    if (w.phonetic_us) md += `| 🔊 美式音标 | ${w.phonetic_us} |\n`;
                    if (w.part_of_speech) md += `| 🏷️ 词性 | ${w.part_of_speech} |\n`;
                    md += `\n`;
                    if (w.chinese_meaning) md += `**🇨 中文释义**: ${w.chinese_meaning}\n\n`;
                    if (w.english_definition) md += `**🇬🇧 英文释义**: ${w.english_definition}\n\n`;
                    if (w.usage) md += `### 💡 用法说明\n\n${w.usage}\n\n`;
                    if (w.examples && w.examples.length) {
                        md += `### 📚 经典例句\n\n`;
                        w.examples.forEach((ex, i) => {
                            md += `${i + 1}. **${ex.en || ''}**\n\n   > ${ex.zh || ''}\n\n`;
                        });
                    }
                    if (w.synonyms && w.synonyms.length) {
                        md += `### 🔄 同义词\n\n`;
                        w.synonyms.forEach(s => { md += `- ${s}\n`; });
                        md += `\n`;
                    }
                    if (w.antonyms && w.antonyms.length) {
                        md += `### ⚡ 反义词\n\n`;
                        w.antonyms.forEach(a => { md += `- ${a}\n`; });
                        md += `\n`;
                    }
                    if (w.memory_tip) md += `### 🧠 记忆技巧\n\n> 💭 ${w.memory_tip}\n\n`;
                });

                md += `---\n\n`;
            });
            
            md += `---\n\n`;
            md += `<div align="center">\n\n`;
            md += `✨ **Generated by English Learning Assistant**\n\n`;
            md += `💪 _Keep learning, keep growing!_\n\n`;
            md += `📅 _坚持每天学习,积少成多!_\n\n`;
            md += `</div>\n`;
            
            return md;
        }

        function historyItemHTML(item) {
            const parsed = parseHistoryItem(item);
            if (parsed.fallback !== undefined) {
                return `<div class="md-rendered">${renderMarkdown(parsed.fallback)}</div>`;
            }
            const result = parsed.result;
            // 学习卡片条目：导出时按 Markdown 展开
            if (result && result.kind === 'cards' && Array.isArray(result.cards)) {
                return `<div class="md-rendered">${renderMarkdown(cardsToMarkdown(result.mode === 'sentence' ? 'sentence' : 'word', result.cards))}</div>`;
            }
            // 句子模式条目：句子翻译 / 句式讲解 / 单词讲解
            if (result && !Array.isArray(result) &&
                (result.type === 'sentence' || (result.structure && Array.isArray(result.words)))) {
                let sh = '';
                if (result.translation) sh += `<div style="margin:0 0 16px;"><h3 style="margin:0 0 8px;">📄 句子翻译</h3><div class="md-rendered">${renderMarkdown(result.translation)}</div></div>`;
                if (result.structure) sh += `<div style="margin:0 0 16px;"><h3 style="margin:0 0 8px;">🏗️ 句式讲解</h3><div class="md-rendered">${renderMarkdown(result.structure)}</div></div>`;
                if (Array.isArray(result.words) && result.words.length) {
                    sh += `<div style="margin:0 0 16px;"><h3 style="margin:0 0 8px;">📖 单词讲解</h3>` +
                        result.words.map(w => {
                            const phon = [w.phonetic_uk, w.phonetic_us].filter(Boolean).join(' / ');
                            const difficult = w.is_difficult || w.detail;
                            return `<p style="margin:4px 0;">${difficult ? '<span style="background:#F59E0B;color:#fff;font-size:0.72em;border-radius:999px;padding:1px 7px;margin-right:4px;">难点</span>' : ''}<strong>${escapeHtml(w.word || '')}</strong>${w.part_of_speech ? ` <span style="color:#64748B;">${escapeHtml(w.part_of_speech)}</span>` : ''}${phon ? ` <span style="color:#94A3B8;">${escapeHtml(phon)}</span>` : ''} — ${escapeHtml(w.meaning || '')}</p>${w.detail ? `<div class="md-rendered" style="font-size:0.88em;color:#475569;margin:0 0 8px 14px;">${renderMarkdown(w.detail)}</div>` : ''}`;
                        }).join('') +
                        `</div>`;
                }
                return sh;
            }
            const words = Array.isArray(result) ? result : (Array.isArray(result.words) ? result.words : [result]);
            let h = '';
            if (result && result.translation) {
                h += `<div style="margin:0 0 16px;"><h3 style="margin:0 0 8px;">📄 全文翻译</h3><div class="md-rendered">${renderMarkdown(result.translation)}</div></div>`;
            }
            h += words.map(w => `
                <div style="margin:0 0 14px;padding:14px 16px;background:#fff;border:1px solid rgba(15,23,42,0.08);border-radius:10px;">
                    <h3 style="margin:0 0 8px;">${escapeHtml(w.word || '')}</h3>
                    <p style="margin:2px 0;color:#64748B;">${escapeHtml(w.phonetic_uk || '')}　${escapeHtml(w.phonetic_us || '')}　${escapeHtml(w.part_of_speech || '')}</p>
                    <p style="margin:4px 0;"><strong>中文:</strong> ${escapeHtml(w.chinese_meaning || '')}</p>
                    <p style="margin:4px 0;"><strong>英文:</strong> ${escapeHtml(w.english_definition || '')}</p>
                    ${w.usage ? `<p style="margin:4px 0;"><strong>用法:</strong> ${escapeHtml(w.usage)}</p>` : ''}
                    ${(w.examples || []).map((ex, i) => `<p style="margin:4px 0;">${i + 1}. ${escapeHtml(ex.en || '')}<br><span style="color:#64748B;">${escapeHtml(ex.zh || '')}</span></p>`).join('')}
                    ${w.memory_tip ? `<p style="margin:4px 0;"><strong>记忆技巧:</strong> ${escapeHtml(w.memory_tip)}</p>` : ''}
                </div>`).join('');
            return h;
        }

        function generateHTML(history, date) {
            const cards = history.map((item, i) => `
                <div class="word-card">
                    <div class="word-header">
                        <h2>${i + 1}. ${escapeHtml(item.label || item.word)}</h2>
                        <span class="time-badge">${new Date(item.timestamp).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })}</span>
                    </div>
                    ${historyItemHTML(item)}
                </div>
            `).join('');

            return `<!DOCTYPE html><html><head><meta charset="UTF-8"><title>英语学习笔记</title>
<style>body{font-family:'Plus Jakarta Sans','Inter','Noto Sans SC',sans-serif;background:#F8FAFC;padding:40px;color:#1E293B;}.container{max-width:900px;margin:0 auto;background:white;padding:50px;border-radius:20px;box-shadow:0 4px 16px rgba(0,0,0,0.05);}.header{text-align:center;margin-bottom:40px;}h1{color:#0F172A;font-size:36px;font-weight:700;}.word-card{background:#F8FAFC;padding:30px;border-radius:14px;margin:20px 0;border:1px solid rgba(15,23,42,0.08);box-shadow:0 2px 8px rgba(0,0,0,0.04);}.word-header{display:flex;justify-content:space-between;align-items:center;margin-bottom:20px;}.time-badge{background:linear-gradient(135deg,#F59E0B,#D97706);color:white;padding:5px 15px;border-radius:20px;font-weight:600;}</style>
</head><body><div class="container"><div class="header"><h1>📚 英语学习笔记</h1><p style="color:#64748B;">${date.toLocaleDateString('zh-CN')} | ${history.length} 条学习记录</p></div>${cards}</div></body></html>`;
        }

        function downloadFile(filename, content, type) {
            console.log('下载文件:', filename);
            try {
// v0.52.3: md 导出统一升级时间轴（与 AiService.downloadText 闸门同款）
                if (/^text\/markdown\b/i.test(String(type || '')) && window.upgradeMarkdownTimeline) content = window.upgradeMarkdownTimeline(content);
                const blob = new Blob([content], { type: type + ';charset=utf-8' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = filename;
                a.style.display = 'none';
                document.body.appendChild(a);
                a.click();
                
                setTimeout(() => {
                    document.body.removeChild(a);
                    URL.revokeObjectURL(url);
                    console.log('文件下载成功:', filename);
                }, 100);
            } catch (error) {
                console.error('下载文件失败:', error);
                throw error;
            }
        }

        function clearAll() {
            hideAutoCards();
            wordEditor.clear();
            currentResultMd = '';
            document.getElementById('resultContent').innerHTML = '';
            document.getElementById('resultSection').style.display = 'none';
            const data = { wordInput: '', resultContent: '', resultSectionVisible: false, resultMarkdown: '' };
            localStorage.setItem('englishLearningData', JSON.stringify(data));
            elRelayRecord('englishLearningData', data);
            hideError();
        }

        function showError(message) {
            const el = document.getElementById('errorMessage');
            el.textContent = message;
            el.classList.add('active');
            setTimeout(() => hideError(), 5000);
        }

        function hideError() {
            document.getElementById('errorMessage').classList.remove('active');
        }

        wordEditor.container.addEventListener('input', function() {
            saveToStorage();
            document.getElementById('pronunciationPanel').style.display = wordEditor.getMarkdown().trim() ? 'block' : 'none';
        });

        // ===== Event Listeners (CSP compliant - no inline handlers) =====
        (function() {
            var apiConfigHeader = document.getElementById('apiConfigHeader');
            if (apiConfigHeader) {
                apiConfigHeader.addEventListener('click', function() { toggleSection('apiConfig'); });
                apiConfigHeader.addEventListener('keydown', function(e) {
                    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggleSection('apiConfig'); }
                });
            }

            document.querySelectorAll('.el-preset-card[data-preset]').forEach(function(card) {
                card.addEventListener('click', function() {
                    var preset = this.getAttribute('data-preset');
                    document.querySelectorAll('.el-preset-card').forEach(function(c) { c.classList.remove('active'); });
                    this.classList.add('active');
                    usePreset(preset);
                });
            });

            var bind = function(id, fn) {
                var el = document.getElementById(id);
                if (el) el.addEventListener('click', fn);
            };
            bind('testBtn', testApiConnection);
            bind('saveApiBtn', saveApiConfig);
            bind('clearApiBtn', clearApiConfig);
            bind('learnWordBtn', learnWord);
            bind('makeCardsBtn', generateCards);
            bind('autoCardsRefreshBtn', function() {
                if (autoCardLastText) autoGenerateCards(autoCardLastText, true);
            });
            var autoToggle = document.getElementById('autoCardsToggle');
            if (autoToggle) {
                try { autoToggle.checked = localStorage.getItem('englishAutoCards') !== '0'; } catch (e) {}
                autoToggle.addEventListener('change', function() {
                    try { localStorage.setItem('englishAutoCards', this.checked ? '1' : '0'); } catch (e) {}
                    if (!this.checked) { hideAutoCards(); saveToStorage(); }
                });
            }
            document.querySelectorAll('.el-card-seg-btn').forEach(function(btn) {
                btn.addEventListener('click', function() { setCardMode(this.getAttribute('data-card-mode')); });
            });
            bind('saveContentBtn', saveContent);
            bind('clearAllBtn', clearAll);
            bind('speakWordBtn', speakWord);
            bind('stopSpeakingBtn', stopSpeaking);
            bind('speakSlowlyBtn', speakSlowly);
            bind('clearAllHistoryBtn', clearAllHistory);
            bind('exportHistoryMdBtn', function() { exportSelectedHistory('md'); });
            bind('exportHistoryHtmlBtn', function() { exportSelectedHistory('html'); });
            bind('historySelectAll', function() {
                const on = this.checked;
                document.querySelectorAll('#historyList .el-history-check').forEach(c => { c.checked = on; });
            });
            function exportSelectedHistory(format) {
                const indexes = Array.prototype.slice.call(document.querySelectorAll('#historyList .el-history-check:checked'))
                    .map(c => parseInt(c.getAttribute('data-index'), 10));
                const all = getHistory();
                const selected = indexes.map(i => all[i]).filter(Boolean);
                if (!selected.length) { showError('请先勾选要导出的学习历史'); return; }
                const now = new Date();
                const utc8 = getUTC8Time(now);
                if (format === 'html') {
                    downloadFile(utc8.timestamp + '-英语学习笔记.html', generateHTML(selected, now), 'text/html');
                } else {
                    downloadFile(utc8.timestamp + '-英语学习笔记.md', generateMarkdown(selected, now), 'text/markdown');
                }
                showSuccess('已导出 ' + selected.length + ' 条学习历史（' + format.toUpperCase() + '）');
            }
            // 复制 / 微信格式（学习内容输入区 + 学习结果区）
            bind('copyInputBtn', function() { copyText(wordEditor.getMarkdown(), '学习内容已复制到剪贴板'); });
            bind('inputWechatBtn', function() { toggleWechatSection('inputWechatSection', 'inputWechatResult', wordEditor.getMarkdown()); });
            bind('copyInputWechatBtn', function() { copyText(document.getElementById('inputWechatResult').textContent, '微信格式已复制，可粘贴到微信发送'); });
            bind('copyResultBtn', function() { copyText(currentResultMd, '学习结果已复制到剪贴板'); });
            bind('resultWechatBtn', function() { toggleWechatSection('resultWechatSection', 'resultWechatResult', currentResultMd); });
            bind('copyResultWechatBtn', function() { copyText(document.getElementById('resultWechatResult').textContent, '微信格式已复制，可粘贴到微信发送'); });

            // 记录跨端实时同步（v0.25.0）：他端写入时刷新历史列表
            if (window.AiService && typeof window.AiService.onRecordSync === 'function') {
                window.AiService.onRecordSync('learningHistory', function () { displayHistory(); });
            }

        })();

        // History event delegation (CSP compliant)
        document.getElementById('historyList').addEventListener('click', function(e) {
            if (e.target.closest('.el-history-check')) return; // 勾选不触发载入
            var delBtn = e.target.closest('[data-del-index]');
            if (delBtn) {
                e.stopPropagation();
                deleteHistoryItem(parseInt(delBtn.getAttribute('data-del-index')), e);
                return;
            }
            var historyItem = e.target.closest('.el-history-item');
            if (historyItem) {
                loadHistory(parseInt(historyItem.getAttribute('data-index')));
            }
        });

        // 结果区 / 自动学习卡区：发音与翻面委托（CSP 合规，卡片 HTML 由 innerHTML 注入）
        function deckClick(e) {
            var speakBtn = e.target.closest('[data-speak]');
            if (speakBtn) { speakText(speakBtn.getAttribute('data-speak'), 'en-US', cardRate); return; }
            var flashcard = e.target.closest('.el-flashcard');
            if (flashcard) {
                flashcard.classList.toggle('flipped');
                updateCardProgress(e.currentTarget);
            }
        }
        function deckKeydown(e) {
            if (e.key !== 'Enter' && e.key !== ' ' && e.key !== 'Spacebar') return;
            var flashcard = e.target.closest('.el-flashcard');
            if (!flashcard || e.target.closest('button')) return;
            e.preventDefault();
            flashcard.classList.toggle('flipped');
            updateCardProgress(e.currentTarget);
        }
        ['resultContent', 'autoCardsContent'].forEach(function (id) {
            var el = document.getElementById(id);
            if (!el) return;
            el.addEventListener('click', deckClick);
            el.addEventListener('keydown', deckKeydown);
            el.addEventListener('change', function (e) {
                var sel = e.target.closest('.el-deck-rate');
                if (sel) applyCardRate(sel.value, sel);
            });
        });

