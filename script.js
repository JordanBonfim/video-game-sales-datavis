const statusElement = document.getElementById('status');

let validGamesData = [];
let isRelativeMode = false; // false = Absoluto (Milhões) | true = Relativo (%)
let criticYMode = 'linear'; // 'linear' | 'log'

const globalModeBtn = document.getElementById('globalModeBtn');
if (globalModeBtn) {
    globalModeBtn.addEventListener('click', () => {
        isRelativeMode = !isRelativeMode;
        globalModeBtn.textContent = isRelativeMode
            ? 'Modo: Proporção Relativa (%)'
            : 'Modo: Valores Absolutos (Milhões)';

        renderRegionalCharts(validGamesData);
        renderTemporalCharts(validGamesData);
    });
}

const criticScaleSelect = document.getElementById('criticScaleSelect');
if (criticScaleSelect) {
    criticScaleSelect.addEventListener('change', (e) => {
        criticYMode = e.target.value;
        renderCriticCharts(validGamesData);
    });
}

const criticGroupedEl = document.getElementById('criticScatterGrouped');
const charts = {
    regionalBar: echarts.init(document.getElementById('regionalBar')),
    regionalStacked: echarts.init(document.getElementById('regionalStacked')),
    regionalHeatmap: echarts.init(document.getElementById('regionalHeatmap')),
    salesTimeline: echarts.init(document.getElementById('salesTimeline')),
    releasesTimeline: echarts.init(document.getElementById('releasesTimeline')),
    salesArea: echarts.init(document.getElementById('salesArea')),
    geoMap: echarts.init(document.getElementById('geoMap')),
    studioRace: echarts.init(document.getElementById('studioRace')),
    developerRace: echarts.init(document.getElementById('developerRace')),
    consoleRace: echarts.init(document.getElementById('consoleRace')),
    ownerRace: echarts.init(document.getElementById('ownerRace')),
    criticScatter: echarts.init(document.getElementById('criticScatter')),
    criticTierBar: echarts.init(document.getElementById('criticTierBar')),
    ...(criticGroupedEl ? { criticScatterGrouped: echarts.init(criticGroupedEl) } : {})
};

// Sincroniza os gráficos temporais
charts.salesTimeline.group = 'group1';
charts.releasesTimeline.group = 'group1';
charts.salesArea.group = 'group1';
echarts.connect('group1');

const regions = [
    { key: 'jp_sales', name: 'Japão' },
    { key: 'na_sales', name: 'América do Norte' },
    { key: 'pal_sales', name: 'Europa' }
];

// Ativa o loading antes de ler o CSV
Object.values(charts).forEach(chart => chart.showLoading());

Papa.parse('Video_Games_Sales_Preprocessed.csv', {
    download: true,
    header: true,
    skipEmptyLines: true,
    complete: (result) => {
        Object.values(charts).forEach(chart => chart.hideLoading());
        if (statusElement) {
            statusElement.textContent = `${result.data.length.toLocaleString('pt-BR')} registros carregados.`;
        }
        processData(result.data);
    },
    error: (error) => {
        Object.values(charts).forEach(chart => chart.hideLoading());
        if (statusElement) {
            statusElement.textContent = 'Erro ao carregar o CSV.';
        }
        console.error(error);
    }
});

function getConsoleOwner(rawConsole) {
    const c = rawConsole?.trim();
    if (!c || c === 'Unknown') return 'Unknown';

    const owners = {
        // Sony (PlayStation)
        PS: 'Sony (PlayStation)',
        PS2: 'Sony (PlayStation)',
        PS3: 'Sony (PlayStation)',
        PS4: 'Sony (PlayStation)',
        PSP: 'Sony (PlayStation)',
        PSV: 'Sony (PlayStation)',
        PSN: 'Sony (PlayStation)',

        // Nintendo
        NES: 'Nintendo',
        SNES: 'Nintendo',
        N64: 'Nintendo',
        GC: 'Nintendo',
        Wii: 'Nintendo',
        WiiU: 'Nintendo',
        NS: 'Nintendo',
        GB: 'Nintendo',
        GBC: 'Nintendo',
        GBA: 'Nintendo',
        DS: 'Nintendo',
        '3DS': 'Nintendo',
        VC: 'Nintendo',
        WW: 'Nintendo',

        // Microsoft (Xbox)
        XB: 'Microsoft (Xbox)',
        X360: 'Microsoft (Xbox)',
        XOne: 'Microsoft (Xbox)',
        XBL: 'Microsoft (Xbox)',

        // Sega
        GEN: 'Sega',
        GG: 'Sega',
        SCD: 'Sega',
        SAT: 'Sega',
        DC: 'Sega',

        // PC / Computadores
        PC: 'PC',
        OSX: 'PC',

        // Clássicos / Outros
        '2600': 'Atari',
        NG: 'SNK (Neo Geo)',
        PCE: 'NEC (PC Engine)',
        PCFX: 'NEC (PC Engine)',
        WS: 'Bandai (WonderSwan)',
        '3DO': '3DO',
        Mob: 'Mobile'
    };

    return owners[c] || 'Outros';
}

