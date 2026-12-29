import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { formatPrice } from "@/const";
import { getItemIdLabel, getItemIdValue } from "@/lib/invoiceHelpers";

type InvoiceItem = {
  productName?: string | null;
  quantity: number;
  productPrice: number;
  productImage?: string | null;
  playerId?: string | null;
  playerNickname?: string | null;
  productSubtype?: "digital_game" | "digital_other" | "physical" | null;
  categoryType?: "digital" | "physical" | null;
};

type InvoiceOrder = {
  orderNumber: string;
  createdAt: string | Date;
  customerName: string;
  customerPhone: string;
  customerEmail?: string | null;
  status?: string;
  paymentMethod?: string | null;
  paymentReference?: string | null;
  items: InvoiceItem[];
  totalAmount: number;
};

type InvoiceCompany = {
  name: string;
  nif?: string | null;
  email?: string | null;
  phone?: string | null;
  address?: string | null;
  logo?: string | null;
};

type GenerateInvoicePdfParams = {
  order: InvoiceOrder;
  company: InvoiceCompany;
  status?: string;
  trackingUrl?: string;
};

type LoadedImage = {
  data: string;
  width: number;
  height: number;
};

const PAGE_WIDTH = 210;
const PAGE_HEIGHT = 297;
const RED: [number, number, number] = [220, 38, 45];
const ORANGE: [number, number, number] = [245, 158, 11];
const INK: [number, number, number] = [39, 43, 52];
const MUTED: [number, number, number] = [105, 112, 122];
const BORDER: [number, number, number] = [229, 232, 237];
const PAPER: [number, number, number] = [247, 248, 250];
const SOFT_BRAND: [number, number, number] = [255, 247, 243];
const SOFT_TOTAL: [number, number, number] = [255, 241, 237];

const STATUS_MAP: Record<string, string> = {
  completed: "Concluido",
  pending: "Pendente",
  processing: "Processado",
  paid: "Pago",
  cancelled: "Cancelado",
  refunded: "Reembolsado",
};

function safeText(value: unknown): string {
  if (value === null || value === undefined) return "";
  return String(value)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[\u2014\u2013]/g, "-")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[^\x00-\x7F]/g, "?");
}

function splitProductName(productName: string): { base: string; variant: string | null } {
  const dashIndex = productName.indexOf(" — ");
  if (dashIndex !== -1) {
    return {
      base: productName.substring(0, dashIndex).trim(),
      variant: productName.substring(dashIndex + 3).trim(),
    };
  }

  const hyphenIndex = productName.indexOf(" - ");
  if (hyphenIndex !== -1) {
    return {
      base: productName.substring(0, hyphenIndex).trim(),
      variant: productName.substring(hyphenIndex + 3).trim(),
    };
  }

  return { base: productName, variant: null };
}

function loadImage(url: string): Promise<LoadedImage> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.crossOrigin = "anonymous";
    image.onload = () => {
      const width = image.naturalWidth || image.width;
      const height = image.naturalHeight || image.height;
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const context = canvas.getContext("2d");

      if (!context || !width || !height) {
        reject(new Error("Nao foi possivel processar a imagem."));
        return;
      }

      context.drawImage(image, 0, 0, width, height);
      resolve({
        data: canvas.toDataURL("image/png"),
        width,
        height,
      });
    };
    image.onerror = () => reject(new Error("Nao foi possivel carregar a imagem."));
    image.src = url;
  });
}

function compressImage(base64: string, quality = 0.55): Promise<string> {
  return new Promise((resolve) => {
    const image = new Image();
    image.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = image.naturalWidth || image.width;
      canvas.height = image.naturalHeight || image.height;
      const context = canvas.getContext("2d");
      if (context) {
        context.fillStyle = "#ffffff";
        context.fillRect(0, 0, canvas.width, canvas.height);
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", quality));
      } else {
        resolve(base64);
      }
    };
    image.onerror = () => resolve(base64);
    image.src = base64;
  });
}

function addContainedImage(
  doc: jsPDF,
  image: LoadedImage,
  x: number,
  y: number,
  maxWidth: number,
  maxHeight: number,
) {
  const scale = Math.min(maxWidth / image.width, maxHeight / image.height);
  const width = image.width * scale;
  const height = image.height * scale;
  const offsetX = (maxWidth - width) / 2;
  const offsetY = (maxHeight - height) / 2;

  doc.addImage(image.data, "PNG", x + offsetX, y + offsetY, width, height, undefined, "FAST");
}

function drawPageBase(doc: jsPDF, orderNumber: string, continuation = false) {
  doc.setFillColor(...PAPER);
  doc.rect(0, 0, PAGE_WIDTH, PAGE_HEIGHT, "F");

  doc.setFillColor(255, 255, 255);
  doc.rect(8, 8, 194, 281, "F");
  doc.setDrawColor(...BORDER);
  doc.setLineWidth(0.25);
  doc.rect(8, 8, 194, 281, "S");

  if (!continuation) {
    doc.setFillColor(...SOFT_BRAND);
    doc.rect(9, 11, 192, 49, "F");
  }

  doc.setFillColor(...RED);
  doc.rect(8, 8, 194, 2, "F");
  doc.setFillColor(...ORANGE);
  doc.rect(8, 10, 194, 1, "F");

  if (continuation) {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.setTextColor(...INK);
    doc.text(`FATURA ${safeText(orderNumber)} - CONTINUACAO`, 16, 24);
    doc.setDrawColor(...BORDER);
    doc.line(16, 29, 194, 29);
  }
}

