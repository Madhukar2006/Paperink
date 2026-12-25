const textInput = document.getElementById("text-input");

const preview = document.getElementById("document-preview");
const handwritingSelect = document.getElementById("handwriting-style");
const paperSelect = document.getElementById("paper-style");
const inkSelect = document.getElementById("ink-color");
const fontUpload = document.getElementById("font-upload");
const paperUpload = document.getElementById("paper-upload");
const fontSizeSelect = document.getElementById("font-size");

// Autosave: text aur style choices browser mein save rahenge,
// taaki refresh ya galti se tab band hone par kaam gayab na ho.
const STORAGE_KEY = "paperink-autosave-v1";

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      text: textInput.value,
      handwriting: handwritingSelect.value,
      paper: paperSelect.value,
      ink: inkSelect.value,
      fontSize: fontSizeSelect.value
    }));
  } catch (e) {
    // localStorage band ho (private mode) to autosave skip, app normal chalega
  }
}

function restoreState() {
  let saved = null;
  try {
    saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
  } catch (e) {
    saved = null;
  }
  if (!saved) return;
  const applySelect = (select, value) => {
    if ([...select.options].some((option) => option.value === value)) {
      select.value = value;
    }
  };
  if (typeof saved.text === "string") {
    textInput.value = saved.text;
    preview.textContent = saved.text;
  }
  applySelect(handwritingSelect, saved.handwriting);
  applySelect(paperSelect, saved.paper);
  applySelect(inkSelect, saved.ink);
  applySelect(fontSizeSelect, saved.fontSize);
  preview.classList.remove("indie", "patrick", "caveat", "shadows", "gloria", "architect", "hindiFont");
  preview.classList.add(handwritingSelect.value);
  preview.classList.remove("plain", "lined", "grid", "vintage", "hindi");
  preview.classList.add(paperSelect.value);
  preview.classList.remove("ink-black", "ink-blue", "ink-red", "ink-green");
  preview.classList.add(inkSelect.value);
  preview.style.fontSize = fontSizeSelect.value + "px";
}

restoreState();

// Update preview text with a smooth fade
textInput.addEventListener("input", () => {
  preview.style.opacity = 0;
  setTimeout(() => {
    preview.textContent = textInput.value;
    preview.style.opacity = 1;
    saveState();
  }, 150);
});

// Change handwriting font
handwritingSelect.addEventListener("change", () => {
  preview.style.fontFamily = ""; // clear custom font so preset applies
  preview.classList.remove("indie", "patrick", "caveat", "shadows", "gloria", "architect", "hindiFont");
  preview.classList.add(handwritingSelect.value);
  saveState();
});

// Change paper style
paperSelect.addEventListener("change", () => {
  preview.classList.remove("plain", "lined", "grid", "vintage", "hindi");
  preview.style.backgroundImage = ""; // reset custom paper
  preview.classList.add(paperSelect.value);
  saveState();
});

// Change ink color
inkSelect.addEventListener("change", () => {
  preview.classList.remove("ink-black", "ink-blue", "ink-red", "ink-green");
  preview.classList.add(inkSelect.value);
  saveState();
});

// Adjust font size
fontSizeSelect.addEventListener("change", () => {
  preview.style.fontSize = fontSizeSelect.value + "px";
  saveState();
});
               
// Upload custom handwriting font
fontUpload.addEventListener("change", (e) => {
  const file = e.target.files[0];
  if (file) {
    const reader = new FileReader();
    reader.onload = (ev) => {
      const font = new FontFace("CustomFont", ev.target.result);
      font.load().then((loadedFont) => {
        document.fonts.add(loadedFont);
        preview.style.fontFamily = "CustomFont";
      });
    };
    reader.readAsArrayBuffer(file);
  }
});

// Upload custom paper background
paperUpload.addEventListener("change", (e) => {
  const file = e.target.files[0];
  if (file) {
    const reader = new FileReader();
    reader.onload = (ev) => {
      preview.style.backgroundImage = `url(${ev.target.result})`;
      preview.style.backgroundSize = "cover";
    };
    reader.readAsDataURL(file);
  }
});

// Export document as PDF (multi-page: long text is split across A4 pages)
document.getElementById("export-pdf").addEventListener("click", () => {
  const { jsPDF } = window.jspdf;
  html2canvas(preview).then(canvas => {
    const pdf = new jsPDF("p", "mm", "a4");
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    const pageCanvasHeight = Math.floor(canvas.width * pageHeight / pageWidth);
    let rendered = 0;
    let firstPage = true;
    while (rendered < canvas.height) {
      const sliceHeight = Math.min(pageCanvasHeight, canvas.height - rendered);
      const pageCanvas = document.createElement("canvas");
      pageCanvas.width = canvas.width;
      pageCanvas.height = sliceHeight;
      pageCanvas.getContext("2d").drawImage(canvas, 0, rendered, canvas.width, sliceHeight, 0, 0, canvas.width, sliceHeight);
      if (!firstPage) pdf.addPage();
      pdf.addImage(pageCanvas.toDataURL("image/png"), "PNG", 0, 0, pageWidth, sliceHeight * pageWidth / canvas.width);
      firstPage = false;
      rendered += sliceHeight;
    }
    pdf.save("paperink-output.pdf");
  });
});

// Download as PNG
document.getElementById("download-png").addEventListener("click", () => {
  html2canvas(preview).then(canvas => {
    const link = document.createElement("a");
    link.download = "paperink-output.png";
    link.href = canvas.toDataURL();
    link.click();
  });
});

// Print document (prints the styled preview, so paper/ink/font carry over)
document.getElementById("print-doc").addEventListener("click", () => {
  const printWindow = window.open("", "_blank"); // open first, popup blockers allow it
  html2canvas(preview).then(canvas => {
    const img = printWindow.document.createElement("img");
    img.src = canvas.toDataURL("image/png");
    img.style.width = "100%";
    printWindow.document.body.style.margin = "0";
    printWindow.document.body.appendChild(img);
    img.onload = () => { printWindow.focus(); printWindow.print(); };
  });
});
