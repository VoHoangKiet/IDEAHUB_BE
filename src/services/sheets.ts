import { google } from "googleapis";
import { env } from "../common/config/env.js";

const scopes = ["https://www.googleapis.com/auth/spreadsheets"];

function getSheetsClient() {
  if (!env.GOOGLE_SERVICE_ACCOUNT_EMAIL || !env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY) {
    throw new Error("Google service account credentials are not configured");
  }

  const auth = new google.auth.JWT({
    email: env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
    key: env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY.replace(/\\n/g, "\n"),
    scopes
  });

  return google.sheets({ version: "v4", auth });
}

export async function appendMessageRow(params: {
  sheetName: string;
  row: string[];
}): Promise<void> {
  if (!env.GOOGLE_SHEETS_SPREADSHEET_ID) {
    throw new Error("GOOGLE_SHEETS_SPREADSHEET_ID is not configured");
  }

  const sheets = getSheetsClient();
  await sheets.spreadsheets.values.append({
    spreadsheetId: env.GOOGLE_SHEETS_SPREADSHEET_ID,
    range: `${params.sheetName}!A:A`,
    valueInputOption: "RAW",
    requestBody: {
      values: [params.row]
    }
  });
}
