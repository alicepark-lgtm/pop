"use strict";

// 이 설정에는 CSV 전체 행이 없습니다. planned_custom 메모는 실행하지 않습니다.
window.PROJECT_CONFIG = Object.freeze({
  components: [
    {
      calculation: { constant: "", execution: "supported", leftColumn: "", note: "", rightColumn: "", type: "raw", valueColumn: "\uc21c\uc774\ub3d9 (\uba85)" },
      componentType: "LINE",
      description: "\uc6d4\ubcc4, \uc5f0\ub3c4\ubcc4\ucc98\ub7fc \uc21c\uc11c\uac00 \uc788\ub294 \uc2dc\uac04 \uc790\ub8cc\uc758 \ucd94\uc138\ub97c \ud655\uc778\ud569\ub2c8\ub2e4.",
      displayTitle: "\uc2dc\uac04\uc5d0 \ub530\ub978 \uc804\uc785 \ubcc0\ud654",
      instanceCode: "LINE-01",
      options: { decimalPlaces: 0, sort: "desc", topN: "", unit: "" },
      previewSummary: "\uccab \ubc88\uc9f8 \uc720\ud6a8\uac12: 29,950 \u00b7 \uc720\ud6a8 \uc22b\uc790 31\uac1c",
      roles: { series: "", time: "\uc2dc\uc810", value: "\uc21c\uc774\ub3d9 (\uba85)" },
      validationStatus: "complete",
      warnings: [],
    },
    {
      calculation: { constant: "", execution: "supported", leftColumn: "", note: "", rightColumn: "", type: "raw", valueColumn: "\uc21c\uc774\ub3d9 (\uba85)" },
      componentType: "RANK",
      description: "\ud574\ub9c8\ub2e4 \uc778\uad6c\uac00 \uc5bc\ub9c8\ub098 \ub298\uace0 \uc904\uc5c8\ub294\uc9c0 \uc21c\uc704\ub85c \ud655\uc778\ud569\ub2c8\ub2e4.",
      displayTitle: "\uc5f0\ub3c4\ubcc4 \uc21c\uc774\ub3d9 \uc21c\uc704",
      instanceCode: "RANK-01",
      options: { sort: "desc", topN: "" },
      roles: { label: "\uc2dc\uc810", rank_value: "\uc21c\uc774\ub3d9 (\uba85)" },
      validationStatus: "complete",
      warnings: [],
    },
    {
      componentType: "CMP-BAR",
      description: "\ub9e4\ub144 \uc804\uc785\uacfc \uc804\ucd9c \uc911 \uc5b4\ub290 \ucabd\uc774 \ub354 \ucef8\ub294\uc9c0 \ub9c9\ub300\ub85c \ube44\uad50\ud569\ub2c8\ub2e4.",
      displayTitle: "\uc5f0\ub3c4\ubcc4 \uc804\uc785\u00b7\uc804\ucd9c \ube44\uad50",
      instanceCode: "CMP-BAR-01",
      roles: { time: "\uc2dc\uc810", inValue: "\ucd1d\uc804\uc785 (\uba85)", outValue: "\ucd1d\uc804\ucd9c (\uba85)" },
    },
    {
      componentType: "YEARCMP",
      description: "\ub450 \uc5f0\ub3c4\ub97c \uace8\ub77c \uc21c\uc774\ub3d9\u00b7\uc804\uc785\u00b7\uc804\ucd9c\uc774 \uc5bc\ub9c8\ub098 \ub2ec\ub77c\uc84c\ub294\uc9c0 \ud655\uc778\ud569\ub2c8\ub2e4.",
      displayTitle: "\uc5f0\ub3c4 \ube44\uad50 \ub3c4\uad6c",
      instanceCode: "YEARCMP-01",
      roles: { time: "\uc2dc\uc810", netValue: "\uc21c\uc774\ub3d9 (\uba85)", inValue: "\ucd1d\uc804\uc785 (\uba85)", outValue: "\ucd1d\uc804\ucd9c (\uba85)" },
      options: { defaultYearA: "2002", defaultYearB: "2025" },
    },
  ],
});