function normalizeStudio(rawStudio) {
    const name = rawStudio?.trim();
    if (!name || name === 'Unknown' || name === 'N/A' || name === '08-Apr') return 'Unknown';

    const studioMap = {
        'EA Sports': 'Electronic Arts',
        'EA Sports BIG': 'Electronic Arts',
        'EA Games': 'Electronic Arts',
        'Electronic Arts Victor': 'Electronic Arts',
        'Sony Computer Entertainment': 'Sony Interactive Ent.',
        'Sony Computer Entertainment America': 'Sony Interactive Ent.',
        'Sony Computer Entertainment Europe': 'Sony Interactive Ent.',
        'Sony Interactive Entertainment': 'Sony Interactive Ent.',
        'Sony Online Entertainment': 'Sony Interactive Ent.',
        'Namco': 'Bandai Namco',
        'Bandai': 'Bandai Namco',
        'Namco Bandai': 'Bandai Namco',
        'Namco Bandai Games': 'Bandai Namco',
        'Bandai Namco Games': 'Bandai Namco',
        'Bandai Namco Entertainment': 'Bandai Namco',
        'Warner Bros. Interactive Entertainment': 'Warner Bros. Interactive',
        'Microsoft Game Studios': 'Microsoft Studios',
        'Microsoft': 'Microsoft Studios',
        '2K Sports': '2K Games',
        '2K Play': '2K Games',
        'SquareSoft': 'Square Enix',
        'Square': 'Square Enix',
        'Enix': 'Square Enix',
        'Square EA': 'Square Enix',
        'KOEI': 'Koei Tecmo',
        'Tecmo': 'Koei Tecmo',
        'Tecmo Koei': 'Koei Tecmo',
        'Konami Digital Entertainment': 'Konami',
        'Capcom Entertainment': 'Capcom',
        'THQ Nordic': 'THQ',
        'Nordic Games': 'THQ'
    };

    return studioMap[name] || name;
}

function number(value) {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : 0;
}

function getYear(date) {
    if (!date) return null;
    const clean = String(date).trim();
    const match = clean.match(/(?:^|[-/])(\d{4})(?:$|[-/])/);
    if (!match) return null;
    const year = Number(match[1]);
    if (year < 1980 || year > 2026) return null;
    return year;
}

function processData(games) {
    const validGames = games.map(game => ({
        ...game,
        console: game.console?.trim() || 'Unknown',
        consoleOwner: game.console_owner?.trim() || 'Unknown',
        studio: game.publisher_unified?.trim() || game.publisher?.trim() || 'Unknown',
        developer: game.developer_unified?.trim() || game.developer?.trim() || 'Unknown',
        genre: game.genre?.trim() || 'Unknown',
        title: game.title?.trim() || '',
        year: getYear(game.release_date),
        jp_sales: number(game.jp_sales),
        na_sales: number(game.na_sales),
        pal_sales: number(game.pal_sales),
        total_sales: number(game.total_sales)
    }));
    validGamesData = validGames;

    renderRegionalCharts(validGames);
    renderTemporalCharts(validGames);
    renderGeoMap(validGames);

    const studioCtrl = renderBarRace(validGames, charts.studioRace, 'studio', {});
    const developerCtrl = renderBarRace(validGames, charts.developerRace, 'developer', {});
    const consoleCtrl = renderBarRace(validGames, charts.consoleRace, 'console', {});
    const ownerCtrl = renderBarRace(validGames, charts.ownerRace, 'consoleOwner', {});

    const playConsoleOwner = document.getElementById('playConsoleOwner');
    const pauseConsoleOwner = document.getElementById('pauseConsoleOwner');
    const replayConsoleOwner = document.getElementById('replayConsoleOwner');

    if (playConsoleOwner) playConsoleOwner.onclick = () => { consoleCtrl.play(); ownerCtrl.play(); };
    if (pauseConsoleOwner) pauseConsoleOwner.onclick = () => { consoleCtrl.pause(); ownerCtrl.pause(); };
    if (replayConsoleOwner) replayConsoleOwner.onclick = () => { consoleCtrl.restart(); ownerCtrl.restart(); };

    // Botões compartilhados entre Publisher e Desenvolvedor
    const playStudioDev = document.getElementById('playStudioDev');
    const pauseStudioDev = document.getElementById('pauseStudioDev');
    const replayStudioDev = document.getElementById('replayStudioDev');

    if (playStudioDev) playStudioDev.onclick = () => { studioCtrl.play(); developerCtrl.play(); };
    if (pauseStudioDev) pauseStudioDev.onclick = () => { studioCtrl.pause(); developerCtrl.pause(); };
    if (replayStudioDev) replayStudioDev.onclick = () => { studioCtrl.restart(); developerCtrl.restart(); };

    // Botões globais de todas as corridas
    const raceControllers = [studioCtrl, developerCtrl, consoleCtrl, ownerCtrl];
    const playAllBtn = document.getElementById('playAllRaces');
    const pauseAllBtn = document.getElementById('pauseAllRaces');
    const restartAllBtn = document.getElementById('restartAllRaces');

    if (playAllBtn) playAllBtn.onclick = () => raceControllers.forEach(ctrl => ctrl.play());
    if (pauseAllBtn) pauseAllBtn.onclick = () => raceControllers.forEach(ctrl => ctrl.pause());
    if (restartAllBtn) restartAllBtn.onclick = () => raceControllers.forEach(ctrl => ctrl.restart());

    renderCriticCharts(validGames);
}

