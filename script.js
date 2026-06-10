// =============================================
// ESTADOS E VARIÁVEIS GLOBAIS
// =============================================
let ingredientIdCounter = 0;
let costChartInstance = null;
let simChartInstance = null;

const optionsUnit = `
    <option value="kg">Quilograma (kg)</option>
    <option value="g">Grama (g)</option>
    <option value="l">Litro (L)</option>
    <option value="ml">Mililitro (ml)</option>
    <option value="xicara">Xícara (150 g/ml)</option>
    <option value="colher">Colher de Sopa (12 g/ml)</option>
    <option value="un">Unidade (un)</option>
`;

// =============================================
// ARMAZENAMENTO LOCAL (localStorage)
// =============================================

function generateId() {
    return 'r_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
}

function loadAllRecipes() {
    try {
        const raw = localStorage.getItem('bressweet_recipes_v1');
        return raw ? JSON.parse(raw) : [];
    } catch (e) {
        return [];
    }
}

function persistRecipes(recipes) {
    localStorage.setItem('bressweet_recipes_v1', JSON.stringify(recipes));
}

function getActiveRecipeId() {
    return localStorage.getItem('bressweet_active_id') || null;
}

function setActiveRecipeId(id) {
    if (id) {
        localStorage.setItem('bressweet_active_id', id);
    } else {
        localStorage.removeItem('bressweet_active_id');
    }
}

// =============================================
// RENDER DO SELETOR DE RECEITAS
// =============================================

function renderRecipeSelector() {
    const recipes = loadAllRecipes();
    const selector  = document.getElementById('recipe-selector');
    const activeId  = getActiveRecipeId();
    const deleteBtn = document.getElementById('btn-delete-recipe');
    const badge     = document.getElementById('recipe-count-badge');

    // Limpa e reconstrói as opções
    selector.innerHTML = '<option value="">— Selecione uma receita —</option>';
    recipes.forEach(r => {
        const opt = document.createElement('option');
        opt.value       = r.id;
        opt.textContent = r.name || 'Receita sem nome';
        if (r.id === activeId) opt.selected = true;
        selector.appendChild(opt);
    });

    // Badge com contagem
    if (recipes.length > 0) {
        badge.textContent    = recipes.length;
        badge.style.display  = 'inline-flex';
    } else {
        badge.style.display  = 'none';
    }

    // Botão excluir: só aparece quando uma receita salva está ativa
    deleteBtn.style.display = activeId ? 'flex' : 'none';
}

// =============================================
// CAPTURA E CARGA DE DADOS DO FORMULÁRIO
// =============================================

function captureFormData() {
    const ingredientRows = [];
    document.querySelectorAll('#ingredients-list tr').forEach(row => {
        const id = row.id.split('-')[1];
        if (!id) return;
        ingredientRows.push({
            name: document.getElementById(`name-${id}`).value,
            bq:   document.getElementById(`bq-${id}`).value,
            bu:   document.getElementById(`bu-${id}`).value,
            bp:   document.getElementById(`bp-${id}`).value,
            uq:   document.getElementById(`uq-${id}`).value,
            uu:   document.getElementById(`uu-${id}`).value,
        });
    });

    return {
        name:        document.getElementById('recipe-name').value,
        yield:       document.getElementById('recipe-yield').value,
        salePrice:   document.getElementById('recipe-sale-price').value,
        ingredients: ingredientRows,
    };
}

function loadRecipeIntoForm(recipe) {
    document.getElementById('recipe-name').value       = recipe.name      || '';
    document.getElementById('recipe-yield').value      = recipe.yield     || '';
    document.getElementById('recipe-sale-price').value = recipe.salePrice || '';

    // Limpa ingredientes
    document.getElementById('ingredients-list').innerHTML = '';
    ingredientIdCounter = 0;

    // Reinsere ingredientes salvos
    (recipe.ingredients || []).forEach(ing => addIngredient(ing));

    calculateAll();
    updateEmptyState();
}

