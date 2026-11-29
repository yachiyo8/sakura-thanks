"use strict";

// 削除対象のメッセージIDを一時保持する変数
let targetDeleteId = null;

/**
 * カウンター数値を8桁の文字列（ゼロパディング）に整形する
 * @param {number} count - メッセージの件数
 * @returns {string} 8桁に整形された文字列（例: "00000000"）
 */
function formatCount(count) {
  return String(count).padStart(8, "0");
}

/**
 * メッセージカード一覧をHTMLに描画する関数（XSS対策済み）
 * @param {Array} messages - 表示するメッセージ配列
 */
function renderMessageList(messages) {
  const container = document.getElementById("message-card-container");
  if (!container) return;
  container.innerHTML = "";

  messages.forEach((item) => {
    const card = document.createElement("div");
    card.className = "message-card admin-card-row";
    // 左側：IDと本文を縦並びでまとめるラッパー
    const contentWrap = document.createElement("div");
    contentWrap.className = "admin-card-content";

    const idDiv = document.createElement("div");
    idDiv.className = "card-id";
    idDiv.textContent = item.formattedID || formatCount(item.id);

    const textP = document.createElement("p");
    textP.className = "card-text";
    textP.textContent = item.message;

    contentWrap.appendChild(idDiv);
    contentWrap.appendChild(textP);

    // ゴミ箱アイコンボタン
    const deleteBtn = document.createElement("button");
    deleteBtn.type = "button";
    deleteBtn.className = "btn-delete-icon";
    deleteBtn.setAttribute("aria-label", "削除");
    deleteBtn.innerHTML = `
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <polyline points="3 6 5 6 21 6"></polyline>
        <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
      </svg>
    `;

    // ゴミ箱クリックで確認ポップアップを表示
    deleteBtn.addEventListener("click", () => {
      targetDeleteId = item.id;
      const confirmOverlay = document.getElementById("delete-confirm");
      if (confirmOverlay) {
        confirmOverlay.classList.add("is-visible");
      }
    });
    // 左側のまとまり（contentWrap）と右側のゴミ箱（deleteBtn）をカードに配置
    card.appendChild(contentWrap);
    card.appendChild(deleteBtn);
    container.appendChild(card);
  });
}

/**
 * APIからメッセージ一覧を取得して管理画面に反映する
 */
async function loadMessagesFromServer() {
  try {
    const response = await fetch("/api/messages");
    if (!response.ok) {
      throw new Error("メッセージの取得に失敗しました");
    }
    const dbMessages = await response.json();

    //DBの各レコードに8桁の formattedID を付与
    const formattedDbMessages = dbMessages.map((item) => ({
      ...item,
      formattedID: formatCount(item.id),
    }));

    renderMessageList(formattedDbMessages);
  } catch (error) {
    console.error("Load error", error);
    alert("メッセージ一覧の取得に失敗しました");
  }
}

// ★初期化処理（画面の準備が整ったら実行）★
document.addEventListener("DOMContentLoaded", async () => {
  // --- 1. サーバーからデータを取得し、一覧を描画 ---
  await loadMessagesFromServer();

  // --- 2. 「トップにもどる」ボタンの遷移 ---
  const btnBackTop = document.getElementById("btn-back-top");
  if (btnBackTop) {
    btnBackTop.addEventListener("click", () => {
      window.location.href = "/";
    });
  }
  // --- 3. 削除確認ポップアップのボタン処理 ---
  const confirmOverlay = document.getElementById("delete-confirm");
  const btnConfirmYes = document.getElementById("btn-confirm-yes");
  const btnConfirmCancel = document.getElementById("btn-confirm-cancel");

  // CANCELボタン：ポップアップを閉じて選択状態をリセット
  if (btnConfirmCancel) {
    btnConfirmCancel.addEventListener("click", () => {
      targetDeleteId = null;
      if (confirmOverlay) {
        confirmOverlay.classList.remove("is-visible");
      }
    });
  }

  // YESボタン：DELETE API を呼び出して一覧を再描画
  if (btnConfirmYes) {
    btnConfirmYes.addEventListener("click", async () => {
      if (!targetDeleteId) return;

      // 二重クリック防止
      btnConfirmYes.disabled = true;

      try {
        const response = await fetch(`/api/admin/messages/${targetDeleteId}`, {
          method: "DELETE",
        });

        if (!response.ok) {
          const data = await response.json().catch(() => ({}));
          alert(data.error || "削除に失敗しました...");
          return;
        }

        // 削除成功：ポップアップを閉じて最新の一覧を再取得
        if (confirmOverlay) {
          confirmOverlay.classList.remove("is-visible");
        }
        targetDeleteId = null;
        await loadMessagesFromServer();
      } catch (error) {
        console.error("Delete error:", error);
        alert("通信エラーが発生しました。もう一度お試しください。");
      } finally {
        btnConfirmYes.disabled = false;
      }
    });
  }
});