function renderBarRace(games, chartInstance, groupField, controls) {
    const validYears = games.map(g => g.year).filter(Boolean);
    const minYear = validYears.length ? Math.min(...validYears) : 1980;
    const maxYear = validYears.length ? Math.max(...validYears) : 2024;
    const years = Array.from({ length: maxYear - minYear + 1 }, (_, i) => minYear + i);

    const annualSales = {};
    const overallTotals = {};
    years.forEach(year => {
        annualSales[year] = {};
    });

    games.forEach(game => {
        const entity = game[groupField];
        if (!game.year || !entity || entity === 'Unknown') return;

        const sales = game.total_sales > 0
            ? game.total_sales
            : (game.na_sales + game.pal_sales + game.jp_sales);

        annualSales[game.year][entity] = (annualSales[game.year][entity] || 0) + sales;
        overallTotals[entity] = (overallTotals[entity] || 0) + sales;
    });

    const entities = Object.keys(overallTotals).sort((a, b) => overallTotals[b] - overallTotals[a]);

    const colorPalette = [
        '#5470c6', '#91cc75', '#fac858', '#ee6666', '#73c0de',
        '#3ba272', '#fc8452', '#9a60b4', '#ea7ccc', '#2f4554',
        '#61a0a8', '#d48265', '#c23531', '#bda29a', '#6e7074'
    ];
    const colorMap = {};
    entities.forEach((entity, idx) => {
        colorMap[entity] = colorPalette[idx % colorPalette.length];
    });

    const cumulativeByYear = {};
    const runningTotals = {};

    years.forEach(year => {
        entities.forEach(entity => {
            runningTotals[entity] = (runningTotals[entity] || 0) + (annualSales[year][entity] || 0);
        });

        cumulativeByYear[year] = Object.entries(runningTotals)
            .map(([name, value]) => ({ name, value: Number(value.toFixed(2)) }))
            .filter(item => item.value > 0)
            .sort((a, b) => b.value - a.value)
            .slice(0, 10);
    });

    const updateFrequency = 600;
    let timer = null;
    let currentIndex = 0;

    function getOptionForYear(year) {
        const topData = cumulativeByYear[year] || [];
        return {
            grid: { top: 20, bottom: 30, left: 200, right: 85 },
            xAxis: {
                max: 'dataMax',
                axisLabel: { formatter: '{value} M' }
            },
            yAxis: {
                type: 'category',
                inverse: true,
                max: 9,
                data: topData.map(d => d.name),
                axisLabel: {
                    width: 185,
                    overflow: 'truncate'
                },
                animationDuration: 300,
                animationDurationUpdate: 300
            },
            series: [{
                realtimeSort: true,
                type: 'bar',
                data: topData.map(d => ({
                    value: d.value,
                    itemStyle: { color: colorMap[d.name] }
                })),
                label: {
                    show: true,
                    position: 'right',
                    valueAnimation: true,
                    formatter: '{c} M'
                }
            }],
            graphic: {
                elements: [{
                    type: 'text',
                    right: 40,
                    bottom: 40,
                    style: {
                        text: String(year),
                        font: 'bolder 64px monospace',
                        fill: 'rgba(100, 100, 100, 0.25)'
                    },
                    z: 100
                }]
            },
            animationDuration: 0,
            animationDurationUpdate: updateFrequency,
            animationEasing: 'linear',
            animationEasingUpdate: 'linear'
        };
    }

    function pause() {
        if (timer) {
            clearInterval(timer);
            timer = null;
        }
    }

    function play() {
        if (timer) return;

        if (currentIndex >= years.length - 1) {
            currentIndex = 0;
            chartInstance.setOption(getOptionForYear(years[currentIndex]), true);
        }

        timer = setInterval(() => {
            currentIndex++;
            if (currentIndex >= years.length) {
                pause();
                return;
            }
            chartInstance.setOption(getOptionForYear(years[currentIndex]));
        }, updateFrequency);
    }

    function restart() {
        pause();
        currentIndex = 0;
        chartInstance.setOption(getOptionForYear(years[currentIndex]), true);
        play();
    }

    chartInstance.setOption(getOptionForYear(years[0]), true);
    setTimeout(() => chartInstance.resize(), 100);

    const playBtn = document.getElementById(controls.playBtnId);
    const pauseBtn = document.getElementById(controls.pauseBtnId);
    const replayBtn = document.getElementById(controls.replayBtnId);

    if (playBtn) playBtn.onclick = play;
    if (pauseBtn) pauseBtn.onclick = pause;
    if (replayBtn) replayBtn.onclick = restart;

    return { play, pause, restart };
}