function clearForm() {
    document.getElementById('recipe-name').value       = '';
    document.getElementById('recipe-yield').value      = '';
    document.getElementById('recipe-sale-price').value = '';
    document.getElementById('ingredients-list').innerHTML = '';
    ingredientIdCounter = 0;
    calculateAll();
    updateEmptyState();
}

// =============================================
// AÇÕES DO GERENCIADOR DE RECEITAS
// =============================================

function newRecipe() {
    if (!confirm('Deseja limpar o formulário e começar uma nova receita?\n\nLembre-se de salvar a receita atual antes, se necessário.')) return;
    setActiveRecipeId(null);
    clearForm();
    renderRecipeSelector();
    switchTab('tab-receita');
    showToast('Nova receita em branco criada!', 'info');
}

function saveRecipe() {
    const data = captureFormData();

    if (!data.name.trim()) {
        document.getElementById('recipe-name').focus();
        showToast('Dê um nome à receita antes de salvar!', 'error');
        return;
    }

    const recipes  = loadAllRecipes();
    let   activeId = getActiveRecipeId();

    if (activeId) {
        // Atualiza receita existente
        const idx = recipes.findIndex(r => r.id === activeId);
        if (idx >= 0) {
            recipes[idx] = { id: activeId, ...data };
        } else {
            // ID estava definido mas não existe mais → cria nova
            activeId = generateId();
            setActiveRecipeId(activeId);
            recipes.push({ id: activeId, ...data });
        }
    } else {
        // Cria nova receita
        activeId = generateId();
        setActiveRecipeId(activeId);
        recipes.push({ id: activeId, ...data });
    }

    persistRecipes(recipes);
    renderRecipeSelector();
    showToast(`"${data.name}" salva com sucesso! 🎂`, 'success');
}

function deleteRecipe() {
    const activeId = getActiveRecipeId();
    if (!activeId) return;

    const recipes = loadAllRecipes();
    const recipe  = recipes.find(r => r.id === activeId);
    if (!confirm(`Excluir a receita "${recipe?.name || 'esta receita'}"?\n\nEsta ação não pode ser desfeita.`)) return;

    persistRecipes(recipes.filter(r => r.id !== activeId));
    setActiveRecipeId(null);
    clearForm();
    renderRecipeSelector();
    showToast('Receita excluída.', 'info');
}

function onRecipeSelectorChange(selectEl) {
    const id = selectEl.value;

    if (!id) {
        setActiveRecipeId(null);
        document.getElementById('btn-delete-recipe').style.display = 'none';
        return;
    }

    const recipe = loadAllRecipes().find(r => r.id === id);
    if (!recipe) return;

    setActiveRecipeId(id);
    loadRecipeIntoForm(recipe);
    document.getElementById('btn-delete-recipe').style.display = 'flex';
}

// =============================================
// TOAST DE NOTIFICAÇÃO
// =============================================

function showToast(msg, type = 'success') {
    const toast    = document.getElementById('toast');
    const icon     = document.getElementById('toast-icon');
    const msgEl    = document.getElementById('toast-msg');

    const config = {
        success: { bg: 'bg-slate-900', iconClass: 'fa-circle-check text-emerald-400' },
        error:   { bg: 'bg-red-600',   iconClass: 'fa-circle-exclamation text-white'  },
        info:    { bg: 'bg-slate-600',  iconClass: 'fa-circle-info text-sky-300'       },
    };
    const c = config[type] || config.success;

    toast.className = `fixed bottom-6 right-6 ${c.bg} text-white text-sm font-medium px-5 py-4 rounded-2xl shadow-xl flex items-center gap-3 z-50 transition-all duration-300`;
    icon.className  = `fa-solid ${c.iconClass} text-base`;
    msgEl.textContent = msg;

    toast.style.opacity   = '1';
    toast.style.transform = 'translateY(0)';

    clearTimeout(toast._tid);
    toast._tid = setTimeout(() => {
        toast.style.opacity   = '0';
        toast.style.transform = 'translateY(16px)';
    }, 3200);
}

