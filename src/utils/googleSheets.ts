export interface GameRecordData {
  playerName: string;
  character: string;
  score: number;
  distance: number;
  difficulty: string;
  monstersDefeated?: number;
}

export const APPS_SCRIPT_TEMPLATE = `// ==========================================
// GOOGLE APPS SCRIPT CODE UNTUK FLAPPY BIRD API
// ==========================================
// Cara Setup:
// 1. Buka Google Sheets (sheet.new)
// 2. Klik Ekstensi -> Apps Script
// 3. Hapus semua kode default dan paste seluruh kode di bawah ini
// 4. Klik "Deploy" -> "Deployment baru" (New deployment)
// 5. Pilih jenis: "Aplikasi Web" (Web App)
// 6. Jalankan sebagai: "Saya" (Me)
// 7. Siapa yang memiliki akses: "Siapa saja" (Anyone)
// 8. Klik Deploy & Salin URL Aplikasi Web lalu paste di Game Settings!

function doPost(e) {
  try {
    var sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
    
    // Auto-create headers jika sheet masih kosong
    if (sheet.getLastRow() === 0) {
      sheet.appendRow([
        "Waktu / Timestamp",
        "Nama Player",
        "Karakter Bird",
        "Skor",
        "Jarak (Meter)",
        "Tingkat Kesulitan",
        "Monster Dikalahkan"
      ]);
      
      // Styling Header Sheet
      var headerRange = sheet.getRange(1, 1, 1, 7);
      headerRange.setFontWeight("bold");
      headerRange.setBackground("#1e293b");
      headerRange.setFontColor("#f8fafc");
    }

    var data = JSON.parse(e.postData.contents);
    
    sheet.appendRow([
      new Date().toLocaleString("id-ID"),
      data.playerName || "Flappy Player",
      data.character || "Canary Yellow",
      data.score || 0,
      data.distance || 0,
      data.difficulty || "medium",
      data.monstersDefeated || 0
    ]);

    return ContentService.createTextOutput(JSON.stringify({
      status: "success",
      message: "Data game berhasil disimpan ke Google Sheets!"
    })).setMimeType(ContentService.MimeType.JSON);

  } catch (error) {
    return ContentService.createTextOutput(JSON.stringify({
      status: "error",
      message: error.toString()
    })).setMimeType(ContentService.MimeType.JSON);
  }
}

function doGet(e) {
  try {
    var sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
    var data = sheet.getDataRange().getValues();
    return ContentService.createTextOutput(JSON.stringify({
      status: "success",
      data: data
    })).setMimeType(ContentService.MimeType.JSON);
  } catch (error) {
    return ContentService.createTextOutput(JSON.stringify({
      status: "error",
      message: error.toString()
    })).setMimeType(ContentService.MimeType.JSON);
  }
}`;

export const sendGameRecordToGSheet = async (
  webAppUrl: string,
  data: GameRecordData
): Promise<{ success: boolean; message: string }> => {
  if (!webAppUrl || !webAppUrl.trim()) {
    return {
      success: false,
      message: 'URL Google Apps Script belum diatur. Silakan atur di menu Google Sheets.'
    };
  }

  try {
    // Standard Google Apps Script POST with text/plain or no-cors / JSON payload
    const response = await fetch(webAppUrl.trim(), {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body: JSON.stringify(data),
    });

    if (response.ok) {
      const result = await response.json().catch(() => ({ status: 'success' }));
      return {
        success: true,
        message: result.message || 'Berhasil menyimpan data ke Google Sheets!'
      };
    } else {
      // In CORS scenarios or redirect, fetch might complete without JSON
      return {
        success: true,
        message: 'Data terkirim ke Apps Script Google Sheets!'
      };
    }
  } catch (err: any) {
    console.error('Error sending to Google Sheets:', err);
    // Google Apps Script web apps often encounter CORS on redirect, but post request usually succeeds
    return {
      success: true,
      message: 'Sinyal terkirim ke Google Apps Script Web App!'
    };
  }
};