function renderGeoMap(games) {
    const regionsConfig = [
        { key: 'na_sales', name: 'América do Norte', color: '#5470c6', childColor: '#8ea2dc' },
        { key: 'pal_sales', name: 'Europa', color: '#fac858', childColor: '#fce09b' },
        { key: 'jp_sales', name: 'Japão', color: '#91cc75', childColor: '#bce0aa' }
    ];

    const sunburstData = regionsConfig.map(region => {
        const salesByConsole = {};

        games.forEach(game => {
            const consoleName = game.console;
            if (!consoleName || consoleName === 'Unknown') return;
            salesByConsole[consoleName] = (salesByConsole[consoleName] || 0) + game[region.key];
        });

        const sortedConsoles = Object.entries(salesByConsole)
            .map(([name, value]) => ({
                name,
                value: Number(value.toFixed(2)),
                itemStyle: { color: region.childColor }
            }))
            .filter(item => item.value > 0)
            .sort((a, b) => b.value - a.value);

        const topConsoles = sortedConsoles.slice(0, 8);
        const othersSum = sortedConsoles
            .slice(8)
            .reduce((sum, item) => sum + item.value, 0);

        if (othersSum > 0) {
            topConsoles.push({
                name: 'Outros',
                value: Number(othersSum.toFixed(2)),
                itemStyle: { color: region.childColor, opacity: 0.75 }
            });
        }

        return {
            name: region.name,
            itemStyle: { color: region.color },
            children: topConsoles
        };
    });

    charts.geoMap.setOption({
        tooltip: {
            trigger: 'item',
            formatter: params => {
                const value = Number(params.value || 0).toFixed(2);
                const treePathInfo = params.treePathInfo || [];
                const parent = treePathInfo[treePathInfo.length - 2];
                const parentVal = parent ? parent.value : 0;
                const pct = parentVal > 0 ? ((params.value / parentVal) * 100).toFixed(1) : '100.0';

                return `<strong>${params.name}</strong><br/>Vendas: ${value}M (${pct}%)`;
            }
        },
        series: [{
            type: 'sunburst',
            data: sunburstData,
            radius: ['18%', '92%'],
            center: ['50%', '50%'],
            sort: undefined,
            emphasis: { focus: 'ancestor' },
            levels: [
                {},
                {
                    r0: '18%',
                    r: '48%',
                    itemStyle: { borderWidth: 2, borderColor: '#fff' },
                    label: {
                        rotate: 'tangential',
                        fontWeight: 'bold',
                        fontSize: 12
                    }
                },
                {
                    r0: '48%',
                    r: '92%',
                    itemStyle: { borderWidth: 1.5, borderColor: '#fff' },
                    label: {
                        align: 'right',
                        fontSize: 11
                    }
                }
            ]
        }]
    }, true);
}