// =============================================
// FUNÇÕES DE INTERFACE (TABS)
// =============================================

function switchTab(tabId) {
    document.querySelectorAll('.tab-content').forEach(tab => tab.classList.add('hidden'));
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.classList.remove('bg-doce-500', 'text-white', 'shadow-sm');
        btn.classList.add('text-slate-500', 'hover:bg-white', 'hover:shadow-sm');
    });

    document.getElementById(tabId).classList.remove('hidden');
    const btn = document.getElementById(`btn-${tabId}`);
    btn.classList.remove('text-slate-500', 'hover:bg-white', 'hover:shadow-sm');
    btn.classList.add('bg-doce-500', 'text-white', 'shadow-sm');

    calculateAll();
}

// =============================================
// FUNÇÕES DE INGREDIENTES
// =============================================

function updateEmptyState() {
    const tbody   = document.getElementById('ingredients-list');
    const emptyEl = document.getElementById('empty-ingredients');
    if (!emptyEl) return;
    emptyEl.style.display = tbody.querySelectorAll('tr').length === 0 ? 'block' : 'none';
}

function addIngredient(defaultData = null) {
    const id   = ingredientIdCounter++;
    const tbody = document.getElementById('ingredients-list');
    const tr    = document.createElement('tr');
    tr.id        = `ing-${id}`;
    tr.className = 'hover:bg-slate-50/40 transition-colors';

    tr.innerHTML = `
        <td class="p-4">
            <input type="text" id="name-${id}" placeholder="Ex: Leite Condensado"
                class="w-full rounded-xl border border-slate-200 bg-white p-3 outline-none focus:border-doce-500 text-sm"
                value="${defaultData ? defaultData.name : ''}" oninput="calculateAll()">
        </td>
        <td class="p-4 w-28">
            <input type="number" id="bq-${id}" min="0.01" step="any" placeholder="Qtd"
                class="w-full rounded-xl border border-slate-200 bg-white p-3 outline-none focus:border-doce-500 text-sm"
                value="${defaultData ? defaultData.bq : ''}" oninput="calculateAll()">
        </td>
        <td class="p-4 w-32">
            <select id="bu-${id}"
                class="w-full rounded-xl border border-slate-200 bg-white p-3 outline-none focus:border-doce-500 text-sm"
                onchange="autoMatchUnits(${id}); calculateAll()">${optionsUnit}</select>
        </td>
        <td class="p-4 w-36">
            <div class="flex items-center bg-white rounded-xl border border-slate-200 p-3 focus-within:border-doce-500">
                <span class="text-slate-400 mr-1 text-sm">R$</span>
                <input type="number" id="bp-${id}" min="0" step="any" placeholder="0.00"
                    class="w-full outline-none text-sm"
                    value="${defaultData ? defaultData.bp : ''}" oninput="calculateAll()">
            </div>
        </td>
        <td class="p-4 w-28">
            <input type="number" id="uq-${id}" min="0.01" step="any" placeholder="Uso"
                class="w-full rounded-xl border border-slate-200 bg-white p-3 outline-none focus:border-doce-500 text-sm"
                value="${defaultData ? defaultData.uq : ''}" oninput="calculateAll()">
        </td>
        <td class="p-4 w-32">
            <select id="uu-${id}"
                class="w-full rounded-xl border border-slate-200 bg-white p-3 outline-none focus:border-doce-500 text-sm"
                onchange="calculateAll()">${optionsUnit}</select>
        </td>
        <td class="p-4 font-medium text-slate-800 text-sm" id="cost-${id}">R$ 0,00</td>
        <td class="p-4 text-center">
            <button onclick="removeIngredient(${id})" class="text-slate-400 hover:text-red-500 transition">
                <i class="fa-solid fa-trash-can"></i>
            </button>
        </td>
    `;
    tbody.appendChild(tr);

    if (defaultData) {
        document.getElementById(`bu-${id}`).value = defaultData.bu;
        document.getElementById(`uu-${id}`).value = defaultData.uu;
    }

    updateEmptyState();
    calculateAll();
}

