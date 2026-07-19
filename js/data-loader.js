"use strict";

(function () {
  function parseCsv(text) {
    const rows = [];
    let row = [];
    let field = "";
    let quoted = false;
    for (let index = 0; index < text.length; index += 1) {
      const character = text[index];
      if (quoted) {
        if (character === '"' && text[index + 1] === '"') { field += '"'; index += 1; }
        else if (character === '"') quoted = false;
        else field += character;
      } else if (character === '"' && field === "") quoted = true;
      else if (character === ",") { row.push(field); field = ""; }
      else if (character === "\n") { row.push(field); rows.push(row); row = []; field = ""; }
      else if (character !== "\r") field += character;
    }
    if (quoted) throw new Error("CSV의 따옴표가 닫히지 않았습니다.");
    if (field !== "" || row.length > 0) { row.push(field); rows.push(row); }
    while (rows.length && rows[rows.length - 1].every((value) => value === "")) rows.pop();
    if (rows.length < 2) throw new Error("CSV에 열 이름과 데이터 행이 필요합니다.");
    const headers = rows[0];
    const dataRows = rows.slice(1);
    if (dataRows.some((item) => item.length !== headers.length)) throw new Error("CSV 행의 열 개수가 서로 다릅니다.");
    return { headers, rows: dataRows };
  }

  async function loadCsv(path) {
    const response = await fetch(path, { cache: "no-store" });
    if (!response.ok) throw new Error("data.csv를 불러오지 못했습니다. Live Server로 실행했는지 확인하세요.");
    return parseCsv(await response.text());
  }

  window.DataLoader = Object.freeze({ loadCsv, parseCsv });
}());