function renderRegionalCharts(games) {
    const genres = [...new Set(games.map(game => game.genre))].filter(Boolean);
    const salesByGenre = {};

    genres.forEach(genre => {
        salesByGenre[genre] = { jp_sales: 0, na_sales: 0, pal_sales: 0 };
    });

    games.forEach(game => {
        salesByGenre[game.genre].jp_sales += game.jp_sales;
        salesByGenre[game.genre].na_sales += game.na_sales;
        salesByGenre[game.genre].pal_sales += game.pal_sales;
    });

    const totalsByRegion = {};
    regions.forEach(region => {
        totalsByRegion[region.key] = genres.reduce(
            (sum, genre) => sum + salesByGenre[genre][region.key], 0
        );
    });

    const getMetricValue = (genre, regionKey) => {
        const rawValue = salesByGenre[genre][regionKey];
        if (!isRelativeMode) return Number(rawValue.toFixed(2));

        const total = totalsByRegion[regionKey];
        return total > 0 ? Number(((rawValue / total) * 100).toFixed(2)) : 0;
    };

    const sortedGenres = [...genres].sort((a, b) => {
        const sumA = regions.reduce((sum, r) => sum + getMetricValue(a, r.key), 0);
        const sumB = regions.reduce((sum, r) => sum + getMetricValue(b, r.key), 0);
        return sumB - sumA;
    });

    const unitSuffix = isRelativeMode ? '%' : 'M';

    // Gráfico de Barras
    charts.regionalBar.setOption({
        tooltip: {
            trigger: 'axis',
            axisPointer: { type: 'shadow' },
            valueFormatter: value => `${value.toFixed(2)}${unitSuffix}`
        },
        legend: { data: regions.map(region => region.name) },
        grid: { left: 60, right: 25, bottom: 95 },
        xAxis: {
            type: 'category',
            data: sortedGenres,
            axisLabel: {
                interval: 0,
                rotate: 35
            }
        },
        yAxis: {
            type: 'value',
            name: isRelativeMode ? 'Participação na Região (%)' : 'Vendas (Milhões)',
            axisLabel: { formatter: isRelativeMode ? '{value}%' : '{value}' }
        },
        series: regions.map(region => ({
            name: region.name,
            type: 'bar',
            data: sortedGenres.map(genre => getMetricValue(genre, region.key))
        }))
    });

    // Gráfico Empilhado
    charts.regionalStacked.setOption({
        tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, valueFormatter: value => `${value.toFixed(2)}%` },
        legend: {
            type: 'scroll',
            bottom: 0,
            tooltip: {
                show: true,
                position: function (point) {
                    return [point[0], point[1] + 20];
                },
                formatter: function(params) {
                    const genre = params.name;
                    let tooltipHtml = `<strong>${genre}</strong><br/>`;
                    regions.forEach(region => {
                        const total = totalsByRegion[region.key];
                        const percent = total > 0 ? (salesByGenre[genre][region.key] / total * 100) : 0;
                        tooltipHtml += `${region.name}: ${percent.toFixed(2)}%<br/>`;
                    });
                    return tooltipHtml;
                }
            }
        },
        grid: { left: 60, right: 25, top: 30, bottom: 90 },
        xAxis: { type: 'category', data: regions.map(region => region.name) },
        yAxis: { type: 'value', max: 100, name: 'Participação (%)', axisLabel: { formatter: '{value}%' } },
        series: sortedGenres.map(genre => ({
            name: genre,
            type: 'bar',
            stack: 'total',
            emphasis: { focus: 'series' },
            data: regions.map(region => {
                const total = totalsByRegion[region.key];
                return total > 0 ? (salesByGenre[genre][region.key] / total * 100) : 0;
            })
        }))
    });

    // Heatmap
    const heatmapData = [];
    sortedGenres.forEach((genre, genreIndex) => {
        regions.forEach((region, regionIndex) => {
            heatmapData.push([regionIndex, genreIndex, getMetricValue(genre, region.key)]);
        });
    });

    const maxHeatmapValue = Math.max(...heatmapData.map(item => item[2]), 1);

    charts.regionalHeatmap.setOption({
        tooltip: {
            position: 'top',
            formatter: params => {
                const region = regions[params.data[0]].name;
                const genre = sortedGenres[params.data[1]];
                const val = params.data[2];
                return `${genre}<br>${region}: ${val.toFixed(2)}${isRelativeMode ? '% das vendas locais' : ' milhões'}`;
            }
        },
        grid: { left: 125, right: 30, bottom: 75 },
        xAxis: {
            type: 'category',
            data: regions.map(region => region.name),
            axisLabel: {
                interval: 0,
                fontSize: 11
            }
        },
        yAxis: {
            type: 'category',
            data: sortedGenres,
            inverse: true,
            axisLabel: {
                interval: 0,
                fontSize: 11
            }
        },
        visualMap: {
            min: 0,
            max: maxHeatmapValue,
            calculable: true,
            orient: 'horizontal',
            left: 'center',
            bottom: 5,
            inRange: { color: ['#f7f7f7', '#6baed6', '#08519c', '#08306b'] }
        },
        series: [{
            type: 'heatmap',
            data: heatmapData,
            label: {
                show: true,
                formatter: params => isRelativeMode ? `${params.data[2]}%` : params.data[2]
            },
            emphasis: { itemStyle: { shadowBlur: 10, shadowColor: 'rgba(0, 0, 0, 0.4)' } }
        }]
    });
}