function removeIngredient(id) {
    document.getElementById(`ing-${id}`).remove();
    updateEmptyState();
    calculateAll();
}

function autoMatchUnits(id) {
    const bu = document.getElementById(`bu-${id}`).value;
    const uu = document.getElementById(`uu-${id}`);
    if (bu === 'kg')      uu.value = 'g';
    else if (bu === 'l')  uu.value = 'ml';
    else                  uu.value = bu;
}

// =============================================
// LÓGICA DE CONVERSÃO E MATEMÁTICA
// =============================================

function getBaseUnit(qty, unit) {
    const val = parseFloat(qty) || 0;
    if (unit === 'kg') return { val: val * 1000, type: 'peso',    formatted: 'g'  };
    if (unit === 'g')  return { val: val,         type: 'peso',    formatted: 'g'  };
    if (unit === 'l')  return { val: val * 1000, type: 'volume',  formatted: 'ml' };
    if (unit === 'ml') return { val: val,         type: 'volume',  formatted: 'ml' };
    if (unit === 'xicara') return { val: val * 150, type: 'medida', formatted: 'g/ml' };
    if (unit === 'colher') return { val: val * 12,  type: 'medida', formatted: 'g/ml' };
    if (unit === 'un') return { val: val,         type: 'unidade', formatted: 'un' };
    return { val: 0, type: 'erro', formatted: '' };
}

