const API_URL = "https://instagram-api-production-c725.up.railway.app/api";

let currentMediaData = [];

async function fetchInstagramPost() {
  const urlInput = document.getElementById("instagramUrl");
  const url = urlInput.value.trim();

  // Validate URL
  if (!url) {
    showError("Vui lòng nhập link Instagram!");
    return;
  }

  if (!url.includes("instagram.com")) {
    showError("Link không hợp lệ! Vui lòng nhập link Instagram.");
    return;
  }

  // Hiển thị loading
  setLoading(true);
  hideMessages();
  hideResults();

  try {
    const response = await fetch(`${API_URL}/fetch`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ url: url }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Có lỗi xảy ra khi tải dữ liệu");
    }

    // Lưu dữ liệu
    currentMediaData = data.media;

    // Hiển thị kết quả
    displayResults(data);
    showSuccess(`Tải thành công ${data.media.length} file!`);
  } catch (error) {
    console.error("Error:", error);
    showError(error.message || "Có lỗi xảy ra. Vui lòng thử lại!");
  } finally {
    setLoading(false);
  }
}

// Hiển thị kết quả
function displayResults(data) {
  const resultsSection = document.getElementById("resultsSection");
  const postInfo = document.getElementById("postInfo");
  const gallery = document.getElementById("gallery");
  const imageCount = document.getElementById("imageCount");

  // Hiển thị thông tin post
  postInfo.innerHTML = `
        <p><strong>📝 Caption:</strong> ${
          data.caption ? data.caption.substring(0, 150) + "..." : "Không có"
        }</p>
        <p><strong>❤️ Likes:</strong> ${formatNumber(
          data.like_count
        )} | <strong>💬 Comments:</strong> ${formatNumber(
    data.comment_count
  )}</p>
        <p><strong>📅 Ngày đăng:</strong> ${formatDate(data.taken_at)}</p>
    `;

  // Cập nhật số lượng
  imageCount.textContent = data.media.length;

  // Hiển thị gallery
  gallery.innerHTML = "";
  data.media.forEach((item, index) => {
    const mediaItem = createMediaItem(item, index);
    gallery.appendChild(mediaItem);
  });

  resultsSection.style.display = "block";
}

// Tạo media item (ảnh hoặc video)
function createMediaItem(item, index) {
  const div = document.createElement("div");
  div.className = "media-item";

  let mediaElement;
  let mediaInfo = "";

  if (item.type === "photo") {
    // Hiển thị ảnh chất lượng cao, fallback về thumbnail nếu lỗi
    mediaElement = `<img src="${item.url}" alt="Photo ${
      index + 1
    }" loading="lazy" onerror="this.src='${item.thumbnail}'">`;

    // Hiển thị resolution nếu có
    if (item.width && item.height) {
      mediaInfo = ` <small>(${item.width}x${item.height})</small>`;
    }
  } else {
    // Hiển thị video với preview và controls
    mediaElement = `
            <video
                controls
                preload="metadata"
                poster="${item.thumbnail}"
                style="width: 100%; height: 100%; object-fit: cover;"
            >
                <source src="${item.url}" type="video/mp4">
                Your browser does not support the video tag.
            </video>
        `;

    // Hiển thị duration nếu có
    if (item.duration) {
      const minutes = Math.floor(item.duration / 60);
      const seconds = Math.floor(item.duration % 60);
      mediaInfo = ` <small>(${minutes}:${seconds
        .toString()
        .padStart(2, "0")})</small>`;
    }
  }

  div.innerHTML = `
        ${mediaElement}
        <div class="media-overlay">
            ${item.type === "photo" ? "📷 Ảnh" : "🎥 Video"}${mediaInfo}
        </div>
        <div class="media-actions">
            <button class="download-btn" onclick="downloadSingle(${index})">
                📥 Tải xuống
            </button>
        </div>
    `;

  return div;
}

// Tải một file
async function downloadSingle(index) {
  const item = currentMediaData[index];
  try {
    showSuccess("Đang tải xuống...");
    await downloadFile(item.url, item.filename);
    showSuccess(`Đã tải ${item.filename}`);
  } catch (error) {
    showError("Lỗi khi tải file: " + error.message);
  }
}

// Tải tất cả
async function downloadAll() {
  if (currentMediaData.length === 0) return;

  const btn = document.getElementById("downloadAllBtn");
  btn.disabled = true;
  btn.textContent = "⏳ Đang tải...";

  try {
    for (let i = 0; i < currentMediaData.length; i++) {
      const item = currentMediaData[i];
      await downloadFile(item.url, item.filename);
      await sleep(500); // Delay để tránh spam
    }
    showSuccess(`Đã tải thành công ${currentMediaData.length} file!`);
  } catch (error) {
    showError("Có lỗi khi tải: " + error.message);
  } finally {
    btn.disabled = false;
    btn.textContent = "📥 Tải tất cả";
  }
}

// Hàm download file qua backend proxy để bypass CORS
async function downloadFile(url, filename) {
  try {
    const response = await fetch(`${API_URL}/download`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ url: url, filename: filename }),
    });

    if (!response.ok) {
      throw new Error("Download failed");
    }

    // Tạo blob từ response
    const blob = await response.blob();

    // Tạo URL tạm thời và trigger download
    const downloadUrl = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = downloadUrl;
    a.download = filename;
    a.style.display = "none";
    document.body.appendChild(a);
    a.click();

    // Cleanup
    document.body.removeChild(a);
    window.URL.revokeObjectURL(downloadUrl);
  } catch (error) {
    throw new Error(`Không thể tải file: ${error.message}`);
  }
}

// Helper functions
function setLoading(isLoading) {
  const btn = document.getElementById("fetchBtn");
  const btnText = document.getElementById("btnText");
  const loader = document.getElementById("loader");

  btn.disabled = isLoading;
  btnText.style.display = isLoading ? "none" : "inline";
  loader.style.display = isLoading ? "inline-block" : "none";
}

function showError(message) {
  const errorDiv = document.getElementById("errorMessage");
  errorDiv.textContent = "❌ " + message;
  errorDiv.style.display = "block";
  setTimeout(() => (errorDiv.style.display = "none"), 5000);
}

function showSuccess(message) {
  const successDiv = document.getElementById("successMessage");
  successDiv.textContent = "✅ " + message;
  successDiv.style.display = "block";
  setTimeout(() => (successDiv.style.display = "none"), 3000);
}

function hideMessages() {
  document.getElementById("errorMessage").style.display = "none";
  document.getElementById("successMessage").style.display = "none";
}

function hideResults() {
  document.getElementById("resultsSection").style.display = "none";
}

function formatNumber(num) {
  if (num >= 1000000) return (num / 1000000).toFixed(1) + "M";
  if (num >= 1000) return (num / 1000).toFixed(1) + "K";
  return num;
}

function formatDate(dateString) {
  const date = new Date(dateString);
  return date.toLocaleDateString("vi-VN", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// Enter key support
document.getElementById("instagramUrl").addEventListener("keypress", (e) => {
  if (e.key === "Enter") {
    fetchInstagramPost();
  }
});