function drawFooter(doc: jsPDF, pageNumber: number) {
  doc.setDrawColor(...BORDER);
  doc.setLineWidth(0.2);
  doc.line(16, 279, 194, 279);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.2);
  doc.setTextColor(...MUTED);
  doc.text(
    "MD Recargas | recargas.morasio.online | Suporte: recargas@morasio.online",
    PAGE_WIDTH / 2,
    285,
    { align: "center" },
  );
  doc.setFontSize(7);
  doc.text(`Pagina ${pageNumber}`, 194, 285, { align: "right" });
}

function drawInfoRow(
  doc: jsPDF,
  label: string,
  value: string,
  x: number,
  y: number,
  width: number,
) {
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.1);
  doc.setTextColor(...MUTED);
  doc.text(safeText(label).toUpperCase(), x, y);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.4);
  doc.setTextColor(...INK);
  const valueLines = doc.splitTextToSize(safeText(value || "-"), Math.max(20, width - 25));
  doc.text(valueLines, x + 25, y);

  return y + Math.max(5.4, valueLines.length * 3.3);
}

function drawInfoCard(
  doc: jsPDF,
  x: number,
  y: number,
  width: number,
  title: string,
) {
  doc.setFillColor(251, 252, 253);
  doc.setDrawColor(...BORDER);
  doc.roundedRect(x, y, width, 43, 2, 2, "FD");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(...RED);
  doc.text(safeText(title).toUpperCase(), x + 4, y + 8);

  doc.setDrawColor(238, 240, 243);
  doc.line(x + 4, y + 11, x + width - 4, y + 11);
}

function drawContinuationPage(doc: jsPDF, orderNumber: string) {
  doc.addPage();
  drawPageBase(doc, orderNumber, true);
}