function formatCurrency(value) {
    return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function formatQty(value, type) {
    if (type === 'peso') {
        return value >= 1000
            ? `${(value / 1000).toFixed(2).replace('.00', '')} kg`
            : `${Math.round(value)} g`;
    }
    if (type === 'volume') {
        return value >= 1000
            ? `${(value / 1000).toFixed(2).replace('.00', '')} L`
            : `${Math.round(value)} ml`;
    }
    if (type === 'medida') {
        return value >= 1000
            ? `${(value / 1000).toFixed(2).replace('.00', '')} kg/L`
            : `${Math.round(value)} g/ml`;
    }
    return `${Math.ceil(value)} unidades`;
}

// =============================================
// CÁLCULO PRINCIPAL
// =============================================

function calculateAll() {
    // --- Dados da receita ---
    const yieldQty       = parseInt(document.getElementById('recipe-yield').value)         || 0;
    const userSalePrice  = parseFloat(document.getElementById('recipe-sale-price').value) || 0;

    let totalCost           = 0;
    let currentIngredients  = [];

    // --- Calcula custo de cada ingrediente ---
    document.querySelectorAll('#ingredients-list tr').forEach(row => {
        const id = row.id.split('-')[1];
        if (!id) return;

        const name   = document.getElementById(`name-${id}`).value || 'Ingrediente';
        const bq     = document.getElementById(`bq-${id}`).value;
        const bu     = document.getElementById(`bu-${id}`).value;
        const bp     = parseFloat(document.getElementById(`bp-${id}`).value) || 0;
        const uq     = document.getElementById(`uq-${id}`).value;
        const uu     = document.getElementById(`uu-${id}`).value;
        const bought = getBaseUnit(bq, bu);
        const used   = getBaseUnit(uq, uu);

        let cost = 0;
        
        // Permite cruzamento de dados: comprar em Kg/L e usar em Xícara/Colher livremente
        const comp = ['peso', 'volume', 'medida'];
        const isCompatible = (comp.includes(bought.type) && comp.includes(used.type)) || bought.type === used.type;

        if (isCompatible && bought.val > 0) {
            cost = (bp / bought.val) * used.val;
        }

        totalCost += cost;
        document.getElementById(`cost-${id}`).innerText = formatCurrency(cost);
        currentIngredients.push({ name, usedBaseQty: used.val, type: used.type, cost });
    });

    document.getElementById('total-ingredients-cost').innerText = formatCurrency(totalCost);

    // --- Derivações ---
    const effectiveYield  = yieldQty > 0 ? yieldQty : 1;
    let   costPerUnit     = yieldQty > 0 ? totalCost / effectiveYield : 0;

    const effectivePrice    = userSalePrice;
    const realProfitPerUnit = yieldQty > 0 ? effectivePrice - costPerUnit : 0;
    const realMarginPct     = costPerUnit > 0 ? (realProfitPerUnit / costPerUnit) * 100 : 0;
    const realTotalProfit   = realProfitPerUnit * yieldQty;

    // --- ABA 2: Resumo Financeiro ---
    document.getElementById('resumo-custo-total').innerText    = formatCurrency(totalCost);
    document.getElementById('resumo-custo-unidade').innerText  = formatCurrency(costPerUnit);
    document.getElementById('resumo-rendimento-lbl').innerText = yieldQty > 0 ? yieldQty : 0;

    // Card 3 — Preço de venda
    document.getElementById('resumo-preco-venda').innerText = formatCurrency(userSalePrice);

    // Card 4 — Lucro real (com cor dinâmica)
    const profitCard  = document.getElementById('resumo-profit-card');
    const profitValue = document.getElementById('resumo-lucro-unidade');
    const profitSub   = document.getElementById('resumo-lucro-sub');

    profitValue.innerText = formatCurrency(realProfitPerUnit);
    profitSub.innerText   = `Margem real: ${yieldQty > 0 ? realMarginPct.toFixed(1) : '0'}%`;

    if (yieldQty > 0 && realProfitPerUnit < 0) {
        profitCard.classList.add('bg-red-50', 'border-red-100');
        profitCard.classList.remove('bg-white', 'border-slate-100');
        profitValue.classList.add('text-red-500');
        profitValue.classList.remove('text-slate-800');
        profitSub.classList.add('text-red-400');
        profitSub.classList.remove('text-slate-400');
    } else {
        profitCard.classList.remove('bg-red-50', 'border-red-100');
        profitCard.classList.add('bg-white', 'border-slate-100');
        profitValue.classList.remove('text-red-500');
        profitValue.classList.add('text-slate-800');
        profitSub.classList.remove('text-red-400');
        profitSub.classList.add('text-slate-400');
    }

    // Banner — Lucro Total
    const bannerProfit  = document.getElementById('resumo-lucro-total');
    const bannerText    = document.getElementById('resumo-banner-text');
    const bannerWarning = document.getElementById('resumo-banner-warning');

    document.getElementById('resumo-rendimento-total').innerText = yieldQty > 0 ? yieldQty : 0;
    bannerProfit.innerText = formatCurrency(yieldQty > 0 ? realTotalProfit : 0);

    if (yieldQty > 0 && realTotalProfit < 0) {
        bannerProfit.className = 'text-5xl font-bold text-red-400';
        bannerWarning.style.display = 'flex';
        bannerText.style.display    = 'none';
    } else {
        bannerProfit.className = 'text-5xl font-bold text-emerald-400';
        bannerWarning.style.display = 'none';
        bannerText.style.display    = 'block';
    }

    updateCostChart(currentIngredients);

    // --- ABA 3: Simulador ---
    const simSales  = parseInt(document.getElementById('sim-sales').value) || 0;
    const simPeriod = document.getElementById('sim-period').value;

    document.querySelectorAll('.sim-period-lbl').forEach(el => el.innerText = simPeriod);
    document.getElementById('sim-qtd-lbl').innerText = simSales;

    const simGrossRev  = simSales * effectivePrice;
    const simCogs      = simSales * costPerUnit;
    const simNetProfit = simGrossRev - simCogs;

    const recipesNeeded = (yieldQty > 0) ? simSales / yieldQty : 0;

    document.getElementById('sim-faturamento').innerText          = formatCurrency(simGrossRev);
    document.getElementById('sim-custo').innerText                = formatCurrency(simCogs);
    document.getElementById('sim-lucro').innerText                = formatCurrency(simNetProfit);
    document.getElementById('sim-receitas-necessarias').innerText = Math.ceil(recipesNeeded);

    // Lista de Compras
    const simList = document.getElementById('sim-ingredients-list');
    simList.innerHTML = '';
    currentIngredients.forEach(ing => {
        if (ing.usedBaseQty > 0) {
            const reqQty  = ing.usedBaseQty * recipesNeeded;
            const estCost = ing.cost * recipesNeeded;
            simList.innerHTML += `
                <tr class="hover:bg-slate-50/50">
                    <td class="p-3 font-medium text-slate-700 text-sm">${ing.name}</td>
                    <td class="p-3 text-slate-600 text-sm">${formatQty(reqQty, ing.type)}</td>
                    <td class="p-3 text-right text-slate-500 font-medium text-sm">${formatCurrency(estCost)}</td>
                </tr>
            `;
        }
    });

    updateSimChart(effectivePrice, costPerUnit);
}

// =============================================
// GRÁFICOS (CHART.JS)
// =============================================

function updateCostChart(ingredients) {
    const ctx = document.getElementById('costChart');
    if (!ctx) return;

    const valid  = ingredients.filter(i => i.cost > 0);
    const labels = valid.map(i => i.name);
    const data   = valid.map(i => i.cost);

    if (costChartInstance) costChartInstance.destroy();

    if (valid.length === 0) return;

    costChartInstance = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels,
            datasets: [{
                data,
                backgroundColor: ['#f43f5e','#fb7185','#fda4af','#fbcfe8','#db2777','#be185d','#831843','#500724'],
                borderWidth:  3,
                borderColor:  '#ffffff',
            }],
        },
        options: {
            responsive:          true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels:   { font: { family: 'Poppins', size: 11 }, padding: 15 },
                },
            },
        },
    });
}