(function () {
  const BINARY = new Set(["add", "subtract", "multiply", "divide"]);

  function parseNumber(value) {
    const text = String(value ?? "").trim();
    if (!text) return null;
    const number = Number(text.replaceAll(",", ""));
    return Number.isFinite(number) ? number : null;
  }

  function indexOf(headers, name) { return headers.indexOf(name); }
  function format(value, component) {
    if (!Number.isFinite(value)) return "계산할 수 없음";
    const digits = component.options.decimalPlaces || 0;
    const formatted = new Intl.NumberFormat("ko-KR", { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(value);
    return `${formatted}${component.options.unit ? ` ${component.options.unit}` : ""}`;
  }

  function rowNumber(component, headers, row) {
    const calculation = component.calculation;
    if (BINARY.has(calculation.type)) {
      const left = parseNumber(row[indexOf(headers, calculation.leftColumn)]);
      const right = parseNumber(row[indexOf(headers, calculation.rightColumn)]);
      if (left === null || right === null || (calculation.type === "divide" && right === 0)) return null;
      if (calculation.type === "add") return left + right;
      if (calculation.type === "subtract") return left - right;
      if (calculation.type === "multiply") return left * right;
      return left / right;
    }
    const role = component.componentType === "RANK" ? "rank_value" : component.componentType === "SIM" ? "current_value" : "value";
    const column = calculation.valueColumn || component.roles[role];
    const value = parseNumber(row[indexOf(headers, column)]);
    if (value === null) return null;
    if (calculation.type === "multiply_constant") {
      const constant = parseNumber(calculation.constant);
      return constant === null ? null : value * constant;
    }
    return value;
  }

  function aggregate(values, type) {
    if (!values.length) return null;
    if (type === "raw") return values[0];
    if (["sum", "add", "subtract", "multiply", "divide", "multiply_constant"].includes(type)) return values.reduce((total, value) => total + value, 0);
    if (type === "average") return values.reduce((total, value) => total + value, 0) / values.length;
    if (type === "max") return Math.max(...values);
    if (type === "min") return Math.min(...values);
    if (type === "count") return values.length;
    return null;
  }

  function allValues(component, headers, rows) {
    if (component.calculation.type === "count") {
      const column = component.calculation.valueColumn || component.roles.value || component.roles.current_value || component.roles.category;
      const columnIndex = indexOf(headers, column);
      return rows.map((row) => String(row[columnIndex] ?? "").trim()).filter(Boolean).map(() => 1);
    }
    return rows.map((row) => rowNumber(component, headers, row)).filter((value) => value !== null && Number.isFinite(value));
  }

  function grouped(component, headers, rows, keyRole) {
    const keyIndex = indexOf(headers, component.roles[keyRole]);
    const groups = new Map();
    let excluded = 0;
    for (const row of rows) {
      const key = String(row[keyIndex] ?? "").trim();
      let value = component.calculation.type === "count" ? 1 : rowNumber(component, headers, row);
      if (!key || value === null || !Number.isFinite(value)) { excluded += 1; continue; }
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(value);
    }
    let items = [...groups].map(([label, values]) => ({ label, value: aggregate(values, component.calculation.type) }));
    if (component.componentType !== "RANK") {
      if (component.options.sort === "asc") items.sort((a, b) => String(a.label).localeCompare(String(b.label), "ko", { numeric: true }));
      if (component.options.sort === "desc") items.sort((a, b) => String(b.label).localeCompare(String(a.label), "ko", { numeric: true }));
      const topN = Number.parseInt(component.options.topN, 10);
      if (Number.isInteger(topN) && topN > 0) items = items.slice(0, topN);
    }
    return { items, excluded };
  }

  function addMessage(component, text) {
    document.querySelector(`#message-${component.instanceCode.toLowerCase()}`).textContent = text || "";
  }

  function renderCard(component, data, container) {
    const values = allValues(component, data.headers, data.rows);
    const value = aggregate(values, component.calculation.type);
    if (value === null) throw new Error("표시할 수 있는 숫자가 없습니다.");
    const metric = document.createElement("strong");
    metric.className = "metric";
    metric.textContent = format(value, component);
    container.append(metric);
    addMessage(component, `유효한 값 ${values.length}개 · 제외 ${data.rows.length - values.length}행`);
  }

  function gaugeMetrics(value, options) {
    const min = Number(options.min);
    const max = Number(options.max);
    const target = options.target === null ? null : Number(options.target);
    const decimalPlaces = Number(options.decimalPlaces);
    if (![value, min, max].every(Number.isFinite) || min >= max || !Number.isFinite(max - min)
        || (target !== null && (!Number.isFinite(target) || target < min || target > max))
        || !Number.isInteger(decimalPlaces) || decimalPlaces < 0 || decimalPlaces > 4
        || !["value", "percent"].includes(options.displayMode)) throw new Error("게이지 설정을 확인해 주세요.");
    const ratio = (value - min) / (max - min);
    const clampedRatio = Math.min(1, Math.max(0, ratio));
    const displayValue = options.displayMode === "percent" ? ratio * 100 : value;
    if (![ratio, clampedRatio, displayValue].every(Number.isFinite)) throw new Error("게이지 값은 유한한 숫자여야 합니다.");
    const unit = options.displayMode === "percent" ? "%" : String(options.unit || "");
    const text = new Intl.NumberFormat("ko-KR", {
      minimumFractionDigits: decimalPlaces,
      maximumFractionDigits: decimalPlaces,
    }).format(displayValue);
    return { value, min, max, target, ratio, clampedRatio, displayText: `${text}${unit ? ` ${unit}` : ""}`, unit };
  }

  function renderGauge(component, data, container) {
    const values = allValues(component, data.headers, data.rows);
    const value = aggregate(values, component.calculation.type);
    if (value === null || !Number.isFinite(value)) throw new Error("게이지에 표시할 유효한 숫자가 없습니다.");
    const metrics = gaugeMetrics(value, component.options);
    const root = document.createElement("div");
    root.className = "gauge";
    root.setAttribute("role", "meter");
    root.setAttribute("aria-valuemin", String(metrics.min));
    root.setAttribute("aria-valuemax", String(metrics.max));
    root.setAttribute("aria-valuenow", String(metrics.value));
    root.setAttribute("aria-label", `${component.options.label || component.displayTitle} 현재 값 ${metrics.displayText}, 범위 ${metrics.min}부터 ${metrics.max}${metrics.target === null ? "" : `, 목표 ${metrics.target}`}`);

    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 180 105");
    svg.setAttribute("aria-hidden", "true");
    for (const className of ["gauge__track", "gauge__progress"]) {
      const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
      path.setAttribute("d", "M 20 90 A 70 70 0 0 1 160 90");
      path.setAttribute("pathLength", "100");
      path.setAttribute("class", className);
      if (className === "gauge__progress") path.setAttribute("stroke-dasharray", `${metrics.clampedRatio * 100} 100`);
      svg.append(path);
    }
    if (metrics.target !== null) {
      const targetRatio = (metrics.target - metrics.min) / (metrics.max - metrics.min);
      const angle = Math.PI - targetRatio * Math.PI;
      const targetLine = document.createElementNS("http://www.w3.org/2000/svg", "line");
      targetLine.setAttribute("x1", String(90 + 57 * Math.cos(angle)));
      targetLine.setAttribute("y1", String(90 - 57 * Math.sin(angle)));
      targetLine.setAttribute("x2", String(90 + 78 * Math.cos(angle)));
      targetLine.setAttribute("y2", String(90 - 78 * Math.sin(angle)));
      targetLine.setAttribute("class", "gauge__target");
      svg.append(targetLine);
    }
    const label = document.createElement("p"); label.className = "gauge__label"; label.textContent = component.options.label || component.displayTitle;
    const current = document.createElement("strong"); current.className = "gauge__value"; current.textContent = metrics.displayText;
    const bounds = document.createElement("div"); bounds.className = "gauge__bounds";
    const minimum = document.createElement("span"); minimum.textContent = `최솟값 ${metrics.min}`;
    const maximum = document.createElement("span"); maximum.textContent = `최댓값 ${metrics.max}`;
    bounds.append(minimum, maximum);
    root.append(svg, label, current, bounds);
    if (metrics.target !== null) {
      const targetText = document.createElement("p"); targetText.className = "gauge__target-text"; targetText.textContent = `목표값 ${metrics.target}`;
      root.append(targetText);
    }
    if (metrics.ratio < 0 || metrics.ratio > 1) {
      const warning = document.createElement("p"); warning.className = "gauge__warning";
      warning.textContent = `현재 값이 설정 범위를 ${metrics.ratio < 0 ? "밑돕니다" : "넘습니다"}. 숫자는 그대로 표시하고 채움만 범위 안으로 제한했습니다.`;
      root.append(warning);
    }
    container.append(root);
    addMessage(component, `유효한 값 ${values.length}개 · 제외 ${data.rows.length - values.length}행`);
  }

  function renderChart(component, data, container) {
    if (typeof window.Chart !== "function") throw new Error("로컬 Chart.js를 불러오지 못했습니다.");
    const keyRole = component.componentType === "LINE" ? "time" : "category";
    const result = grouped(component, data.headers, data.rows, keyRole);
    if (!result.items.length) throw new Error("그래프에 표시할 데이터가 없습니다.");
    if (component.componentType === "DONUT") {
      if (result.items.some((item) => item.value < 0)) throw new Error("도넛 차트에는 음수를 표시할 수 없습니다.");
      if (result.items.reduce((total, item) => total + item.value, 0) <= 0) throw new Error("도넛 차트 값의 합계가 0입니다.");
    }
    const canvas = document.createElement("canvas");
    canvas.setAttribute("aria-label", `${component.displayTitle} 차트`);
    container.append(canvas);
    const horizontal = component.componentType === "BAR-H";
    const chartType = component.componentType === "DONUT" ? "doughnut" : component.componentType === "LINE" ? "line" : "bar";
    new window.Chart(canvas, {
      type: chartType,
      data: {
        labels: result.items.map((item) => item.label),
        datasets: [{
          label: component.displayTitle,
          data: result.items.map((item) => item.value),
          backgroundColor: chartType === "doughnut" ? ["#3157d5", "#6f8ce8", "#9fb2ef", "#f0a233", "#56a38a"] : "rgba(49, 87, 213, .72)",
          borderColor: "#3157d5",
          borderWidth: chartType === "line" ? 2 : 0,
          tension: .25,
        }],
      },
      options: { responsive: true, maintainAspectRatio: false, indexAxis: horizontal ? "y" : "x" },
    });
    addMessage(component, result.excluded ? `계산에서 제외된 행: ${result.excluded}개` : "");
  }

  function renderScatter(component, data, container) {
    if (typeof window.Chart !== "function") throw new Error("로컬 Chart.js를 불러오지 못했습니다.");
    const xIndex = indexOf(data.headers, component.roles.x_value);
    const yIndex = indexOf(data.headers, component.roles.y_value);
    const labelIndex = indexOf(data.headers, component.roles.label);
    const points = [];
    for (const row of data.rows) {
      const x = parseNumber(row[xIndex]);
      const y = parseNumber(row[yIndex]);
      if (x !== null && y !== null) points.push({ x, y, label: labelIndex >= 0 ? String(row[labelIndex] ?? "") : "" });
    }
    if (!points.length) throw new Error("산점도에 표시할 유효한 숫자 쌍이 없습니다.");
    const canvas = document.createElement("canvas");
    container.append(canvas);
    new window.Chart(canvas, {
      type: "scatter",
      data: { datasets: [{ label: component.displayTitle, data: points, backgroundColor: "#3157d5" }] },
      options: { responsive: true, maintainAspectRatio: false },
    });
    addMessage(component, `유효한 점 ${points.length}개 · 제외 ${data.rows.length - points.length}행`);
  }

  function renderRank(component, data, container) {
    const result = grouped(component, data.headers, data.rows, "label");
    result.items.sort((a, b) => component.options.sort === "asc" ? a.value - b.value : b.value - a.value);
    const topN = Number.parseInt(component.options.topN, 10);
    const items = Number.isInteger(topN) && topN > 0 ? result.items.slice(0, topN) : result.items;
    const list = document.createElement("ol");
    list.className = "rank-list";
    items.forEach((item, index) => {
      const row = document.createElement("li");
      const number = document.createElement("span"); number.className = "rank-number"; number.textContent = String(index + 1);
      const label = document.createElement("span"); label.textContent = item.label;
      const value = document.createElement("strong"); value.textContent = format(item.value, component);
      row.append(number, label, value); list.append(row);
    });
    container.append(list);
    addMessage(component, result.excluded ? `계산에서 제외된 행: ${result.excluded}개` : "");
  }

  function weightMetricValue(metric, headers, row) {
    const calculation = metric.calculation;
    const read = (column) => parseNumber(row[indexOf(headers, column)]);
    if (BINARY.has(calculation.type)) {
      const left = read(calculation.leftColumn); const right = read(calculation.rightColumn);
      if (left === null || right === null || (calculation.type === "divide" && right === 0)) return null;
      const value = calculation.type === "add" ? left + right : calculation.type === "subtract" ? left - right : calculation.type === "multiply" ? left * right : left / right;
      return Number.isFinite(value) ? value : null;
    }
    const raw = row[indexOf(headers, metric.column)];
    if (calculation.type === "count") return String(raw ?? "").trim() ? 1 : null;
    let value = parseNumber(raw);
    if (value === null) return null;
    if (calculation.type === "multiply_constant") { const constant = parseNumber(calculation.constant); value = constant === null ? null : value * constant; }
    return Number.isFinite(value) ? value : null;
  }

  function calculateWeightRows(component, data, weights) {
    const metrics = component.options.metrics;
    const totalWeight = weights.reduce((sum, value) => sum + value, 0);
    if (!weights.every((value) => Number.isFinite(value) && value >= 0) || !Number.isFinite(totalWeight) || totalWeight <= 0) return { rows: [], excluded: data.rows.length, error: "가중치 합계는 0보다 커야 합니다." };
    const labelIndex = indexOf(data.headers, component.roles.label);
    const candidates = [];
    data.rows.forEach((row, originalIndex) => {
      const label = String(row[labelIndex] ?? "").trim();
      const values = metrics.map((metric) => weightMetricValue(metric, data.headers, row));
      if (label && values.every(Number.isFinite)) candidates.push({ label, values, originalIndex });
    });
    if (!candidates.length) return { rows: [], excluded: data.rows.length, error: "계산 가능한 비교 대상이 없습니다." };
    const ranges = metrics.map((_metric, metricIndex) => { const values = candidates.map((candidate) => candidate.values[metricIndex]); return { min: Math.min(...values), max: Math.max(...values) }; });
    const result = candidates.map((candidate) => {
      const details = metrics.map((metric, metricIndex) => {
        const range = ranges[metricIndex];
        const normalized = range.max === range.min ? 0.5 : metric.direction === "lower" ? (range.max - candidate.values[metricIndex]) / (range.max - range.min) : (candidate.values[metricIndex] - range.min) / (range.max - range.min);
        return { raw: candidate.values[metricIndex], normalized, contribution: normalized * weights[metricIndex] / totalWeight * 100 };
      });
      return { ...candidate, details, score: details.reduce((sum, detail) => sum + detail.contribution, 0) };
    });
    result.sort((left, right) => right.score - left.score || left.originalIndex - right.originalIndex);
    result.forEach((row, index) => { row.rank = index + 1; });
    return { rows: result, excluded: data.rows.length - result.length, allEqual: ranges.some((range) => range.min === range.max) };
  }

  function renderWeight(component, data, container) {
    const metrics = component.options.metrics; const weights = metrics.map((metric) => Number(metric.weight));
    const root = document.createElement("div"); root.className = "weight";
    const controls = document.createElement("section"); controls.className = "weight__controls";
    const controlsTitle = document.createElement("h3"); controlsTitle.textContent = "가중치 조절"; controls.append(controlsTitle);
    const results = document.createElement("section"); results.className = "weight__results"; results.setAttribute("aria-live", "polite");
    function draw() {
      const calculated = calculateWeightRows(component, data, weights); results.replaceChildren();
      if (calculated.error) { const error = document.createElement("p"); error.className = "component-error"; error.textContent = calculated.error; results.append(error); return; }
      const title = document.createElement("h3"); title.textContent = "종합 점수와 순위";
      const wrap = document.createElement("div"); wrap.className = "weight__table-wrap"; const table = document.createElement("table");
      const head = document.createElement("thead"); const headRow = document.createElement("tr");
      ["순위", "비교 대상", "종합 점수", ...metrics.map((metric) => metric.label)].forEach((text) => { const th = document.createElement("th"); th.scope = "col"; th.textContent = text; headRow.append(th); }); head.append(headRow); table.append(head);
      const body = document.createElement("tbody");
      calculated.rows.forEach((item) => { const row = document.createElement("tr"); const cells = [`${item.rank}위`, item.label, `${item.score.toFixed(1)}점`, ...item.details.map((detail) => `${detail.raw.toLocaleString("ko-KR")} (기여 ${detail.contribution.toFixed(1)}점)`)]; cells.forEach((text, index) => { const cell = document.createElement(index === 1 ? "th" : "td"); if (index === 1) cell.scope = "row"; cell.textContent = text; row.append(cell); }); body.append(row); });
      table.append(body); wrap.append(table); const note = document.createElement("p"); note.className = "component-message"; note.textContent = `유효 ${calculated.rows.length}개 · 제외 ${calculated.excluded}개${calculated.allEqual ? " · 같은 값 지표는 중립값 0.5 적용" : ""}`; results.append(title, wrap, note); addMessage(component, note.textContent);
    }
    metrics.forEach((metric, index) => {
      const field = document.createElement("div"); field.className = "weight__control"; const label = document.createElement("label"); label.htmlFor = `${component.instanceCode}-weight-${index}`; label.textContent = `${metric.label} (${metric.direction === "lower" ? "낮을수록 유리" : "높을수록 유리"})`;
      const range = document.createElement("input"); range.type = "range"; range.min = "0"; range.max = "100"; range.step = "1"; range.value = String(weights[index]); range.id = label.htmlFor;
      const number = document.createElement("input"); number.type = "number"; number.min = "0"; number.step = "any"; number.value = String(weights[index]); number.setAttribute("aria-label", `${metric.label} 가중치 숫자 입력`);
      const current = document.createElement("output"); current.htmlFor = range.id; current.textContent = `현재 가중치 ${weights[index]}`;
      const update = (value) => { weights[index] = Number(value); if (Number.isFinite(weights[index])) range.value = String(Math.min(100, Math.max(0, weights[index]))); number.value = String(value); current.textContent = `현재 가중치 ${value}`; draw(); };
      range.addEventListener("input", () => update(range.value)); number.addEventListener("input", () => update(number.value)); field.append(label, range, number, current); controls.append(field);
    });
    root.append(controls, results); container.append(root); draw();
  }

  function calculateSimulation(component, currentValue, inputs = null) {
    if (!Number.isFinite(currentValue)) return { error: "현재값은 유한한 숫자여야 합니다." };
    let simulatedValue = currentValue; let isDefaultScenario = true; const appliedVariables = []; const warnings = [];
    for (const [index, variable] of component.options.variables.entries()) {
      const inputValue = Number(inputs?.[variable.id] ?? variable.defaultValue);
      if (!Number.isFinite(inputValue)) return { error: `${index + 1}번째 조건값은 유한한 숫자여야 합니다.` };
      if (inputValue !== Number(variable.defaultValue)) isDefaultScenario = false;
      if (variable.operation === "add") simulatedValue += inputValue;
      else if (variable.operation === "subtract") simulatedValue -= inputValue;
      else if (variable.operation === "multiply") simulatedValue *= inputValue;
      else if (variable.operation === "increase_percent") simulatedValue *= 1 + inputValue / 100;
      else if (variable.operation === "decrease_percent") simulatedValue *= 1 - inputValue / 100;
      else return { error: "지원하지 않는 계산 방식입니다." };
      if (!Number.isFinite(simulatedValue)) return { error: `${index + 1}번째 조건 적용 결과가 유한한 숫자가 아닙니다.` };
      if (Math.abs(simulatedValue) > 1e15) warnings.push("값이 너무 커 정확한 표시가 어려울 수 있습니다.");
      appliedVariables.push({ id: variable.id, label: variable.label, operation: variable.operation, inputValue, result: simulatedValue });
    }
    const difference = simulatedValue - currentValue;
    if (!Number.isFinite(difference)) return { error: "현재값과 예상 결과의 차이가 유한한 숫자가 아닙니다." };
    const changeRate = currentValue === 0 ? null : difference / Math.abs(currentValue) * 100;
    if (changeRate !== null && !Number.isFinite(changeRate)) return { error: "증감률이 유한한 숫자가 아닙니다." };
    if (simulatedValue < 0) warnings.push("예상 결과가 0보다 작습니다.");
    return { currentValue, simulatedValue, difference, changeRate, isDefaultScenario, appliedVariables, warnings: [...new Set(warnings)] };
  }

  function renderSim(component, data, container) {
    const values = allValues(component, data.headers, data.rows);
    const currentValue = aggregate(values, component.calculation.type);
    if (currentValue === null || !Number.isFinite(currentValue)) throw new Error("현재값을 계산할 수 있는 유효한 행이 없습니다.");
    const inputs = Object.fromEntries(component.options.variables.map((variable) => [variable.id, Number(variable.defaultValue)]));
    const root = document.createElement("div"); root.className = "sim";
    const controls = document.createElement("section"); controls.className = "sim__controls";
    const controlsTitle = document.createElement("h3"); controlsTitle.textContent = "바꿔 볼 조건";
    const order = document.createElement("p"); order.className = "sim__order"; order.textContent = "위에서부터 차례로 적용됩니다.";
    controls.append(controlsTitle, order);
    const results = document.createElement("section"); results.className = "sim__results"; results.setAttribute("aria-live", "polite");
    const operationLabels = { add: "더하기", subtract: "빼기", multiply: "곱하기", increase_percent: "퍼센트만큼 늘리기", decrease_percent: "퍼센트만큼 줄이기" };
    function inputText(variable, value) { return `${value.toLocaleString("ko-KR")}${variable.unit ? ` ${variable.unit}` : ""}`; }
    function draw() {
      const calculated = calculateSimulation(component, currentValue, inputs); results.replaceChildren();
      if (calculated.error) { const error = document.createElement("p"); error.className = "component-error"; error.textContent = calculated.error; results.append(error); return; }
      const title = document.createElement("h3"); title.textContent = "예상 결과";
      const cards = document.createElement("div"); cards.className = "sim__cards";
      const rateText = calculated.changeRate === null ? "계산할 수 없음" : `${calculated.changeRate >= 0 ? "+" : ""}${calculated.changeRate.toFixed(component.options.decimalPlaces)}%`;
      const differenceText = `${calculated.difference >= 0 ? "+" : ""}${format(calculated.difference, component)}`;
      [["현재값", format(calculated.currentValue, component)], ["변경 후 예상값", format(calculated.simulatedValue, component)], ["차이", differenceText], ["증감률", rateText]].forEach(([labelText, valueText]) => {
        const card = document.createElement("div"); card.className = "sim__card";
        const label = document.createElement("span"); label.textContent = labelText;
        const value = document.createElement("strong"); value.textContent = valueText; card.append(label, value); cards.append(card);
      });
      const comparison = document.createElement("div"); comparison.className = "sim__comparison";
      const minimum = Math.min(0, calculated.currentValue, calculated.simulatedValue);
      const maximum = Math.max(0, calculated.currentValue, calculated.simulatedValue);
      const span = Math.max(1, maximum - minimum);
      const zeroPercent = (0 - minimum) / span * 100;
      [["현재값", calculated.currentValue], ["예상값", calculated.simulatedValue]].forEach(([labelText, value]) => {
        const row = document.createElement("div"); row.className = "sim__bar-row"; const label = document.createElement("span"); label.textContent = `${labelText}${value < 0 ? " (음수)" : value === 0 ? " (0)" : ""}`;
        const valuePercent = (value - minimum) / span * 100;
        const track = document.createElement("div"); track.className = "sim__bar-track"; track.setAttribute("role", "img"); track.setAttribute("aria-label", `${labelText} ${format(value, component)}. 0 기준선에서 ${value < 0 ? "왼쪽" : value > 0 ? "오른쪽" : "같은 위치"} 방향`);
        const zeroLine = document.createElement("span"); zeroLine.className = "sim__zero-line"; zeroLine.style.left = `${zeroPercent}%`; zeroLine.setAttribute("aria-hidden", "true");
        const bar = document.createElement("div"); bar.className = `sim__bar${value < 0 ? " sim__bar--negative" : ""}`; bar.style.left = `${Math.min(zeroPercent, valuePercent)}%`; bar.style.width = `${Math.abs(valuePercent - zeroPercent)}%`; track.append(bar, zeroLine); row.append(label, track); comparison.append(row);
      });
      results.append(title, cards, comparison);
      if (calculated.isDefaultScenario) { const note = document.createElement("p"); note.className = "component-message"; note.textContent = "모든 조건이 처음 값인 기본 시나리오입니다."; results.append(note); }
      calculated.warnings.forEach((text) => { const warning = document.createElement("p"); warning.className = "sim__warning"; warning.textContent = text; results.append(warning); });
      addMessage(component, `유효한 값 ${values.length}개 · 제외 ${data.rows.length - values.length}행`);
    }
    component.options.variables.forEach((variable, index) => {
      const field = document.createElement("fieldset"); field.className = "sim__variable";
      const legend = document.createElement("legend"); legend.textContent = `${index + 1}번째 조건 · ${variable.label} · ${operationLabels[variable.operation]}`;
      const grid = document.createElement("div"); grid.className = "sim__input-grid";
      const label = document.createElement("label"); label.htmlFor = `${component.instanceCode}-sim-${index}`; label.textContent = variable.label;
      const range = document.createElement("input"); range.type = "range"; range.id = label.htmlFor; range.min = String(variable.min); range.max = String(variable.max); range.step = String(variable.step); range.value = String(variable.defaultValue);
      const number = document.createElement("input"); number.type = "number"; number.min = String(variable.min); number.max = String(variable.max); number.step = String(variable.step); number.value = String(variable.defaultValue); number.setAttribute("aria-label", `${variable.label} 숫자 입력`);
      const output = document.createElement("output"); output.htmlFor = range.id; output.textContent = `현재 입력값 ${inputText(variable, Number(variable.defaultValue))}`;
      const update = (raw) => { const value = Number(raw); inputs[variable.id] = value; range.value = String(value); number.value = String(raw); output.textContent = Number.isFinite(value) ? `현재 입력값 ${inputText(variable, value)}` : "현재 입력값을 확인해 주세요"; draw(); };
      range.addEventListener("input", () => update(range.value)); number.addEventListener("input", () => update(number.value)); grid.append(label, range, number, output); field.append(legend, grid); controls.append(field);
    });
    const reset = document.createElement("button"); reset.type = "button"; reset.className = "button"; reset.textContent = "모든 조건을 처음 설정으로 되돌리기";
    reset.addEventListener("click", () => { component.options.variables.forEach((variable) => { inputs[variable.id] = Number(variable.defaultValue); }); container.replaceChildren(); renderSim(component, data, container); });
    controls.append(reset); root.append(controls, results); container.append(root); draw();
  }

  function yearInOutRows(component, headers, rows) {
    const timeIndex = indexOf(headers, component.roles.time);
    const inIndex = indexOf(headers, component.roles.inValue);
    const outIndex = indexOf(headers, component.roles.outValue);
    const items = [];
    let excluded = 0;
    for (const row of rows) {
      const time = String(row[timeIndex] ?? "").trim();
      const inValue = parseNumber(row[inIndex]);
      const outValue = parseNumber(row[outIndex]);
      if (!time || inValue === null || outValue === null) { excluded += 1; continue; }
      items.push({ time, inValue, outValue });
    }
    return { items, excluded };
  }

  function renderInOutCompare(component, data, container) {
    if (typeof window.Chart !== "function") throw new Error("로컬 Chart.js를 불러오지 못했습니다.");
    const { items, excluded } = yearInOutRows(component, data.headers, data.rows);
    if (!items.length) throw new Error("비교할 전입·전출 데이터가 없습니다.");
    const canvas = document.createElement("canvas");
    canvas.setAttribute("aria-label", `${component.displayTitle} 차트`);
    container.append(canvas);
    new window.Chart(canvas, {
      type: "bar",
      data: {
        labels: items.map((item) => item.time),
        datasets: [
          { label: "총전입", data: items.map((item) => item.inValue), backgroundColor: "rgba(49, 87, 213, .78)" },
          { label: "총전출", data: items.map((item) => item.outValue), backgroundColor: "rgba(165, 34, 34, .72)" },
        ],
      },
      options: { responsive: true, maintainAspectRatio: false },
    });
    addMessage(component, excluded ? `계산에서 제외된 행: ${excluded}개` : `유효한 연도 ${items.length}개`);
  }

  function renderYearCompare(component, data, container) {
    const { items, excluded } = yearInOutRows(component, data.headers, data.rows);
    const netIndex = indexOf(data.headers, component.roles.netValue);
    const byTime = new Map(items.map((item) => [item.time, item]));
    for (const row of data.rows) {
      const time = String(row[indexOf(data.headers, component.roles.time)] ?? "").trim();
      const net = parseNumber(row[netIndex]);
      if (byTime.has(time) && net !== null) byTime.get(time).netValue = net;
    }
    const years = [...byTime.keys()].sort((a, b) => a.localeCompare(b, "ko", { numeric: true }));
    if (years.length < 2) throw new Error("비교할 수 있는 연도가 2개 미만입니다.");

    const root = document.createElement("div"); root.className = "yearcmp";
    const controls = document.createElement("div"); controls.className = "yearcmp__controls";
    const results = document.createElement("div"); results.className = "yearcmp__results"; results.setAttribute("aria-live", "polite");

    function buildSelect(id, labelText, defaultYear) {
      const wrap = document.createElement("div"); wrap.className = "yearcmp__field";
      const label = document.createElement("label"); label.htmlFor = id; label.textContent = labelText;
      const select = document.createElement("select"); select.id = id;
      years.forEach((year) => { const option = document.createElement("option"); option.value = year; option.textContent = year; select.append(option); });
      select.value = years.includes(defaultYear) ? defaultYear : (id.endsWith("-a") ? years[0] : years[years.length - 1]);
      wrap.append(label, select);
      controls.append(wrap);
      return select;
    }

    const selectA = buildSelect(`${component.instanceCode}-year-a`, "비교연도 A", component.options.defaultYearA);
    const selectB = buildSelect(`${component.instanceCode}-year-b`, "비교연도 B", component.options.defaultYearB);

    function draw() {
      results.replaceChildren();
      const a = byTime.get(selectA.value);
      const b = byTime.get(selectB.value);
      if (!a || !b || !Number.isFinite(a.netValue) || !Number.isFinite(b.netValue)) {
        const error = document.createElement("p"); error.className = "component-error"; error.textContent = "선택한 연도의 값을 계산할 수 없습니다.";
        results.append(error);
        return;
      }
      const netDiff = b.netValue - a.netValue;
      const inDiff = b.inValue - a.inValue;
      const outDiff = b.outValue - a.outValue;
      const cards = document.createElement("div"); cards.className = "yearcmp__cards";
      const nf = (value) => new Intl.NumberFormat("ko-KR", { signDisplay: "exceptZero" }).format(value);
      [
        [`${selectA.value}년 순이동`, a.netValue.toLocaleString("ko-KR")],
        [`${selectB.value}년 순이동`, b.netValue.toLocaleString("ko-KR")],
        ["순이동 차이", `${nf(netDiff)}명`],
        ["전입 차이", `${nf(inDiff)}명`],
        ["전출 차이", `${nf(outDiff)}명`],
      ].forEach(([labelText, valueText]) => {
        const card = document.createElement("div"); card.className = "yearcmp__card";
        const label = document.createElement("span"); label.textContent = labelText;
        const value = document.createElement("strong"); value.textContent = valueText;
        card.append(label, value); cards.append(card);
      });
      const summary = document.createElement("p"); summary.className = "yearcmp__summary";
      if (selectA.value === selectB.value) {
        summary.textContent = "같은 연도를 선택했습니다. 다른 연도를 골라 비교해 보세요.";
      } else {
        const biggerFactor = Math.abs(inDiff) >= Math.abs(outDiff) ? "전입" : "전출";
        summary.textContent = `${selectA.value}년보다 ${selectB.value}년에 순이동이 ${nf(netDiff)}명 변했고, 이 중 ${biggerFactor} 변화(${biggerFactor === "전입" ? nf(inDiff) : nf(outDiff)}명)가 더 큰 영향을 줬습니다.`;
      }
      results.append(cards, summary);
      addMessage(component, excluded ? `계산에서 제외된 행: ${excluded}개` : `유효한 연도 ${years.length}개`);
    }

    selectA.addEventListener("change", draw);
    selectB.addEventListener("change", draw);
    root.append(controls, results);
    container.append(root);
    draw();
  }

  async function renderComponent(component, data) {
    const container = document.querySelector(`#content-${component.instanceCode.toLowerCase()}`);
    if (!container) return;
    if (component.calculation?.type === "planned_custom") {
      const plan = document.createElement("p");
      plan.className = "component-plan";
      plan.textContent = "이 계산은 자동 실행하지 않습니다. AI 프로젝트 설명서의 계획을 참고해 직접 확장하세요.";
      container.append(plan);
      return;
    }
    try {
      if (component.componentType === "CARD") renderCard(component, data, container);
      else if (component.componentType === "GAUGE") renderGauge(component, data, container);
      else if (["BAR-H", "BAR-V", "DONUT", "LINE"].includes(component.componentType)) renderChart(component, data, container);
      else if (component.componentType === "SCATTER") renderScatter(component, data, container);
      else if (component.componentType === "RANK") renderRank(component, data, container);
      else if (component.componentType === "CMP-BAR") renderInOutCompare(component, data, container);
      else if (component.componentType === "YEARCMP") renderYearCompare(component, data, container);
      else if (component.componentType === "WEIGHT") renderWeight(component, data, container);
      else if (component.componentType === "SIM") renderSim(component, data, container);
      else if (component.componentType === "MAP-A") {
        if (!window.GeneratedMap?.renderMap) throw new Error("지도 렌더링 코드를 불러오지 못했습니다.");
        const summary = await window.GeneratedMap.renderMap(component, data, container);
        addMessage(component, `지도와 연결된 지역 ${summary.matchedRegionCount}개 · 연결되지 않은 이름 ${summary.unmatchedCount}개 · 데이터 없는 지도 지역 ${summary.missingCount}개 · 제외 ${summary.excludedRowCount}행`);
      }
      else if (component.componentType === "MAP-P") {
        if (!window.GeneratedMap?.renderPointMap) throw new Error("위치 지도 렌더링 코드를 불러오지 못했습니다.");
        const summary = await window.GeneratedMap.renderPointMap(component, data, container);
        addMessage(component, `유효한 위치 ${summary.markerCount}개 · 제외 ${summary.excludedRowCount}행`);
      }
    } catch (error) {
      const message = document.createElement("p");
      message.className = "component-error";
      message.textContent = error instanceof Error ? error.message : "컴포넌트를 표시하지 못했습니다.";
      container.replaceChildren(message);
    }
  }

  async function renderProject(data) {
    for (const component of window.PROJECT_CONFIG.components) await renderComponent(component, data);
  }
  window.GeneratedComponents = Object.freeze({ renderProject, calculateWeightRows, calculateSimulation });
}());