function renderCriticCharts(games) {
    const isLog = criticYMode === 'log';

    const scoredGames = games.filter(g => {
        const score = Number(g.critic_score);
        return Number.isFinite(score) && score > 0 && g.total_sales > 0;
    }).map(g => ({
        ...g,
        critic_score: Number(g.critic_score)
    }));

    const sharedToolbox = {
        right: 20,
        top: 0,
        feature: {
            dataZoom: {
                title: { zoom: 'Zoom por área', back: 'Desfazer zoom' }
            },
            restore: {
                title: 'Resetar visualização'
            }
        }
    };

    const sharedDataZoom = [
        { type: 'inside', xAxisIndex: 0, filterMode: 'none' },
        { type: 'inside', yAxisIndex: 0, filterMode: 'none' }
    ];

    const buildMarkLine = () => ({
        silent: true,
        lineStyle: { type: 'dashed', color: '#475569', width: 1.5 },
        data: [
            {
                xAxis: 9.0,
                label: { position: 'insideEndTop', formatter: 'Aclamado (9.0+)' }
            },
            {
                yAxis: 1.0,
                label: { position: 'insideEndTop', formatter: 'Hit (1M+)' }
            }
        ]
    });

    // SCATTER PLOT COM QUADRANTES E LIGAÇÃO POR GÊNERO
    const genreCounts = {};
    scoredGames.forEach(g => {
        genreCounts[g.genre] = (genreCounts[g.genre] || 0) + 1;
    });

    const topGenres = Object.entries(genreCounts)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 8)
        .map(([genre]) => genre);

    const groupedByGenre = {};
    topGenres.forEach(g => { groupedByGenre[g] = []; });
    groupedByGenre['Outros'] = [];

    scoredGames.forEach(g => {
        const bucket = topGenres.includes(g.genre) ? g.genre : 'Outros';
        groupedByGenre[bucket].push({
            value: [g.critic_score, g.total_sales],
            name: g.title,
            console: g.console,
            genre: g.genre,
            year: g.year || 'N/A'
        });
    });

    const genreOrder = [...topGenres, 'Outros'].filter(g => groupedByGenre[g].length > 0);

    const scatterSeries = genreOrder.map((genreName, idx) => ({
        name: genreName,
        type: 'scatter',
        symbolSize: 8,
        itemStyle: { opacity: 0.7 },
        emphasis: {
            focus: 'series',
            itemStyle: { opacity: 1, borderColor: '#1e293b', borderWidth: 1 }
        },
        data: groupedByGenre[genreName],
        ...(idx === 0 ? { markLine: buildMarkLine() } : {})
    }));

    const rawPoints = scoredGames.map(g => [g.critic_score, g.total_sales]);
    const rawTrendCurve = computeExponentialTrend(rawPoints);

    scatterSeries.push({
        name: 'Tendência (Curva)',
        type: 'line',
        smooth: true,
        showSymbol: false,
        z: 10,
        lineStyle: { color: '#dc2626', width: 3 },
        data: rawTrendCurve
    });

    charts.criticScatter.setOption({
        toolbox: sharedToolbox,
        dataZoom: sharedDataZoom,
        tooltip: {
            trigger: 'item',
            formatter: params => {
                if (params.seriesName === 'Tendência (Curva)') {
                    return `<strong>Tendência Exponencial</strong><br/>Nota: ${params.data[0].toFixed(1)} → Esperado: <strong>${params.data[1].toFixed(2)}M</strong>`;
                }
                const d = params.data;
                return `
                    <strong>${d.name}</strong> (${d.console} - ${d.year})<br/>
                    Gênero: <strong>${d.genre}</strong><br/>
                    Nota da Crítica: <strong>${d.value[0].toFixed(1)}</strong> / 10<br/>
                    Vendas Globais: <strong>${d.value[1].toFixed(2)}M</strong>
                `;
            }
        },
        legend: {
            type: 'scroll',
            top: 30,
            data: [...genreOrder, 'Tendência (Curva)']
        },
        grid: { left: 85, right: 35, top: 72, bottom: 55 },
        xAxis: {
            type: 'value',
            name: 'Nota da Crítica (0 a 10)',
            nameLocation: 'middle',
            nameGap: 32,
            min: 1,
            max: 10
        },
        yAxis: {
            type: isLog ? 'log' : 'value',
            min: isLog ? 0.01 : 0,
            name: 'Vendas Globais (Milhões)',
            nameLocation: 'middle',
            nameGap: 50,
            axisLabel: {
                formatter: val => `${val}M`
            }
        },
        series: scatterSeries
    }, true);

    // MÉDIA vs MEDIANA POR FAIXA DE NOTA
    const tiers = [
        { label: '< 5.0 (Ruim)', min: 0, max: 4.99 },
        { label: '5.0 – 6.9 (Mediano)', min: 5.0, max: 6.99 },
        { label: '7.0 – 7.9 (Bom)', min: 7.0, max: 7.99 },
        { label: '8.0 – 8.9 (Ótimo)', min: 8.0, max: 8.99 },
        { label: '9.0+ (Aclamado)', min: 9.0, max: 10.1 }
    ];

    const tierStats = tiers.map(tier => {
        const group = scoredGames
            .filter(g => g.critic_score >= tier.min && g.critic_score <= tier.max)
            .map(g => g.total_sales)
            .sort((a, b) => a - b);

        const count = group.length;
        const mean = count > 0 ? group.reduce((s, v) => s + v, 0) / count : 0;
        const median = count > 0
            ? (count % 2 === 0
                ? (group[count / 2 - 1] + group[count / 2]) / 2
                : group[Math.floor(count / 2)])
            : 0;

        return {
            label: `${tier.label}\n(n=${count})`,
            mean: Number(mean.toFixed(2)),
            median: Number(median.toFixed(2))
        };
    });

    charts.criticTierBar.setOption({
        tooltip: {
            trigger: 'axis',
            axisPointer: { type: 'shadow' },
            valueFormatter: val => `${val.toFixed(2)}M`
        },
        legend: {
            top: 5,
            data: ['Média de Vendas (puxada por hits)', 'Mediana (jogo típico)']
        },
        grid: { left: 85, right: 35, top: 55, bottom: 55 },
        xAxis: {
            type: 'category',
            data: tierStats.map(t => t.label),
            axisLabel: { interval: 0, fontSize: 12 }
        },
        yAxis: {
            type: 'value',
            name: 'Vendas Globais (Milhões)',
            nameLocation: 'middle',
            nameGap: 50,
            axisLabel: {
                formatter: val => `${val}M`
            }
        },
        series: [
            {
                name: 'Média de Vendas (puxada por hits)',
                type: 'bar',
                barMaxWidth: 48,
                itemStyle: { color: '#5470c6' },
                data: tierStats.map(t => t.mean)
            },
            {
                name: 'Mediana (jogo típico)',
                type: 'bar',
                barMaxWidth: 48,
                itemStyle: { color: '#91cc75' },
                data: tierStats.map(t => t.median)
            }
        ]
    }, true);

    // SCATTER PLOT AGREGADO POR JOGO (só renderiza se o elemento existir no HTML)
    if (charts.criticScatterGrouped) {
        const gamesByTitle = {};

        scoredGames.forEach(g => {
            const key = g.title.toLowerCase();
            if (!gamesByTitle[key]) {
                gamesByTitle[key] = {
                    title: g.title,
                    genre: g.genre,
                    consoles: [],
                    scores: [],
                    sales: [],
                    years: []
                };
            }
            gamesByTitle[key].consoles.push(g.console);
            gamesByTitle[key].scores.push(g.critic_score);
            gamesByTitle[key].sales.push(g.total_sales);
            if (g.year) gamesByTitle[key].years.push(g.year);
        });

        const aggregatedGames = Object.values(gamesByTitle).map(item => {
            const avgScore = item.scores.reduce((a, b) => a + b, 0) / item.scores.length;
            const avgSales = item.sales.reduce((a, b) => a + b, 0) / item.sales.length;
            const minYear = item.years.length ? Math.min(...item.years) : 'N/A';

            return {
                title: item.title,
                genre: item.genre,
                consoles: item.consoles,
                year: minYear,
                avgScore: Number(avgScore.toFixed(2)),
                avgSales: Number(avgSales.toFixed(2))
            };
        });

        const groupedAggByGenre = {};
        topGenres.forEach(g => { groupedAggByGenre[g] = []; });
        groupedAggByGenre['Outros'] = [];

        aggregatedGames.forEach(g => {
            const bucket = topGenres.includes(g.genre) ? g.genre : 'Outros';
            groupedAggByGenre[bucket].push({
                value: [g.avgScore, g.avgSales],
                name: g.title,
                consoles: g.consoles.join(', '),
                platformCount: g.consoles.length,
                genre: g.genre,
                year: g.year
            });
        });

        const aggSeries = genreOrder.map((genreName, idx) => ({
            name: genreName,
            type: 'scatter',
            symbolSize: 8,
            itemStyle: { opacity: 0.7 },
            emphasis: {
                focus: 'series',
                itemStyle: { opacity: 1, borderColor: '#1e293b', borderWidth: 1 }
            },
            data: groupedAggByGenre[genreName],
            ...(idx === 0 ? { markLine: buildMarkLine() } : {})
        }));

        const aggPoints = aggregatedGames.map(g => [g.avgScore, g.avgSales]);
        const aggTrendCurve = computeExponentialTrend(aggPoints);

        aggSeries.push({
            name: 'Tendência (Curva)',
            type: 'line',
            smooth: true,
            showSymbol: false,
            z: 10,
            lineStyle: { color: '#dc2626', width: 3 },
            data: aggTrendCurve
        });

        charts.criticScatterGrouped.setOption({
            toolbox: sharedToolbox,
            dataZoom: sharedDataZoom,
            tooltip: {
                trigger: 'item',
                formatter: params => {
                    if (params.seriesName === 'Tendência (Curva)') {
                        return `<strong>Tendência Exponencial</strong><br/>Nota média: ${params.data[0].toFixed(1)} → Esperado: <strong>${params.data[1].toFixed(2)}M</strong>`;
                    }
                    const d = params.data;
                    return `
                        <strong>${d.name}</strong> (${d.year})<br/>
                        Plataformas (${d.platformCount}): ${d.consoles}<br/>
                        Gênero: <strong>${d.genre}</strong><br/>
                        Nota Média: <strong>${d.value[0].toFixed(2)}</strong> / 10<br/>
                        Vendas Médias/Plataforma: <strong>${d.value[1].toFixed(2)}M</strong>
                    `;
                }
            },
            legend: {
                type: 'scroll',
                top: 30,
                data: [...genreOrder, 'Tendência (Curva)']
            },
            grid: { left: 85, right: 35, top: 72, bottom: 55 },
            xAxis: {
                type: 'value',
                name: 'Nota Média da Crítica (0 a 10)',
                nameLocation: 'middle',
                nameGap: 32,
                min: 1,
                max: 10
            },
            yAxis: {
                type: isLog ? 'log' : 'value',
                min: isLog ? 0.01 : 0,
                name: 'Vendas Médias / Plataforma (M)',
                nameLocation: 'middle',
                nameGap: 50,
                axisLabel: {
                    formatter: val => `${val}M`
                }
            },
            series: aggSeries
        }, true);

        charts.criticScatterGrouped.resize();
    }

    charts.criticScatter.resize();
    charts.criticTierBar.resize();
}

