"use strict";

document.addEventListener("DOMContentLoaded", async () => {
  const errorBox = document.querySelector("#app-error");
  try {
    const data = await window.DataLoader.loadCsv("data/data.csv");
    await window.GeneratedComponents.renderProject(data);
  } catch (error) {
    errorBox.hidden = false;
    errorBox.textContent = error instanceof Error
      ? error.message
      : "공공데이터 화면을 준비하지 못했습니다. README의 실행 방법을 확인하세요.";
  }
});
