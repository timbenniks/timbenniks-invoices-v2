"use client";

import { useRef } from "react";
import jsPDF from "jspdf";
import html2canvas from "html2canvas";
import type { InvoiceWithRelations } from "@/lib/db/invoices";
import type { Profile } from "@/lib/types/database";
import { formatCurrency } from "@/lib/utils/currency";
import { formatDate } from "@/lib/utils/date";

interface PDFGeneratorProps {
  invoice: InvoiceWithRelations;
  profile: Profile;
}

export function PDFGenerator({ invoice, profile }: PDFGeneratorProps) {
  const contentRef = useRef<HTMLDivElement>(null);

  const formatAddress = (customer: {
    street1: string | null;
    street2: string | null;
    city: string | null;
    state: string | null;
    zipcode: string | null;
    country: string | null;
  }): string => {
    const parts = [
      customer.street1,
      customer.street2,
      customer.city,
      customer.state,
      customer.zipcode,
      customer.country,
    ].filter(Boolean);
    return parts.length > 0 ? parts.join(", ") : "";
  };

  const formatProfileAddress = (): string => {
    const parts = [
      profile.address_line1,
      profile.address_line2,
      profile.postal_code,
      profile.city,
      profile.country,
    ].filter(Boolean);
    return parts.length > 0 ? parts.join(", ") : "";
  };

  const generatePDF = async () => {
    if (!contentRef.current) return;

    try {
      // Show loading state
      const button = document.querySelector('[data-pdf-button]') as HTMLButtonElement;
      if (button) {
        button.disabled = true;
        button.textContent = "Generating PDF...";
      }

      // Temporarily show the content for html2canvas to capture it
      const originalDisplay = contentRef.current.style.display;
      const originalPosition = contentRef.current.style.position;
      const originalLeft = contentRef.current.style.left;
      contentRef.current.style.display = "block";
      contentRef.current.style.position = "absolute";
      contentRef.current.style.left = "-9999px";

      // Wait a bit for the element to render
      await new Promise((resolve) => setTimeout(resolve, 100));

      // Convert HTML to canvas
      const canvas = await html2canvas(contentRef.current, {
        scale: 2,
        useCORS: true,
        logging: false,
        backgroundColor: "#ffffff",
        width: contentRef.current.scrollWidth,
        height: contentRef.current.scrollHeight,
      });

      // Restore original styles
      contentRef.current.style.display = originalDisplay;
      contentRef.current.style.position = originalPosition;
      contentRef.current.style.left = originalLeft;

      // Validate canvas
      if (!canvas || canvas.width === 0 || canvas.height === 0) {
        throw new Error("Failed to capture content");
      }

      // Create PDF
      const imgData = canvas.toDataURL("image/png", 1.0);
      
      // Validate image data
      if (!imgData || imgData === "data:,") {
        throw new Error("Failed to convert canvas to image");
      }

      const pdf = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a4",
      });

      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = pdf.internal.pageSize.getHeight();
      
      // Calculate dimensions to fit page width
      // At scale 2, 1px ≈ 0.264583mm (96 DPI * 2 scale)
      const pxToMm = 0.264583;
      const imgWidthMm = canvas.width * pxToMm;
      const imgHeightMm = canvas.height * pxToMm;
      
      // Scale to fit page width
      const widthRatio = pdfWidth / imgWidthMm;
      const imgScaledWidth = pdfWidth;
      const imgScaledHeight = imgHeightMm * widthRatio;
      const xOffset = 0;

      // Add image to PDF
      // If content is taller than one page, we'll need to handle multi-page
      // For now, add the full image - jsPDF will handle overflow
      pdf.addImage(imgData, "PNG", xOffset, 0, imgScaledWidth, imgScaledHeight);

      // Only add additional pages if content is actually taller than one page
      // Use a small tolerance to avoid rounding issues
      const tolerance = 1; // 1mm tolerance
      if (imgScaledHeight > pdfHeight + tolerance) {
        const totalPages = Math.ceil(imgScaledHeight / pdfHeight);

        // We already have the first page, so add remaining pages
        for (let page = 1; page < totalPages; page++) {
        pdf.addPage();
          // Add the same image with negative y offset to show the next portion
          const yOffset = -page * pdfHeight;
          pdf.addImage(imgData, "PNG", xOffset, yOffset, imgScaledWidth, imgScaledHeight);
        }
      }

      // Save PDF
      pdf.save(`invoice-${invoice.invoice_number}.pdf`);

      // Reset button state
      if (button) {
        button.disabled = false;
        button.textContent = "Download PDF";
      }
    } catch (error) {
      console.error("Error generating PDF:", error);
      const button = document.querySelector('[data-pdf-button]') as HTMLButtonElement;
      if (button) {
        button.disabled = false;
        button.textContent = "Download PDF";
      }
      
      // Restore styles in case of error
      if (contentRef.current) {
        contentRef.current.style.display = "";
        contentRef.current.style.position = "";
        contentRef.current.style.left = "";
      }
      
      alert("Failed to generate PDF. Please try again.");
    }
  };

  const customer = invoice.customer;
  const address = formatAddress(customer);

  return (
    <>
      <button
        data-pdf-button
        onClick={generatePDF}
        className="px-4 py-2 bg-indigo-600 text-white rounded-md shadow-sm text-sm font-medium hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed"
      >
        Download PDF
      </button>

      {/* Hidden content for PDF generation */}
      <div ref={contentRef} style={{ display: "none" }}>
        <div
          style={{
            width: "210mm",
            minHeight: "297mm",
            padding: "20mm",
            fontFamily: "Arial, sans-serif",
            backgroundColor: "#ffffff",
            color: "#000000",
          }}
        >
          {/* Header with Seller and Invoice Info */}
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              borderBottom: "2px solid #000000",
              paddingBottom: "20px",
              marginBottom: "30px",
            }}
          >
            {/* Left: Seller Info */}
            <div style={{ flex: "1" }}>
              {profile.avatar_url && (
                <div style={{ marginBottom: "10px" }}>
                  <img
                    src={profile.avatar_url}
                    alt="Logo"
                    style={{
                      width: "60px",
                      height: "60px",
                      borderRadius: "50%",
                      objectFit: "cover",
                    }}
                  />
                </div>
              )}
              <div
                style={{
                  fontSize: "10px",
                  fontWeight: "bold",
                  textTransform: "uppercase",
                  color: "#666666",
                  marginBottom: "5px",
                }}
              >
                Vendeur / Seller
              </div>
              {profile.display_name && (
                <div style={{ fontSize: "14px", fontWeight: "bold", marginBottom: "5px" }}>
                  {profile.display_name}
                </div>
              )}
              {profile.business_name && (
                <div style={{ fontSize: "12px", marginBottom: "5px" }}>
                  {profile.business_name}
                </div>
              )}
              {formatProfileAddress() && (
                <div style={{ fontSize: "12px", marginBottom: "5px", lineHeight: "1.4" }}>
                  {formatProfileAddress()}
                </div>
              )}
              {profile.email && (
                <div style={{ fontSize: "12px", marginBottom: "2px" }}>
                  {profile.email}
                </div>
              )}
              {profile.phone && (
                <div style={{ fontSize: "12px", marginBottom: "2px" }}>
                  {profile.phone}
                </div>
              )}
              {profile.siret && (
                <div style={{ fontSize: "12px", marginTop: "5px" }}>
                  SIRET : {profile.siret}
                </div>
              )}
            </div>

            {/* Right: Invoice Info */}
            <div style={{ textAlign: "right", flex: "1" }}>
            <div
              style={{
                fontSize: "28px",
                fontWeight: "bold",
                marginBottom: "10px",
              }}
            >
              Invoice {invoice.invoice_number}
            </div>
            <div style={{ fontSize: "14px", color: "#666666" }}>
              Issue Date: {formatDate(invoice.issue_date)}
            </div>
            {invoice.date_paid && (
              <div style={{ fontSize: "14px", color: "#666666" }}>
                Date Paid: {formatDate(invoice.date_paid)}
              </div>
            )}
            </div>
          </div>

          {/* Bill To Section */}
          <div style={{ marginBottom: "40px" }}>
            <h3
              style={{
                fontSize: "12px",
                fontWeight: "bold",
                textTransform: "uppercase",
                color: "#666666",
                marginBottom: "10px",
              }}
            >
              Bill To:
            </h3>
            <div style={{ fontSize: "14px", lineHeight: "1.6" }}>
              <strong>{customer.name}</strong>
              {customer.billing_name && (
                <>
                  <br />
                  {customer.billing_name}
                </>
              )}
              {address && (
                <>
                  <br />
                  {address}
                </>
              )}
            </div>
          </div>

          {/* Line Items Table */}
          {invoice.items && invoice.items.length > 0 ? (
            <table
              style={{
                width: "100%",
                borderCollapse: "collapse",
                marginTop: "30px",
                marginBottom: "30px",
              }}
            >
              <thead>
                <tr style={{ backgroundColor: "#f5f5f5" }}>
                  <th
                    style={{
                      padding: "12px",
                      textAlign: "left",
                      borderBottom: "2px solid #dddddd",
                      fontWeight: "bold",
                      fontSize: "12px",
                    }}
                  >
                    Description
                  </th>
                  <th
                    style={{
                      padding: "12px",
                      textAlign: "right",
                      borderBottom: "2px solid #dddddd",
                      fontWeight: "bold",
                      fontSize: "12px",
                    }}
                  >
                    Quantity
                  </th>
                  <th
                    style={{
                      padding: "12px",
                      textAlign: "right",
                      borderBottom: "2px solid #dddddd",
                      fontWeight: "bold",
                      fontSize: "12px",
                    }}
                  >
                    Unit Price
                  </th>
                  <th
                    style={{
                      padding: "12px",
                      textAlign: "right",
                      borderBottom: "2px solid #dddddd",
                      fontWeight: "bold",
                      fontSize: "12px",
                    }}
                  >
                    Total
                  </th>
                </tr>
              </thead>
              <tbody>
                {invoice.items.map((item, index) => (
                  <tr
                    key={item.id}
                    style={{
                      borderBottom: index < invoice.items.length - 1 ? "1px solid #eeeeee" : "none",
                    }}
                  >
                    <td style={{ padding: "12px", fontSize: "14px" }}>
                      {item.description}
                    </td>
                    <td style={{ padding: "12px", textAlign: "right", fontSize: "14px" }}>
                      {item.quantity || 1}
                    </td>
                    <td style={{ padding: "12px", textAlign: "right", fontSize: "14px" }}>
                      {formatCurrency(item.unit_price, invoice.currency)}
                    </td>
                    <td style={{ padding: "12px", textAlign: "right", fontSize: "14px" }}>
                      {formatCurrency(item.line_total, invoice.currency)}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <td
                    colSpan={3}
                    style={{
                      padding: "12px",
                      textAlign: "right",
                      fontWeight: "bold",
                      fontSize: "16px",
                      borderTop: "2px solid #000000",
                    }}
                  >
                    Total:
                  </td>
                  <td
                    style={{
                      padding: "12px",
                      textAlign: "right",
                      fontWeight: "bold",
                      fontSize: "16px",
                      borderTop: "2px solid #000000",
                    }}
                  >
                    {formatCurrency(invoice.order_total, invoice.currency)}
                  </td>
                </tr>
              </tfoot>
            </table>
          ) : (
            <div style={{ marginTop: "30px", marginBottom: "30px" }}>
              <div
                style={{
                  padding: "12px",
                  textAlign: "right",
                  fontWeight: "bold",
                  fontSize: "16px",
                  borderTop: "2px solid #000000",
                  paddingTop: "20px",
                }}
              >
                Total: {formatCurrency(invoice.order_total, invoice.currency)}
              </div>
            </div>
          )}

          {/* Bank Info and Footer */}
          <div
            style={{
              marginTop: "40px",
              paddingTop: "20px",
              borderTop: "1px solid #dddddd",
              display: "flex",
              justifyContent: "space-between",
            }}
          >
            {/* Left: Bank Info - Use RIB snapshot if available, otherwise fall back to profile */}
            <div style={{ flex: "1" }}>
              {(() => {
                // Use RIB snapshot from invoice if available
                if (invoice.rib_snapshot) {
                  const rib = invoice.rib_snapshot as {
                    label?: string
                    bank_name?: string
                    account_holder?: string
                    iban?: string
                    bic?: string
                    additional_info?: string
                  }
                  return (
                    <>
                      {rib.label && (
                        <div
                          style={{
                            fontSize: "10px",
                            fontWeight: "bold",
                            textTransform: "uppercase",
                            color: "#666666",
                            marginBottom: "5px",
                          }}
                        >
                          {rib.label}
                        </div>
                      )}
                      {rib.account_holder && (
                        <div style={{ fontSize: "12px", marginBottom: "2px" }}>
                          {rib.account_holder}
                        </div>
                      )}
                      {rib.iban && (
                        <div style={{ fontSize: "12px", marginBottom: "2px" }}>
                          IBAN: {rib.iban}
                        </div>
                      )}
                      {rib.bic && (
                        <div style={{ fontSize: "12px", marginBottom: "2px" }}>
                          BIC: {rib.bic}
                        </div>
                      )}
                      {rib.bank_name && (
                        <div style={{ fontSize: "12px", marginTop: "5px" }}>
                          {rib.bank_name}
                        </div>
                      )}
                      {rib.additional_info && (
                        <div style={{ fontSize: "11px", marginTop: "5px", color: "#666666" }}>
                          {rib.additional_info}
                        </div>
                      )}
                    </>
                  )
                } else {
                  // Fallback to profile bank info (legacy)
                  return (
                    <>
                      {profile.bank_account_label && (
                        <div
                          style={{
                            fontSize: "10px",
                            fontWeight: "bold",
                            textTransform: "uppercase",
                            color: "#666666",
                            marginBottom: "5px",
                          }}
                        >
                          {profile.bank_account_label}
                        </div>
                      )}
                      {profile.iban && (
                        <div style={{ fontSize: "12px", marginBottom: "2px" }}>
                          IBAN: {profile.iban}
                        </div>
                      )}
                      {profile.bic && (
                        <div style={{ fontSize: "12px", marginBottom: "2px" }}>
                          BIC: {profile.bic}
                        </div>
                      )}
                      {profile.bank_name && (
                        <div style={{ fontSize: "12px", marginTop: "5px" }}>
                          {profile.bank_name}
                        </div>
                      )}
                    </>
                  )
                }
              })()}
            </div>

            {/* Right: Status and Tags */}
            <div style={{ textAlign: "right", flex: "1", fontSize: "12px", color: "#666666" }}>
            <div>Status: {invoice.status}</div>
            {invoice.tags && invoice.tags.length > 0 && (
              <div style={{ marginTop: "5px" }}>Tags: {invoice.tags.join(", ")}</div>
            )}
          </div>
          </div>

          {/* VAT Note */}
          {profile.vat_note && (
            <div
              style={{
                marginTop: "20px",
                paddingTop: "15px",
                borderTop: "1px solid #dddddd",
                fontSize: "11px",
                color: "#666666",
                fontStyle: "italic",
              }}
            >
              {profile.vat_note}
            </div>
          )}
        </div>
      </div>
    </>
  );
}