function renderTemporalCharts(games) {
    const years = Array.from({ length: 45 }, (_, index) => 1980 + index);
    const salesByYear = {};
    const releasesByYear = {};

    years.forEach(year => {
        salesByYear[year] = { jp_sales: 0, na_sales: 0, pal_sales: 0 };
        releasesByYear[year] = new Set();
    });

    games.forEach(game => {
        if (!game.year) return;
        salesByYear[game.year].jp_sales += game.jp_sales;
        salesByYear[game.year].na_sales += game.na_sales;
        salesByYear[game.year].pal_sales += game.pal_sales;
        if (game.title) releasesByYear[game.year].add(game.title);
    });

    const zoomConfig = [
        { type: 'inside', start: 50, end: 100 },
        { type: 'slider', start: 50, end: 100, height: 20, bottom: 5 }
    ];

    const totalGlobalByYear = {};
    years.forEach(year => {
        totalGlobalByYear[year] = regions.reduce(
            (sum, region) => sum + salesByYear[year][region.key], 0
        );
    });

    const getTemporalValue = (year, regionKey) => {
        const raw = salesByYear[year][regionKey];
        if (!isRelativeMode) return Number(raw.toFixed(2));

        const totalYear = totalGlobalByYear[year];
        return totalYear > 0 ? Number(((raw / totalYear) * 100).toFixed(2)) : 0;
    };

    charts.salesTimeline.setOption({
        tooltip: {
            trigger: 'axis',
            valueFormatter: value => `${value.toFixed(2)}${isRelativeMode ? '%' : 'M'}`
        },
        legend: { data: regions.map(region => region.name) },
        grid: { left: 65, right: 30, bottom: 65 },
        dataZoom: zoomConfig,
        xAxis: { type: 'category', boundaryGap: false, data: years },
        yAxis: {
            type: 'value',
            name: isRelativeMode ? 'Fatia Global (%)' : 'Vendas (M)',
            max: isRelativeMode ? 100 : null,
            axisLabel: { formatter: isRelativeMode ? '{value}%' : '{value}' }
        },
        series: regions.map(region => ({
            name: region.name,
            type: 'line',
            smooth: true,
            showSymbol: false,
            data: years.map(year => getTemporalValue(year, region.key))
        }))
    });

    const releasesData = years.map(year => releasesByYear[year].size);

    charts.releasesTimeline.setOption({
        tooltip: { trigger: 'axis' },
        grid: { left: 65, right: 25, bottom: 65 },
        dataZoom: zoomConfig,
        xAxis: { type: 'category', data: years },
        yAxis: { type: 'value', name: 'Lançamentos' },
        series: [{ name: 'Lançamentos', type: 'bar', data: releasesData }]
    });

    charts.salesArea.setOption({
        tooltip: { trigger: 'axis' },
        legend: { data: regions.map(region => region.name), top: 0 },
        grid: { left: 65, right: 25, bottom: 65 },
        dataZoom: zoomConfig,
        xAxis: { type: 'category', boundaryGap: false, data: years },
        yAxis: { type: 'value', name: 'Vendas (M)' },
        series: regions.map(region => ({
            name: region.name,
            type: 'line',
            stack: 'total',
            areaStyle: {},
            smooth: true,
            showSymbol: false,
            data: years.map(year => salesByYear[year][region.key])
        }))
    });
}

function computeExponentialTrend(points, minX = 1.5, maxX = 9.8, steps = 40) {
    // Filtra pontos válidos para regressão log-linear: ln(y) = a + b*x
    const valid = points.filter(([x, y]) => x > 0 && y > 0);
    const n = valid.length;
    if (n < 3) return [];

    let sumX = 0, sumY = 0, sumXY = 0, sumX2 = 0;
    valid.forEach(([x, y]) => {
        const lnY = Math.log(y);
        sumX += x;
        sumY += lnY;
        sumXY += x * lnY;
        sumX2 += x * x;
    });

    const denominator = n * sumX2 - sumX * sumX;
    if (denominator === 0) return [];

    const b = (n * sumXY - sumX * sumY) / denominator;
    const a = (sumY - b * sumX) / n;

    const curve = [];
    const stepSize = (maxX - minX) / steps;
    for (let x = minX; x <= maxX; x += stepSize) {
        const y = Math.exp(a + b * x);
        curve.push([Number(x.toFixed(2)), Number(y.toFixed(2))]);
    }
    return curve;
}

window.addEventListener('resize', () => {
    Object.values(charts).forEach(chart => chart.resize());
});