function updateSimChart(salePrice, costPerUnit) {
    const ctx = document.getElementById('simChart');
    if (!ctx) return;

    const scenarios = [10, 50, 100, 200, 500];
    const revenues  = scenarios.map(q => q * salePrice);
    const profits   = scenarios.map(q => q * (salePrice - costPerUnit));

    if (simChartInstance) simChartInstance.destroy();

    simChartInstance = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: scenarios.map(q => `${q} un.`),
            datasets: [
                {
                    label:           'Faturamento Bruto (R$)',
                    data:            revenues,
                    backgroundColor: '#fecdd3',
                    borderRadius:    8,
                    barThickness:    'flex',
                },
                {
                    label:           'Lucro Líquido (R$)',
                    data:            profits,
                    backgroundColor: '#f43f5e',
                    borderRadius:    8,
                    barThickness:    'flex',
                },
            ],
        },
        options: {
            responsive:          true,
            maintainAspectRatio: false,
            scales: {
                x: { grid: { display: false }, ticks: { font: { family: 'Poppins' } } },
                y: { grid: { color: '#f1f5f9' }, ticks: { font: { family: 'Poppins' } } },
            },
            plugins: {
                legend: {
                    position: 'bottom',
                    labels:   { font: { family: 'Poppins', size: 11 }, padding: 15 },
                },
            },
        },
    });
}

// =============================================
// INICIALIZAÇÃO
// =============================================

window.onload = () => {
    renderRecipeSelector();
    updateEmptyState();

    // Carrega a última receita ativa, se existir
    const activeId = getActiveRecipeId();
    if (activeId) {
        const recipe = loadAllRecipes().find(r => r.id === activeId);
        if (recipe) {
            loadRecipeIntoForm(recipe);
            return;
        }
    }

    calculateAll();
};