export async function generateInvoicePdf({
  order,
  company,
  status,
  trackingUrl,
}: GenerateInvoicePdfParams): Promise<void> {
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
    compress: true,
  });

  drawPageBase(doc, order.orderNumber);

  const logoCandidates = [company.logo, "/logo.png"].filter(
    (candidate): candidate is string => Boolean(candidate),
  );
  let logoLoaded = false;

  for (const candidate of logoCandidates) {
    try {
      const logo = await loadImage(candidate);
      addContainedImage(doc, logo, 16, 19, 42, 22);
      logoLoaded = true;
      break;
    } catch {
      // Tenta o logotipo local da loja antes de recorrer ao nome em texto.
    }
  }

  if (!logoLoaded) {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.setTextColor(...RED);
    doc.text(safeText(company.name || "MD Recargas"), 16, 32);
  }

  doc.setFont("helvetica", "bold");
  doc.setFontSize(10.5);
  doc.setTextColor(...INK);
  doc.text(safeText(company.name || "MD Recargas"), 64, 20);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.4);
  doc.setTextColor(...MUTED);
  const companyLines = [
    company.nif ? `NIF: ${safeText(company.nif)}` : "",
    safeText(company.email),
    safeText(company.phone),
    safeText(company.address),
    "recargas.morasio.online",
  ].filter(Boolean);
  companyLines.slice(0, 5).forEach((line, index) => {
    doc.text(line, 64, 26 + index * 4.3, { maxWidth: 76 });
  });

  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.setTextColor(...INK);
  doc.text("FATURA", 191, 23, { align: "right" });

  doc.setFillColor(255, 235, 228);
  doc.roundedRect(150, 27, 41, 9, 2, 2, "F");
  doc.setFontSize(8);
  doc.setTextColor(...RED);
  doc.text(`N. ${safeText(order.orderNumber)}`, 170.5, 33, { align: "center" });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.2);
  doc.setTextColor(...MUTED);
  const issuedAt = new Date(order.createdAt).toLocaleDateString("pt-AO");
  doc.text(`Emitida em ${safeText(issuedAt)}`, 191, 44, { align: "right" });

  const cardY = 69;
  drawInfoCard(doc, 16, cardY, 86, "Dados do cliente");
  drawInfoCard(doc, 108, cardY, 86, "Detalhes da fatura");

  let customerY = cardY + 18;
  customerY = drawInfoRow(doc, "Nome", order.customerName, 20, customerY, 78);
  customerY = drawInfoRow(doc, "Telefone", order.customerPhone, 20, customerY, 78);
  if (order.customerEmail) {
    drawInfoRow(doc, "Email", order.customerEmail, 20, customerY, 78);
  }

  const translatedStatus = STATUS_MAP[status || order.status || ""] || status || order.status || "Indefinido";
  let detailsY = cardY + 18;
  detailsY = drawInfoRow(doc, "Data", issuedAt, 112, detailsY, 78);
  detailsY = drawInfoRow(doc, "Estado", translatedStatus, 112, detailsY, 78);
  detailsY = drawInfoRow(doc, "Pagamento", order.paymentMethod || "Nao informado", 112, detailsY, 78);
  if (order.paymentReference) {
    drawInfoRow(doc, "Referencia", order.paymentReference, 112, detailsY, 78);
  }

  const firstItem = order.items[0];
  const idLabel = getItemIdLabel(firstItem?.productSubtype, firstItem?.categoryType);
  const tableData = order.items.map((item) => {
    const { base, variant } = splitProductName(item.productName || "");
    const productText = variant
      ? `${safeText(base)}\n${safeText(variant)}`
      : safeText(base);

    return [
      "",
      productText,
      safeText(getItemIdValue(item)),
      String(item.quantity),
      formatPrice(item.productPrice),
      formatPrice(item.productPrice * item.quantity),
    ];
  });

  autoTable(doc, {
    startY: 120,
    head: [["", "Produto / Variedade", safeText(idLabel), "Qtd", "Preco Unit.", "Total"]],
    body: tableData,
    margin: { top: 32, right: 16, bottom: 24, left: 16 },
    headStyles: {
      fillColor: RED,
      textColor: [255, 255, 255],
      fontSize: 7.5,
      fontStyle: "bold",
      halign: "center",
      cellPadding: 3,
    },
    bodyStyles: {
      minCellHeight: 21,
      valign: "middle",
      fontSize: 8,
      textColor: INK,
      overflow: "linebreak",
    },
    alternateRowStyles: { fillColor: [249, 250, 251] },
    styles: {
      font: "helvetica",
      lineColor: BORDER,
      lineWidth: 0.15,
      cellPadding: 3,
    },
    columnStyles: {
      0: { cellWidth: 16, halign: "center" },
      1: { cellWidth: 60 },
      2: { cellWidth: 34 },
      3: { cellWidth: 12, halign: "center" },
      4: { cellWidth: 27, halign: "right" },
      5: { cellWidth: 29, halign: "right", fontStyle: "bold" },
    },
    willDrawPage: (data) => {
      if (data.pageNumber > 1) {
        drawPageBase(doc, order.orderNumber, true);
      }
    },
    didDrawPage: (data) => {
      drawFooter(doc, data.pageNumber);
    },
  });

  const table = (doc as any).lastAutoTable;
  if (table?.body) {
    for (let index = 0; index < order.items.length; index++) {
      const item = order.items[index];
      if (!item.productImage) continue;

      const cell = table.body[index]?.cells?.[0];
      if (!cell) continue;

      try {
        const image = await loadImage(item.productImage);
        const thumbnail = await compressImage(image.data, 0.58);
        const size = 13;
        doc.addImage(
          thumbnail,
          "JPEG",
          cell.x + (cell.width - size) / 2,
          cell.y + (cell.height - size) / 2,
          size,
          size,
          undefined,
          "FAST",
        );
      } catch {
        // A fatura continua valida mesmo quando a imagem do produto nao carrega.
      }
    }
  }

  let totalY = (table?.finalY ?? 120) + 9;
  if (totalY + 40 > PAGE_HEIGHT - 25) {
    drawContinuationPage(doc, order.orderNumber);
    totalY = 36;
    drawFooter(doc, doc.getNumberOfPages());
  }

  doc.setFillColor(...SOFT_TOTAL);
  doc.roundedRect(121, totalY, 73, 18, 2, 2, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(...INK);
  doc.text("TOTAL", 127, totalY + 11);
  doc.setFontSize(11);
  doc.setTextColor(...RED);
  doc.text(formatPrice(order.totalAmount), 190, totalY + 11, { align: "right" });

  const fallbackTrackingUrl = "https://recargas.morasio.online/acompanhar-pedido";
  let safeTrackingUrl = fallbackTrackingUrl;
  let trackingLabel = "recargas.morasio.online/acompanhar-pedido";
  try {
    const parsedTrackingUrl = new URL(trackingUrl || fallbackTrackingUrl);
    if (parsedTrackingUrl.protocol === "https:" || parsedTrackingUrl.protocol === "http:") {
      safeTrackingUrl = parsedTrackingUrl.toString();
      trackingLabel = `${parsedTrackingUrl.host}${parsedTrackingUrl.pathname}`;
    }
  } catch {
    // Usa a página pública de acompanhamento caso não exista um link válido.
  }

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(...MUTED);
  doc.text("Consulte o estado do seu pedido em:", 16, totalY + 29);

  doc.setTextColor(...RED);
  doc.text(safeText(trackingLabel), 16, totalY + 35, { maxWidth: 178 });
  doc.link(16, totalY + 30, 178, 7, { url: safeTrackingUrl });

  doc.save(`Fatura_${order.orderNumber}.pdf`);
}
